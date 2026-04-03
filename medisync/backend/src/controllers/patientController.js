const { getDb, getStorage, FieldValue } = require('../config/firebase');
const { encrypt, decrypt } = require('../services/encryptionService');
const path = require('path');
const fs = require('fs');

function decryptPatient(data) {
  return {
    ...data,
    medical_history: data.medical_history ? decrypt(data.medical_history) : null,
    allergies: data.allergies ? decrypt(data.allergies) : null,
    current_medications: data.current_medications ? decrypt(data.current_medications) : null,
  };
}

// GET /api/patients
async function getAllPatients(req, res) {
  try {
    const db = getDb();
    const { search, blood_group, gender } = req.query;

    let query = db.collection('patients');
    if (blood_group) query = query.where('blood_group', '==', blood_group);
    if (gender) query = query.where('gender', '==', gender);

    const patientsSnap = await query.get();
    let patients = [];

    for (const doc of patientsSnap.docs) {
      const patientData = doc.data();
      // Fetch associated user
      const userDoc = await db.collection('users').doc(patientData.user_id).get();
      if (!userDoc.exists) continue;
      const userData = userDoc.data();
      const { password_hash, ...safeUser } = userData;

      const merged = { id: doc.id, ...decryptPatient(patientData), ...safeUser, user_id: patientData.user_id };

      if (search) {
        const s = search.toLowerCase();
        if (!merged.name?.toLowerCase().includes(s) &&
            !merged.email?.toLowerCase().includes(s) &&
            !merged.phone?.toLowerCase().includes(s)) continue;
      }
      patients.push(merged);
    }

    patients.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return res.json({ success: true, data: patients, total: patients.length });
  } catch (error) {
    console.error('[PATIENTS] GetAll error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch patients.' });
  }
}

// GET /api/patients/:id
async function getPatientById(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('patients').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Patient not found.' });

    const patientData = doc.data();
    const userDoc = await db.collection('users').doc(patientData.user_id).get();
    const { password_hash, ...userData } = userDoc.data();

    return res.json({ success: true, data: { id: doc.id, ...decryptPatient(patientData), ...userData } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch patient.' });
  }
}

// PUT /api/patients/:id
async function updatePatient(req, res) {
  try {
    const db = getDb();
    const { dob, blood_group, gender, address, emergency_contact, medical_history, allergies, current_medications } = req.body;

    const errors = {};
    const validBloodGroups = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
    if (dob && isNaN(Date.parse(dob))) errors.dob = 'Invalid date of birth.';
    if (blood_group && !validBloodGroups.includes(blood_group)) errors.blood_group = 'Invalid blood group.';
    if (gender && !['Male','Female','Other'].includes(gender)) errors.gender = 'Invalid gender.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const updateData = {
      updated_at: FieldValue.serverTimestamp(),
    };
    if (dob !== undefined) updateData.dob = dob;
    if (blood_group !== undefined) updateData.blood_group = blood_group;
    if (gender !== undefined) updateData.gender = gender;
    if (address !== undefined) updateData.address = address;
    if (emergency_contact !== undefined) updateData.emergency_contact = emergency_contact;
    if (medical_history !== undefined) updateData.medical_history = medical_history ? encrypt(medical_history) : null;
    if (allergies !== undefined) updateData.allergies = allergies ? encrypt(allergies) : null;
    if (current_medications !== undefined) updateData.current_medications = current_medications ? encrypt(current_medications) : null;

    await db.collection('patients').doc(req.params.id).update(updateData);
    return res.json({ success: true, message: 'Patient updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update patient.' });
  }
}

// GET /api/patients/:id/files
async function getPatientFiles(req, res) {
  try {
    const db = getDb();
    const snap = await db.collection('medical_files')
      .where('patient_id', '==', req.params.id)
      .orderBy('created_at', 'desc').get();

    const files = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      // Remove base64 blob from listing response
      .map(({ file_blob, ...rest }) => rest);

    return res.json({ success: true, data: files });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch files.' });
  }
}

// POST /api/patients/:id/files
async function uploadPatientFile(req, res) {
  try {
    const db = getDb();
    const storage = getStorage();
    const { category, description } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({ success: false, message: 'Only PDF and image files (JPEG, PNG) are allowed.' });
    }
    if (file.size > 10 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'File size must be under 10MB.' });
    }

    // 1. Save to local filesystem backup
    const uploadsDir = path.join(process.cwd(), 'uploads', 'patients', req.params.id);
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    const localFileName = `${Date.now()}_${file.originalname}`;
    const localPath = path.join(uploadsDir, localFileName);
    fs.writeFileSync(localPath, file.buffer);

    // 2. Upload to Firebase Storage
    const bucket = storage.bucket();
    const storagePath = `medical_files/${req.params.id}/${localFileName}`;
    const storageFile = bucket.file(storagePath);
    await storageFile.save(file.buffer, { contentType: file.mimetype });
    const [downloadUrl] = await storageFile.getSignedUrl({
      action: 'read',
      expires: '2099-01-01',
    });

    // 3. Save metadata + base64 blob to Firestore
    await db.collection('medical_files').add({
      patient_id: req.params.id,
      uploaded_by: req.user.id,
      file_name: file.originalname,
      file_type: file.mimetype,
      file_size: file.size,
      file_blob: file.buffer.toString('base64'), // stored as base64 in Firestore
      file_path: localPath,
      storage_url: downloadUrl,
      storage_path: storagePath,
      category: category || 'general',
      description: description || null,
      created_at: FieldValue.serverTimestamp(),
    });

    return res.status(201).json({ success: true, message: 'File uploaded successfully.', url: downloadUrl });
  } catch (error) {
    console.error('[FILES] Upload error:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload file.' });
  }
}

// DELETE /api/patients/:id
async function deletePatient(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('patients').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Patient not found.' });

    const userId = doc.data().user_id;
    await db.collection('patients').doc(req.params.id).delete();
    await db.collection('users').doc(userId).delete();

    return res.json({ success: true, message: 'Patient deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete patient.' });
  }
}

module.exports = { getAllPatients, getPatientById, updatePatient, getPatientFiles, uploadPatientFile, deletePatient };

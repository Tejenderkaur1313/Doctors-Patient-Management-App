const { getDb, FieldValue } = require('../config/firebase');

// GET /api/doctors
async function getAllDoctors(req, res) {
  try {
    const db = getDb();
    const { search, specialization, is_available } = req.query;

    let query = db.collection('doctors');
    if (specialization) query = query.where('specialization', '==', specialization);
    if (is_available !== undefined) query = query.where('is_available', '==', is_available === 'true');

    const snap = await query.get();
    let doctors = [];

    for (const doc of snap.docs) {
      const doctorData = doc.data();
      const userDoc = await db.collection('users').doc(doctorData.user_id).get();
      if (!userDoc.exists) continue;
      const { password_hash, ...userData } = userDoc.data();

      const merged = { id: doc.id, ...doctorData, ...userData };
      if (search) {
        const s = search.toLowerCase();
        if (!merged.name?.toLowerCase().includes(s) && !merged.specialization?.toLowerCase().includes(s)) continue;
      }
      doctors.push(merged);
    }

    doctors.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return res.json({ success: true, data: doctors });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch doctors.' });
  }
}

// GET /api/doctors/:id
async function getDoctorById(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('doctors').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    const doctorData = doc.data();
    const userDoc = await db.collection('users').doc(doctorData.user_id).get();
    const { password_hash, ...userData } = userDoc.data();

    return res.json({ success: true, data: { id: doc.id, ...doctorData, ...userData } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch doctor.' });
  }
}

// PUT /api/doctors/:id
async function updateDoctor(req, res) {
  try {
    const db = getDb();
    const { specialization, qualifications, experience_years, bio, consultation_fee, availability_json, is_available } = req.body;

    const errors = {};
    if (specialization && specialization.trim().length < 2) errors.specialization = 'Specialization must be at least 2 characters.';
    if (experience_years !== undefined && (isNaN(experience_years) || Number(experience_years) < 0)) {
      errors.experience_years = 'Experience years must be a non-negative number.';
    }
    if (consultation_fee !== undefined && (isNaN(consultation_fee) || Number(consultation_fee) < 0)) {
      errors.consultation_fee = 'Consultation fee must be a non-negative number.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const updateData = { updated_at: FieldValue.serverTimestamp() };
    if (specialization !== undefined) updateData.specialization = specialization;
    if (qualifications !== undefined) updateData.qualifications = qualifications;
    if (experience_years !== undefined) updateData.experience_years = Number(experience_years);
    if (bio !== undefined) updateData.bio = bio;
    if (consultation_fee !== undefined) updateData.consultation_fee = Number(consultation_fee);
    if (availability_json !== undefined) updateData.availability_json = availability_json;
    if (is_available !== undefined) updateData.is_available = Boolean(is_available);

    await db.collection('doctors').doc(req.params.id).update(updateData);
    return res.json({ success: true, message: 'Doctor profile updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update doctor.' });
  }
}

// GET /api/doctors/specializations
async function getSpecializations(req, res) {
  try {
    const db = getDb();
    const snap = await db.collection('doctors').get();
    const specs = [...new Set(snap.docs.map(d => d.data().specialization).filter(Boolean))].sort();
    return res.json({ success: true, data: specs });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch specializations.' });
  }
}

module.exports = { getAllDoctors, getDoctorById, updateDoctor, getSpecializations };

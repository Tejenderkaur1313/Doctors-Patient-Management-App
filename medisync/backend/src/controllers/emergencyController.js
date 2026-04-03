const { getDb, FieldValue } = require('../config/firebase');

// POST /api/emergency
async function createEmergency(req, res) {
  try {
    const db = getDb();
    const { patient_id, severity, description } = req.body;

    const errors = {};
    if (!patient_id) errors.patient_id = 'Patient is required.';
    if (!severity || !['critical','high','medium'].includes(severity)) {
      errors.severity = 'Severity must be critical, high, or medium.';
    }
    if (!description || description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const now = FieldValue.serverTimestamp();
    const docRef = await db.collection('emergency_cases').add({
      patient_id,
      reported_by: req.user.id,
      severity,
      description: description.trim(),
      is_resolved: false,
      resolved_at: null,
      resolved_by: null,
      created_at: now,
    });

    // Notify all available doctors
    const doctorsSnap = await db.collection('doctors').where('is_available', '==', true).get();
    const patientDoc = await db.collection('patients').doc(patient_id).get();
    let patientName = 'Unknown';
    if (patientDoc.exists) {
      const userDoc = await db.collection('users').doc(patientDoc.data().user_id).get();
      patientName = userDoc.data()?.name || 'Unknown';
    }

    const batch = db.batch();
    doctorsSnap.docs.forEach(d => {
      const notifRef = db.collection('notifications').doc();
      batch.set(notifRef, {
        user_id: d.data().user_id,
        type: 'emergency',
        title: 'EMERGENCY ALERT',
        content: `Emergency for patient ${patientName} — Severity: ${severity.toUpperCase()}`,
        is_read: false,
        created_at: now,
      });
    });
    await batch.commit();

    return res.status(201).json({ success: true, message: 'Emergency case reported!', id: docRef.id });
  } catch (error) {
    console.error('[EMERGENCY] Create error:', error);
    return res.status(500).json({ success: false, message: 'Failed to report emergency.' });
  }
}

// GET /api/emergency
async function getAllEmergencies(req, res) {
  try {
    const db = getDb();
    const { is_resolved, severity } = req.query;

    let query = db.collection('emergency_cases');
    if (is_resolved !== undefined) query = query.where('is_resolved', '==', is_resolved === 'true');
    if (severity) query = query.where('severity', '==', severity);

    const snap = await query.orderBy('created_at', 'desc').get();
    const cases = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Sort by severity: critical > high > medium
    const severityOrder = { critical: 1, high: 2, medium: 3 };
    cases.sort((a, b) => (severityOrder[a.severity] || 9) - (severityOrder[b.severity] || 9));

    return res.json({ success: true, data: cases });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch emergencies.' });
  }
}

// PUT /api/emergency/:id/resolve
async function resolveEmergency(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('emergency_cases').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Emergency case not found.' });
    if (doc.data().is_resolved) return res.status(400).json({ success: false, message: 'Case already resolved.' });

    await db.collection('emergency_cases').doc(req.params.id).update({
      is_resolved: true,
      resolved_at: FieldValue.serverTimestamp(),
      resolved_by: req.user.id,
    });

    return res.json({ success: true, message: 'Emergency case resolved.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to resolve emergency.' });
  }
}

module.exports = { createEmergency, getAllEmergencies, resolveEmergency };

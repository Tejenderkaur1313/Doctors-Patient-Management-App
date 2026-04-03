const { getDb, FieldValue } = require('../config/firebase');

function validateAppointment({ patient_id, doctor_id, appointment_date, appointment_time, reason }) {
  const errors = {};
  if (!patient_id) errors.patient_id = 'Patient is required.';
  if (!doctor_id) errors.doctor_id = 'Doctor is required.';
  if (!appointment_date) {
    errors.appointment_date = 'Appointment date is required.';
  } else if (isNaN(Date.parse(appointment_date))) {
    errors.appointment_date = 'Invalid appointment date.';
  } else if (new Date(appointment_date) < new Date(new Date().toDateString())) {
    errors.appointment_date = 'Appointment date cannot be in the past.';
  }
  if (!appointment_time) errors.appointment_time = 'Appointment time is required.';
  if (!reason || reason.trim().length < 3) errors.reason = 'Reason must be at least 3 characters.';
  return errors;
}

// GET /api/appointments
async function getAllAppointments(req, res) {
  try {
    const db = getDb();
    const { status, doctor_id, patient_id, date_from, date_to } = req.query;

    let query = db.collection('appointments').orderBy('appointment_date', 'desc');
    if (status) query = query.where('status', '==', status);
    if (doctor_id) query = query.where('doctor_id', '==', doctor_id);
    if (patient_id) query = query.where('patient_id', '==', patient_id);
    if (date_from) query = query.where('appointment_date', '>=', date_from);
    if (date_to) query = query.where('appointment_date', '<=', date_to);

    const snap = await query.get();
    const appointments = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    return res.json({ success: true, data: appointments });
  } catch (error) {
    console.error('[APPOINTMENTS] GetAll error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch appointments.' });
  }
}

// POST /api/appointments
async function createAppointment(req, res) {
  try {
    const db = getDb();
    const { patient_id, doctor_id, appointment_date, appointment_time, reason, notes } = req.body;

    const errors = validateAppointment({ patient_id, doctor_id, appointment_date, appointment_time, reason });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    // Check for time slot conflicts
    const conflictSnap = await db.collection('appointments')
      .where('doctor_id', '==', doctor_id)
      .where('appointment_date', '==', appointment_date)
      .where('appointment_time', '==', appointment_time)
      .where('status', 'not-in', ['cancelled', 'completed'])
      .limit(1).get();

    if (!conflictSnap.empty) {
      return res.status(409).json({ success: false, message: 'This time slot is already booked for the doctor.' });
    }

    const now = FieldValue.serverTimestamp();
    const docRef = await db.collection('appointments').add({
      patient_id,
      doctor_id,
      appointment_date,
      appointment_time,
      reason: reason.trim(),
      notes: notes || null,
      status: 'pending',
      created_at: now,
      updated_at: now,
    });

    // Fetch names for notification
    const [patientDoc, doctorDoc] = await Promise.all([
      db.collection('patients').doc(patient_id).get(),
      db.collection('doctors').doc(doctor_id).get(),
    ]);

    if (patientDoc.exists && doctorDoc.exists) {
      const patientUserDoc = await db.collection('users').doc(patientDoc.data().user_id).get();
      const doctorUserId = doctorDoc.data().user_id;
      await db.collection('notifications').add({
        user_id: doctorUserId,
        type: 'appointment',
        title: 'New Appointment',
        content: `New appointment from ${patientUserDoc.data()?.name || 'a patient'} on ${appointment_date} at ${appointment_time}`,
        is_read: false,
        created_at: now,
      });
    }

    return res.status(201).json({ success: true, message: 'Appointment booked successfully!', id: docRef.id });
  } catch (error) {
    console.error('[APPOINTMENTS] Create error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create appointment.' });
  }
}

// PUT /api/appointments/:id/status
async function updateAppointmentStatus(req, res) {
  try {
    const db = getDb();
    const { status, notes } = req.body;
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled', 'emergency'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const doc = await db.collection('appointments').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Appointment not found.' });

    const updateData = { status, updated_at: FieldValue.serverTimestamp() };
    if (notes) updateData.notes = notes;

    await db.collection('appointments').doc(req.params.id).update(updateData);
    return res.json({ success: true, message: `Appointment ${status} successfully.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update appointment.' });
  }
}

// DELETE /api/appointments/:id (Cancel)
async function cancelAppointment(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('appointments').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (doc.data().status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed appointment.' });
    }
    await db.collection('appointments').doc(req.params.id).update({
      status: 'cancelled',
      updated_at: FieldValue.serverTimestamp(),
    });
    return res.json({ success: true, message: 'Appointment cancelled.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to cancel appointment.' });
  }
}

module.exports = { getAllAppointments, createAppointment, updateAppointmentStatus, cancelAppointment };

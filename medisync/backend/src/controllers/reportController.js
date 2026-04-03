const { getDb, FieldValue } = require('../config/firebase');

// GET /api/reports/appointments
async function getAppointmentReport(req, res) {
  try {
    const db = getDb();
    const { date_from, date_to, status } = req.query;

    let query = db.collection('appointments').orderBy('appointment_date', 'desc');
    if (date_from) query = query.where('appointment_date', '>=', date_from);
    if (date_to) query = query.where('appointment_date', '<=', date_to);
    if (status) query = query.where('status', '==', status);

    const snap = await query.get();
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    return res.json({ success: true, data, total: data.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate appointment report.' });
  }
}

// GET /api/reports/patients
async function getPatientActivityReport(req, res) {
  try {
    const db = getDb();
    const patientsSnap = await db.collection('patients').get();
    const report = [];

    for (const doc of patientsSnap.docs) {
      const p = doc.data();
      const userDoc = await db.collection('users').doc(p.user_id).get();
      const { password_hash, ...userData } = userDoc.data();

      const [apptsSnap, filesSnap, emergSnap] = await Promise.all([
        db.collection('appointments').where('patient_id', '==', doc.id).count().get(),
        db.collection('medical_files').where('patient_id', '==', doc.id).count().get(),
        db.collection('emergency_cases').where('patient_id', '==', doc.id).count().get(),
      ]);

      report.push({
        id: doc.id,
        ...userData,
        total_appointments: apptsSnap.data().count,
        total_files: filesSnap.data().count,
        total_emergencies: emergSnap.data().count,
      });
    }

    report.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return res.json({ success: true, data: report, total: report.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate patient report.' });
  }
}

// GET /api/reports/notifications
async function getNotifications(req, res) {
  try {
    const db = getDb();
    const { unread_only } = req.query;

    let query = db.collection('notifications').where('user_id', '==', req.user.id).orderBy('created_at', 'desc').limit(50);
    if (unread_only === 'true') query = query.where('is_read', '==', false);

    const snap = await query.get();
    const notifications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return res.json({ success: true, data: notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications.' });
  }
}

// PUT /api/reports/notifications/:id/read
async function markNotificationRead(req, res) {
  try {
    const db = getDb();
    await db.collection('notifications').doc(req.params.id).update({ is_read: true });
    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
}

// PUT /api/reports/notifications/read-all
async function markAllNotificationsRead(req, res) {
  try {
    const db = getDb();
    const snap = await db.collection('notifications')
      .where('user_id', '==', req.user.id).where('is_read', '==', false).get();

    const batch = db.batch();
    snap.docs.forEach(d => batch.update(d.ref, { is_read: true }));
    await batch.commit();

    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
}

module.exports = { getAppointmentReport, getPatientActivityReport, getNotifications, markNotificationRead, markAllNotificationsRead };

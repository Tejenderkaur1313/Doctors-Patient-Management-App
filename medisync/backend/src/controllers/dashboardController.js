const { getDb } = require('../config/firebase');

// GET /api/dashboard
async function getDashboardStats(req, res) {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    // KPI queries in parallel
    const [
      patientsSnap,
      todayApptsSnap,
      activeEmergSnap,
      doctorsSnap,
      availDoctorsSnap,
    ] = await Promise.all([
      db.collection('patients').count().get(),
      db.collection('appointments')
        .where('appointment_date', '==', today)
        .where('status', '!=', 'cancelled').count().get(),
      db.collection('emergency_cases').where('is_resolved', '==', false).count().get(),
      db.collection('doctors').count().get(),
      db.collection('doctors').where('is_available', '==', true).count().get(),
    ]);

    // Appointment trend – last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const trendDate = sevenDaysAgo.toISOString().split('T')[0];

    const trendSnap = await db.collection('appointments')
      .where('appointment_date', '>=', trendDate)
      .orderBy('appointment_date', 'asc').get();

    const trendMap = {};
    trendSnap.docs.forEach(d => {
      const date = d.data().appointment_date;
      trendMap[date] = (trendMap[date] || 0) + 1;
    });
    const appointmentTrend = Object.entries(trendMap).map(([date, count]) => ({ date, count }));

    // Patient growth – last 6 months (by created_at month)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    const growthSnap = await db.collection('users')
      .where('role', '==', 'patient')
      .where('created_at', '>=', sixMonthsAgo).get();

    const growthMap = {};
    growthSnap.docs.forEach(d => {
      const ts = d.data().created_at;
      const date = ts?.toDate ? ts.toDate() : new Date();
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      growthMap[key] = (growthMap[key] || 0) + 1;
    });
    const patientGrowth = Object.entries(growthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));

    // Emergency by severity
    const emergAllSnap = await db.collection('emergency_cases').get();
    const emergMap = { critical: 0, high: 0, medium: 0 };
    emergAllSnap.docs.forEach(d => {
      const s = d.data().severity;
      if (emergMap[s] !== undefined) emergMap[s]++;
    });
    const emergencyBySeverity = Object.entries(emergMap).map(([severity, count]) => ({ severity, count }));

    // Doctor workload
    const allDoctorsSnap = await db.collection('doctors').get();
    const workloadArr = [];
    for (const d of allDoctorsSnap.docs) {
      const doctorData = d.data();
      const userDoc = await db.collection('users').doc(doctorData.user_id).get();
      const apptsSnap = await db.collection('appointments').where('doctor_id', '==', d.id).get();
      const completed = apptsSnap.docs.filter(a => a.data().status === 'completed').length;
      const pending = apptsSnap.docs.filter(a => a.data().status === 'pending').length;
      workloadArr.push({
        doctor_name: userDoc.data()?.name || 'Unknown',
        total: apptsSnap.size,
        completed,
        pending,
      });
    }
    workloadArr.sort((a, b) => b.total - a.total);

    return res.json({
      success: true,
      data: {
        kpi: {
          totalPatients: patientsSnap.data().count,
          todayAppointments: todayApptsSnap.data().count,
          activeEmergencies: activeEmergSnap.data().count,
          totalDoctors: doctorsSnap.data().count,
          availableDoctors: availDoctorsSnap.data().count,
        },
        charts: {
          appointmentTrend,
          patientGrowth,
          emergencyBySeverity,
          doctorWorkload: workloadArr.slice(0, 10),
        },
      },
    });
  } catch (error) {
    console.error('[DASHBOARD] Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard.' });
  }
}

module.exports = { getDashboardStats };

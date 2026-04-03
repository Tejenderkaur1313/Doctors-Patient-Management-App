const express = require('express');
const router = express.Router();
const { getAppointmentReport, getPatientActivityReport, getNotifications, markNotificationRead, markAllNotificationsRead } = require('../controllers/reportController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);
router.get('/appointments', getAppointmentReport);
router.get('/patients', getPatientActivityReport);
router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);

module.exports = router;

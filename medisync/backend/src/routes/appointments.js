const express = require('express');
const router = express.Router();
const { getAllAppointments, createAppointment, updateAppointmentStatus, cancelAppointment } = require('../controllers/appointmentController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);
router.get('/', getAllAppointments);
router.post('/', createAppointment);
router.put('/:id/status', updateAppointmentStatus);
router.delete('/:id', cancelAppointment);

module.exports = router;

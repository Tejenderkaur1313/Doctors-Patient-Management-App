const express = require('express');
const router = express.Router();
const { getAllDoctors, getDoctorById, updateDoctor, getSpecializations } = require('../controllers/doctorController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);
router.get('/specializations', getSpecializations);
router.get('/', getAllDoctors);
router.get('/:id', getDoctorById);
router.put('/:id', updateDoctor);

module.exports = router;

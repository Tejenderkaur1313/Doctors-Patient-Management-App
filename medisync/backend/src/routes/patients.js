const express = require('express');
const router = express.Router();
const multer = require('multer');
const { getAllPatients, getPatientById, updatePatient, getPatientFiles, uploadPatientFile, deletePatient } = require('../controllers/patientController');
const authMiddleware = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authMiddleware);
router.get('/', getAllPatients);
router.get('/:id', getPatientById);
router.put('/:id', updatePatient);
router.delete('/:id', deletePatient);
router.get('/:id/files', getPatientFiles);
router.post('/:id/files', upload.single('file'), uploadPatientFile);

module.exports = router;

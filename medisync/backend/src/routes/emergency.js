const express = require('express');
const router = express.Router();
const { createEmergency, getAllEmergencies, resolveEmergency } = require('../controllers/emergencyController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);
router.get('/', getAllEmergencies);
router.post('/', createEmergency);
router.put('/:id/resolve', resolveEmergency);

module.exports = router;

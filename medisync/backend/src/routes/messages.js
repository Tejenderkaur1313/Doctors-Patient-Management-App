const express = require('express');
const router = express.Router();
const multer = require('multer');
const { getConversation, sendMessage, getContacts } = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authMiddleware);
router.get('/contacts', getContacts);
router.get('/:userId', getConversation);
router.post('/', upload.single('file'), sendMessage);

module.exports = router;

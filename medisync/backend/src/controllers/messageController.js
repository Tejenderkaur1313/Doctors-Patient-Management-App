const { getDb, getStorage, FieldValue } = require('../config/firebase');
const path = require('path');
const fs = require('fs');

// GET /api/messages/contacts
async function getContacts(req, res) {
  try {
    const db = getDb();
    const myId = req.user.id;

    // Get all messages involving this user
    const [sentSnap, receivedSnap] = await Promise.all([
      db.collection('messages').where('sender_id', '==', myId).get(),
      db.collection('messages').where('receiver_id', '==', myId).get(),
    ]);

    const contactIds = new Set();
    [...sentSnap.docs, ...receivedSnap.docs].forEach(d => {
      const { sender_id, receiver_id } = d.data();
      if (sender_id !== myId) contactIds.add(sender_id);
      if (receiver_id !== myId) contactIds.add(receiver_id);
    });

    const contacts = [];
    for (const contactId of contactIds) {
      const userDoc = await db.collection('users').doc(contactId).get();
      if (!userDoc.exists) continue;
      const { password_hash, ...userData } = userDoc.data();

      // Count unread messages from this contact
      const unreadSnap = await db.collection('messages')
        .where('sender_id', '==', contactId)
        .where('receiver_id', '==', myId)
        .where('is_read', '==', false).get();

      contacts.push({ id: contactId, ...userData, unread_count: unreadSnap.size });
    }

    return res.json({ success: true, data: contacts });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch contacts.' });
  }
}

// GET /api/messages/:userId
async function getConversation(req, res) {
  try {
    const db = getDb();
    const myId = req.user.id;
    const otherId = req.params.userId;

    // Fetch both directions
    const [sentSnap, receivedSnap] = await Promise.all([
      db.collection('messages')
        .where('sender_id', '==', myId)
        .where('receiver_id', '==', otherId)
        .orderBy('created_at', 'asc').get(),
      db.collection('messages')
        .where('sender_id', '==', otherId)
        .where('receiver_id', '==', myId)
        .orderBy('created_at', 'asc').get(),
    ]);

    const all = [
      ...sentSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      ...receivedSnap.docs.map(d => ({ id: d.id, ...d.data() })),
    ].sort((a, b) => {
      const aTime = a.created_at?.toMillis?.() || 0;
      const bTime = b.created_at?.toMillis?.() || 0;
      return aTime - bTime;
    }).map(({ file_blob, ...rest }) => rest); // strip blob from response

    // Mark received messages as read
    const batch = db.batch();
    receivedSnap.docs.forEach(d => {
      if (!d.data().is_read) batch.update(d.ref, { is_read: true });
    });
    await batch.commit();

    return res.json({ success: true, data: all });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch messages.' });
  }
}

// POST /api/messages
async function sendMessage(req, res) {
  try {
    const db = getDb();
    const storage = getStorage();
    const { receiver_id, content, is_emergency } = req.body;
    const file = req.file;

    if (!receiver_id) return res.status(400).json({ success: false, message: 'Receiver is required.' });
    if (!content && !file) return res.status(400).json({ success: false, message: 'Message content or file is required.' });
    if (content && content.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Message cannot exceed 2000 characters.' });
    }

    const now = FieldValue.serverTimestamp();
    let fileBlob = null, filePath = null, storageUrl = null, fileName = null, fileType = null;

    if (file) {
      fileName = file.originalname;
      fileType = file.mimetype;
      fileBlob = file.buffer.toString('base64');

      // Local filesystem backup
      const uploadsDir = path.join(process.cwd(), 'uploads', 'messages');
      if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
      filePath = path.join(uploadsDir, `${Date.now()}_${file.originalname}`);
      fs.writeFileSync(filePath, file.buffer);

      // Firebase Storage
      const bucket = storage.bucket();
      const storagePath = `messages/${Date.now()}_${file.originalname}`;
      const storageFile = bucket.file(storagePath);
      await storageFile.save(file.buffer, { contentType: file.mimetype });
      [storageUrl] = await storageFile.getSignedUrl({ action: 'read', expires: '2099-01-01' });
    }

    const senderDoc = await db.collection('users').doc(req.user.id).get();
    const senderName = senderDoc.data()?.name || 'Unknown';

    const msgRef = await db.collection('messages').add({
      sender_id: req.user.id,
      sender_name: senderName,
      receiver_id,
      content: content || null,
      file_name: fileName,
      file_blob: fileBlob,
      file_path: filePath,
      file_type: fileType,
      storage_url: storageUrl,
      is_read: false,
      is_emergency: Boolean(is_emergency),
      created_at: now,
    });

    // Notification
    await db.collection('notifications').add({
      user_id: receiver_id,
      type: 'message',
      title: is_emergency ? 'URGENT Message' : 'New Message',
      content: `${is_emergency ? '[EMERGENCY] ' : ''}New message from ${senderName}`,
      is_read: false,
      created_at: now,
    });

    const msg = await msgRef.get();
    const { file_blob: _blob, ...safeMsg } = { id: msg.id, ...msg.data() };
    return res.status(201).json({ success: true, data: safeMsg });
  } catch (error) {
    console.error('[MESSAGES] Send error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
}

module.exports = { getContacts, getConversation, sendMessage };

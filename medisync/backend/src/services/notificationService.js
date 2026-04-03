const { getDb } = require('../config/firebase');

/**
 * Create an in-app notification
 * @param {string} userId - Firestore user ID
 * @param {'appointment'|'emergency'|'message'|'general'} type
 * @param {string} title
 * @param {string} content
 */
async function createNotification(userId, type, title, content) {
  try {
    const db = getDb();
    const { FieldValue } = require('../config/firebase');
    await db.collection('notifications').add({
      user_id: userId,
      type,
      title,
      content,
      is_read: false,
      created_at: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[NOTIFICATION] Failed to create:', err.message);
  }
}

/**
 * Broadcast notification to multiple users
 */
async function broadcastNotification(userIds, type, title, content) {
  try {
    const db = getDb();
    const { FieldValue } = require('../config/firebase');
    const batch = db.batch();
    userIds.forEach((uid) => {
      const ref = db.collection('notifications').doc();
      batch.set(ref, { user_id: uid, type, title, content, is_read: false, created_at: FieldValue.serverTimestamp() });
    });
    await batch.commit();
  } catch (err) {
    console.error('[NOTIFICATION] Broadcast failed:', err.message);
  }
}

/**
 * Push to Electron native notification via IPC (if available)
 */
function pushNativeNotification(io, userId, { title, body }) {
  if (io) io.to(`user_${userId}`).emit('native_notification', { title, body });
}

module.exports = { createNotification, broadcastNotification, pushNativeNotification };

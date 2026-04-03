function socketHandler(io) {
  const onlineUsers = new Map(); // userId -> socketId

  io.on('connection', (socket) => {
    console.log('[SOCKET] New connection:', socket.id);

    socket.on('authenticate', (userId) => {
      if (userId) {
        onlineUsers.set(String(userId), socket.id);
        socket.join(`user_${userId}`);
        io.emit('online_users', Array.from(onlineUsers.keys()));
      }
    });

    socket.on('join_chat', ({ userId, contactId }) => {
      const room = [String(userId), String(contactId)].sort().join('_');
      socket.join(`chat_${room}`);
    });

    socket.on('send_message', (message) => {
      const room = [String(message.sender_id), String(message.receiver_id)].sort().join('_');
      io.to(`chat_${room}`).emit('new_message', message);
      io.to(`user_${message.receiver_id}`).emit('message_notification', {
        from: message.sender_name,
        content: message.content,
        is_emergency: message.is_emergency,
      });
    });

    socket.on('typing', ({ toUserId, fromUserId, isTyping }) => {
      io.to(`user_${toUserId}`).emit('user_typing', { fromUserId, isTyping });
    });

    socket.on('mark_read', ({ senderId, receiverId }) => {
      io.to(`user_${senderId}`).emit('messages_read', { by: receiverId });
    });

    socket.on('emergency_alert', (data) => {
      io.emit('emergency_broadcast', { ...data, timestamp: new Date().toISOString() });
    });

    socket.on('appointment_update', (data) => {
      io.to(`user_${data.patientUserId}`).emit('appointment_status_changed', data);
      io.to(`user_${data.doctorUserId}`).emit('appointment_status_changed', data);
    });

    socket.on('disconnect', () => {
      for (const [userId, sid] of onlineUsers.entries()) {
        if (sid === socket.id) { onlineUsers.delete(userId); break; }
      }
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });
}

module.exports = socketHandler;

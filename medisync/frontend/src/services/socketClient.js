import { io } from 'socket.io-client';

let socket = null;

export function initSocket(userId) {
  if (socket?.connected) return socket;

  socket = io('http://localhost:3001', {
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  socket.on('connect', () => {
    console.log('[SOCKET] Connected:', socket.id);
    socket.emit('authenticate', userId);
  });

  socket.on('disconnect', () => console.log('[SOCKET] Disconnected'));
  socket.on('connect_error', (e) => console.error('[SOCKET] Error:', e.message));

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}

import { useEffect, useState, useRef, useCallback } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { getInitials, timeAgo } from '../../utils/formatters';
import { initSocket, getSocket } from '../../services/socketClient';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

export default function MessagingScreen() {
  const { user } = useAuthStore();
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [isEmergency, setIsEmergency] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingFrom, setTypingFrom] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const messagesEnd = useRef(null);
  const typingTimeout = useRef(null);

  const scrollBottom = () => messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });

  // Init socket
  useEffect(() => {
    const socket = initSocket(user.id);
    socket.on('new_message', (msg) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });
    socket.on('user_typing', ({ fromUserId, isTyping }) => {
      setTypingFrom(isTyping ? fromUserId : null);
    });
    socket.on('online_users', (ids) => setOnlineUsers(ids.map(String)));
    return () => {
      socket.off('new_message'); socket.off('user_typing'); socket.off('online_users');
    };
  }, [user.id]);

  // Fetch contacts
  useEffect(() => {
    api.get('/messages/contacts').then(({ data }) => setContacts(data.data)).catch(() => {});
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async (contactId) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/messages/${contactId}`);
      setMessages(data.data);
    } catch { toast.error('Failed to load messages.'); }
    setLoading(false);
    setTimeout(scrollBottom, 100);
  }, []);

  useEffect(() => {
    if (!selectedContact) return;
    fetchMessages(selectedContact.id);
    const socket = getSocket();
    if (socket) {
      socket.emit('join_chat', { userId: user.id, contactId: selectedContact.id });
    }
  }, [selectedContact]);

  useEffect(() => { scrollBottom(); }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    if (!selectedContact) { toast.error('Select a contact first.'); return; }
    if (text.length > 2000) { toast.error('Message too long (max 2000 chars).'); return; }

    setSending(true);
    try {
      const fd = new FormData();
      fd.append('receiver_id', selectedContact.id);
      if (text.trim()) fd.append('content', text.trim());
      if (file) fd.append('file', file);
      fd.append('is_emergency', isEmergency ? '1' : '0');

      const { data } = await api.post('/messages', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const newMsg = data.data;

      // Emit via socket
      getSocket()?.emit('send_message', newMsg);
      setMessages((prev) => [...prev, newMsg]);
      setContacts((prev) => prev.map((c) => c.id === selectedContact.id ? { ...c, last_message: text } : c));
      setText(''); setFile(null); setIsEmergency(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
    }
    setSending(false);
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    const socket = getSocket();
    if (socket && selectedContact) {
      socket.emit('typing', { toUserId: selectedContact.id, fromUserId: user.id, isTyping: true });
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => {
        socket.emit('typing', { toUserId: selectedContact.id, fromUserId: user.id, isTyping: false });
      }, 1500);
    }
  };

  return (
    <Layout title="Messages" subtitle="Real-time communication with your care team">
      <div className="chat-layout">
        {/* Contact List */}
        <div className="contact-list">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.7rem' }}>
            Conversations
          </div>
          {contacts.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              <i className="fa-solid fa-comments" style={{ fontSize: '2rem', display: 'block', marginBottom: 8, opacity: 0.3 }} />
              No conversations yet
            </div>
          ) : contacts.map((c) => (
            <div key={c.id} className={`contact-item${selectedContact?.id === c.id ? ' active' : ''}`} onClick={() => setSelectedContact(c)}>
              <div className={`contact-avatar${onlineUsers.includes(String(c.id)) ? ' contact-online' : ''}`}>{getInitials(c.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="flex-between">
                  <span className="contact-name">{c.name}</span>
                  {c.unread_count > 0 && <span style={{ background: 'var(--primary)', color: 'white', borderRadius: 99, fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px' }}>{c.unread_count}</span>}
                </div>
                <div className="contact-last">{c.last_message || <em>No messages yet</em>}</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>{c.role}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Chat Window */}
        <div className="chat-window">
          {!selectedContact ? (
            <div className="flex-center" style={{ flex: 1, flexDirection: 'column', gap: 12, color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-comments" style={{ fontSize: '3rem', opacity: 0.2 }} />
              <p style={{ fontSize: '0.9rem' }}>Select a conversation to start messaging</p>
            </div>
          ) : (
            <>
              <div className="chat-header">
                <div className={`contact-avatar${onlineUsers.includes(String(selectedContact.id)) ? ' contact-online' : ''}`} style={{ width: 38, height: 38 }}>
                  {getInitials(selectedContact.name)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{selectedContact.name}</div>
                  <div style={{ fontSize: '0.72rem', color: onlineUsers.includes(String(selectedContact.id)) ? 'var(--secondary)' : 'var(--text-muted)' }}>
                    {onlineUsers.includes(String(selectedContact.id)) ? 'Online' : 'Offline'} · {selectedContact.role}
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {loading ? <div className="flex-center" style={{ flex: 1 }}><div className="spinner" /></div> : null}
                {messages.map((m) => {
                  const isMine = String(m.sender_id) === String(user.id);
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                      <div className={`msg-bubble ${isMine ? 'msg-sent' : 'msg-received'}${m.is_emergency ? ' msg-emergency' : ''}`}>
                        {m.is_emergency && (
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: isMine ? 'rgba(255,255,255,0.8)' : 'var(--accent)', marginBottom: 4 }}>
                            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 4 }} />URGENT
                          </div>
                        )}
                        {m.content && <div>{m.content}</div>}
                        {m.file_name && (
                          <div style={{ marginTop: m.content ? 6 : 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <i className={`fa-solid ${m.file_type?.includes('image') ? 'fa-image' : 'fa-file'}`} />
                            <a href={m.storage_url} target="_blank" rel="noopener noreferrer" style={{ color: isMine ? 'rgba(255,255,255,0.9)' : 'var(--primary)', fontSize: '0.8rem' }}>{m.file_name}</a>
                          </div>
                        )}
                        <div className="msg-time">{timeAgo(m.created_at)} {isMine && m.is_read && <i className="fa-solid fa-check-double" style={{ marginLeft: 4, fontSize: '0.65rem' }} />}</div>
                      </div>
                    </div>
                  );
                })}
                {typingFrom && String(typingFrom) === String(selectedContact.id) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {[0, 1, 2].map((i) => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-muted)', animation: `pulse 1s ${i * 0.2}s infinite` }} />)}
                    </div>
                    {selectedContact.name} is typing...
                  </div>
                )}
                <div ref={messagesEnd} />
              </div>

              {/* Input */}
              <form onSubmit={handleSend} className="chat-input-area">
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {file && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg)', padding: '6px 10px', borderRadius: 6, fontSize: '0.8rem' }}>
                      <i className="fa-solid fa-paperclip" style={{ color: 'var(--primary)' }} />
                      <span style={{ flex: 1 }}>{file.name}</span>
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setFile(null)}><i className="fa-solid fa-xmark" /></button>
                    </div>
                  )}
                  <textarea
                    className="chat-input"
                    placeholder="Type your message..."
                    value={text}
                    onChange={handleTyping}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                    rows={1}
                    maxLength={2000}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label className={`btn btn-ghost btn-icon btn-sm${isEmergency ? ' btn-danger' : ''}`} title="Mark as emergency" style={{ cursor: 'pointer' }}>
                    <input type="checkbox" checked={isEmergency} onChange={(e) => setIsEmergency(e.target.checked)} hidden />
                    <i className="fa-solid fa-triangle-exclamation" />
                  </label>
                  <label className="btn btn-ghost btn-icon btn-sm" title="Attach file" style={{ cursor: 'pointer' }}>
                    <input type="file" hidden onChange={(e) => setFile(e.target.files[0])} accept=".pdf,.jpg,.jpeg,.png" />
                    <i className="fa-solid fa-paperclip" />
                  </label>
                  <button type="submit" className="btn btn-primary btn-icon" disabled={sending || (!text.trim() && !file)}>
                    {sending ? <span className="spinner spinner-sm" /> : <i className="fa-solid fa-paper-plane" />}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}

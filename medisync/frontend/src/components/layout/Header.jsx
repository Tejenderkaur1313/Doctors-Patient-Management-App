import { useState, useRef, useEffect } from 'react';
import useAuthStore from '../../store/authStore';
import useNotificationStore from '../../store/notificationStore';
import { timeAgo } from '../../utils/formatters';

export default function Header({ title, subtitle }) {
  const { user } = useAuthStore();
  const { notifications, unreadCount, markRead, markAllRead, fetchNotifications } = useNotificationStore();
  const [showNotifs, setShowNotifs] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const notifTypeIcon = { appointment: 'fa-calendar', emergency: 'fa-triangle-exclamation', message: 'fa-comment', general: 'fa-bell' };
  const notifTypeColor = { appointment: 'var(--primary)', emergency: 'var(--accent)', message: 'var(--secondary)', general: 'var(--warning)' };

  // Electron window controls
  const isElectron = !!window.electronAPI;

  return (
    <header className="page-header">
      {/* Window drag region covers header */}
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>

      <div className="flex-gap" style={{ WebkitAppRegion: 'no-drag' }}>
        {/* Greeting */}
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Welcome, <strong style={{ color: 'var(--text-primary)' }}>{user?.name?.split(' ')[0]}</strong>
        </span>

        {/* Notifications */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            id="notif-btn"
            className="btn btn-ghost btn-icon"
            onClick={() => setShowNotifs((v) => !v)}
            style={{ position: 'relative' }}
          >
            <i className="fa-solid fa-bell" />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifs && (
            <div style={{
              position: 'absolute', right: 0, top: 'calc(100% + 8px)',
              width: 360, background: 'var(--card)', borderRadius: 'var(--radius)',
              border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', zIndex: 200,
              animation: 'slideUp 0.2s ease', maxHeight: 480, display: 'flex', flexDirection: 'column',
            }}>
              <div className="flex-between" style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
                {unreadCount > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ fontSize: '0.75rem' }}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <i className="fa-solid fa-bell-slash" style={{ fontSize: '2rem', display: 'block', marginBottom: 8 }} />
                    No notifications
                  </div>
                ) : notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => { if (!n.is_read) markRead(n.id); }}
                    style={{
                      padding: '12px 16px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                      background: n.is_read ? 'transparent' : 'var(--primary-light)',
                      transition: 'var(--transition)', display: 'flex', gap: 12, alignItems: 'flex-start',
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${notifTypeColor[n.type]}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`fa-solid ${notifTypeIcon[n.type] || 'fa-bell'}`} style={{ color: notifTypeColor[n.type], fontSize: '0.8rem' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: n.type === 'emergency' ? 'var(--accent)' : 'var(--text-primary)' }}>{n.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>{n.content}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>{timeAgo(n.created_at)}</div>
                    </div>
                    {!n.is_read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }} />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Electron window controls */}
        {isElectron && (
          <div className="win-controls" style={{ marginLeft: 8 }}>
            <button className="win-btn win-min" onClick={() => window.electronAPI.minimize()} title="Minimize" />
            <button className="win-btn win-max" onClick={() => window.electronAPI.maximize()} title="Maximize" />
            <button className="win-btn win-close" onClick={() => window.electronAPI.close()} title="Close" />
          </div>
        )}
      </div>
    </header>
  );
}

import { NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import useNotificationStore from '../../store/notificationStore';
import { getInitials } from '../../utils/formatters';

const navItems = {
  doctor: [
    { group: 'Overview', items: [
      { to: '/dashboard', icon: 'fa-solid fa-chart-line', label: 'Dashboard' },
    ]},
    { group: 'Management', items: [
      { to: '/patients', icon: 'fa-solid fa-users', label: 'Patients' },
      { to: '/doctors', icon: 'fa-solid fa-user-doctor', label: 'Doctors' },
      { to: '/appointments', icon: 'fa-solid fa-calendar-check', label: 'Appointments' },
    ]},
    { group: 'Communication', items: [
      { to: '/messaging', icon: 'fa-solid fa-comments', label: 'Messages' },
    ]},
    { group: 'Alerts', emergency: true, items: [
      { to: '/emergency', icon: 'fa-solid fa-triangle-exclamation', label: 'Emergency' },
    ]},
    { group: 'Reports', items: [
      { to: '/reports', icon: 'fa-solid fa-file-chart-column', label: 'Reports' },
    ]},
  ],
  patient: [
    { group: 'Overview', items: [
      { to: '/dashboard', icon: 'fa-solid fa-chart-line', label: 'Dashboard' },
    ]},
    { group: 'My Care', items: [
      { to: '/appointments', icon: 'fa-solid fa-calendar-check', label: 'Appointments' },
      { to: '/doctors', icon: 'fa-solid fa-user-doctor', label: 'Find Doctors' },
    ]},
    { group: 'Communication', items: [
      { to: '/messaging', icon: 'fa-solid fa-comments', label: 'Messages' },
    ]},
    { group: 'Alerts', emergency: true, items: [
      { to: '/emergency', icon: 'fa-solid fa-triangle-exclamation', label: 'Emergency' },
    ]},
    { group: 'My Records', items: [
      { to: '/reports', icon: 'fa-solid fa-file-medical', label: 'My Reports' },
    ]},
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const navigate = useNavigate();

  const role = user?.role || 'patient';
  const groups = navItems[role] || navItems.patient;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <i className="fa-solid fa-heart-pulse" />
        </div>
        <div>
          <div className="logo-text">MediSync</div>
          <div className="logo-sub">Healthcare Platform</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div key={group.group} className={`nav-section${group.emergency ? ' nav-emergency' : ''}`}>
            <div className="nav-label">{group.group}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <i className={item.icon} />
                <span>{item.label}</span>
                {item.label === 'Messages' && unreadCount > 0 && (
                  <span className="nav-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User info */}
      <div className="sidebar-user">
        <div className="user-avatar">{getInitials(user?.name)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.name}
          </div>
          <div className="user-role">{user?.role}</div>
        </div>
        <button onClick={handleLogout} className="btn btn-ghost btn-icon btn-sm" title="Logout">
          <i className="fa-solid fa-arrow-right-from-bracket" />
        </button>
      </div>
    </aside>
  );
}

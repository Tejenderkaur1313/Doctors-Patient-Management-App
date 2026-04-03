import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const ROLES = [
  { value: 'patient', icon: 'fa-solid fa-user', label: 'Patient', desc: 'Access your health records & appointments' },
  { value: 'doctor', icon: 'fa-solid fa-user-doctor', label: 'Doctor', desc: 'Manage patients & schedule' },
];

function LoginForm({ role, onBack }) {
  const { login, loading } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.password) e.password = 'Password is required.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({}); setServerError('');
    const res = await login(form.email, form.password, role);
    if (res.success) navigate('/dashboard');
    else { setServerError(res.message); if (res.errors) setErrors(res.errors); }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: 20, padding: '4px 0' }}>
        <i className="fa-solid fa-arrow-left" /> Back
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <i className={`${ROLES.find(r => r.value === role)?.icon} text-primary`} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Sign in as {role === 'doctor' ? 'Doctor' : 'Patient'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Welcome back to MediSync</div>
        </div>
      </div>

      {serverError && (
        <div className="alert alert-error">
          <i className="fa-solid fa-circle-exclamation" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="form-group">
        <label className="form-label form-required">Email Address</label>
        <div className="input-group">
          <i className="fa-solid fa-envelope input-icon" />
          <input
            id="login-email"
            type="email"
            className={`form-control${errors.email ? ' error' : ''}`}
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoFocus
          />
        </div>
        {errors.email && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.email}</div>}
      </div>

      <div className="form-group">
        <label className="form-label form-required">Password</label>
        <div className="input-group">
          <i className="fa-solid fa-lock input-icon" />
          <input
            id="login-password"
            type={showPwd ? 'text' : 'password'}
            className={`form-control${errors.password ? ' error' : ''}`}
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button type="button" className="input-suffix btn btn-ghost btn-icon btn-sm" onClick={() => setShowPwd(v => !v)}>
            <i className={`fa-solid ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
        {errors.password && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.password}</div>}
      </div>

      <button id="login-submit" type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
        {loading ? <><span className="spinner spinner-sm" /> Signing in...</> : <><i className="fa-solid fa-right-to-bracket" /> Sign In</>}
      </button>

      <p style={{ textAlign: 'center', fontSize: '0.85rem', marginTop: 20, color: 'var(--text-muted)' }}>
        Don't have an account?{' '}
        <Link to="/register" state={{ role }} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>Create one</Link>
      </p>
    </form>
  );
}

export default function LoginScreen() {
  const [selectedRole, setSelectedRole] = useState(null);

  return (
    <div className="auth-screen">
      <div className="auth-card fade-in">
        {/* Logo */}
        <div className="auth-logo">
          <div className="auth-logo-icon"><i className="fa-solid fa-heart-pulse" /></div>
          <div>
            <div className="auth-logo-name">MediSync</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: -2 }}>Smart Healthcare Management</div>
          </div>
        </div>

        {!selectedRole ? (
          <>
            <h2 style={{ textAlign: 'center', marginBottom: 6, fontSize: '1.25rem' }}>Welcome</h2>
            <p style={{ textAlign: 'center', fontSize: '0.875rem', marginBottom: 28 }}>Select your role to continue</p>
            <div className="role-selector">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  id={`role-${r.value}`}
                  className="role-btn"
                  onClick={() => setSelectedRole(r.value)}
                >
                  <i className={r.icon} />
                  <span>{r.label}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.3 }}>{r.desc}</span>
                </button>
              ))}
            </div>
            <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              New to MediSync?{' '}
              <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>Create account</Link>
            </p>
          </>
        ) : (
          <LoginForm role={selectedRole} onBack={() => setSelectedRole(null)} />
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

const ROLES = [
  { value: 'patient', icon: 'fa-solid fa-user', label: 'Patient' },
  { value: 'doctor', icon: 'fa-solid fa-user-doctor', label: 'Doctor' },
];

export default function SignupScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { register, loading } = useAuthStore();

  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    role: location.state?.role || '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name || form.name.trim().length < 2) e.name = 'Name must be at least 2 characters.';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (form.phone && !/^[0-9]{10,15}$/.test(form.phone)) e.phone = 'Phone must be 10-15 digits.';
    if (!form.role) e.role = 'Please select a role.';
    if (!form.password) e.password = 'Password is required.';
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password)) {
      e.password = 'Min 8 chars with uppercase, lowercase, and digit.';
    }
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({}); setServerError('');
    const res = await register(form);
    if (res.success) navigate('/dashboard');
    else { setServerError(res.message); if (res.errors) setErrors(res.errors); }
  };

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="auth-screen">
      <div className="auth-card fade-in" style={{ maxWidth: 480 }}>
        <div className="auth-logo">
          <div className="auth-logo-icon"><i className="fa-solid fa-heart-pulse" /></div>
          <div>
            <div className="auth-logo-name">MediSync</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Create your account</div>
          </div>
        </div>

        {serverError && (
          <div className="alert alert-error">
            <i className="fa-solid fa-circle-exclamation" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Role selector */}
          <div className="form-group">
            <label className="form-label form-required">I am a</label>
            <div className="role-selector" style={{ marginBottom: 0 }}>
              {ROLES.map((r) => (
                <button
                  key={r.value} type="button"
                  id={`signup-role-${r.value}`}
                  className={`role-btn${form.role === r.value ? ' selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                  style={{ padding: '14px 12px' }}
                >
                  <i className={r.icon} style={{ fontSize: '1.4rem' }} />
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
            {errors.role && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.role}</div>}
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label form-required">Full Name</label>
              <div className="input-group">
                <i className="fa-solid fa-user input-icon" />
                <input id="signup-name" type="text" className={`form-control${errors.name ? ' error' : ''}`} placeholder="Dr. John Smith" value={form.name} onChange={set('name')} />
              </div>
              {errors.name && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <div className="input-group">
                <i className="fa-solid fa-phone input-icon" />
                <input id="signup-phone" type="tel" className={`form-control${errors.phone ? ' error' : ''}`} placeholder="09876543210" value={form.phone} onChange={set('phone')} />
              </div>
              {errors.phone && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.phone}</div>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label form-required">Email Address</label>
            <div className="input-group">
              <i className="fa-solid fa-envelope input-icon" />
              <input id="signup-email" type="email" className={`form-control${errors.email ? ' error' : ''}`} placeholder="you@example.com" value={form.email} onChange={set('email')} />
            </div>
            {errors.email && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.email}</div>}
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label form-required">Password</label>
              <div className="input-group">
                <i className="fa-solid fa-lock input-icon" />
                <input id="signup-password" type={showPwd ? 'text' : 'password'} className={`form-control${errors.password ? ' error' : ''}`} placeholder="Min 8 chars" value={form.password} onChange={set('password')} />
                <button type="button" className="input-suffix btn btn-ghost btn-icon btn-sm" onClick={() => setShowPwd(v => !v)}>
                  <i className={`fa-solid ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>
              {errors.password && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.password}</div>}
            </div>
            <div className="form-group">
              <label className="form-label form-required">Confirm Password</label>
              <div className="input-group">
                <i className="fa-solid fa-lock input-icon" />
                <input id="signup-confirm" type="password" className={`form-control${errors.confirmPassword ? ' error' : ''}`} placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} />
              </div>
              {errors.confirmPassword && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.confirmPassword}</div>}
            </div>
          </div>

          <div className="form-hint" style={{ marginBottom: 16 }}>
            <i className="fa-solid fa-circle-info" style={{ marginRight: 4 }} />
            Password must be 8+ chars with uppercase, lowercase, and a number.
          </div>

          <button id="signup-submit" type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" /> Creating account...</> : <><i className="fa-solid fa-user-plus" /> Create Account</>}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.85rem', marginTop: 20, color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

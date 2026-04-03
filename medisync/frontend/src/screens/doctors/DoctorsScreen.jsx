import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { getInitials } from '../../utils/formatters';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';

function EditDoctorModal({ doctor, onClose, onSave }) {
  const [form, setForm] = useState({
    specialization: doctor.specialization || '', qualifications: doctor.qualifications || '',
    experience_years: doctor.experience_years || 0, bio: doctor.bio || '',
    consultation_fee: doctor.consultation_fee || 0, is_available: doctor.is_available ?? true,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.specialization || form.specialization.trim().length < 2) e.specialization = 'Specialization must be at least 2 characters.';
    if (form.experience_years < 0 || isNaN(form.experience_years)) e.experience_years = 'Must be a non-negative number.';
    if (form.consultation_fee < 0 || isNaN(form.consultation_fee)) e.consultation_fee = 'Must be non-negative.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const res = await onSave(doctor.id, form);
    setLoading(false);
    if (res.success) { toast.success(res.message); onClose(); }
    else { toast.error(res.message); if (res.errors) setErrors(res.errors); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title"><i className="fa-solid fa-user-doctor" style={{ marginRight: 8, color: 'var(--primary)' }} />Edit Doctor Profile</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label form-required">Specialization</label>
              <input type="text" className={`form-control${errors.specialization ? ' error' : ''}`} value={form.specialization}
                onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))} placeholder="e.g. Cardiology" />
              {errors.specialization && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.specialization}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Qualifications</label>
              <input type="text" className="form-control" value={form.qualifications}
                onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))} placeholder="MBBS, MD..." />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Experience (years)</label>
                <input type="number" min="0" className={`form-control${errors.experience_years ? ' error' : ''}`} value={form.experience_years}
                  onChange={(e) => setForm((f) => ({ ...f, experience_years: Number(e.target.value) }))} />
                {errors.experience_years && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.experience_years}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Consultation Fee ($)</label>
                <input type="number" min="0" step="0.01" className={`form-control${errors.consultation_fee ? ' error' : ''}`} value={form.consultation_fee}
                  onChange={(e) => setForm((f) => ({ ...f, consultation_fee: Number(e.target.value) }))} />
                {errors.consultation_fee && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.consultation_fee}</div>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-control" rows={3} value={form.bio}
                onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} placeholder="Short professional bio..." />
            </div>
            <div className="form-group">
              <label className="flex-gap" style={{ cursor: 'pointer', gap: 10 }}>
                <input type="checkbox" checked={form.is_available}
                  onChange={(e) => setForm((f) => ({ ...f, is_available: e.target.checked }))} style={{ width: 16, height: 16 }} />
                <span className="form-label" style={{ margin: 0 }}>Available for appointments</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Saving...</> : <><i className="fa-solid fa-floppy-disk" /> Save</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DoctorsScreen() {
  const { user } = useAuthStore();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [spec, setSpec] = useState('');
  const [specs, setSpecs] = useState([]);
  const [editDoctor, setEditDoctor] = useState(null);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (spec) params.set('specialization', spec);
      const { data } = await api.get(`/doctors?${params}`);
      setDoctors(data.data);
    } catch { toast.error('Failed to load doctors.'); }
    setLoading(false);
  };

  useEffect(() => {
    api.get('/doctors/specializations').then(({ data }) => setSpecs(data.data)).catch(() => {});
    fetchDoctors();
  }, []);

  const handleSave = async (id, payload) => {
    try {
      const { data } = await api.put(`/doctors/${id}`, payload);
      await fetchDoctors();
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Update failed.', errors: err.response?.data?.errors };
    }
  };

  return (
    <Layout title="Doctors" subtitle="Doctor profiles and specializations">
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-bar" style={{ flex: 1, maxWidth: 340 }}>
            <i className="fa-solid fa-magnifying-glass" />
            <input className="search-input" placeholder="Search by name or specialization..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchDoctors()} />
          </div>
          <select className="form-control" style={{ width: 160 }} value={spec} onChange={(e) => { setSpec(e.target.value); }}>
            <option value="">All Specializations</option>
            {specs.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary btn-sm" onClick={fetchDoctors}><i className="fa-solid fa-magnifying-glass" /> Search</button>
        </div>
        <div className="toolbar-right">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{doctors.length} doctor{doctors.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {loading ? (
        <div className="flex-center" style={{ padding: 64 }}><div className="spinner spinner-lg" /></div>
      ) : doctors.length === 0 ? (
        <div className="empty-state card">
          <i className="fa-solid fa-user-doctor" />
          <h3>No Doctors Found</h3>
          <p>Try adjusting your search filters.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {doctors.map((d) => (
            <div key={d.id} className="card card-pad slide-up">
              <div className="flex-between" style={{ marginBottom: 14 }}>
                <div className="flex-gap">
                  <div className="profile-avatar-lg" style={{ width: 52, height: 52, fontSize: '1.25rem' }}>{getInitials(d.name)}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{d.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 500 }}>{d.specialization}</div>
                  </div>
                </div>
                <span className={`badge ${d.is_available ? 'badge-green' : 'badge-gray'}`}>
                  <i className={`fa-solid fa-circle`} style={{ fontSize: '0.5rem' }} />
                  {d.is_available ? 'Available' : 'Unavailable'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                {d.qualifications && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fa-solid fa-graduation-cap" style={{ marginRight: 6, color: 'var(--primary)' }} />{d.qualifications}</div>}
                {d.experience_years > 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fa-solid fa-briefcase-medical" style={{ marginRight: 6, color: 'var(--secondary)' }} />{d.experience_years} years experience</div>}
                {d.consultation_fee > 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fa-solid fa-dollar-sign" style={{ marginRight: 6, color: 'var(--warning)' }} />${d.consultation_fee} consultation</div>}
                {d.email && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fa-solid fa-envelope" style={{ marginRight: 6 }} />{d.email}</div>}
              </div>
              {d.bio && <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>{d.bio}</p>}

              {(user?.role === 'doctor' && user?.id === d.user_id) && (
                <button className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setEditDoctor(d)}>
                  <i className="fa-solid fa-pen" /> Edit Profile
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {editDoctor && <EditDoctorModal doctor={editDoctor} onClose={() => setEditDoctor(null)} onSave={handleSave} />}
    </Layout>
  );
}

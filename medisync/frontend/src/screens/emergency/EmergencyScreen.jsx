import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { timeAgo } from '../../utils/formatters';
import toast from 'react-hot-toast';
import { getSocket } from '../../services/socketClient';

const SEVERITIES = [
  { value: 'critical', label: 'Critical', color: '#E53E3E', icon: 'fa-solid fa-skull-crossbones' },
  { value: 'high', label: 'High', color: 'var(--accent)', icon: 'fa-solid fa-triangle-exclamation' },
  { value: 'medium', label: 'Medium', color: 'var(--warning)', icon: 'fa-solid fa-circle-exclamation' },
];

function ReportModal({ patients, onClose, onReport }) {
  const [form, setForm] = useState({ patient_id: '', severity: '', description: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.patient_id) e.patient_id = 'Patient is required.';
    if (!form.severity) e.severity = 'Severity is required.';
    if (!form.description || form.description.trim().length < 10) e.description = 'Description must be at least 10 characters.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const res = await onReport(form);
    setLoading(false);
    if (res.success) { toast.success('Emergency reported!'); onClose(); }
    else { toast.error(res.message); if (res.errors) setErrors(res.errors); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <span className="modal-title text-danger"><i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 8 }} />Report Emergency</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <i className="fa-solid fa-circle-exclamation" />
              <span>This will immediately notify all available doctors.</span>
            </div>
            <div className="form-group">
              <label className="form-label form-required">Patient</label>
              <select className={`form-control${errors.patient_id ? ' error' : ''}`} value={form.patient_id} onChange={(e) => setForm((f) => ({ ...f, patient_id: e.target.value }))}>
                <option value="">Select patient...</option>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {errors.patient_id && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.patient_id}</div>}
            </div>
            <div className="form-group">
              <label className="form-label form-required">Severity</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {SEVERITIES.map((s) => (
                  <button key={s.value} type="button"
                    className={`btn btn-sm`}
                    style={{ flex: 1, justifyContent: 'center', border: `2px solid ${form.severity === s.value ? s.color : 'var(--border)'}`, background: form.severity === s.value ? `${s.color}18` : 'white', color: form.severity === s.value ? s.color : 'var(--text-secondary)' }}
                    onClick={() => setForm((f) => ({ ...f, severity: s.value }))}>
                    <i className={s.icon} /> {s.label}
                  </button>
                ))}
              </div>
              {errors.severity && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.severity}</div>}
            </div>
            <div className="form-group">
              <label className="form-label form-required">Description</label>
              <textarea className={`form-control${errors.description ? ' error' : ''}`} rows={3} placeholder="Describe the emergency in detail (min 10 chars)..." value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              {errors.description && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.description}</div>}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Reporting...</> : <><i className="fa-solid fa-triangle-exclamation" /> Report Emergency</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EmergencyScreen() {
  const [cases, setCases] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [filter, setFilter] = useState('');

  const fetchCases = async () => {
    setLoading(true);
    try {
      const params = filter ? `?is_resolved=${filter === 'resolved'}` : '';
      const { data } = await api.get(`/emergency${params}`);
      setCases(data.data);
    } catch { toast.error('Failed to load emergency cases.'); }
    setLoading(false);
  };

  useEffect(() => {
    fetchCases();
    api.get('/patients').then(({ data }) => setPatients(data.data)).catch(() => {});

    // Live emergency broadcasts
    const socket = getSocket();
    if (socket) {
      socket.on('emergency_broadcast', (data) => {
        toast.custom(() => (
          <div style={{ background: 'var(--accent)', color: 'white', padding: '12px 16px', borderRadius: 10, display: 'flex', gap: 10, alignItems: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '1.25rem' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>Emergency Alert!</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>{data.description}</div>
            </div>
          </div>
        ), { duration: 8000 });
        fetchCases();
      });
    }
    return () => { socket?.off('emergency_broadcast'); };
  }, [filter]);

  const handleReport = async (payload) => {
    try {
      const { data } = await api.post('/emergency', payload);
      getSocket()?.emit('emergency_alert', { ...payload, id: data.id });
      await fetchCases();
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed.', errors: err.response?.data?.errors };
    }
  };

  const handleResolve = async (id) => {
    try {
      await api.put(`/emergency/${id}/resolve`);
      toast.success('Case resolved.');
      fetchCases();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to resolve.'); }
  };

  const sevConfig = { critical: { color: '#E53E3E', bg: '#FFF5F5', icon: 'fa-solid fa-skull-crossbones' }, high: { color: 'var(--accent)', bg: 'var(--accent-light)', icon: 'fa-solid fa-triangle-exclamation' }, medium: { color: 'var(--warning)', bg: 'var(--warning-light)', icon: 'fa-solid fa-circle-exclamation' } };

  return (
    <Layout title="Emergency" subtitle="Track and manage critical patient cases">
      <div className="toolbar">
        <div className="toolbar-left">
          <div style={{ display: 'flex', gap: 6 }}>
            {['', 'active', 'resolved'].map((f) => (
              <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(f)}>
                {f === '' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar-right">
          <button id="report-emergency-btn" className="btn btn-danger" onClick={() => setShowReport(true)}>
            <i className="fa-solid fa-triangle-exclamation" /> Report Emergency
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-center" style={{ padding: 64 }}><div className="spinner spinner-lg" /></div>
      ) : cases.length === 0 ? (
        <div className="empty-state card">
          <i className="fa-solid fa-shield-heart" style={{ color: 'var(--secondary)' }} />
          <h3>No Emergency Cases</h3>
          <p>No active emergencies. Stay vigilant.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {cases.map((c) => {
            const cfg = sevConfig[c.severity] || sevConfig.high;
            return (
              <div key={c.id} className="emergency-card" style={{ borderLeftColor: cfg.color, background: c.is_resolved ? 'var(--card)' : cfg.bg, opacity: c.is_resolved ? 0.7 : 1 }}>
                <div className="flex-between">
                  <div className="flex-gap">
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: `${cfg.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className={cfg.icon} style={{ color: cfg.color, fontSize: '1.1rem' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{c.patient_name || 'Unknown Patient'}</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{c.severity}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>· {timeAgo(c.created_at)}</span>
                        {c.is_resolved && <span className="badge badge-green"><i className="fa-solid fa-check-circle" />Resolved</span>}
                      </div>
                    </div>
                  </div>
                  {!c.is_resolved && (
                    <button className="btn btn-secondary btn-sm" onClick={() => handleResolve(c.id)}>
                      <i className="fa-solid fa-check" /> Resolve
                    </button>
                  )}
                </div>
                <p style={{ marginTop: 10, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{c.description}</p>
                {c.reported_by_name && <div style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}><i className="fa-solid fa-user" style={{ marginRight: 4 }} />Reported by {c.reported_by_name}</div>}
              </div>
            );
          })}
        </div>
      )}

      {showReport && <ReportModal patients={patients} onClose={() => setShowReport(false)} onReport={handleReport} />}
    </Layout>
  );
}

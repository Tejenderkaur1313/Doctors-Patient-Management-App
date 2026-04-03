import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import useAppointmentStore from '../../store/appointmentStore';
import api from '../../services/api';
import { formatDate, formatTime, statusColor } from '../../utils/formatters';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'emergency'];
const TIMES = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00'];

function BookModal({ onClose, onBook }) {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const { user } = useAuthStore();
  const [form, setForm] = useState({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', reason: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/doctors?is_available=true').then(({ data }) => setDoctors(data.data));
    if (user.role !== 'patient') {
      api.get('/patients').then(({ data }) => setPatients(data.data));
    }
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const validate = () => {
    const e = {};
    if (!form.patient_id && user.role !== 'patient') e.patient_id = 'Patient is required.';
    if (!form.doctor_id) e.doctor_id = 'Doctor is required.';
    if (!form.appointment_date) e.appointment_date = 'Date is required.';
    else if (form.appointment_date < today) e.appointment_date = 'Date cannot be in the past.';
    if (!form.appointment_time) e.appointment_time = 'Time is required.';
    if (!form.reason || form.reason.trim().length < 3) e.reason = 'Reason must be at least 3 characters.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const payload = { ...form };
    if (user.role === 'patient') {
      // find patient id from user
      try { const { data } = await api.get('/patients?limit=1'); payload.patient_id = data.data[0]?.id; } catch {}
    }
    const res = await onBook(payload);
    setLoading(false);
    if (res.success) { toast.success(res.message); onClose(); }
    else { toast.error(res.message); if (res.errors) setErrors(res.errors); }
  };

  const f = (field) => (e) => setForm((v) => ({ ...v, [field]: e.target.value }));

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title"><i className="fa-solid fa-calendar-plus" style={{ marginRight: 8, color: 'var(--primary)' }} />Book Appointment</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {user.role !== 'patient' && (
              <div className="form-group">
                <label className="form-label form-required">Patient</label>
                <select className={`form-control${errors.patient_id ? ' error' : ''}`} value={form.patient_id} onChange={f('patient_id')}>
                  <option value="">Select patient...</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                {errors.patient_id && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.patient_id}</div>}
              </div>
            )}
            <div className="form-group">
              <label className="form-label form-required">Doctor</label>
              <select className={`form-control${errors.doctor_id ? ' error' : ''}`} value={form.doctor_id} onChange={f('doctor_id')}>
                <option value="">Select doctor...</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.name} — {d.specialization}</option>)}
              </select>
              {errors.doctor_id && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.doctor_id}</div>}
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label form-required">Date</label>
                <input type="date" className={`form-control${errors.appointment_date ? ' error' : ''}`} value={form.appointment_date} min={today} onChange={f('appointment_date')} />
                {errors.appointment_date && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.appointment_date}</div>}
              </div>
              <div className="form-group">
                <label className="form-label form-required">Time</label>
                <select className={`form-control${errors.appointment_time ? ' error' : ''}`} value={form.appointment_time} onChange={f('appointment_time')}>
                  <option value="">Select time...</option>
                  {TIMES.map((t) => <option key={t}>{t}</option>)}
                </select>
                {errors.appointment_time && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.appointment_time}</div>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label form-required">Reason for Visit</label>
              <textarea className={`form-control${errors.reason ? ' error' : ''}`} rows={2} placeholder="Describe your concern..." value={form.reason} onChange={f('reason')} />
              {errors.reason && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.reason}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Additional Notes</label>
              <textarea className="form-control" rows={2} placeholder="Anything else the doctor should know..." value={form.notes} onChange={f('notes')} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Booking...</> : <><i className="fa-solid fa-calendar-check" /> Book Appointment</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AppointmentsScreen() {
  const { user } = useAuthStore();
  const { appointments, loading, filters, setFilters, fetchAppointments, createAppointment, updateStatus, cancelAppointment } = useAppointmentStore();
  const [showBook, setShowBook] = useState(false);

  useEffect(() => { fetchAppointments(); }, []);

  const handleStatus = async (id, status) => {
    const res = await updateStatus(id, status);
    if (res.success) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <Layout title="Appointments" subtitle="Manage and track all appointment bookings">
      <div className="toolbar">
        <div className="toolbar-left">
          <select className="form-control" style={{ width: 150 }} value={filters.status} onChange={(e) => { setFilters({ status: e.target.value }); fetchAppointments(); }}>
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <div className="input-group" style={{ width: 160 }}>
            <i className="fa-solid fa-calendar input-icon" style={{ top: '50%', transform: 'translateY(-50%)' }} />
            <input type="date" className="form-control" style={{ paddingLeft: 36 }} value={filters.date_from} onChange={(e) => { setFilters({ date_from: e.target.value }); fetchAppointments(); }} placeholder="From date" />
          </div>
          <button className="btn btn-ghost btn-sm" onClick={fetchAppointments}><i className="fa-solid fa-arrows-rotate" /></button>
        </div>
        <div className="toolbar-right">
          <button id="book-appointment-btn" className="btn btn-primary" onClick={() => setShowBook(true)}>
            <i className="fa-solid fa-calendar-plus" /> Book Appointment
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-center" style={{ padding: 64 }}><div className="spinner spinner-lg" /></div>
      ) : appointments.length === 0 ? (
        <div className="empty-state card">
          <i className="fa-solid fa-calendar-xmark" />
          <h3>No Appointments</h3>
          <p>No appointments match your filters.</p>
          <button className="btn btn-primary" onClick={() => setShowBook(true)}><i className="fa-solid fa-calendar-plus" /> Book First Appointment</button>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr><th>Patient</th><th>Doctor</th><th>Date & Time</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 500 }}>{a.patient_name || '—'}</td>
                  <td>
                    <div>{a.doctor_name || '—'}</div>
                    {a.doctor_specialization && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.doctor_specialization}</div>}
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{formatDate(a.appointment_date)}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatTime(a.appointment_time)}</div>
                  </td>
                  <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.reason}</td>
                  <td><span className={statusColor(a.status)}>{a.status}</span></td>
                  <td>
                    <div className="flex-gap" style={{ gap: 6 }}>
                      {user.role === 'doctor' && a.status === 'pending' && (
                        <button className="btn btn-secondary btn-sm btn-icon" title="Confirm" onClick={() => handleStatus(a.id, 'confirmed')}><i className="fa-solid fa-check" /></button>
                      )}
                      {user.role === 'doctor' && a.status === 'confirmed' && (
                        <button className="btn btn-outline btn-sm btn-icon" title="Complete" onClick={() => handleStatus(a.id, 'completed')}><i className="fa-solid fa-flag-checkered" /></button>
                      )}
                      {['pending', 'confirmed'].includes(a.status) && (
                        <button className="btn btn-danger btn-sm btn-icon" title="Cancel" onClick={() => cancelAppointment(a.id).then((r) => r.success ? toast.success('Cancelled.') : toast.error(r.message))}>
                          <i className="fa-solid fa-xmark" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showBook && <BookModal onClose={() => setShowBook(false)} onBook={createAppointment} />}
    </Layout>
  );
}

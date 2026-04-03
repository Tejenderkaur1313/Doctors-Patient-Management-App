import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import usePatientStore from '../../store/patientStore';
import { formatDate, getInitials } from '../../utils/formatters';
import toast from 'react-hot-toast';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];
const CATEGORIES = ['general', 'prescription', 'report', 'scan', 'other'];

function PatientModal({ patient, onClose, onSave }) {
  const [form, setForm] = useState({
    dob: patient?.dob || '', blood_group: patient?.blood_group || '',
    gender: patient?.gender || '', address: patient?.address || '',
    emergency_contact: patient?.emergency_contact || '',
    medical_history: patient?.medical_history || '',
    allergies: patient?.allergies || '', current_medications: patient?.current_medications || '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (form.dob && isNaN(Date.parse(form.dob))) e.dob = 'Invalid date.';
    if (form.blood_group && !BLOOD_GROUPS.includes(form.blood_group)) e.blood_group = 'Invalid blood group.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const res = await onSave(patient.id, form);
    setLoading(false);
    if (res.success) { toast.success(res.message); onClose(); }
    else { toast.error(res.message); if (res.errors) setErrors(res.errors); }
  };

  const f = (field) => (e) => setForm((v) => ({ ...v, [field]: e.target.value }));

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title"><i className="fa-solid fa-user-pen" style={{ marginRight: 8, color: 'var(--primary)' }} />Edit Patient</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className={`form-control${errors.dob ? ' error' : ''}`} value={form.dob} onChange={f('dob')} max={new Date().toISOString().split('T')[0]} />
                {errors.dob && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.dob}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-control" value={form.gender} onChange={f('gender')}>
                  <option value="">Select</option>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Blood Group</label>
                <select className={`form-control${errors.blood_group ? ' error' : ''}`} value={form.blood_group} onChange={f('blood_group')}>
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map((b) => <option key={b}>{b}</option>)}
                </select>
                {errors.blood_group && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.blood_group}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact</label>
                <input type="tel" className="form-control" placeholder="Phone number" value={form.emergency_contact} onChange={f('emergency_contact')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input type="text" className="form-control" placeholder="Street, City" value={form.address} onChange={f('address')} />
            </div>
            <div className="form-group">
              <label className="form-label">Medical History</label>
              <textarea className="form-control" rows={3} placeholder="Previous conditions, surgeries..." value={form.medical_history} onChange={f('medical_history')} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-control" rows={2} placeholder="Known allergies..." value={form.allergies} onChange={f('allergies')} />
              </div>
              <div className="form-group">
                <label className="form-label">Current Medications</label>
                <textarea className="form-control" rows={2} placeholder="Ongoing medications..." value={form.current_medications} onChange={f('current_medications')} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Saving...</> : <><i className="fa-solid fa-floppy-disk" /> Save Changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FileUploadModal({ patient, onClose }) {
  const { uploadFile } = usePatientStore();
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('general');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!file) e.file = 'Please select a file.';
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', category);
    fd.append('description', description);
    const res = await uploadFile(patient.id, fd);
    setLoading(false);
    if (res.success) { toast.success(res.message); onClose(); }
    else toast.error(res.message);
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-sm">
        <div className="modal-header">
          <span className="modal-title"><i className="fa-solid fa-file-arrow-up" style={{ marginRight: 8, color: 'var(--primary)' }} />Upload Medical File</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label form-required">File</label>
              <input type="file" className={`form-control${errors.file ? ' error' : ''}`} accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => { setFile(e.target.files[0]); setErrors({}); }} />
              <div className="form-hint">PDF, JPEG, PNG — max 10 MB</div>
              {errors.file && <div className="form-error"><i className="fa-solid fa-circle-exclamation" />{errors.file}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={2} placeholder="Optional note..." value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Uploading...</> : <><i className="fa-solid fa-upload" /> Upload</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PatientsScreen() {
  const { patients, loading, filters, setFilters, fetchPatients, updatePatient, deletePatient } = usePatientStore();
  const [editPatient, setEditPatient] = useState(null);
  const [uploadPatient, setUploadPatient] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => { fetchPatients(); }, []);

  const handleDelete = async () => {
    const res = await deletePatient(deleteConfirm.id);
    if (res.success) { toast.success('Patient deleted.'); setDeleteConfirm(null); }
    else toast.error(res.message);
  };

  return (
    <Layout title="Patients" subtitle="Manage patient records and medical files">
      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-bar" style={{ flex: 1, maxWidth: 340 }}>
            <i className="fa-solid fa-magnifying-glass" />
            <input className="search-input" placeholder="Search patients by name, email, phone..."
              value={filters.search} onChange={(e) => { setFilters({ search: e.target.value }); fetchPatients(); }} />
          </div>
          <select className="form-control" style={{ width: 130 }} value={filters.blood_group}
            onChange={(e) => { setFilters({ blood_group: e.target.value }); fetchPatients(); }}>
            <option value="">Blood Group</option>
            {BLOOD_GROUPS.map((b) => <option key={b}>{b}</option>)}
          </select>
          <select className="form-control" style={{ width: 120 }} value={filters.gender}
            onChange={(e) => { setFilters({ gender: e.target.value }); fetchPatients(); }}>
            <option value="">Gender</option>
            {GENDERS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div className="toolbar-right">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{patients.length} patient{patients.length !== 1 ? 's' : ''}</span>
          <button className="btn btn-ghost btn-icon" onClick={fetchPatients} title="Refresh"><i className="fa-solid fa-arrows-rotate" /></button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex-center" style={{ padding: 64 }}><div className="spinner spinner-lg" /></div>
      ) : patients.length === 0 ? (
        <div className="empty-state card">
          <i className="fa-solid fa-users" />
          <h3>No Patients Found</h3>
          <p>No patients match your current filters.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th><th>Gender</th><th>Blood Group</th>
                <th>Phone</th><th>Registered</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex-gap">
                      <div className="user-avatar" style={{ width: 34, height: 34, fontSize: '0.8rem' }}>{getInitials(p.name)}</div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.gender || <span className="text-muted">—</span>}</td>
                  <td>{p.blood_group ? <span className="badge badge-red">{p.blood_group}</span> : <span className="text-muted">—</span>}</td>
                  <td>{p.phone || <span className="text-muted">—</span>}</td>
                  <td style={{ fontSize: '0.8rem' }}>{formatDate(p.registered_at || p.created_at)}</td>
                  <td>
                    <div className="flex-gap" style={{ gap: 6 }}>
                      <button className="btn btn-outline btn-sm btn-icon" title="Edit" onClick={() => setEditPatient(p)}><i className="fa-solid fa-pen" /></button>
                      <button className="btn btn-ghost btn-sm btn-icon" title="Upload File" onClick={() => setUploadPatient(p)}><i className="fa-solid fa-file-arrow-up" /></button>
                      <button className="btn btn-danger btn-sm btn-icon" title="Delete" onClick={() => setDeleteConfirm(p)}><i className="fa-solid fa-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {editPatient && <PatientModal patient={editPatient} onClose={() => setEditPatient(null)} onSave={updatePatient} />}
      {uploadPatient && <FileUploadModal patient={uploadPatient} onClose={() => setUploadPatient(null)} />}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-header">
              <span className="modal-title text-danger"><i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 8 }} />Confirm Delete</span>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteConfirm(null)}><i className="fa-solid fa-xmark" /></button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}><i className="fa-solid fa-trash" /> Delete</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

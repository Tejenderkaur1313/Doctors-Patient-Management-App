import { useState } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { formatDate, formatTime } from '../../utils/formatters';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';

export default function ReportsScreen() {
  const [tab, setTab] = useState('appointments');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ date_from: '', date_to: '', status: '' });
  const [total, setTotal] = useState(0);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)));
      const endpoint = tab === 'appointments' ? `/reports/appointments?${params}` : '/reports/patients';
      const { data: res } = await api.get(endpoint);
      setData(res.data); setTotal(res.total);
    } catch { toast.error('Failed to generate report.'); }
    setLoading(false);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('MediSync Report', 14, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);
    doc.text(`Type: ${tab === 'appointments' ? 'Appointment Report' : 'Patient Activity Report'} | Records: ${total}`, 14, 37);

    const cols = tab === 'appointments'
      ? ['Date', 'Time', 'Patient', 'Doctor', 'Specialization', 'Reason', 'Status']
      : ['Patient', 'Email', 'Phone', 'Appointments', 'Files', 'Emergencies'];
    const rows = tab === 'appointments'
      ? data.map((d) => [d.appointment_date, d.appointment_time, d.patient_name, d.doctor_name, d.specialization, d.reason, d.status])
      : data.map((d) => [d.name, d.email, d.phone || '—', d.total_appointments, d.total_files, d.total_emergencies]);

    autoTable(doc, { head: [cols], body: rows, startY: 44, styles: { fontSize: 9 }, headStyles: { fillColor: [74, 144, 226] } });
    doc.save(`medisync_${tab}_report_${new Date().toISOString().slice(0,10)}.pdf`);
    toast.success('PDF exported!');
  };

  const exportCSV = () => {
    const cols = tab === 'appointments'
      ? ['Date', 'Time', 'Patient', 'Doctor', 'Specialization', 'Reason', 'Status']
      : ['Patient', 'Email', 'Phone', 'Total Appointments', 'Total Files', 'Total Emergencies'];
    const rows = tab === 'appointments'
      ? data.map((d) => [d.appointment_date, d.appointment_time, d.patient_name, d.doctor_name, d.specialization, d.reason, d.status])
      : data.map((d) => [d.name, d.email, d.phone || '', d.total_appointments, d.total_files, d.total_emergencies]);

    const csv = [cols, ...rows].map((r) => r.map((v) => `"${v ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `medisync_${tab}_report_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    toast.success('CSV exported!');
  };

  return (
    <Layout title="Reports" subtitle="Generate and export healthcare reports">
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '2px solid var(--border)', paddingBottom: 0 }}>
        {[{ key: 'appointments', label: 'Appointments', icon: 'fa-calendar' }, { key: 'patients', label: 'Patient Activity', icon: 'fa-users' }].map((t) => (
          <button key={t.key}
            className={`btn btn-ghost btn-sm`}
            style={{ borderRadius: '8px 8px 0 0', borderBottom: tab === t.key ? '2px solid var(--primary)' : '2px solid transparent', color: tab === t.key ? 'var(--primary)' : 'var(--text-muted)', fontWeight: tab === t.key ? 700 : 500, marginBottom: -2 }}
            onClick={() => { setTab(t.key); setData([]); }}>
            <i className={`fa-solid ${t.icon}`} /> {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="flex-gap" style={{ flexWrap: 'wrap' }}>
            {tab === 'appointments' && (
              <>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">From Date</label>
                  <input type="date" className="form-control" value={filters.date_from} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">To Date</label>
                  <input type="date" className="form-control" value={filters.date_to} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Status</label>
                  <select className="form-control" style={{ width: 140 }} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
                    <option value="">All</option>
                    {['pending','confirmed','completed','cancelled','emergency'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </>
            )}
          </div>
          <div className="flex-gap">
            <button id="generate-report-btn" className="btn btn-primary" onClick={fetchReport} disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Generating...</> : <><i className="fa-solid fa-chart-bar" /> Generate Report</>}
            </button>
            {data.length > 0 && (
              <>
                <button className="btn btn-outline btn-sm" onClick={exportPDF}><i className="fa-solid fa-file-pdf" /> PDF</button>
                <button className="btn btn-outline btn-sm" onClick={exportCSV}><i className="fa-solid fa-file-csv" /> CSV</button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Summary */}
      {data.length > 0 && (
        <div style={{ marginBottom: 12, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
          Showing <strong>{total}</strong> records
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex-center" style={{ padding: 64 }}><div className="spinner spinner-lg" /></div>
      ) : data.length === 0 && !loading ? (
        <div className="empty-state card">
          <i className="fa-solid fa-chart-bar" />
          <h3>No Data Yet</h3>
          <p>Set your filters and click Generate Report.</p>
        </div>
      ) : tab === 'appointments' ? (
        <div className="table-wrapper">
          <table className="table">
            <thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td>{formatDate(d.appointment_date)}</td>
                  <td>{formatTime(d.appointment_time)}</td>
                  <td>{d.patient_name}</td>
                  <td><div>{d.doctor_name}</div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.specialization}</div></td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.reason}</td>
                  <td><span className={`badge badge-${d.status === 'completed' ? 'green' : d.status === 'cancelled' ? 'gray' : d.status === 'emergency' ? 'red' : 'blue'}`}>{d.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead><tr><th>Patient</th><th>Email</th><th>Phone</th><th>Appointments</th><th>Files</th><th>Emergencies</th></tr></thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{d.name}</td>
                  <td style={{ fontSize: '0.8rem' }}>{d.email}</td>
                  <td>{d.phone || '—'}</td>
                  <td><span className="badge badge-blue">{d.total_appointments}</span></td>
                  <td><span className="badge badge-green">{d.total_files}</span></td>
                  <td><span className={`badge ${d.total_emergencies > 0 ? 'badge-red' : 'badge-gray'}`}>{d.total_emergencies}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}

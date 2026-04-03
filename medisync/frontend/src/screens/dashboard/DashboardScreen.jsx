import { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';
import useAuthStore from '../../store/authStore';

const COLORS = ['#FF6B6B', '#F5A623', '#50C878'];
const CHART_COLORS = { primary: '#4A90E2', secondary: '#50C878', accent: '#FF6B6B', warning: '#F5A623' };

function KPICard({ icon, label, value, color, sub, iconBg }) {
  return (
    <div className="kpi-card" style={{ '--kpi-color': color }}>
      <div className="kpi-icon" style={{ background: iconBg || `${color}18` }}>
        <i className={icon} style={{ color }} />
      </div>
      <div>
        <div className="kpi-value" style={{ color }}>{value ?? '—'}</div>
        <div className="kpi-label">{label}</div>
        {sub && <div className="kpi-change text-muted">{sub}</div>}
      </div>
    </div>
  );
}

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => {
      setStats(data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout title="Dashboard">
      <div className="loading-overlay" style={{ position: 'relative', height: '60vh' }}>
        <div className="spinner spinner-lg" />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading dashboard...</span>
      </div>
    </Layout>
  );

  const kpi = stats?.kpi || {};
  const charts = stats?.charts || {};

  return (
    <Layout
      title="Dashboard"
      subtitle={`Today, ${formatDate(new Date())} — ${user?.role === 'doctor' ? 'Doctor View' : 'Patient View'}`}
    >
      {/* KPI Cards */}
      <div className="kpi-grid">
        <KPICard icon="fa-solid fa-users" label="Total Patients" value={kpi.totalPatients} color={CHART_COLORS.primary} sub="Registered patients" />
        <KPICard icon="fa-solid fa-calendar-check" label="Today's Appointments" value={kpi.todayAppointments} color={CHART_COLORS.secondary} sub="Scheduled today" />
        <KPICard icon="fa-solid fa-triangle-exclamation" label="Active Emergencies" value={kpi.activeEmergencies} color={CHART_COLORS.accent} sub="Unresolved cases" />
        <KPICard icon="fa-solid fa-user-doctor" label="Available Doctors" value={`${kpi.availableDoctors ?? 0}/${kpi.totalDoctors ?? 0}`} color={CHART_COLORS.warning} sub="On duty now" />
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* 1. Appointment Trend */}
        <div className="chart-card">
          <div className="chart-title">Appointments Trend</div>
          <div className="chart-sub">Last 7 days</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={charts.appointmentTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickFormatter={(d) => d?.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Line type="monotone" dataKey="count" stroke={CHART_COLORS.primary} strokeWidth={2.5} dot={{ r: 4, fill: CHART_COLORS.primary }} name="Appointments" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* 2. Patient Growth */}
        <div className="chart-card">
          <div className="chart-title">Patient Growth</div>
          <div className="chart-sub">Last 6 months</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={charts.patientGrowth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Bar dataKey="count" fill={CHART_COLORS.secondary} radius={[4, 4, 0, 0]} name="New Patients" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 3. Emergency by Severity */}
        <div className="chart-card">
          <div className="chart-title">Emergency Cases</div>
          <div className="chart-sub">Breakdown by severity</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={charts.emergencyBySeverity || []} dataKey="count" nameKey="severity" cx="50%" cy="50%" outerRadius={70} label={({ severity, count }) => count > 0 ? `${severity}: ${count}` : ''} labelLine={false}>
                {(charts.emergencyBySeverity || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 4. Doctor Workload */}
        <div className="chart-card">
          <div className="chart-title">Doctor Workload</div>
          <div className="chart-sub">Appointments per doctor</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={(charts.doctorWorkload || []).slice(0, 6)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} allowDecimals={false} />
              <YAxis type="category" dataKey="doctor_name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={80} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="completed" fill={CHART_COLORS.secondary} stackId="a" name="Completed" radius={[0, 0, 0, 0]} />
              <Bar dataKey="pending" fill={CHART_COLORS.primary} stackId="a" name="Pending" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
}

import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';

import LoginScreen from './screens/auth/LoginScreen';
import SignupScreen from './screens/auth/SignupScreen';
import DashboardScreen from './screens/dashboard/DashboardScreen';
import PatientsScreen from './screens/patients/PatientsScreen';
import DoctorsScreen from './screens/doctors/DoctorsScreen';
import AppointmentsScreen from './screens/appointments/AppointmentsScreen';
import MessagingScreen from './screens/messaging/MessagingScreen';
import EmergencyScreen from './screens/emergency/EmergencyScreen';
import ReportsScreen from './screens/reports/ReportsScreen';

function ProtectedRoute() {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

function GuestRoute() {
  const { isAuthenticated } = useAuthStore();
  return !isAuthenticated ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { borderRadius: '10px', fontFamily: 'Inter, sans-serif', fontSize: '0.875rem', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' },
          success: { iconTheme: { primary: '#50C878', secondary: '#fff' } },
          error: { iconTheme: { primary: '#FF6B6B', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/register" element={<SignupScreen />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardScreen />} />
          <Route path="/patients" element={<PatientsScreen />} />
          <Route path="/doctors" element={<DoctorsScreen />} />
          <Route path="/appointments" element={<AppointmentsScreen />} />
          <Route path="/messaging" element={<MessagingScreen />} />
          <Route path="/emergency" element={<EmergencyScreen />} />
          <Route path="/reports" element={<ReportsScreen />} />
        </Route>

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

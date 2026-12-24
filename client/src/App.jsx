import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ui/ToastContainer';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/RouteGuards';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import SettingsPage from './pages/user/SettingsPage';
import PlaceholderPage from './pages/PlaceholderPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" phase="Phase 3" />} />
                <Route path="/monitors" element={<PlaceholderPage title="Monitors" phase="Phase 2" />} />
                <Route path="/logs" element={<PlaceholderPage title="Check Logs" phase="Phase 3" />} />
                <Route path="/tester" element={<PlaceholderPage title="API Tester" phase="Phase 4" />} />
                <Route path="/incidents" element={<PlaceholderPage title="Incidents" phase="Phase 3" />} />
                <Route path="/alerts" element={<PlaceholderPage title="Alerts" phase="Phase 7" />} />
                <Route path="/status-page" element={<PlaceholderPage title="Status Page" phase="Phase 7" />} />
                <Route path="/settings" element={<SettingsPage />} />

                <Route element={<AdminRoute />}>
                  <Route path="/admin" element={<PlaceholderPage title="Admin Overview" phase="Phase 5" />} />
                  <Route path="/admin/users" element={<PlaceholderPage title="Admin Users" phase="Phase 5" />} />
                  <Route path="/admin/monitors" element={<PlaceholderPage title="All Monitors" phase="Phase 5" />} />
                  <Route path="/admin/logs" element={<PlaceholderPage title="System Logs" phase="Phase 5" />} />
                  <Route path="/admin/audit" element={<PlaceholderPage title="Audit Log" phase="Phase 5" />} />
                  <Route path="/admin/settings" element={<PlaceholderPage title="System Settings" phase="Phase 5" />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import MyEventsPage from './pages/event/MyEventsPage';
import CreateEventWizardPage from './pages/event/CreateEventWizardPage';
import ManageEventPage from './pages/event/ManageEventPage';
import HomePage from './pages/public/HomePage';
import PublicEventPage from './pages/public/PublicEventPage';
import RegistrationConfirmationPage from './pages/public/RegistrationConfirmationPage';
import EventUnavailablePage from './pages/public/EventUnavailablePage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <Routes>
      {/* Public application landing page & visitor routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/event/:slug" element={<PublicEventPage />} />
      <Route
        path="/registration/:registrationId"
        element={<RegistrationConfirmationPage />}
      />

      {/* Public auth routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin routes */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminDashboardPage />} />

      {/* Protected organization routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="events" element={<MyEventsPage />} />
          <Route path="events/new" element={<CreateEventWizardPage />} />
          <Route path="events/:id" element={<ManageEventPage />} />
        </Route>
      </Route>

      {/* 404 fallback */}
      <Route
        path="*"
        element={
          <EventUnavailablePage
            title="Page Not Found"
            message="The page you are looking for does not exist."
          />
        }
      />
    </Routes>
  );
}

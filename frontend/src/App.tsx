import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import React from 'react';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import History from './pages/History';
import CreateRequest from './pages/CreateRequest';
import Tasks from './pages/Tasks';
import JobDetail from './pages/JobDetail';
import JobCompletion from './pages/JobCompletion';
import AdminLogin from './pages/admin/AdminLogin';
import AdminRequests from './pages/admin/AdminRequests';
import AdminEditRequest from './pages/admin/AdminEditRequest';
import TeamAssignment from './pages/admin/TeamAssignment';
import OnHoldManagement from './pages/admin/OnHoldManagement';
import AdminCompletedRequest from './pages/admin/AdminCompletedRequest';
import Technicians from './pages/admin/Technicians';
import Callback from './pages/Callback';
import { isAuthenticated, getUser } from './utils/auth';
import './styles/theme.css';

// Protected Route wrapper component
interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: ("ADMIN" | "TECH" | "USER")[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  if (!isAuthenticated()) {
    // If accessing an admin page, send to admin login, else user login
    const isAdminRoute = window.location.pathname.startsWith("/admin");
    return <Navigate to={isAdminRoute ? "/admin/login" : "/login"} replace />;
  }

  const user = getUser();
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Authenticated but wrong role, redirect to appropriate home
    if (user.role === "ADMIN") return <Navigate to="/admin/requests" replace />;
    if (user.role === "TECH") return <Navigate to="/tasks" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Route component for login pages (redirects if already logged in)
interface GuestRouteProps {
  children: React.ReactElement;
}

const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
  if (isAuthenticated()) {
    const user = getUser();
    if (user?.role === "ADMIN") return <Navigate to="/admin/requests" replace />;
    if (user?.role === "TECH") return <Navigate to="/tasks" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public & Guest Routes */}
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/admin/login" element={<GuestRoute><AdminLogin /></GuestRoute>} />
        <Route path="/auth/callback" element={<Callback />} />

        {/* Admin Routes */}
        <Route path="/admin/requests" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><AdminRequests /></ProtectedRoute>
        } />
        <Route path="/admin/technicians" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><Technicians /></ProtectedRoute>
        } />
        <Route path="/admin/request/edit/:id" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><AdminEditRequest /></ProtectedRoute>
        } />
        <Route path="/admin/request/complete/:id" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><AdminCompletedRequest /></ProtectedRoute>
        } />
        <Route path="/admin/assign-team/:id" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><TeamAssignment /></ProtectedRoute>
        } />
        <Route path="/admin/on-hold/:id" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}><OnHoldManagement /></ProtectedRoute>
        } />

        {/* User / Technician Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRoles={["USER"]}><UserDashboard /></ProtectedRoute>
        } />
        <Route path="/tasks" element={
          <ProtectedRoute allowedRoles={["TECH"]}><Tasks /></ProtectedRoute>
        } />
        <Route path="/history" element={
          <ProtectedRoute allowedRoles={["USER"]}><History /></ProtectedRoute>
        } />
        <Route path="/request/:id" element={
          <ProtectedRoute allowedRoles={["USER", "TECH"]}><JobDetail /></ProtectedRoute>
        } />
        <Route path="/request/:id/complete" element={
          <ProtectedRoute allowedRoles={["TECH"]}><JobCompletion /></ProtectedRoute>
        } />
        <Route path="/create-request" element={
          <ProtectedRoute allowedRoles={["USER"]}><CreateRequest /></ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

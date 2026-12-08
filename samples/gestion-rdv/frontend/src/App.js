import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage        from './pages/LoginPage';
import RegisterPage     from './pages/RegisterPage';
import ClientDashboard  from './pages/ClientDashboard';
import NouveauRDV       from './pages/NouveauRDV';
import EmployeDashboard from './pages/EmployeDashboard';
import AdminDashboard   from './pages/AdminDashboard';
import LandingPage      from './pages/LandingPage';
import './index.css';

function AppRoutes() {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={
        user
          ? <Navigate to={user.role === 'ADMIN' ? '/admin' : user.role === 'EMPLOYE' ? '/employe' : '/client'} replace />
          : <LoginPage />
      } />

      <Route path="/register" element={
        user ? <Navigate to="/client" replace /> : <RegisterPage />
      } />

      {/* CLIENT */}
      <Route path="/client" element={
        <PrivateRoute roles={['CLIENT']}><ClientDashboard /></PrivateRoute>
      } />
      <Route path="/client/nouveau-rdv" element={
        <PrivateRoute roles={['CLIENT']}><NouveauRDV /></PrivateRoute>
      } />

      {/* EMPLOYE */}
      <Route path="/employe" element={
        <PrivateRoute roles={['EMPLOYE']}>
          <EmployeDashboard defaultTab="planning" />
        </PrivateRoute>
      } />
      <Route path="/employe/disponibilites" element={
        <PrivateRoute roles={['EMPLOYE']}>
          <EmployeDashboard defaultTab="dispos" />
        </PrivateRoute>
      } />
      <Route path="/employe/notifications" element={
        <PrivateRoute roles={['EMPLOYE']}>
          <EmployeDashboard defaultTab="notifs" />
        </PrivateRoute>
      } />

      {/* ADMIN */}
      <Route path="/admin" element={
        <PrivateRoute roles={['ADMIN']}>
          <AdminDashboard key={location.pathname} />
        </PrivateRoute>
      } />
      <Route path="/admin/*" element={
        <PrivateRoute roles={['ADMIN']}>
          <AdminDashboard key={location.pathname} />
        </PrivateRoute>
      } />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
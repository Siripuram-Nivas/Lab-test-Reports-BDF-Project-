import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetails from './pages/PatientDetails';
import Tests from './pages/Tests';
import TestForm from './pages/TestForm';
import TestDetails from './pages/TestDetails';
import Reports from './pages/Reports';
import ReportDetails from './pages/ReportDetails';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const { ready } = useAuth();

  // While the auth session is being restored, show a neutral loading shell
  if (!ready) {
    return (
      <div className="flex h-screen bg-black items-center justify-center">
        <div className="loader-square" aria-hidden="true" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public auth routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected app layout */}
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="patients" element={<Patients />} />
          <Route path="patients/new" element={<Patients openNew />} />
          <Route path="patients/:id" element={<PatientDetails />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/new" element={<TestForm />} />
          <Route path="tests/:id" element={<TestDetails />} />
          <Route path="tests/:id/edit" element={<TestForm />} />
          <Route path="reports" element={<Reports />} />
          <Route path="reports/:id" element={<ReportDetails />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Root redirect: authenticated -> dashboard, otherwise -> login */}
        <Route
          path="/"
          element={
            <Navigate to={localStorage.getItem('lg5_token') ? '/dashboard' : '/login'} replace />
          }
        />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

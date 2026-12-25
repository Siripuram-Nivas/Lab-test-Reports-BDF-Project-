import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, loading, ready, user, isLabStaff, isAdmin, isPatient } = useAuth();
  const location = useLocation();

  // While session is being restored, show a neutral loading state
  if (!ready || loading) {
    return (
      <div className="fixed inset-0 bg-bg flex items-center justify-center">
        <div className="loader-square" aria-hidden="true" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role-based authorization
  if (allowedRoles && allowedRoles.length > 0) {
    const role = user?.role;
    const hasRole =
      (role === 'lab_staff' && allowedRoles.includes('lab_staff')) ||
      (role === 'admin' && allowedRoles.includes('admin')) ||
      (role === 'patient' && allowedRoles.includes('patient'));
    if (!hasRole) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
}

export { useAuth };

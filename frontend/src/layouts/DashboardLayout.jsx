import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { useAuth } from '../hooks/useAuth';

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  // Determine page title and breadcrumb from the current route
  const pageMeta = {
    '/dashboard': { title: 'Dashboard', breadcrumb: 'Overview' },
    '/patients': { title: 'Patients', breadcrumb: 'Patient management' },
    '/patients/:id': { title: 'Patient Details', breadcrumb: 'Patients / Details' },
    '/patients/new': { title: 'Add Patient', breadcrumb: 'Patients / New' },
    '/tests': { title: 'Tests', breadcrumb: 'Test management' },
    '/tests/new': { title: 'New Test Report', breadcrumb: 'Tests / New' },
    '/tests/:id': { title: 'Test Details', breadcrumb: 'Tests / Details' },
    '/reports': { title: 'Reports', breadcrumb: 'Report management' },
    '/reports/:id': { title: 'Report Details', breadcrumb: 'Reports / Details' },
    '/profile': { title: 'Staff Profile', breadcrumb: 'Profile' },
    '/settings': { title: 'Settings', breadcrumb: 'Settings' },
  };

  const matchKey = Object.keys(pageMeta).find((key) => {
    if (key.startsWith('/') && key.split('/').length === 2) {
      return location.pathname === key;
    }
    const [base] = key.split('/:');
    return location.pathname === base || location.pathname.startsWith(`${base}/`);
  });

  const meta = pageMeta[matchKey] || { title: location.pathname.replace(/^\//, ''), breadcrumb: '' };

  return (
    <div className="flex h-screen bg-bg">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title={meta.title} breadcrumb={meta.breadcrumb} user={user} onLogout={handleLogout} />
        <main className="flex-1 overflow-y-auto bg-bg p-6 md:p-8">
          <div className="pixel-grid min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

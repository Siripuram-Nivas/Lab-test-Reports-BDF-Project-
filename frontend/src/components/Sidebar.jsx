import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Users, FlaskConical, FileText, UserCircle, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { key: 'patients', label: 'Patients', icon: Users, to: '/patients' },
  { key: 'tests', label: 'Tests', icon: FlaskConical, to: '/tests' },
  { key: 'results', label: 'Results', icon: FileText, to: '/tests' },
  { key: 'reports', label: 'Reports', icon: FileText, to: '/reports' },
  { key: 'profile', label: 'Staff profile', icon: UserCircle, to: '/profile' },
  { key: 'settings', label: 'Settings', icon: Settings, to: '/settings' },
];

export default function Sidebar({ user: userProp, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user: authUser, logout } = useAuth();
  const user = userProp || authUser;
  const [isOpen, setIsOpen] = useState(false);

  const isActive = (to) => location.pathname === to || (to !== '/' && location.pathname.startsWith(to));

  const handleLogout = () => {
    setIsOpen(false);
    if (onLogout) {
      onLogout();
      return;
    }
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-black text-white border-r border-[#D8D8D1] flex flex-col transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } md:translate-x-0 md:static md:z-auto md:flex md:border-r`}
      aria-label="Main navigation"
    >
      <div className="flex-shrink-0 flex items-center gap-3 px-6 py-5 border-b border-[#D8D8D1]">
        <img
          src="/assets/lg5-logo.svg"
          alt="LG5 logo"
          className="w-8 h-8"
          width="32"
          height="32"
        />
        <span className="font-grotesk font-bold text-lg tracking-tighter text-black bg-lime px-2 py-0.5 uppercase">
          LG5
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1" aria-label="Main menu">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              to={item.to}
              onClick={() => setIsOpen(false)}
              className={`
                flex items-center gap-3 px-4 py-3 text-sm font-grotesk font-medium rounded-none transition-colors duration-200
                ${active ? 'bg-lime text-black' : 'text-[#D8D8D1] hover:bg-[#1F1F1E] hover:text-white'}
              `}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-[#D8D8D1]">
        <div className="mb-3 px-3 py-2 bg-[#1F1F1E] rounded-none border border-[#D8D8D1] text-sm font-grotesk font-semibold text-white">
          {user?.name || 'Staff Member'}
        </div>
        <div className="text-[11px] text-[#777770] font-sans mb-4 px-3 font-grotesk text-xs uppercase tracking-wider">
          {roleLabel(user?.role)}
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-grotesk font-medium text-[#D8D8D1] transition-colors hover:text-white hover:bg-[#1F1F1E] rounded-none border border-transparent"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </aside>

    {/* Mobile menu button */}
    <button
      className="md:hidden fixed left-4 top-4 z-60 flex items-center gap-2 px-3 py-2 bg-black text-white border border-[#D8D8D1] text-sm font-grotesk font-semibold rounded-none hover:bg-[#1F1F1E] transition-colors"
      onClick={() => setIsOpen((o) => !o)}
      aria-label="Toggle navigation"
      aria-expanded={isOpen}
    >
      {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      <span>Menu</span>
    </button>
    </>
  );
}

function roleLabel(role) {
  const labels = { lab_staff: 'Lab Staff', admin: 'Administrator', patient: 'Patient' };
  return labels[role] || (role || '');
}

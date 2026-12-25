import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Search, UserCircle, LogOut } from 'lucide-react';

export default function Topbar({ title, breadcrumb, user, onLogout }) {
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('lg5_token');
    localStorage.removeItem('lg5_user');
    window.dispatchEvent(new CustomEvent('auth:expired'));
    if (onLogout) onLogout();
  };

  return (
    <header className="sticky top-0 z-40 bg-black border-b border-[#D8D8D1]">
      <div className="flex items-center justify-between px-6 py-3 bg-black">
        <div className="flex items-center gap-4">
          <h1 className="font-grotesk font-bold text-lg text-white tracking-tighter uppercase">
            {title}
          </h1>
        </div>

        <div className="hidden md:flex items-center gap-6 ml-10">
          {breadcrumb && (
            <div className="flex items-center gap-1 text-[11px] text-[#777770] font-grotesk uppercase tracking-wider">
              <span className="text-black font-semibold">LG5</span>
              <span>/</span>
              <span>{breadcrumb}</span>
            </div>
          )}
          <div className="relative w-64 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]" />
            <input
              type="search"
              placeholder="Search…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field-input pl-10"
              aria-label="Search"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            className="relative p-2 text-[#D8D8D1] hover:text-lime transition-colors"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 border-l border-[#D8D8D1] pl-4">
            <div className="hidden md:block text-right">
              <p className="text-sm font-grotesk font-semibold text-white leading-tight">{user?.name || 'Staff'}</p>
              <p className="text-[11px] text-[#777770] font-grotesk uppercase tracking-wider">
                {user?.role ? roleLabel(user.role) : ''}
              </p>
            </div>
            <img
              src="/assets/lg5-logo.svg"
              alt="Profile"
              className="w-8 h-8 bg-lime text-black rounded-none border border-[#D8D8D1]"
              width="32"
              height="32"
            />
            <button
              onClick={handleLogout}
              className="ml-3 p-2 text-[#D8D8D1] hover:text-lime transition-colors"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function roleLabel(role) {
  const labels = { lab_staff: 'Lab Staff', admin: 'Administrator', patient: 'Patient' };
  return labels[role] || (role || '');
}

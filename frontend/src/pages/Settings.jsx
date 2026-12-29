import { Link, useNavigate } from 'react-router-dom';
import { FileText, Clock, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  return (
    <div className="space-y-5">
      <h1 className="font-grotesk font-bold text-2xl text-black">Settings</h1>
      <p className="text-[#777770] text-sm">Configure application preferences. The backend does not expose profile-update endpoints, so account details are read-only.</p>

      <div className="card max-w-2xl">
        <h2 className="font-grotesk font-bold text-lg text-black mb-4">Application</h2>
        <div className="space-y-4">
          <SettingRow label="Application name" value="LG5 Lab Test Reports Management System" icon={FileText} />
          <SettingRow label="Version" value="1.0.0" />
          <SettingRow label="Academic subject" value="Backend Development Fundamentals (BDF)" />
          <SettingRow label="Frontend stack" value="React + Vite + Tailwind CSS" />
          <SettingRow label="API communication" value="Axios (REST, JWT Bearer)" />
        </div>
      </div>

      <div className="card max-w-2xl">
        <h2 className="font-grotesk font-bold text-lg text-black mb-4">Data handling</h2>
        <div className="space-y-4">
          <p className="text-sm text-[#777770]">
            Patient and test records are fetched from and sent to the existing Node.js + Express + MongoDB backend. No data is stored locally except the JWT session token (kept in browser memory/localStorage for the session).
          </p>
          <p className="text-sm text-[#777770]">
            Published reports are read-only in the frontend and cannot be edited or deleted, matching the backend's Limit Rule.
          </p>
        </div>
      </div>

      <div className="card max-w-2xl">
        <h2 className="font-grotesk font-bold text-lg text-black mb-4">Shortcuts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <NavTile to="/dashboard" icon={Clock} label="Dashboard" />
          <NavTile to="/patients" label="Patients" />
          <NavTile to="/tests" label="Test reports" />
        </div>
      </div>

      <div className="card max-w-2xl">
        <h2 className="font-grotesk font-bold text-lg text-black mb-2">Session</h2>
        <p className="text-sm text-[#777770] mb-4">
          Sign out of your current account and return to the login screen.
        </p>
        <button type="button" onClick={handleLogout} className="btn-ghost flex items-center gap-2">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );
}

function SettingRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-[#D8D8D1] last:border-0">
      {Icon && <Icon className="w-4 h-4 text-[#777770] shrink-0" />}
      <p className="text-sm text-[#777770] font-grotesk w-48 shrink-0">{label}</p>
      <p className="text-sm text-black font-grotesk">{value}</p>
    </div>
  );
}

function NavTile({ to, label, icon: Icon }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 p-4 border border-[#D8D8D1] hover:bg-[#F5F5F0] transition-colors rounded-none">
      {Icon && <Icon className="w-5 h-5 text-[#777770]" />}
      <span className="text-xs font-grotesk font-semibold text-black uppercase tracking-wider">{label}</span>
    </Link>
  );
}

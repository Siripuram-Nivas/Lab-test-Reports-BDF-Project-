import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { UserCircle, Mail, Clock, ShieldAlert, LogOut, ArrowRight } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { errorMessage, formatDate, roleLabel } from '../utils/formatters';

export default function Profile() {
  const { user, token, isAuthenticated, isLabStaff, isAdmin, isPatient, logout } = useAuth();
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get('/auth/me');
        if (mounted) setMe(res.data.user);
      } catch (err) {
        if (mounted) setError(errorMessage(err, 'Failed to load profile.'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [isAuthenticated]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LoadingSpinner message="Loading profile…" />
      </div>
    );
  }

  const currentUser = me || user;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link to="/dashboard" className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black flex items-center gap-1">
          <ArrowRight className="w-3 h-3" /> Back to dashboard
        </Link>
        <h1 className="font-grotesk font-bold text-2xl text-black">Staff profile</h1>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
          <ShieldAlert className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {error}
        </div>
      )}

      <div className="card max-w-2xl">
        <div className="flex items-center gap-5 mb-6">
          <div className="w-16 h-16 bg-lime text-black flex items-center justify-center rounded-none font-grotesk font-bold text-xl">
            {(currentUser?.name || 'U').charAt(0)}
          </div>
          <div>
            <h2 className="font-grotesk font-bold text-xl text-black">{currentUser?.name || 'Staff Member'}</h2>
            <p className="text-sm text-[#777770]">{currentUser?.email || '—'}</p>
          </div>
        </div>

        <div className="space-y-4">
          <ProfileRow label="Full name" value={currentUser?.name || '—'} icon={UserCircle} />
          <ProfileRow label="Email address" value={currentUser?.email || '—'} icon={Mail} />
          <ProfileRow label="Role" value={roleLabel(currentUser?.role)} />
          <ProfileRow label="Account ID" value={currentUser?.id || '—'} />
          <ProfileRow label="Member since" value={formatDate(currentUser?.createdAt)} />
        </div>

        <div className="mt-8 p-4 border border-[#D8D8D1] bg-[#F5F5F0]">
          <h3 className="font-grotesk font-bold text-sm text-black mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Session &amp; security
          </h3>
          <div className="space-y-2 text-sm text-[#777770]">
            <p>JWT session is stored in the browser and sent as <code className="font-mono text-black">Authorization: Bearer &lt;token&gt;</code> on every API request.</p>
            <p>Passwords are never stored in the browser. They are hashed with bcrypt on the backend.</p>
            <p className="text-xs text-[#777770] mt-2">Token expires after <span className="font-mono text-black">1 day</span> (backend JWT_EXPIRES_IN).</p>
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <button onClick={handleLogout} className="btn-ghost flex-1">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </button>
        </div>
      </div>

      <div className="card max-w-2xl">
        <h3 className="font-grotesk font-bold text-lg text-black mb-4">Account capabilities</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CapabilityRow label="View dashboard" value={true} />
          <CapabilityRow label="Manage patients" value={isLabStaff || isAdmin} />
          <CapabilityRow label="Upload test results" value={isLabStaff} />
          <CapabilityRow label="Publish reports" value={isLabStaff} />
          <CapabilityRow label="Delete patients" value={isAdmin} />
          <CapabilityRow label="View own reports (published)" value={true} />
        </div>
        <p className="mt-4 text-xs text-[#777770] font-grotesk uppercase tracking-wider">
          Permissions are enforced by the backend. The frontend reflects your role ({roleLabel(currentUser?.role)}) for usability only.
        </p>
      </div>
    </div>
  );
}

function ProfileRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-[#D8D8D1] last:border-0">
      {Icon && <Icon className="w-4 h-4 text-[#777770] shrink-0" />}
      <p className="text-sm text-[#777770] font-grotesk uppercase tracking-wider w-32 shrink-0">{label}</p>
      <p className="text-sm text-black font-grotesk break-words">{value}</p>
    </div>
  );
}

function CapabilityRow({ label, value }) {
  return (
    <div className="flex items-center justify-between p-3 border border-[#D8D8D1] rounded-none">
      <p className="text-sm text-black font-grotesk">{label}</p>
      <span className={`text-[10px] font-grotesk font-bold uppercase tracking-wider px-2 py-0.5 rounded-none ${value ? 'bg-[#E7F7C4] text-[#3B5B0E]' : 'bg-[#F3F3EC] text-[#5B5B56]'}`}>
        {value ? 'Yes' : 'No'}
      </span>
    </div>
  );
}

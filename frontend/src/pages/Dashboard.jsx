import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Plus, Users, FlaskConical, FileText, Clock, ArrowRight, PieChart, LogOut } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatNumber, roleLabel } from '../utils/formatters';

const DRAFT = 'draft';
const PUBLISHED = 'published';

export default function Dashboard() {
  const { user, isLabStaff, isAdmin, isPatient, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalTests: 0,
    pendingReports: 0,
    publishedReports: 0,
  });
  const [recentTests, setRecentTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        // Fetch patients list (role-scoped by backend). Used to derive total patients.
        let patientsTotal = 0;
        try {
          const pr = await api.get('/patients', { params: { limit: 1 } });
          patientsTotal = pr.data && typeof pr.data.total === 'number' ? pr.data.total : (pr.data.data || []).length;
        } catch (err) {
          console.warn('Failed to load patients count:', err.clientMessage || err.message);
        }

        // Fetch tests list. Used to derive total, pending (draft), published counts.
        let testsTotal = 0;
        let pending = 0;
        let published = 0;
        const tests = [];
        try {
          const tr = await api.get('/tests', { params: { limit: 100 } });
          const data = tr.data && tr.data.data ? tr.data.data : [];
          testsTotal = tr.data && typeof tr.data.total === 'number' ? tr.data.total : data.length;
          pending = data.filter((t) => t.status === DRAFT).length;
          published = data.filter((t) => t.status === PUBLISHED).length;
          tests.push(...data.slice(0, 5));
        } catch (err) {
          console.warn('Failed to load tests count:', err.clientMessage || err.message);
        }

        if (mounted) {
          setStats({ totalPatients: patientsTotal, totalTests: testsTotal, pendingReports: pending, publishedReports: published });
          setRecentTests(tests);
          setError(null);
        }
      } catch (err) {
        if (mounted) setError(err.clientMessage || err.message || 'Failed to load dashboard data.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [isAuthenticated]);

  const chartData = useMemo(
    () => [
      { name: 'Draft', value: stats.pendingReports },
      { name: 'Published', value: stats.publishedReports },
    ],
    [stats.pendingReports, stats.publishedReports]
  );

  const canManageTests = isLabStaff;
  const canManagePatients = isLabStaff || isAdmin;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LoadingSpinner message="Loading dashboard…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-6 md:p-8">
      {/* Welcome */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-grotesk font-bold text-2xl text-black">Dashboard</h1>
          <p className="text-[#777770] text-sm mt-1">
            Welcome back, {user?.name || 'Staff'} ({roleLabel(user?.role)}). Here is your laboratory overview.
          </p>
        </div>
        <div className="flex gap-2">
          {canManageTests && (
            <Link to="/tests/new" className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> New test report
            </Link>
          )}
          {canManagePatients && (
            <Link to="/patients/new" className="btn-outline flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add patient
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="btn-outline flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
          <span className="text-[#ff4d4d] font-semibold">Unable to load some data:</span> {error}
        </div>
      )}

      {/* Statistics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total patients"
          value={formatNumber(stats.totalPatients)}
          sublabel="Registered patient records"
          icon={Users}
        />
        <StatCard
          label="Total tests"
          value={formatNumber(stats.totalTests)}
          sublabel="Lab test reports"
          icon={FlaskConical}
        />
        <StatCard
          label="Pending reports"
          value={formatNumber(stats.pendingReports)}
          sublabel="Draft reports awaiting publication"
          icon={Clock}
        />
        <StatCard
          label="Published reports"
          value={formatNumber(stats.publishedReports)}
          sublabel="Published and locked reports"
          icon={FileText}
        />
      </div>

      {/* Chart + recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-grotesk font-semibold text-lg text-black">Test reports by status</h3>
            <PieChart className="w-5 h-5 text-[#777770]" aria-hidden="true" />
          </div>
          <div className="h-64">
            <SimpleStatusChart data={chartData} />
          </div>
          <p className="mt-3 text-xs text-[#777770]">
            Draft reports can be edited by lab staff. Published reports are permanently locked.
          </p>
        </div>

        <div className="card">
          <h3 className="font-grotesk font-semibold text-lg text-black mb-4">Recent test reports</h3>
          {recentTests.length === 0 ? (
            <EmptyState title="No test reports yet" description="No test reports have been uploaded." />
          ) : (
            <div className="space-y-3">
              {recentTests.map((test) => (
                <div key={test._id} className="flex items-center justify-between gap-3 p-3 border border-[#D8D8D1] rounded hover:bg-[#F5F5F0] transition-colors cursor-pointer" onClick={() => navigate(`/tests/${test._id}`)}>
                  <div>
                    <p className="text-sm font-grotesk font-semibold text-black">{test.testName}</p>
                    <p className="text-[11px] text-[#777770] font-sans truncate max-w-xs">
                      Patient ref: {test.patientId?.patientId || test.patientId || '—'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-numeric font-mono font-bold text-black">{formatNumber(test.result)}</span>
                    <StatusBadge status={test.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <h3 className="font-grotesk font-semibold text-lg text-black mb-4">Quick actions</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {canManagePatients && (
            <ActionCard icon={Users} title="Manage patients" description="View, add, or edit patient records." to="/patients" />
          )}
          {canManageTests && (
            <ActionCard icon={FlaskConical} title="Upload test result" description="Create a new draft test report." to="/tests/new" />
          )}
          <ActionCard icon={FileText} title="View reports" description="Browse published and draft reports." to="/reports" />
          <ActionCard icon={Clock} title="Recent activity" description="Latest test reports and updates." to="/tests" />
        </div>
      </div>
    </div>
  );
}

function ActionCard({ icon: Icon, title, description, to }) {
  return (
    <Link to={to} className="flex flex-col gap-2 py-4 px-3 border border-[#D8D8D1] rounded-md hover:bg-[#F5F5F0] transition-colors rounded group">
      <div className="w-8 h-8 flex items-center justify-center bg-[#F5F5F0] rounded-md group-hover:bg-lime transition-colors">
        <Icon className="w-5 h-5 text-black group-hover:text-lime" />
      </div>
      <h4 className="font-grotesk font-semibold text-black text-sm">{title}</h4>
      <p className="text-[11px] text-[#777770] font-sans">{description}</p>
      <span className="mt-2 text-[10px] text-lime font-grotesk font-semibold uppercase tracking-wider flex items-center gap-1">
        Go <ArrowRight className="w-3 h-3" />
      </span>
    </Link>
  );
}

function SimpleStatusChart({ data }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-[#777770]">
        <EmptyState title="No data available" description="No test reports found." />
      </div>
    );
  }

  const width = 260;
  const height = 160;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 44;

  let startAngle = 0;
  const slices = data.map((d, i) => {
    const sliceAngle = (d.value / total) * 360 || 0;
    const endAngle = startAngle + sliceAngle;
    const radStart = (startAngle * Math.PI) / 180;
    const radEnd = (endAngle * Math.PI) / 180;
    const largeArc = sliceAngle > 180 ? 1 : 0;
    const x1 = cx + radius * Math.cos(radStart);
    const y1 = cy + radius * Math.sin(radStart);
    const x2 = cx + radius * Math.cos(radEnd);
    const y2 = cy + radius * Math.sin(radEnd);
    startAngle = endAngle;
    return { d, x1, y1, x2, y2, largeArc, color: d.name === 'Published' ? '#D9FF36' : '#777770' };
  });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Test reports by status">
      {slices.map((s, i) => (
        <path
          key={i}
          d={`M ${cx} ${cy} L ${s.x1} ${s.y1} A ${radius} ${radius} 0 ${s.largeArc} 1 ${s.x2} ${s.y2} Z`}
          fill={s.color}
        />
      ))}
      <circle cx={cx} cy={cy} r={20} fill="#EAEAE6" />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="#171717" fontFamily="'Space Mono', monospace" fontSize={14} fontWeight="bold">
        {total}
      </text>
      <text x={cx} y={cy + 18} textAnchor="middle" fill="#777770" fontFamily="Inter, sans-serif" fontSize={10}>
        reports
      </text>
    </svg>
  );
}
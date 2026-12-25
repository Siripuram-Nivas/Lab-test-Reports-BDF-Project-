import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Search, Plus, Trash2, Edit3, Play, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { errorMessage, formatDate, formatNumber } from '../utils/formatters';

export default function Tests() {
  const { isLabStaff } = useAuth();
  const navigate = useNavigate();

  const [tests, setTests] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [patientId, setPatientId] = useState('');
  const [page, setPage] = useState(1);

  // Publish/delete confirm
  const [publishTarget, setPublishTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [mutatingId, setMutatingId] = useState(null);

  useEffect(() => {
    loadTests();
  }, [search, status, patientId, page]);

  const loadTests = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (status) params.status = status;
      if (patientId) params.patientId = patientId;
      const res = await api.get('/tests', { params });
      setTests(res.data.data || []);
      setTotal(typeof res.data.total === 'number' ? res.data.total : (res.data.data || []).length);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load test reports.'));
      setTests([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!publishTarget) return;
    setMutatingId(publishTarget._id);
    try {
      await api.patch(`/tests/${publishTarget._id}/publish`);
      setPublishTarget(null);
      loadTests();
    } catch (err) {
      setError(errorMessage(err, 'Failed to publish report.'));
    } finally {
      setMutatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setMutatingId(deleteTarget._id);
    try {
      await api.delete(`/tests/${deleteTarget._id}`);
      setDeleteTarget(null);
      loadTests();
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete test report.'));
    } finally {
      setMutatingId(null);
    }
  };

  const canMutate = isLabStaff;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-grotesk font-bold text-2xl text-black">Test reports</h1>
          <p className="text-[#777770] text-sm mt-1">Upload, view, and manage laboratory test results and reports.</p>
        </div>
        <div className="flex gap-2">
          {canMutate && (
            <Link to="/tests/new" className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> New report
            </Link>
          )}
          <button onClick={() => { setRefreshing(true); loadTests().finally(() => setRefreshing(false)); }} className="btn-outline flex items-center gap-2 text-sm px-4 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-gear-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-2">
            <label className="field-label">Search</label>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} className="field-input" placeholder="Test name, unit, description" />
          </div>
          <div className="space-y-2">
            <label className="field-label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="field-input">
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="field-label">Patient ID</label>
            <input type="text" value={patientId} onChange={(e) => setPatientId(e.target.value)} className="field-input" placeholder="Patient ObjectId" />
          </div>
          <div className="flex items-end col-span-1 lg:col-span-1">
            <button onClick={loadTests} className="btn-primary w-full">Apply filters</button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#D8D8D1] bg-white">
        <table className="table">
          <thead>
            <tr>
              <th className="w-40">Test name</th>
              <th className="w-32">Patient</th>
              <th className="w-24">Result</th>
              <th className="w-20">Range</th>
              <th className="w-20">Unit</th>
              <th className="w-20">Status</th>
              <th className="w-32">Date</th>
              <th className="w-56 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="h-32 text-center"><LoadingSpinner message="Loading reports…" /></td></tr>
            ) : tests.length === 0 ? (
              <tr><td colSpan={8} className="h-32 text-center text-[#777770] text-sm">No test reports found.</td></tr>
            ) : (
              tests.map((t) => (
                <tr key={t._id}>
                  <td>
                    <Link to={`/tests/${t._id}`} className="font-grotesk font-medium text-black hover:text-lime transition-colors">{t.testName}</Link>
                    {t.description && <p className="text-[11px] text-[#777770] mt-1 line-clamp-1">{t.description}</p>}
                  </td>
                  <td className="text-sm text-[#777770] truncate max-w-xs">{t.patientId?.patientId || t.patientId || '—'}</td>
                  <td className="text-numeric text-sm font-semibold">{formatNumber(t.result)}</td>
                  <td className="text-numeric text-sm text-[#777770]">[{t.minimumRange}, {t.maximumRange}]</td>
                  <td className="text-numeric text-sm text-[#777770]">{t.unit}</td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="text-numeric text-[11px] text-[#777770]">{formatDate(t.createdAt)}</td>
                  <td className="text-right">
                    <Link to={`/tests/${t._id}`} className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black">View</Link>
                    {canMutate && t.status === 'draft' && (
                      <>
                        <Link to={`/tests/${t._id}/edit`} className="ml-3 text-xs font-grotesk text-black underline underline-offset-4 hover:text-lime transition-colors">Edit</Link>
                        <button onClick={() => setDeleteTarget(t)} className="ml-3 text-xs font-grotesk text-[#ff4d4d] underline underline-offset-4 hover:text-black transition-colors">Delete</button>
                        <button onClick={() => setPublishTarget(t)} className="ml-3 text-xs font-grotesk text-black underline underline-offset-4 hover:text-lime transition-colors">Publish</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="text-xs text-[#777770] font-grotesk">
          Showing {tests.length} of {total} reports
        </div>
        <div className="flex gap-2">
          <button disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Previous</button>
          <button disabled={tests.length < 20 || loading} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Next</button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
          <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {error}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!publishTarget}
        title="Publish report"
        description={`Publish "${publishTarget?.testName}"? Once published, this report is permanently locked and cannot be edited or deleted.`}
        confirmLabel="Publish report"
        cancelLabel="Cancel"
        onConfirm={handlePublish}
        onCancel={() => setPublishTarget(null)}
      />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete report"
        description={`Are you sure you want to delete "${deleteTarget?.testName}"? Only draft reports can be deleted.`}
        confirmLabel="Delete report"
        cancelLabel="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

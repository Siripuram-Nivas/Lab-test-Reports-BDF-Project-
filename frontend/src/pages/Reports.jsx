import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { FileText, Search, Printer, Clock, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { errorMessage, formatDate, formatNumber } from '../utils/formatters';

export default function Reports() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('published');
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadReports();
  }, [search, status, page]);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 20, status };
      if (search) params.search = search;
      const res = await api.get('/tests', { params });
      setReports(res.data.data || []);
      setTotal(typeof res.data.total === 'number' ? res.data.total : (res.data.data || []).length);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load reports.'));
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-grotesk font-bold text-2xl text-black">Reports</h1>
          <p className="text-[#777770] text-sm mt-1">View and print published laboratory reports.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2 text-sm px-4 py-2.5">
            <Printer className="w-4 h-4" /> Print current view
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2">
            <label className="field-label">Search reports</label>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} className="field-input" placeholder="Test name, patient, unit" />
          </div>
          <div className="flex items-end">
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="field-input w-48">
              <option value="published">Published reports</option>
              <option value="draft">Draft reports</option>
              <option value="">All reports</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#D8D8D1] bg-white">
        <table className="table">
          <thead>
            <tr>
              <th className="w-40">Report / Test name</th>
              <th className="w-40">Patient</th>
              <th className="w-24">Result</th>
              <th className="w-20">Range</th>
              <th className="w-20">Unit</th>
              <th className="w-20">Status</th>
              <th className="w-32">Published</th>
              <th className="w-44 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="h-32 text-center"><LoadingSpinner message="Loading reports…" /></td></tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={8} className="h-32 text-center text-[#777770] text-sm">
                  No reports found.
                </td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r._id}>
                  <td>
                    <Link to={`/reports/${r._id}`} className="font-grotesk font-medium text-black hover:text-lime transition-colors">{r.testName}</Link>
                    {r.description && <p className="text-[11px] text-[#777770] mt-1 line-clamp-1">{r.description}</p>}
                  </td>
                  <td className="text-sm text-[#777770] truncate max-w-xs">{r.patientId?.patientId || r.patientId || '—'}</td>
                  <td className="text-numeric text-sm font-semibold">{formatNumber(r.result)}</td>
                  <td className="text-numeric text-sm text-[#777770]">[{r.minimumRange}, {r.maximumRange}]</td>
                  <td className="text-numeric text-sm text-[#777770]">{r.unit}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-numeric text-[11px] text-[#777770]">{r.status === 'published' ? formatDate(r.publishedAt) : '—'}</td>
                  <td className="text-right">
                    <Link to={`/reports/${r._id}`} className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black">View</Link>
                    {r.status === 'published' && (
                      <button onClick={handlePrint} className="ml-3 text-xs font-grotesk text-black underline underline-offset-4 hover:text-lime transition-colors">Print</button>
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
          Showing {reports.length} of {total} reports
        </div>
        <div className="flex gap-2">
          <button disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Previous</button>
          <button disabled={reports.length < 20 || loading} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Next</button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
          <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {error}
        </div>
      )}

      {/* Print-friendly note */}
      <div className="card p-6 bg-[#F5F5F0]">
        <h3 className="font-grotesk font-semibold text-sm text-black mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4" /> Print-friendly reports
        </h3>
        <p className="text-sm text-[#777770] mb-3">
          Published reports are read-only. Use your browser's print function (or the "Print" button above) to produce a hardcopy or PDF of the current report view.
        </p>
        <p className="text-[11px] text-[#777770] font-grotesk uppercase tracking-wider">
          Note: The backend does not expose a PDF download endpoint, so print is handled entirely on the frontend.
        </p>
      </div>
    </div>
  );
}

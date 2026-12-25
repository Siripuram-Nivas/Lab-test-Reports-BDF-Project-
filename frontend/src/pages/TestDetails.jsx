import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { FlaskConical, User, Clock, FileText, ArrowLeft, Play, Edit3, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { errorMessage, formatDate, formatNumber } from '../utils/formatters';

export default function TestDetails() {
  const { isLabStaff } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mutatingId, setMutatingId] = useState(null);
  const [publishTarget, setPublishTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!id) return;
    load();
  }, [id]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/tests/${id}`);
      setTest(res.data.data);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load test report.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!test) return;
    setMutatingId(test._id);
    try {
      await api.patch(`/tests/${test._id}/publish`);
      setPublishTarget(null);
      const updated = await api.get(`/tests/${test._id}`);
      setTest(updated.data.data);
    } catch (err) {
      setError(errorMessage(err, 'Failed to publish report.'));
    } finally {
      setMutatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!test) return;
    setMutatingId(test._id);
    try {
      await api.delete(`/tests/${test._id}`);
      navigate('/tests');
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete report.'));
    } finally {
      setMutatingId(null);
    }
  };

  const isDraft = test?.status === 'draft';
  const canMutate = isLabStaff && isDraft;
  const isPublished = test?.status === 'published';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LoadingSpinner message="Loading report…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 bg-[#F5F5F0] rounded-none flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6 text-[#ff4d4d]" />
        </div>
        <h3 className="font-grotesk font-bold text-black mb-2">Unable to load report</h3>
        <p className="text-[#777770] text-sm mb-4">{error}</p>
        <button onClick={() => navigate('/tests')} className="btn-primary">Back to reports</button>
      </div>
    );
  }

  const resultStatus = isPublished
    ? { label: 'Published', color: '#3B5B0E', bg: '#E7F7C4' }
    : { label: 'Draft', color: '#5B5B56', bg: '#F3F3EC' };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link to="/tests" className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black flex items-center gap-1 mb-3">
            <ArrowLeft className="w-3 h-3" /> Back to reports
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="font-grotesk font-bold text-2xl text-black">{test.testName}</h1>
            <span
              className={`px-2.5 py-0.5 rounded-none text-[10px] font-grotesk font-bold uppercase tracking-wider ${isPublished ? 'bg-[#E7F7C4] text-[#3B5B0E]' : 'bg-[#F3F3EC] text-[#5B5B56]'}`}
            >
              {test.status}
            </span>
          </div>
          <p className="text-[#777770] text-sm mt-1">
            Lab report for patient <span className="font-mono text-numeric text-black">{test.patientId?.patientId || test.patientId || '—'}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {canMutate && (
            <Link to={`/tests/${test._id}/edit`} className="btn-outline flex items-center gap-2 text-sm px-4 py-2.5">
              <Edit3 className="w-4 h-4" /> Edit draft
            </Link>
          )}
          {isDraft && isLabStaff && (
            <button onClick={() => setPublishTarget(test)} className="btn-primary flex items-center gap-2 text-sm px-4 py-2.5 disabled:opacity-50">
              <Play className="w-4 h-4" /> Publish
            </button>
          )}
          {canMutate && (
            <button onClick={() => setDeleteTarget(test)} className="text-xs font-grotesk text-[#ff4d4d] underline underline-offset-4 hover:text-black transition-colors">Delete draft</button>
          )}
        </div>
      </div>

      {isPublished && (
        <div className="p-3 bg-[#E7F7C4] border border-[#C9E68B] text-[#3B5B0E] text-xs font-grotesk font-semibold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" /> This report is <strong>published</strong> and permanently locked. It cannot be edited or deleted.
        </div>
      )}

      {/* Result detail card */}
      <div className="card grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="p-5 border border-[#D8D8D1]">
            <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-1">Test name</p>
            <p className="text-lg font-grotesk font-semibold text-black">{test.testName}</p>
            {test.description && (
              <div className="mt-3">
                <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-1">Description</p>
                <p className="text-sm text-black">{test.description}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 border border-[#D8D8D1]">
              <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-1">Result value</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-bold text-black text-numeric">{formatNumber(test.result)}</span>
                <span className="text-sm font-sans text-[#777770]">{test.unit}</span>
              </div>
            </div>
            <div className="p-4 border border-[#D8D8D1]">
              <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-1">Accepted range</p>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-mono font-bold text-black text-numeric">[{test.minimumRange}, {test.maximumRange}]</span>
              </div>
            </div>
          </div>

          <div className="p-4 border border-[#D8D8D1]">
            <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-1">Result status</p>
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-none text-[10px] font-grotesk font-semibold uppercase tracking-wider border ${resultStatus.bg} text-${resultStatus.color === '#3B5B0E' ? 'text-[#3B5B0E]' : 'text-[#5B5B56]'} border-${resultStatus.color === '#3B5B0E' ? 'border-[#C9E68B]' : 'border-[#D8D8D1]'}`}
            >
              <span className="w-2 h-2 rounded-none" style={{ backgroundColor: resultStatus.color === '#3B5B0E' ? '#D9FF36' : '#777770' }} /> {resultStatus.label}
            </span>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <div className="p-4 border border-[#D8D8D1]">
            <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-3">Patient</p>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-[#777770] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-grotesk font-semibold text-black">{test.patientId?.name || '—'}</p>
                  <p className="text-[11px] text-[#777770] font-sans">Patient ID: {test.patientId?.patientId || test.patientId || '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#777770] mt-0.5 shrink-0" />
                <p className="text-sm text-[#777770]">{formatDate(test.createdAt)}</p>
              </div>
            </div>
          </div>
          <div className="p-4 border border-[#D8D8D1]">
            <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-3">Uploaded by</p>
            <div className="space-y-2">
              <p className="text-sm font-grotesk font-semibold text-black">{test.uploadedBy?.name || '—'}</p>
              <p className="text-[11px] text-[#777770] font-sans">{test.uploadedBy?.email || '—'}</p>
              <p className="text-[11px] text-[#777770] font-grotesk uppercase tracking-wider">{test.uploadedBy?.role || '—'}</p>
            </div>
          </div>
          <div className="p-4 border border-[#D8D8D1]">
            <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider mb-3">Published</p>
            <p className="text-sm text-[#777770]">{isPublished ? formatDate(test.publishedAt) : 'Not yet published'}</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!publishTarget}
        title="Publish report"
        description={`Publish "${test.testName}"? Once published, this report is permanently locked and cannot be edited or deleted.`}
        confirmLabel="Publish report"
        cancelLabel="Cancel"
        onConfirm={handlePublish}
        onCancel={() => setPublishTarget(null)}
      />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete draft report"
        description={`Are you sure you want to delete "${test.testName}"? Only draft reports can be deleted.`}
        confirmLabel="Delete draft"
        cancelLabel="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

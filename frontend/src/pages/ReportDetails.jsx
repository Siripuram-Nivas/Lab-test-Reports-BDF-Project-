import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { ArrowLeft, Printer, FileText, User, Clock, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { errorMessage, formatDate, formatNumber } from '../utils/formatters';

export default function ReportDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
      setError(errorMessage(err, 'Failed to load report.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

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
        <button onClick={() => navigate('/reports')} className="btn-primary">Back to reports</button>
      </div>
    );
  }

  const isPublished = test.status === 'published';

  return (
    <div className="min-h-screen bg-bg">
      {/* Non-print header */}
      <div className="print:hidden px-6 py-4 bg-black border-b border-[#D8D8D1]">
        <div className="flex items-center justify-between">
          <div>
            <Link to="/reports" className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-white flex items-center gap-1 mb-1">
              <ArrowLeft className="w-3 h-3" /> Back to reports
            </Link>
            <h1 className="font-grotesk font-bold text-lg text-white uppercase tracking-tighter">Report details</h1>
          </div>
          <button onClick={handlePrint} className="btn-primary text-sm px-4 py-2">
            <Printer className="w-4 h-4 mr-2" /> Print report
          </button>
        </div>
      </div>

      {/* Printable report card */}
      <div className="max-w-3xl mx-auto p-6 md:p-10">
        <div className="print-report-card bg-white border border-[#D8D8D1] p-8">
          {/* Letterhead */}
          <div className="flex items-start justify-between mb-8 border-b border-black pb-4">
            <div className="flex items-center gap-2">
              <img src="/assets/lg5-logo.svg" alt="LG5" className="w-8 h-8" width="32" height="32" />
              <div>
                <div className="font-grotesk font-bold text-black text-xl tracking-tighter uppercase">LG5</div>
                <div className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider">Lab Test Reports Management System</div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-grotesk font-bold text-black text-lg">Laboratory Report</div>
              <div className="text-[11px] text-[#777770] font-grotesk uppercase tracking-wider">
                Report ID: <span className="font-mono text-numeric text-black">{test._id}</span>
              </div>
              <div className="text-[11px] text-[#777770] font-sans">{formatDate(test.createdAt)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="space-y-3">
              <h3 className="font-grotesk font-bold text-black text-sm uppercase tracking-wider mb-2 border-b border-[#D8D8D1] pb-1">Patient information</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Patient name</span>
                  <span className="text-black font-grotesk">{test.patientId?.name || '—'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Patient ID</span>
                  <span className="text-black font-mono text-numeric">{test.patientId?.patientId || test.patientId || '—'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Age</span>
                  <span className="text-black text-numeric">{test.patientId?.age || '—'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Gender</span>
                  <span className="text-black">{test.patientId?.gender || '—'}</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="font-grotesk font-bold text-black text-sm uppercase tracking-wider mb-2 border-b border-[#D8D8D1] pb-1">Test information</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Test name</span>
                  <span className="text-black font-grotesk">{test.testName}</span>
                </div>
                {test.description && (
                  <div className="flex justify-between text-sm">
                    <span className="text-[#777770]">Description</span>
                    <span className="text-black">{test.description}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-[#777770]">Measurement unit</span>
                  <span className="text-black">{test.unit}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Result - prominent */}
          <div className="bg-[#F5F5F0] border border-[#D8D8D1] p-6 mb-8">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-grotesk font-bold text-black text-sm uppercase tracking-wider">Result value</h3>
              <span
                className={`px-2.5 py-1 rounded-none text-[10px] font-grotesk font-bold uppercase tracking-wider ${isPublished ? 'bg-[#E7F7C4] text-[#3B5B0E] border border-[#C9E68B]' : 'bg-[#F3F3EC] text-[#5B5B56] border border-[#D8D8D1]'}`}
              >
                {test.status}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-mono font-bold text-black text-numeric">{formatNumber(test.result)}</span>
              <span className="text-lg font-sans text-[#777770]">{test.unit}</span>
            </div>
            <p className="mt-2 text-sm text-[#777770]">
              Accepted range: <span className="font-mono text-numeric text-black">[{test.minimumRange}, {test.maximumRange}]</span>
            </p>
            {isPublished && (
              <p className="mt-2 text-sm text-[#3B5B0E] font-grotesk font-semibold">
                This report is published and permanently locked.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="font-grotesk font-bold text-black text-sm uppercase tracking-wider mb-2 border-b border-[#D8D8D1] pb-1">Accepted range</h3>
              <p className="text-sm text-[#777770]">
                Minimum: <span className="font-mono text-numeric text-black">{test.minimumRange}</span>
              </p>
              <p className="text-sm text-[#777770]">
                Maximum: <span className="font-mono text-numeric text-black">{test.maximumRange}</span>
              </p>
            </div>
            <div>
              <h3 className="font-grotesk font-bold text-black text-sm uppercase tracking-wider mb-2 border-b border-[#D8D8D1] pb-1">Report status &amp; audit</h3>
              <p className="text-sm text-[#777770]">
                Status: <span className="font-grotesk font-semibold text-black">{test.status}</span>
              </p>
              <p className="text-sm text-[#777770]">
                Uploaded by: <span className="font-grotesk text-black">{test.uploadedBy?.name || '—'}</span> ({test.uploadedBy?.role || '—'})
              </p>
              {test.publishedAt && (
                <p className="text-sm text-[#777770]">
                  Published at: <span className="font-mono text-numeric text-black">{formatDate(test.publishedAt)}</span>
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-6 border-t border-[#D8D8D1] flex justify-between">
            <div className="text-[11px] text-[#777770] font-grotesk">
              LG5 Lab Test Reports Management System — Backend Development Fundamentals
            </div>
            <div className="text-[11px] text-[#777770] font-grotesk text-right">
              This is an academic demonstration report. Not a medical diagnostic document.
            </div>
          </div>
        </div>
      </div>

      {test && !isPublished && (
        <div className="print:hidden fixed bottom-6 right-6 z-50">
          <Link to={`/tests/${test._id}/edit`} className="btn-outline flex items-center gap-2 px-5 py-2.5">
            <FileText className="w-4 h-4" /> Edit draft
          </Link>
        </div>
      )}
    </div>
  );
}

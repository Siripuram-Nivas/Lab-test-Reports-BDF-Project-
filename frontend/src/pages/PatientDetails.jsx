import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { User, Clock, Mail, Phone, MapPin, FlaskConical, FileText, ArrowLeft, Plus, Trash2, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { errorMessage, formatDate, formatNumber } from '../utils/formatters';

export default function PatientDetails() {
  const { isLabStaff, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();

  const [patient, setPatient] = useState(null);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!id) return;
    load();
  }, [id]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, tRes] = await Promise.all([
        api.get(`/patients/${id}`),
        api.get(`/patients/${id}/tests`, { params: { limit: 50 } }),
      ]);
      setPatient(pRes.data.data);
      setTests(tRes.data.data || []);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load patient details.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!patient) return;
    setDeletingId(patient._id);
    try {
      await api.delete(`/patients/${patient._id}`);
      navigate('/patients');
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete patient.'));
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LoadingSpinner message="Loading patient…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 bg-[#F5F5F0] rounded-none flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6 text-[#ff4d4d]" />
          </div>
          <h3 className="font-grotesk font-bold text-black mb-2">Unable to load patient</h3>
          <p className="text-[#777770] text-sm mb-4">{error}</p>
          <button onClick={() => navigate('/patients')} className="btn-primary">Back to patients</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link to="/patients" className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black flex items-center gap-1 mb-3">
            <ArrowLeft className="w-3 h-3" /> Back to patients
          </Link>
          <h1 className="font-grotesk font-bold text-2xl text-black">{patient.name}</h1>
          <p className="text-[#777770] text-sm mt-1">Patient ID: <span className="font-mono text-numeric text-black">{patient.patientId}</span></p>
        </div>
        <div className="flex gap-2">
          {isLabStaff && (
            <Link to={`/tests/new?patient=${patient._id}`} className="btn-primary flex items-center gap-2">
              <FlaskConical className="w-4 h-4" /> New test report
            </Link>
          )}
          {isAdmin && (
            <button onClick={() => setDeleteTarget(patient)} className="text-xs font-grotesk text-[#ff4d4d] underline underline-offset-4 hover:text-black transition-colors">Delete patient</button>
          )}
        </div>
      </div>

      {/* Patient info card */}
      <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="col-span-full lg:col-span-2">
          <div className="space-y-4">
            <InfoRow label="Full name" value={patient.name} icon={User} />
            <InfoRow label="Patient ID" value={patient.patientId} icon={User} />
            <InfoRow label="Age" value={patient.age} icon={Clock} />
            <InfoRow label="Gender" value={patient.gender} />
            <InfoRow label="Email" value={patient.email} icon={Mail} />
            <InfoRow label="Phone" value={patient.phone} icon={Phone} />
            <InfoRow label="Address" value={patient.address} icon={MapPin} />
            <InfoRow label="Registered" value={formatDate(patient.createdAt)} />
          </div>
        </div>
        <div className="lg:col-span-1">
          <div className="space-y-3">
            <div className="p-4 border border-[#D8D8D1] bg-[#F5F5F0]">
              <h4 className="font-grotesk font-semibold text-sm text-black mb-2">Linked account</h4>
              <p className="text-sm text-[#777770]">{patient.userId ? 'Linked to a patient user account' : 'No user account linked'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Patient tests */}
      <div className="flex items-center justify-between">
        <h2 className="font-grotesk font-bold text-lg text-black">Test reports</h2>
        {isLabStaff && (
          <Link to={`/tests/new?patient=${patient._id}`} className="btn-primary flex items-center gap-2 text-sm px-4 py-2.5">
            <Plus className="w-4 h-4" /> Upload result
          </Link>
        )}
      </div>

      <div className="overflow-x-auto border border-[#D8D8D1] bg-white">
        <table className="table">
          <thead>
            <tr>
              <th className="w-32">Test name</th>
              <th className="w-24">Result</th>
              <th className="w-32">Range</th>
              <th className="w-20">Unit</th>
              <th className="w-20">Status</th>
              <th className="w-32">Date</th>
              <th className="w-48 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tests.length === 0 ? (
              <tr><td colSpan={7} className="h-32 text-center text-[#777770] text-sm">No test reports for this patient.</td></tr>
            ) : (
              tests.map((t) => (
                <tr key={t._id}>
                  <td>
                    <Link to={`/tests/${t._id}`} className="font-grotesk font-medium text-black hover:text-lime transition-colors">{t.testName}</Link>
                    {t.description && <p className="text-[11px] text-[#777770] mt-1">{t.description}</p>}
                  </td>
                  <td className="text-numeric text-sm font-semibold">{formatNumber(t.result)}</td>
                  <td className="text-numeric text-sm text-[#777770]">[{t.minimumRange}, {t.maximumRange}]</td>
                  <td className="text-numeric text-sm text-[#777770]">{t.unit}</td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="text-numeric text-[11px] text-[#777770]">{formatDate(t.createdAt)}</td>
                  <td className="text-right">
                    <Link to={`/tests/${t._id}`} className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black">View</Link>
                    {t.status === 'draft' && isLabStaff && (
                      <>
                        <button onClick={() => setDeleteTarget(t)} className="ml-3 text-xs font-grotesk text-[#ff4d4d] underline underline-offset-4 hover:text-black transition-colors">Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title={patient ? 'Delete patient' : 'Delete test report'}
        description={patient ? `Are you sure you want to delete "${patient.name}"? This cannot be undone.` : `Are you sure you want to delete "${deleteTarget?.testName}"? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={patient ? handleDeletePatient : () => {
          if (deleteTarget) {
            setDeletingId(deleteTarget._id);
            api.delete(`/tests/${deleteTarget._id}`)
              .then(() => { setDeleteTarget(null); setTests(tests.filter((t) => t._id !== deleteTarget._id)); setDeletingId(null); })
              .catch((err) => { setError(errorMessage(err, 'Failed to delete test report.')); setDeletingId(null); });
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function InfoRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-3">
      {Icon && <Icon className="w-4 h-4 text-[#777770] mt-0.5 shrink-0" />}
      <div>
        <p className="text-[10px] text-[#777770] font-grotesk uppercase tracking-wider">{label}</p>
        <p className="text-sm text-black font-grotesk break-words">{value === null || value === undefined ? '—' : value}</p>
      </div>
    </div>
  );
}

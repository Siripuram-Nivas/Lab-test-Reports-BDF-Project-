import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { FlaskConical, User, ArrowLeft, AlertCircle, Save, Play } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { errorMessage, extractFieldErrors } from '../utils/formatters';

export default function TestForm() {
  const { isLabStaff } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();

  const [mode, setMode] = useState(id ? 'edit' : 'create');
  const [patients, setPatients] = useState([]);
  const [test, setTest] = useState({ patientId: '', testName: '', description: '', result: '', minimumRange: '', maximumRange: '', unit: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLabStaff) {
      navigate('/dashboard');
      return;
    }
    loadPatients(!id);
    if (id) loadTest(id);
  }, [id, isLabStaff, navigate]);

  const loadPatients = async (stopLoadingAfter = false) => {
    try {
      const res = await api.get('/patients', { params: { limit: 100 } });
      setPatients(res.data.data || []);
    } catch (err) {
      console.warn('Failed to load patients:', err.clientMessage || err.message);
    } finally {
      if (stopLoadingAfter) setLoading(false);
    }
  };

  const loadTest = async (testId) => {
    try {
      const res = await api.get(`/tests/${testId}`);
      const t = res.data.data;
      if (t.status !== 'draft') {
        navigate(`/tests/${testId}`);
        return;
      }
      setTest({
        patientId: t.patientId._id || t.patientId,
        testName: t.testName,
        description: t.description,
        result: String(t.result ?? ''),
        minimumRange: String(t.minimumRange ?? ''),
        maximumRange: String(t.maximumRange ?? ''),
        unit: t.unit,
      });
    } catch (err) {
      setServerError(errorMessage(err, 'Failed to load test report.'));
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const e = {};
    const patientId = test.patientId.trim();
    const testName = test.testName.trim();
    const result = Number(test.result);
    const min = Number(test.minimumRange);
    const max = Number(test.maximumRange);
    const unit = test.unit.trim();

    if (!patientId) e.patientId = 'Please select a patient';
    if (!testName) e.testName = 'Test name is required';
    else if (testName.length < 2) e.testName = 'Test name must be at least 2 characters';
    else if (testName.length > 120) e.testName = 'Test name cannot exceed 120 characters';
    if (test.description && test.description.length > 500) e.description = 'Description cannot exceed 500 characters';
    if (!Number.isFinite(result)) e.result = 'A valid result value is required';
    if (!Number.isFinite(min)) e.minimumRange = 'Minimum accepted value is required';
    if (!Number.isFinite(max)) e.maximumRange = 'Maximum accepted value is required';
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) e.minimumRange = 'Minimum cannot be greater than maximum';
    if (Number.isFinite(result) && Number.isFinite(min) && Number.isFinite(max)) {
      if (result < min || result > max) e.result = `Result (${result}) must be within the accepted range [${min}, ${max}]`;
    }
    if (!unit) e.unit = 'Measurement unit is required';
    else if (unit.length > 30) e.unit = 'Unit cannot exceed 30 characters';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        patientId: test.patientId.trim(),
        testName: test.testName.trim(),
        description: test.description.trim(),
        result: Number(test.result),
        minimumRange: Number(test.minimumRange),
        maximumRange: Number(test.maximumRange),
        unit: test.unit.trim(),
      };

      if (mode === 'edit' && id) {
        await api.put(`/tests/${id}`, payload);
      } else {
        await api.post('/tests', payload);
      }
      navigate(`/tests`);
    } catch (err) {
      const backendErrors = err.response && err.response.data && err.response.data.errors;
      if (Array.isArray(backendErrors) && backendErrors.length) {
        setErrors(Object.fromEntries(backendErrors.map((x) => [x.field, x.message])));
      } else {
        setServerError(errorMessage(err, 'Failed to save test report.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LoadingSpinner message="Loading…" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link to="/tests" className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black flex items-center gap-1">
          <ArrowLeft className="w-3 h-3" /> Back to reports
        </Link>
        <h1 className="font-grotesk font-bold text-2xl text-black">{mode === 'create' ? 'New test report' : 'Edit draft report'}</h1>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="field-label">Patient</label>
              <select value={test.patientId} onChange={(e) => setTest({ ...test, patientId: e.target.value })} className="field-input" required>
                <option value="">Select a patient</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.patientId} — {p.name}
                  </option>
                ))}
              </select>
              {errors.patientId && <p className="text-[10px] text-red-600">{errors.patientId}</p>}
            </div>

            <div className="col-span-full sm:col-span-2 lg:col-span-3 space-y-2">
              <label className="field-label">Test name</label>
              <input type="text" value={test.testName} onChange={(e) => setTest({ ...test, testName: e.target.value })} className={`field-input ${errors.testName ? 'border-red-500' : ''}`} placeholder="e.g. Hemoglobin" required />
              {errors.testName && <p className="text-[10px] text-red-600">{errors.testName}</p>}
            </div>

            <div className="col-span-full sm:col-span-2 lg:col-span-3 space-y-2">
              <label className="field-label">Description</label>
              <textarea value={test.description} onChange={(e) => setTest({ ...test, description: e.target.value })} className="field-input" placeholder="Optional description" rows={2} />
              {errors.description && <p className="text-[10px] text-red-600">{errors.description}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Result value</label>
              <div className="relative">
                <input type="number" step="any" value={test.result} onChange={(e) => setTest({ ...test, result: e.target.value })} className={`field-input pr-10 ${errors.result ? 'border-red-500' : ''}`} placeholder="e.g. 14.5" required />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#777770] font-mono">result</span>
              </div>
              {errors.result && <p className="text-[10px] text-red-600">{errors.result}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Minimum accepted</label>
              <input type="number" step="any" value={test.minimumRange} onChange={(e) => setTest({ ...test, minimumRange: e.target.value })} className={`field-input ${errors.minimumRange ? 'border-red-500' : ''}`} placeholder="e.g. 12" required />
              {errors.minimumRange && <p className="text-[10px] text-red-600">{errors.minimumRange}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Maximum accepted</label>
              <input type="number" step="any" value={test.maximumRange} onChange={(e) => setTest({ ...test, maximumRange: e.target.value })} className={`field-input ${errors.maximumRange ? 'border-red-500' : ''}`} placeholder="e.g. 17.5" required />
              {errors.maximumRange && <p className="text-[10px] text-red-600">{errors.maximumRange}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Unit</label>
              <input type="text" value={test.unit} onChange={(e) => setTest({ ...test, unit: e.target.value })} className={`field-input ${errors.unit ? 'border-red-500' : ''}`} placeholder="e.g. g/dL" required />
              {errors.unit && <p className="text-[10px] text-red-600">{errors.unit}</p>}
            </div>
          </div>

          {serverError && (
            <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
              <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {serverError}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="w-4 h-4 mr-2" /> {submitting ? 'Saving…' : mode === 'create' ? 'Create draft report' : 'Update draft report'}
            </button>
            <Link to="/tests" className="btn-outline px-5">Cancel</Link>
          </div>
        </form>

        <div className="mt-4 p-4 bg-[#F5F5F0] border border-[#D8D8D1]">
          <h4 className="font-grotesk font-semibold text-sm text-black mb-2 flex items-center gap-2">
            <FlaskConical className="w-4 h-4" /> Business rules
          </h4>
          <ul className="text-xs text-[#777770] space-y-1 list-disc pl-5">
            <li>Only <strong>lab staff</strong> can create or edit test reports.</li>
            <li>New reports start as <strong>draft</strong> and can be published once.</li>
            <li>The result must fall within <strong>[minimum, maximum]</strong> accepted range.</li>
            <li>Published reports are <strong>permanently locked</strong> and cannot be edited or deleted.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

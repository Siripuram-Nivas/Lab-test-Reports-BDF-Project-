import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Search, Plus, Trash2, Edit3, User, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { errorMessage, extractFieldErrors, formatDate } from '../utils/formatters';

const GENDERS = ['Male', 'Female', 'Other'];

export default function Patients({ openNew = false }) {
  const { isLabStaff, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [page, setPage] = useState(1);

  // Form state (create/edit inline)
  const [openForm, setOpenForm] = useState(openNew);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (openNew) {
      setOpenForm(true);
      setEditing(false);
      setEditId(null);
    }
  }, [openNew]);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ patientId: '', name: '', age: '', gender: '', phone: '', email: '', address: '' });
  const [formErrors, setFormErrors] = useState({});
  const [formServerError, setFormServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    loadPatients();
  }, [search, gender, minAge, maxAge, page]);

  const loadPatients = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (gender) params.gender = gender;
      if (minAge !== '') params.minAge = minAge;
      if (maxAge !== '') params.maxAge = maxAge;
      const res = await api.get('/patients', { params });
      setPatients(res.data.data || []);
      setTotal(typeof res.data.total === 'number' ? res.data.total : (res.data.data || []).length);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load patients.'));
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormErrors({});
    setFormServerError(null);

    // Client validation mirroring backend constraints
    const e = {};
    if (!form.patientId.trim()) e.patientId = 'Patient ID is required';
    else if (form.patientId.trim().length < 2) e.patientId = 'Patient ID must be at least 2 characters';
    if (!form.name.trim()) e.name = 'Patient name is required';
    if (!form.age || Number(form.age) < 0 || Number(form.age) > 150) e.age = 'Age must be between 0 and 150';
    if (!GENDERS.includes(form.gender)) e.gender = 'Select a valid gender';
    if (!/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())) e.phone = 'Provide a valid phone number';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Provide a valid email address';
    if (!form.address.trim() || form.address.trim().length < 3) e.address = 'Address must be at least 3 characters';
    setFormErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    try {
      const payload = {
        patientId: form.patientId.trim().toUpperCase(),
        name: form.name.trim(),
        age: Number(form.age),
        gender: form.gender,
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
      };
      if (editing && editId) {
        await api.put(`/patients/${editId}`, payload);
      } else {
        await api.post('/patients', payload);
      }
      setOpenForm(false);
      setEditing(false);
      setEditId(null);
      setForm({ patientId: '', name: '', age: '', gender: '', phone: '', email: '', address: '' });
      loadPatients();
    } catch (err) {
      const backendErrors = err.response && err.response.data && err.response.data.errors;
      if (Array.isArray(backendErrors) && backendErrors.length) {
        setFormErrors(Object.fromEntries(backendErrors.map((x) => [x.field, x.message])));
      } else {
        setFormServerError(errorMessage(err, 'Failed to save patient.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget._id);
    try {
      await api.delete(`/patients/${deleteTarget._id}`);
      setDeleteTarget(null);
      loadPatients();
    } catch (err) {
      setFormServerError(errorMessage(err, 'Failed to delete patient.'));
    } finally {
      setDeletingId(null);
    }
  };

  const canCreate = isLabStaff || isAdmin;
  const canDelete = isAdmin;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-grotesk font-bold text-2xl text-black">Patients</h1>
          <p className="text-[#777770] text-sm mt-1">Manage patient records. Create, update, or delete patient profiles.</p>
        </div>
        <div className="flex gap-2">
          {canCreate && (
            <button onClick={() => { setEditing(false); setEditId(null); setForm({ patientId: '', name: '', age: '', gender: '', phone: '', email: '', address: '' }); setFormErrors({}); setFormServerError(null); setOpenForm(true); }} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add patient
            </button>
          )}
        </div>
      </div>

      {/* Create/Edit form panel */}
      {openForm && (
        <div className="card mb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-grotesk font-semibold text-lg text-black">{editing ? 'Edit patient' : 'Add new patient'}</h3>
            <button onClick={() => setOpenForm(false)} className="text-[#777770] hover:text-black transition-colors">Cancel</button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="col-span-full sm:col-span-2 lg:col-span-3 space-y-2">
              <label className="field-label">Patient ID</label>
              <input type="text" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} className={`field-input ${formErrors.patientId ? 'border-red-500' : ''}`} placeholder="e.g. PAT-101" autoComplete="off" required />
              {formErrors.patientId && <p className="text-[10px] text-red-600">{formErrors.patientId}</p>}
            </div>
            <div className="space-y-2">
              <label className="field-label">Full name</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`field-input ${formErrors.name ? 'border-red-500' : ''}`} placeholder="Aarav Sharma" required />
              {formErrors.name && <p className="text-[10px] text-red-600">{formErrors.name}</p>}
            </div>
            <div className="space-y-2">
              <label className="field-label">Age</label>
              <input type="number" min="0" max="150" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className={`field-input ${formErrors.age ? 'border-red-500' : ''}`} required />
              {formErrors.age && <p className="text-[10px] text-red-600">{formErrors.age}</p>}
            </div>
            <div className="space-y-2">
              <label className="field-label">Gender</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="field-input" required>
                <option value="">Select gender</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              {formErrors.gender && <p className="text-[10px] text-red-600">{formErrors.gender}</p>}
            </div>
            <div className="space-y-2">
              <label className="field-label">Phone</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`field-input ${formErrors.phone ? 'border-red-500' : ''}`} placeholder="e.g. 9876543210" required />
              {formErrors.phone && <p className="text-[10px] text-red-600">{formErrors.phone}</p>}
            </div>
            <div className="col-span-full sm:col-span-2 lg:col-span-3 space-y-2">
              <label className="field-label">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`field-input ${formErrors.email ? 'border-red-500' : ''}`} placeholder="name@example.com" required />
              {formErrors.email && <p className="text-[10px] text-red-600">{formErrors.email}</p>}
            </div>
            <div className="col-span-full sm:col-span-2 lg:col-span-3 space-y-2">
              <label className="field-label">Address</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={`field-input ${formErrors.address ? 'border-red-500' : ''}`} placeholder="12 MG Road, Hyderabad" required />
              {formErrors.address && <p className="text-[10px] text-red-600">{formErrors.address}</p>}
            </div>
            {formServerError && (
              <div className="col-span-full p-4 bg-white border border-[#ff4d4d] text-black text-sm">
                <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {formServerError}
              </div>
            )}
            <div className="col-span-full flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Saving…' : editing ? 'Update patient' : 'Create patient'}
              </button>
              <button type="button" onClick={() => setOpenForm(false)} className="btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Patient list */}
      <div className="flex flex-col">
        <div className="overflow-x-auto border border-[#D8D8D1] bg-white">
          <table className="table">
            <thead>
              <tr>
                <th className="w-20">Patient ID</th>
                <th>Name</th>
                <th className="w-32">Age</th>
                <th className="w-40">Gender</th>
                <th className="w-48">Email</th>
                <th className="w-40">Phone</th>
                <th className="w-40">Created</th>
                <th className="w-52 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="h-32 text-center"><LoadingSpinner message="Loading patients…" /></td></tr>
              ) : patients.length === 0 ? (
                <tr><td colSpan={8} className="h-32 text-center text-[#777770] text-sm">No patients found.</td></tr>
              ) : (
                patients.map((p) => (
                  <tr key={p._id}>
                    <td className="font-mono text-numeric text-sm font-semibold">{p.patientId}</td>
                    <td>
                      <Link to={`/patients/${p._id}`} className="font-grotesk font-medium text-black hover:text-lime transition-colors">{p.name}</Link>
                    </td>
                    <td className="text-numeric text-sm">{p.age}</td>
                    <td><span className="text-[11px] font-grotesk text-[#777770] uppercase tracking-wider">{p.gender}</span></td>
                    <td className="text-sm text-[#777770] truncate max-w-xs">{p.email}</td>
                    <td className="text-sm text-[#777770]">{p.phone}</td>
                    <td className="text-numeric text-[11px] text-[#777770]">{formatDate(p.createdAt)}</td>
                    <td className="text-right">
                      <Link to={`/patients/${p._id}`} className="text-xs font-grotesk text-lime underline underline-offset-4 hover:text-black">View</Link>
                      {(isLabStaff || isAdmin) && (
                        <button onClick={() => { setEditing(true); setEditId(p._id); setForm({ patientId: p.patientId, name: p.name, age: String(p.age), gender: p.gender, phone: p.phone, email: p.email, address: p.address }); setOpenForm(true); }} className="ml-3 text-xs font-grotesk text-black underline underline-offset-4 hover:text-lime transition-colors">Edit</button>
                      )}
                      {canDelete && (
                        <button onClick={() => setDeleteTarget(p)} className="ml-3 text-xs font-grotesk text-[#ff4d4d] underline underline-offset-4 hover:text-black transition-colors">Delete</button>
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
            Showing {patients.length} of {total} patients
          </div>
          <div className="flex gap-2">
            <button disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Previous</button>
            <button disabled={patients.length < 20 || loading} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 text-sm font-grotesk text-black border border-[#D8D8D1] hover:bg-[#F5F5F0] disabled:opacity-50 disabled:cursor-not-allowed rounded-none">Next</button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
          <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" /> {error}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete patient"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete patient"
        cancelLabel="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

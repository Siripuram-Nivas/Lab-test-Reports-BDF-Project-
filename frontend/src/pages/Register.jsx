import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Mail, Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function Register() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    else if (form.name.trim().length > 100) e.name = 'Name cannot exceed 100 characters';

    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Please provide a valid email address';

    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      // Public registration is restricted to the 'patient' role by the backend.
      // We do not send a role field; the backend assigns 'patient' by default.
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const backendErrors = err.response && err.response.data && err.response.data.errors;
      if (Array.isArray(backendErrors) && backendErrors.length) {
        setErrors(Object.fromEntries(backendErrors.map((e) => [e.field, e.message])));
      } else {
        setServerError(
          (err.response && err.response.data && err.response.data.message) ||
            err.message ||
          'Registration failed. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-black">
      <div className="hidden md:flex flex-1 items-center justify-center px-8 bg-[#171717]">
        <div className="max-w-md w-full">
          <div className="flex items-center gap-2 mb-8">
            <img src="/assets/lg5-logo.svg" alt="LG5" className="w-8 h-8" width="32" height="32" />
            <span className="font-grotesk font-bold text-lg text-lime uppercase tracking-tighter">LG5</span>
          </div>
          <h2 className="font-grotesk font-bold text-3xl text-white mb-1">Create account</h2>
          <p className="text-[#777770] text-sm mb-8">Join the lab test reports management system as a patient.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="field-label">Full name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]" />
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`field-input pl-10 ${errors.name ? 'border-red-500' : ''}`}
                  placeholder="Aarav Sharma"
                  autoComplete="name"
                  required
                />
              </div>
              {errors.name && <p className="text-[10px] text-red-600 font-sans">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={`field-input pl-10 ${errors.email ? 'border-red-500' : ''}`}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              {errors.email && <p className="text-[10px] text-red-600 font-sans">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <label className="field-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`field-input pl-10 pr-10 ${errors.password ? 'border-red-500' : ''}`}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777770] hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-[10px] text-red-600 font-sans">{errors.password}</p>}
            </div>

            <p className="text-[11px] text-[#777770] font-grotesk uppercase tracking-wider leading-relaxed">
              Public registration creates a <strong>patient</strong> account. Lab staff and
              administrator accounts are provisioned by the backend (seed script) and cannot
              be self-registered.
            </p>

            {serverError && (
              <div className="p-4 bg-white border border-[#ff4d4d] text-black text-sm">
                <AlertCircle className="w-4 h-4 inline mr-2 align-top mt-0.5" />
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full"
            >
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-[#777770] font-grotesk uppercase tracking-wider">
            Already have an account?
          </p>
          <button onClick={() => navigate('/login')} className="text-center w-full text-xs text-lime font-grotesk font-semibold uppercase tracking-wider hover:underline">
            Sign in
          </button>
        </div>
      </div>

      <div className="hidden md:flex flex-1 items-end justify-end px-8 py-8">
        <div className="w-96 h-96 border border-[#D8D8D1] bg-[#1F1F1E] opacity-30" aria-hidden="true" />
      </div>
    </div>
  );
}

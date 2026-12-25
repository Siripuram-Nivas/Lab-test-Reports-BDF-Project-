import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Mail, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';
import lg5Logo from '../assets/lg5-logo.svg';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = 'Please provide a valid email address';
    }
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(
        err.response && err.response.data && err.response.data.message
          ? err.response.data.message
          : err.message || 'Login failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#171717] text-white">
      {/* Left column: Vertically centered login form */}
      <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 md:px-12">
        <div className="w-full max-w-[460px]">
          {/* Brand lockup with local SVG and text fallback */}
          <div className="flex items-center gap-3 mb-8">
            {!logoFailed ? (
              <img
                src={lg5Logo}
                alt="LG5"
                width="32"
                height="32"
                onError={() => setLogoFailed(true)}
                className="w-8 h-8 block shrink-0"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-8 h-8 bg-[#D9FF36] text-[#171717] font-grotesk font-bold text-xs tracking-tight shrink-0"
              >
                LG5
              </span>
            )}
            <span className="font-grotesk font-bold text-lg text-[#D9FF36] uppercase tracking-tight">
              LG5
            </span>
          </div>

          <h1 className="font-grotesk font-bold text-3xl text-white tracking-tight mb-2">
            Sign in
          </h1>
          <p className="text-[#A3A39B] text-sm leading-relaxed mb-8">
            Access the lab test reports management system.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-grotesk font-semibold text-[#E5E5DF] mb-2 tracking-wider uppercase"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: null });
                  }}
                  className={`block w-full h-[52px] pl-11 pr-4 bg-white text-[#171717] placeholder:text-[#777770] font-sans text-sm border rounded-none transition-all duration-150 focus:outline-none focus:border-[#D9FF36] focus:shadow-[0_0_0_2px_rgba(217,255,54,0.35)] ${
                    errors.email ? 'border-[#ff4d4d]' : 'border-[#383838]'
                  }`}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-[#ff7b7b] font-sans">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-grotesk font-semibold text-[#E5E5DF] mb-2 tracking-wider uppercase"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#777770]"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    if (errors.password) setErrors({ ...errors, password: null });
                  }}
                  className={`block w-full h-[52px] pl-11 pr-12 bg-white text-[#171717] placeholder:text-[#777770] font-sans text-sm border rounded-none transition-all duration-150 focus:outline-none focus:border-[#D9FF36] focus:shadow-[0_0_0_2px_rgba(217,255,54,0.35)] ${
                    errors.password ? 'border-[#ff4d4d]' : 'border-[#383838]'
                  }`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#777770] hover:text-[#171717] transition-colors duration-150"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-[#ff7b7b] font-sans">{errors.password}</p>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 bg-[#231919] border border-[#ff4d4d] text-[#ffd4d4] text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff6b6b]" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 inline-flex items-center justify-center px-5 bg-[#D9FF36] text-[#171717] border border-[#D9FF36] font-grotesk font-semibold text-sm uppercase tracking-wider transition-colors duration-150 hover:bg-[#e7ff70] active:bg-[#cce829] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#383838] space-y-3 text-center">
            <p className="text-xs text-[#A3A39B] font-mono tracking-wide">
              Demo: labstaff@lg5lab.local / admin@lg5lab.local
            </p>
            <p className="text-xs text-[#A3A39B]">
              New to LG5?{' '}
              <LinkToRegister className="text-[#D9FF36] font-grotesk font-semibold uppercase tracking-wider hover:underline ml-1">
                Create an account
              </LinkToRegister>
            </p>
          </div>
        </div>
      </div>

      {/* Right column: Subtle LG5 brand presentation & abstract lab visuals */}
      <aside
        aria-label="LG5 platform overview"
        className="hidden md:flex md:w-[40%] lg:w-[46%] xl:w-[48%] relative items-center justify-center p-8 lg:p-12 border-l border-[#383838] bg-[#171717] overflow-hidden"
      >
        {/* Subtle pixel grid background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-35 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(#2A2A28 1px, transparent 1px), linear-gradient(90deg, #2A2A28 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative z-10 w-full max-w-[420px] space-y-6">
          {/* Abstract clinical report & pixel telemetry module */}
          <div className="border border-[#383838] bg-[#1D1D1C] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#383838] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 bg-[#D9FF36]" aria-hidden="true" />
                <span className="font-mono text-xs text-[#E5E5DF] tracking-wider uppercase">
                  LG5 // DIAGNOSTICS
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#A3A39B] border border-[#383838] px-2 py-0.5">
                LIS-v1
              </span>
            </div>

            {/* Abstract lab report visual */}
            <div className="space-y-3" aria-hidden="true">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#D9FF36]" />
                  <div className="h-2.5 w-28 bg-[#383838]" />
                </div>
                <div className="h-2.5 w-12 bg-[#D9FF36]/80" />
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="border border-[#383838] bg-[#171717] p-3 space-y-2">
                  <div className="w-2 h-2 bg-[#D9FF36]" />
                  <div className="h-2 w-10 bg-[#777770]/60" />
                  <div className="h-3 w-14 bg-white/80" />
                </div>
                <div className="border border-[#383838] bg-[#171717] p-3 space-y-2">
                  <div className="w-2 h-2 bg-white/70" />
                  <div className="h-2 w-12 bg-[#777770]/60" />
                  <div className="h-3 w-10 bg-white/80" />
                </div>
                <div className="border border-[#383838] bg-[#171717] p-3 space-y-2">
                  <div className="w-2 h-2 bg-[#777770]" />
                  <div className="h-2 w-11 bg-[#777770]/60" />
                  <div className="h-3 w-12 bg-[#D9FF36]" />
                </div>
              </div>

              {/* Pixel-inspired signal bars */}
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 bg-[#383838]">
                    <div className="h-full w-4/5 bg-[#D9FF36]" />
                  </div>
                  <span className="font-mono text-[10px] text-[#A3A39B]">98.4%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 bg-[#383838]">
                    <div className="h-full w-3/5 bg-white/75" />
                  </div>
                  <span className="font-mono text-[10px] text-[#A3A39B]">SYNC</span>
                </div>
              </div>
            </div>
          </div>

          {/* Product description */}
          <div className="space-y-2.5">
            <h2 className="font-grotesk font-semibold text-xl text-white tracking-tight">
              Structured lab reporting, built for clarity.
            </h2>
            <p className="text-sm text-[#A3A39B] leading-relaxed">
              Manage patient records, track diagnostic test workflows, and publish verified laboratory reports from one unified workspace.
            </p>
          </div>

          {/* Subtle capability strip */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            {['Patient Records', 'Test Tracking', 'Verified Reports'].map((item) => (
              <div
                key={item}
                className="border border-[#383838] bg-[#1D1D1C]/80 px-3 py-2.5 flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 bg-[#D9FF36] shrink-0" aria-hidden="true" />
                <span className="font-grotesk text-[11px] text-[#E5E5DF] tracking-wide uppercase truncate">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function LinkToRegister({ className, children }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate('/register')} className={className} role="link">
      {children}
    </button>
  );
}

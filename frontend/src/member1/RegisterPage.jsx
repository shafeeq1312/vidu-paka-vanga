import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../shared/AuthContext';
import { Notice } from '../shared/ui';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'seeker',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setError('Complete all fields before continuing.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      });
      navigate(form.role === 'owner' ? '/properties/new' : '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100svh-140px)] w-full items-center justify-center px-4 py-10">
      <div
        className="auth-glass-card w-full max-w-[520px] space-y-5 rounded-[2rem] border border-white/90 p-7 sm:p-10"
        style={{
          background:
            'linear-gradient(160deg, rgba(255, 255, 255, 0.84) 0%, rgba(240, 249, 255, 0.78) 55%, rgba(255, 255, 255, 0.82) 100%)',
          backdropFilter: 'blur(26px) saturate(165%)',
          WebkitBackdropFilter: 'blur(26px) saturate(165%)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 1), 0 28px 72px rgba(15, 41, 66, 0.18)',
        }}
      >
        <div className="text-center">
          <span className="auth-badge inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-3.5 py-1 text-[12px] font-bold text-sky-mid shadow-sm backdrop-blur-md">
            <Sparkles size={13} className="text-ember" />
            Join NestView
          </span>
          <h1 className="mt-3 text-[2rem] font-extrabold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 text-[14px] font-medium text-slate-700/85">
            Choose your account type once to get started.
          </p>
        </div>

        <Notice message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'seeker' })}
              className={`auth-role-card flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left backdrop-blur-md transition ${
                form.role === 'seeker'
                  ? 'auth-role-card-seeker border-sky-500 bg-sky-50/85 ring-2 ring-sky-500/25'
                  : 'border-white/75 bg-white/50 hover:bg-white/75'
              }`}
            >
              <div
                className={`auth-role-icon grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                  form.role === 'seeker' ? 'bg-sky-600 text-white' : 'bg-white/80 text-slate-600'
                }`}
              >
                <Search size={16} />
              </div>
              <div>
                <div className="auth-role-title text-[13.5px] font-extrabold text-slate-900">Find a home</div>
                <div className="auth-role-sub text-[11.5px] text-slate-600">Customer / Seeker</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'owner' })}
              className={`auth-role-card flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left backdrop-blur-md transition ${
                form.role === 'owner'
                  ? 'auth-role-card-owner border-ember bg-orange-50/85 ring-2 ring-ember/25'
                  : 'border-white/75 bg-white/50 hover:bg-white/75'
              }`}
            >
              <div
                className={`auth-role-icon grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                  form.role === 'owner' ? 'bg-ember text-white' : 'bg-white/80 text-slate-600'
                }`}
              >
                <Building2 size={16} />
              </div>
              <div>
                <div className="auth-role-title text-[13.5px] font-extrabold text-slate-900">List a property</div>
                <div className="auth-role-sub text-[11.5px] text-slate-600">Owner / Agent</div>
              </div>
            </button>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-bold text-slate-800">Full name</span>
            <div className="relative">
              <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-mid/80" />
              <input
                type="text"
                autoComplete="name"
                placeholder="Ananya Rao"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-2xl border border-white/80 bg-white/65 py-2.5 pl-10 pr-4 text-[14.5px] font-medium text-slate-900 placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-sky-500 focus:bg-white/90 focus:ring-4 focus:ring-sky-500/20"
                required
              />
            </div>
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-bold text-slate-800">Email</span>
              <div className="relative">
                <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-mid/80" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-2xl border border-white/80 bg-white/65 py-2.5 pl-10 pr-3.5 text-[14px] font-medium text-slate-900 placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-sky-500 focus:bg-white/90 focus:ring-4 focus:ring-sky-500/20"
                  required
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-bold text-slate-800">Phone</span>
              <div className="relative">
                <Phone size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-mid/80" />
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-2xl border border-white/80 bg-white/65 py-2.5 pl-10 pr-3.5 text-[14px] font-medium text-slate-900 placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-sky-500 focus:bg-white/90 focus:ring-4 focus:ring-sky-500/20"
                  required
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-bold text-slate-800">Password</span>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-mid/80" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Min 6 chars"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-2xl border border-white/80 bg-white/65 py-2.5 pl-10 pr-10 text-[14px] font-medium text-slate-900 placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-sky-500 focus:bg-white/90 focus:ring-4 focus:ring-sky-500/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-500 hover:text-slate-900"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-bold text-slate-800">Confirm</span>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-mid/80" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full rounded-2xl border border-white/80 bg-white/65 py-2.5 pl-10 pr-3.5 text-[14px] font-medium text-slate-900 placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-sky-500 focus:bg-white/90 focus:ring-4 focus:ring-sky-500/20"
                  required
                />
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0f2942] via-[#1d5b8c] to-[#0284c7] py-3.5 text-[15px] font-bold text-white shadow-[0_12px_28px_rgba(2,132,199,0.34)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
            {!submitting && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="border-t border-white/60 pt-4 text-center text-[14px] font-medium text-slate-700">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-extrabold text-sky-mid underline-offset-4 transition hover:text-sky-500 hover:underline"
          >
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}

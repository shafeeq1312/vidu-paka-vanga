import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../shared/AuthContext';
import { Notice } from '../shared/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter both your email and password.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await login({ email: form.email.trim(), password: form.password });
      const role = data.user.role;
      const isOwnerOrAdminRoute =
        redirectTo.startsWith('/admin') ||
        redirectTo.startsWith('/my-listings') ||
        redirectTo.startsWith('/properties/new') ||
        redirectTo.endsWith('/edit');

      if (role === 'seeker') {
        navigate(!redirectTo || isOwnerOrAdminRoute ? '/' : redirectTo, { replace: true });
      } else if (role === 'admin' && (redirectTo === '/' || !redirectTo)) {
        navigate('/admin', { replace: true });
      } else if (role === 'owner' && redirectTo.startsWith('/admin')) {
        navigate('/', { replace: true });
      } else {
        navigate(redirectTo || '/', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100svh-140px)] w-full items-center justify-center px-4 py-12">
      <div
        className="auth-glass-card w-full max-w-[440px] space-y-6 rounded-[2rem] border border-white/90 p-8 sm:p-10"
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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-3.5 py-1 text-[12px] font-bold text-sky-mid shadow-sm backdrop-blur-md">
            <Sparkles size={13} className="text-ember" />
            NestView Sign In
          </span>
          <h1 className="mt-4 text-[2.1rem] font-extrabold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1.5 text-[14.5px] font-medium text-slate-700/85">
            Sign in to explore 360° tours, saved homes &amp; enquiries.
          </p>
        </div>

        <Notice message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-bold text-slate-800">Email address</span>
            <div className="relative">
              <Mail
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sky-mid/80"
              />
              <input
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-2xl border border-slate-200/90 bg-white/90 py-3 pl-11 pr-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/20"
                required
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-bold text-slate-800">Password</span>
            <div className="relative">
              <Lock
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sky-mid/80"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-2xl border border-slate-200/90 bg-white/90 py-3 pl-11 pr-12 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/20"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-500 transition hover:bg-white/70 hover:text-slate-900"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0f2942] via-[#1d5b8c] to-[#0284c7] py-3.5 text-[15px] font-bold text-white shadow-[0_12px_28px_rgba(2,132,199,0.34)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Log in'}
            {!submitting && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="border-t border-white/60 pt-4 text-center text-[14px] font-medium text-slate-700">
          New to NestView?{' '}
            <Link
            to="/register"
            className="font-extrabold text-sky-mid underline-offset-4 transition hover:text-sky-500 hover:underline"
          >
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

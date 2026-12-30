import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../shared/AuthContext';
import { Notice } from '../shared/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ email: '', password: '' });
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
      if (data.user.role === 'admin' && redirectTo === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100svh-160px)] max-w-[1440px] grid-cols-1 gap-3 p-3 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-2xl bg-indigo-950 lg:block">
        <img
          src="/images/arch-954.jpg"
          alt="Minimalist white wall opening onto a sunlit staircase"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-indigo-950/90 px-8 py-5 text-[15px] text-white backdrop-blur-md">
          <span>Residential listings &amp; spatial dossiers</span>
          <span>NestView</span>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl bg-paper-soft px-6 py-12 ring-1 ring-white/10 md:px-14">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h1 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold leading-tight tracking-tight text-espresso">
              Welcome back
            </h1>
            <p className="mt-2 text-[17px] text-walnut">
              Sign in to manage saved homes, posted listings, and spatial capture specs.
            </p>
          </div>

          <Notice message={error} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[15px] font-medium text-espresso">Email address</span>
              <input
                type="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[15px] font-medium text-espresso">Password</span>
              <input
                type="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                required
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full bg-olive py-3.5 text-[16px] font-semibold text-paper transition hover:bg-olive-dark disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <p className="text-[15px] text-tobacco">
            New to NestView?{' '}
            <Link to="/register" className="font-semibold text-olive underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

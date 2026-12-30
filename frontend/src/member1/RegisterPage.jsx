import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
      navigate('/profile', { replace: true });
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
          src="/images/arch-887.jpg"
          alt="White residential apartment facade with repeating balconies"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-ochre/95 px-8 py-5 text-[15px] font-medium text-white backdrop-blur-md">
          <span>Seekers shortlist homes · Owners supply 3D capture data</span>
          <span>NestView</span>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl bg-paper-soft px-6 py-12 ring-1 ring-white/10 md:px-14">
        <div className="w-full max-w-lg space-y-6">
          <div>
            <h1 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold leading-tight tracking-tight text-espresso">
              Create your account
            </h1>
            <p className="mt-2 text-[17px] text-walnut">
              Choose whether you are searching for a home or listing properties.
            </p>
          </div>

          <Notice message={error} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'seeker' })}
                className={`rounded-xl p-4 text-left transition cursor-pointer ${
                  form.role === 'seeker' ? 'bg-olive text-white' : 'bg-paper text-espresso hover:bg-paper-deep'
                }`}
              >
                <div className="text-[16px] font-semibold">Find a home</div>
                <div className={`mt-0.5 text-[13px] ${form.role === 'seeker' ? 'text-white/90' : 'text-slate-300'}`}>
                  Search, save &amp; upload anytime
                </div>
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'owner' })}
                className={`rounded-xl p-4 text-left transition cursor-pointer ${
                  form.role === 'owner' ? 'bg-ochre text-white' : 'bg-paper text-espresso hover:bg-paper-deep'
                }`}
              >
                <div className="text-[16px] font-semibold">List a property</div>
                <div className={`mt-0.5 text-[13px] ${form.role === 'owner' ? 'text-white/90' : 'text-slate-300'}`}>
                  Upload &amp; add 3D specs
                </div>
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[15px] font-medium text-espresso">Full name</span>
              <input
                type="text"
                placeholder="Ananya Rao"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                required
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Email</span>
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
                <span className="text-[15px] font-medium text-espresso">Phone</span>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                  required
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Password</span>
                <input
                  type="password"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Confirm password</span>
                <input
                  type="password"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                  required
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full bg-olive py-3.5 text-[16px] font-semibold text-paper transition hover:bg-olive-dark disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-[15px] text-tobacco">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-olive underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

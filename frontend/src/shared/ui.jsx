import { useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Heart, Home, Info, LogOut, Mail, Menu, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useAuth } from './AuthContext';

export function Loading({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sand text-base" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-paper-deep border-t-olive" />
      <span>{label}</span>
    </div>
  );
}

export function Notice({ message, variant = 'error' }) {
  if (!message) return null;
  const styles =
    variant === 'success'
      ? 'bg-emerald-950/80 text-emerald-300 ring-1 ring-emerald-500/30'
      : variant === 'info'
        ? 'bg-paper-deep text-espresso ring-1 ring-white/10'
        : 'bg-rose-950/80 text-rose-200 ring-1 ring-rose-500/35';
  const Icon = variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-[15px] leading-snug ${styles}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

const STATUS_STYLE = {
  approved: 'bg-emerald-600 text-white',
  active: 'bg-emerald-600 text-white',
  resolved: 'bg-emerald-600 text-white',
  ready_for_conversion: 'bg-emerald-600 text-white',
  published: 'bg-emerald-600 text-white',
  rent: 'bg-olive text-white',
  sale: 'bg-ochre text-white',
  pending: 'bg-amber-400 text-slate-950',
  needs_capture: 'bg-amber-400 text-slate-950',
  open: 'bg-amber-400 text-slate-950',
  rejected: 'bg-rust text-white',
  suspended: 'bg-rust text-white',
  sold: 'bg-slate-600 text-white',
  rented: 'bg-slate-600 text-white',
  hidden: 'bg-paper-deep text-espresso',
  draft: 'bg-paper-deep text-espresso',
  not_started: 'bg-paper-deep text-espresso',
  dismissed: 'bg-paper-deep text-espresso',
  unavailable: 'bg-paper-deep text-espresso',
};

export function StatusLabel({ status, label }) {
  const cls = STATUS_STYLE[String(status).toLowerCase()] || 'bg-paper-deep text-espresso';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold capitalize leading-none ${cls}`}>
      {label || String(status).replace(/_/g, ' ')}
    </span>
  );
}

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading label="Checking account" />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24">
        <div className="rounded-2xl bg-paper-soft p-10 ring-1 ring-white/10">
          <h2 className="text-3xl font-semibold text-espresso">Access restricted</h2>
          <p className="mt-3 text-base text-walnut">
            Your current role ({user.role}) does not have permission to view this page.
          </p>
          <Link
            to="/"
            className="glass-btn-accent mt-6 inline-flex h-11 items-center px-6 text-[15px] font-semibold"
          >
            Return home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}

export function Header() {
  const { user, unreadNotifications, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = () => setOpen(false);
  const handleLogout = async () => {
    await logout();
    close();
    navigate('/');
  };

  const navCls = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition ${
      isActive
        ? 'bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_rgba(3,6,20,0.3)]'
        : 'text-slate-200 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 px-3 pt-2.5 pb-1 [font-family:var(--font-modern)] md:px-6">
      <div className="glass-bar mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 rounded-full px-3 pl-4 md:px-4 md:pl-5">
        <Link to="/" onClick={close} className="inline-flex items-center gap-2.5 text-[18px] font-bold tracking-tight text-white [font-family:var(--font-display)]">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-violet-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
            <Home size={15} />
          </span>
          <span>NestView</span>
        </Link>

        {/* Minimal essential top navigation */}
        <nav className="hidden items-center gap-1 rounded-full bg-white/5 p-1 ring-1 ring-white/10 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navCls}>
            <Home size={14} /> Home
          </NavLink>
          <NavLink to="/properties" className={navCls}>
            <Search size={14} /> Search
          </NavLink>
          {user && (
            <NavLink to="/saved" className={navCls}>
              <Heart size={14} /> Saved
            </NavLink>
          )}
          {user && (
            <NavLink to="/enquiries" className={navCls}>
              <Mail size={14} /> Enquiries
            </NavLink>
          )}
          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={navCls}>
              <ShieldCheck size={14} /> Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/properties/new"
            className="glass-btn-accent inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-semibold"
          >
            <Plus size={14} /> Upload House
          </Link>
          {user ? (
            <>
              <Link
                to="/profile"
                className="glass-btn inline-flex h-9 items-center gap-2 px-3.5 text-[13px] font-semibold"
              >
                <span>{user.name.split(' ')[0]}</span>
                {unreadNotifications > 0 && (
                  <span className="rounded-full bg-ember px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="glass-btn inline-grid h-9 w-9 place-items-center"
              >
                <LogOut size={14} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="glass-btn inline-flex h-9 items-center px-4 text-[13px] font-semibold">
                Log in
              </Link>
              <Link to="/register" className="glass-btn-dark inline-flex h-9 items-center px-4 text-[13px] font-semibold">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="glass-btn inline-grid h-9 w-9 place-items-center md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {open && (
        <div className="glass-bar mx-auto mt-2 flex max-w-[1380px] flex-col gap-1.5 rounded-3xl p-3 md:hidden">
          <NavLink to="/" end onClick={close} className={navCls}>Home</NavLink>
          <NavLink to="/properties" onClick={close} className={navCls}>Search Homes</NavLink>
          {user && <NavLink to="/saved" onClick={close} className={navCls}>Saved</NavLink>}
          {user && <NavLink to="/enquiries" onClick={close} className={navCls}>Enquiries</NavLink>}
          {user && <NavLink to="/my-listings" onClick={close} className={navCls}>My Houses</NavLink>}
          <NavLink to="/explore" onClick={close} className={navCls}>360° &amp; Maps</NavLink>
          <NavLink to="/studio" onClick={close} className={navCls}>AI Studio</NavLink>
          <Link to="/properties/new" onClick={close} className="glass-btn-accent mt-1 py-2.5 text-center text-[14px] font-semibold">
            Upload House
          </Link>
          {user && user.role === 'admin' && (
            <NavLink to="/admin" onClick={close} className={navCls}>Admin</NavLink>
          )}
          {user ? (
            <div className="mt-1 flex items-center justify-between rounded-full bg-white/10 px-4 py-2">
              <Link to="/profile" onClick={close} className="text-[14px] font-semibold text-white">
                {user.name} {unreadNotifications > 0 ? `(${unreadNotifications})` : ''}
              </Link>
              <button type="button" onClick={handleLogout} className="glass-btn px-3 py-1 text-[13px] font-semibold">
                Sign out
              </button>
            </div>
          ) : (
            <div className="mt-1 flex gap-2">
              <Link to="/login" onClick={close} className="glass-btn flex-1 py-2 text-center text-[14px] font-semibold">
                Log in
              </Link>
              <Link to="/register" onClick={close} className="glass-btn-dark flex-1 py-2 text-center text-[14px] font-semibold">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#060a1c] px-5 pb-8 pt-14 md:px-8">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-4 text-[14px] text-slate-400 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div className="font-semibold text-white">NestView 3D Property Platform</div>
        <div className="flex flex-wrap gap-5 text-slate-300">
          <Link to="/" className="hover:text-white hover:underline">Home</Link>
          <Link to="/properties" className="hover:text-white hover:underline">Search</Link>
          <Link to="/explore" className="hover:text-white hover:underline">Map &amp; 360°</Link>
          <Link to="/studio" className="hover:text-white hover:underline">AI Studio</Link>
          <Link to="/properties/new" className="hover:text-white hover:underline">Upload House</Link>
        </div>
        <div className="md:text-right">© 2026 NestView</div>
      </div>
    </footer>
  );
}

import { useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, CheckCircle2, Compass, Heart, Home, Info, LogOut, Menu, Plus, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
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
      ? 'bg-moss-soft text-olive'
      : variant === 'info'
        ? 'bg-paper-deep text-espresso'
        : 'bg-rust-soft text-rust';
  const Icon = variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 px-4 py-3 text-[15px] leading-snug ${styles}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

const STATUS_STYLE = {
  approved: 'bg-olive text-paper',
  active: 'bg-olive text-paper',
  resolved: 'bg-olive text-paper',
  ready_for_conversion: 'bg-olive text-paper',
  published: 'bg-olive text-paper',
  rent: 'bg-olive text-paper',
  sale: 'bg-tobacco text-paper',
  pending: 'bg-ochre text-espresso',
  needs_capture: 'bg-ochre text-espresso',
  open: 'bg-ochre text-espresso',
  rejected: 'bg-rust text-paper',
  suspended: 'bg-rust text-paper',
  sold: 'bg-walnut text-paper',
  rented: 'bg-walnut text-paper',
  hidden: 'bg-paper-deep text-espresso',
  draft: 'bg-paper-deep text-espresso',
  not_started: 'bg-paper-deep text-espresso',
  dismissed: 'bg-paper-deep text-espresso',
  unavailable: 'bg-paper-deep text-espresso',
};

export function StatusLabel({ status, label }) {
  const cls = STATUS_STYLE[String(status).toLowerCase()] || 'bg-paper-deep text-espresso';
  return (
    <span className={`inline-flex items-center px-2.5 py-1 text-[13px] font-medium capitalize leading-none ${cls}`}>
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
        <div className="bg-paper-soft p-10">
          <h2 className="text-3xl font-semibold text-espresso">Access restricted</h2>
          <p className="mt-3 text-base text-walnut">
            Your current role ({user.role}) does not have permission to view this page.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex h-11 items-center bg-olive px-5 text-[15px] font-medium text-paper transition hover:bg-olive-dark"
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
        ? 'bg-white/85 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_3px_10px_rgba(15,23,42,0.08)]'
        : 'text-slate-700 hover:bg-white/50 hover:text-slate-950'
    }`;

  return (
    <header className="sticky top-0 z-40 px-3 pt-2.5 pb-1 [font-family:var(--font-modern)] md:px-6">
      <div className="glass-bar mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 rounded-full px-3 pl-4 md:px-4 md:pl-5">
        <Link to="/" onClick={close} className="inline-flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900/80 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
            <Home size={15} />
          </span>
          <span>NestView</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full bg-white/30 p-1 ring-1 ring-white/55 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navCls}>
            <Home size={14} /> Home
          </NavLink>
          <NavLink to="/properties" className={navCls}>
            <Search size={14} /> Homes
          </NavLink>
          <NavLink to="/explore" className={navCls}>
            <Compass size={14} /> 360° &amp; Maps
          </NavLink>
          <NavLink to="/studio" className={navCls}>
            <Sparkles size={14} /> AI Studio
          </NavLink>
          {user && (
            <NavLink to="/saved" className={navCls}>
              <Heart size={14} /> Saved
            </NavLink>
          )}
          {user && (
            <NavLink to="/my-listings" className={navCls}>
              <Building2 size={14} /> My Houses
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
          <NavLink to="/properties" onClick={close} className={navCls}>Homes</NavLink>
          {user && <NavLink to="/saved" onClick={close} className={navCls}>Saved</NavLink>}
          {user && <NavLink to="/my-listings" onClick={close} className={navCls}>My Houses</NavLink>}
          <Link to="/properties/new" onClick={close} className="glass-btn-accent mt-1 py-2.5 text-center text-[14px] font-semibold">
            Upload House
          </Link>
          {user && user.role === 'admin' && (
            <NavLink to="/admin" onClick={close} className={navCls}>Admin</NavLink>
          )}
          {user ? (
            <div className="mt-1 flex items-center justify-between rounded-full bg-white/45 px-4 py-2">
              <Link to="/profile" onClick={close} className="text-[14px] font-semibold text-slate-900">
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
    <footer className="bg-paper px-5 pb-8 pt-24 md:px-8">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-4 text-[14px] text-tobacco md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div>NestView residential index</div>
        <div className="flex flex-wrap gap-6 text-espresso">
          <Link to="/" className="hover:underline">Home</Link>
          <Link to="/properties?listingType=rent" className="hover:underline">Rent</Link>
          <Link to="/properties?listingType=sale" className="hover:underline">Buy</Link>
          <Link to="/register" className="hover:underline">List a home</Link>
        </div>
        <div className="md:text-right">2026 NestView</div>
      </div>
    </footer>
  );
}

import { useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, CheckCircle2, Compass, Heart, Home, Info, LogOut, Menu, MessageSquare, Moon, Plus, Search, ShieldCheck, Sparkles, Sun, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { getMediaUrl } from './api';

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
      className={`flex items-start gap-3 rounded-2xl border border-black/5 px-4 py-3 text-[14px] font-medium leading-snug ${styles}`}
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
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold capitalize leading-none ${cls}`}>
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
      <div className="mx-auto max-w-xl px-6 py-24">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-[0_14px_38px_rgba(15,23,42,0.07)]">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-sky-soft text-sky-mid">
            <ShieldCheck size={28} />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">Access restricted</h2>
          <p className="mt-2.5 text-[15px] text-slate-500">
            Your current role (<strong className="capitalize text-slate-800">{user.role}</strong>) does not have permission to open this page.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-sky-deep px-6 text-[14px] font-bold text-white transition hover:bg-sky-mid"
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
  const { isDark, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const canManageListings = user && (user.role === 'owner' || user.role === 'admin');
  const close = () => setOpen(false);
  const handleLogout = async () => {
    await logout();
    close();
    navigate('/');
  };

  const navCls = ({ isActive }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-all duration-200 ${
      isActive
        ? 'nav-pill-active text-slate-900 shadow-[inset_0_1.5px_0_rgba(255,255,255,1),0_4px_14px_rgba(15,41,66,0.14)]'
        : 'nav-pill-idle text-slate-700 hover:bg-white/60 hover:text-slate-950'
    }`;

  return (
    <header className="sticky top-0 z-40 px-3 pt-2.5 pb-1 [font-family:var(--font-modern)] md:px-6">
      <div className="glass-bar mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-2 rounded-full px-3 pl-4 md:px-4 md:pl-5">
        <Link to="/" onClick={close} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[17px] font-extrabold tracking-tight text-slate-900">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-900/80 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
            <Home size={15} />
          </span>
          <span>NestView</span>
        </Link>

        <nav className="nav-capsule hidden items-center gap-1 rounded-full p-1 lg:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navCls}>
            <Home size={14} className="shrink-0" /> Home
          </NavLink>
          <NavLink to="/explore" className={navCls}>
            <Compass size={14} className="shrink-0" /> Explore
          </NavLink>
          {user && (
            <NavLink to="/studio" className={navCls}>
              <Sparkles size={14} className="shrink-0" /> AI Studio
            </NavLink>
          )}
          {user && (
            <NavLink to="/enquiries" className={navCls}>
              <MessageSquare size={14} className="shrink-0" /> Enquiries
            </NavLink>
          )}
          {user && (
            <NavLink to="/saved" className={navCls}>
              <Heart size={14} className="shrink-0" /> Saved
            </NavLink>
          )}
          {canManageListings && (
            <NavLink to="/my-listings" className={navCls}>
              <Building2 size={14} className="shrink-0" /> My Houses
            </NavLink>
          )}
          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={navCls}>
              <ShieldCheck size={14} className="shrink-0" /> Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="glass-btn inline-grid h-9 w-9 place-items-center"
          >
            {isDark ? <Sun size={15} className="text-amber-300" /> : <Moon size={15} />}
          </button>
          {canManageListings && (
            <Link
              to="/properties/new"
              className="glass-btn-accent inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 text-[13px] font-semibold"
            >
              <Plus size={14} className="shrink-0" /> Upload House
            </Link>
          )}
          {user ? (
            <>
              <Link
                to="/profile"
                title={user.name}
                aria-label={`Profile: ${user.name}`}
                className="nav-avatar-btn relative inline-grid h-9 w-9 shrink-0 place-items-center overflow-visible rounded-full text-[13.5px] font-extrabold uppercase tracking-wide transition hover:scale-105 active:scale-95"
              >
                {user.avatarUrl ? (
                  <img
                    src={getMediaUrl(user.avatarUrl)}
                    alt={user.name}
                    className="h-full w-full rounded-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      const fallback = e.currentTarget.nextElementSibling;
                      if (fallback) fallback.style.display = 'inline';
                    }}
                  />
                ) : null}
                <span style={{ display: user.avatarUrl ? 'none' : 'inline' }}>
                  {String(user.name || 'U').trim().charAt(0).toUpperCase()}
                </span>
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white/80">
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

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="glass-btn inline-grid h-9 w-9 shrink-0 place-items-center"
          >
            {isDark ? <Sun size={15} className="text-amber-300" /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="glass-btn inline-grid h-9 w-9 shrink-0 place-items-center"
            aria-label="Toggle menu"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="glass-bar mx-auto mt-2 flex max-w-[1380px] flex-col gap-1.5 rounded-3xl p-3 lg:hidden">
          <NavLink to="/" end onClick={close} className={navCls}>Home</NavLink>
          <NavLink to="/explore" onClick={close} className={navCls}>Explore (360° &amp; Maps)</NavLink>
          {user && <NavLink to="/studio" onClick={close} className={navCls}>AI Studio</NavLink>}
          {user && <NavLink to="/enquiries" onClick={close} className={navCls}>Enquiries &amp; Visits</NavLink>}
          {user && <NavLink to="/saved" onClick={close} className={navCls}>Saved</NavLink>}
          {canManageListings && <NavLink to="/my-listings" onClick={close} className={navCls}>My Houses</NavLink>}
          {canManageListings && (
            <Link to="/properties/new" onClick={close} className="glass-btn-accent mt-1 py-2.5 text-center text-[14px] font-semibold">
              Upload House
            </Link>
          )}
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
  const { user } = useAuth();
  const canManageListings = user && (user.role === 'owner' || user.role === 'admin');
  return (
    <footer className="mt-16 border-t border-white/75 bg-white/65 px-5 py-10 backdrop-blur-xl md:px-8 [font-family:var(--font-modern)]">
      <div className="mx-auto flex max-w-[1380px] flex-col items-center justify-between gap-5 text-[14px] text-slate-500 md:flex-row">
        <div className="flex items-center gap-2.5 font-extrabold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-sky-deep text-white">
            <Home size={14} />
          </span>
          <span>NestView</span>
          <span className="font-medium text-slate-400">· Smart Homes &amp; 360° Tours</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 font-semibold text-slate-600">
          <Link to="/" className="transition hover:text-sky-mid">Home</Link>
          <Link to="/explore" className="transition hover:text-sky-mid">Explore</Link>
          {user ? (
            <>
              <Link to="/studio" className="transition hover:text-sky-mid">AI Studio</Link>
              <Link to="/saved" className="transition hover:text-sky-mid">Saved</Link>
              {canManageListings && (
                <Link to="/properties/new" className="transition hover:text-sky-mid">Upload House</Link>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className="transition hover:text-sky-mid">Log in</Link>
              <Link to="/register" className="transition hover:text-sky-mid">Sign up</Link>
            </>
          )}
        </div>
        <div className="text-[13px] text-slate-400">© 2026 NestView</div>
      </div>
    </footer>
  );
}

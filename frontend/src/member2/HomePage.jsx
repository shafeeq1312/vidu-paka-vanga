import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bath,
  BedDouble,
  Compass,
  Eye,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Move3d,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { useTheme } from '../shared/ThemeContext';
import { useWeather } from '../shared/WeatherContext';
import { Loading, Notice } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';

const HouseScene3D = lazy(() => import('./HouseScene3D'));

const ROOM_SPOTS = [
  { id: 'garden', label: 'Garden', group: 'Outside' },
  { id: 'pool', label: 'Pool', group: 'Outside' },
  { id: 'backyard', label: 'Backyard', group: 'Outside' },
  { id: 'foyer', label: 'Foyer', group: 'Ground' },
  { id: 'living', label: 'Living', group: 'Ground' },
  { id: 'dining', label: 'Dining', group: 'Ground' },
  { id: 'kitchen', label: 'Kitchen', group: 'Ground' },
  { id: 'study', label: 'Study', group: 'Ground' },
  { id: 'landing', label: 'Upper Hall', group: 'Upper' },
  { id: 'master', label: 'Master Bed', group: 'Upper' },
  { id: 'bedroom2', label: 'Bedroom 2', group: 'Upper' },
  { id: 'bathroom', label: 'Bathroom', group: 'Upper' },
  { id: 'balcony', label: 'Balcony', group: 'Upper' },
  { id: 'rooftop', label: 'Rooftop', group: 'Roof' },
];

function BackgroundFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#cce4f7] via-[#edf4fb] to-white">
      <img
        src="/images/arch-1081.jpg"
        alt="Modern architectural house"
        className="h-full w-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-white/85 via-white/45 to-transparent" />
    </div>
  );
}

function useReveal(threshold = 0.14) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || !('IntersectionObserver' in window)
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, visible]);

  return [ref, visible];
}

export default function HomePage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { mood } = useWeather();
  const useLightHeroText = isDark || mood === 'night' || mood === 'rain';
  const navigate = useNavigate();
  const sceneRef = useRef(null);

  const [query, setQuery] = useState('');
  const [listingType, setListingType] = useState('');
  const [homes, setHomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);

  const [expanded, setExpanded] = useState(false);
  const [viewMode, setViewMode] = useState('human');
  const [cutaway, setCutaway] = useState(false);
  const [activeSpot, setActiveSpot] = useState('foyer');

  const [listingsRef, listingsVisible] = useReveal(0.1);
  const [featuresRef, featuresVisible] = useReveal(0.12);
  const [ctaRef, ctaVisible] = useReveal(0.15);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest('/api/properties?limit=6&sort=newest');
        if (!cancelled) {
          setHomes(data.items || []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const isReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isReduced) return undefined;

    let ticking = false;
    const onScroll = () => {
      if (ticking || expanded) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(window.innerHeight, 600)));
        setScrollProgress(progress);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  const openExplorer = (spotId = 'foyer', mode = 'human') => {
    setViewMode(mode);
    if (spotId === 'rooftop') setCutaway(false);
    setActiveSpot(spotId);
    setExpanded(true);
    window.setTimeout(() => {
      sceneRef.current?.teleportTo(spotId);
    }, 60);
  };

  const selectSpot = (spotId) => {
    setViewMode('human');
    if (spotId === 'rooftop') setCutaway(false);
    setActiveSpot(spotId);
    sceneRef.current?.teleportTo(spotId);
  };

  const holdMove = (dir, active) => {
    sceneRef.current?.setVirtualMove(dir, active);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (query.trim()) qs.set('q', query.trim());
    if (listingType) qs.set('listingType', listingType);
    navigate(qs.toString() ? `/explore?${qs.toString()}` : '/explore');
  };

  const handleToggleFav = async (propertyId) => {
    if (!user) {
      navigate('/login', { state: { from: '/' } });
      return;
    }
    try {
      const data = await apiRequest(`/api/properties/${propertyId}/favourite`, { method: 'POST' });
      const nextSaved = typeof data.saved === 'boolean' ? data.saved : Boolean(data.isFavourite);
      setHomes((prev) =>
        prev.map((p) => (p._id === propertyId ? { ...p, isFavourite: nextSaved } : p))
      );
      window.dispatchEvent(new CustomEvent('nestview:saved-changed'));
    } catch (err) {
      setError(err.message);
    }
  };

  const currentSpotObj = ROOM_SPOTS.find((r) => r.id === activeSpot) || ROOM_SPOTS[3];

  return (
    <div className="overflow-x-clip bg-hero-bg text-ink-dark [font-family:var(--font-modern)]">
      {/* 1. Full-Viewport Daylight 3D Hero (floating glass navbar overlaps seamlessly) */}
      <section className="relative -mt-[70px] min-h-[100svh] w-full overflow-hidden pt-[70px]">
        {/* Live 3D World Container */}
        <div
          className={
            expanded
              ? 'fixed inset-0 z-50 h-[100svh] w-screen bg-[#b9ddf7]'
              : 'absolute inset-0 z-0 h-full w-full'
          }
        >
          <Suspense fallback={<BackgroundFallback />}>
            <HouseScene3D
              ref={sceneRef}
              expanded={expanded}
              viewMode={viewMode}
              cutaway={cutaway}
              activeSpot={activeSpot}
              scrollProgress={scrollProgress}
              onRequestExpand={() => openExplorer('foyer', 'human')}
              onSpotArrive={(id) => setActiveSpot(id)}
            />
          </Suspense>

          {!expanded && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-colors duration-700 ${
                mood === 'night'
                  ? 'bg-gradient-to-r from-[#060f1d]/92 via-[#09182c]/58 to-transparent lg:via-[#09182c]/34'
                  : mood === 'rain'
                  ? 'bg-gradient-to-r from-[#1e293b]/88 via-[#334155]/52 to-transparent lg:via-[#334155]/28'
                  : mood === 'sunset'
                  ? isDark
                    ? 'bg-gradient-to-r from-[#2b1730]/88 via-[#4a2634]/48 to-transparent lg:via-[#4a2634]/24'
                    : 'bg-gradient-to-r from-[#fff3e4]/88 via-[#ffe4c4]/48 to-transparent lg:via-[#ffe4c4]/22'
                  : mood === 'morning'
                  ? isDark
                    ? 'bg-gradient-to-r from-[#0a1829]/88 via-[#11243b]/52 to-transparent lg:via-[#11243b]/26'
                    : 'bg-gradient-to-r from-[#fff7eb]/90 via-[#f0f7fc]/50 to-transparent lg:via-[#f0f7fc]/24'
                  : isDark
                  ? 'bg-gradient-to-r from-[#07101c]/90 via-[#0a1829]/52 to-transparent lg:via-[#0a1829]/28'
                  : 'bg-gradient-to-r from-[#f4f8fc]/90 via-[#f4f8fc]/55 to-transparent lg:via-[#f4f8fc]/30'
              }`}
            />
          )}

          {/* FULLSCREEN EXPLORER HUD (lightweight translucent panels to avoid WebGL compositing lag!) */}
          {expanded && (
            <>
              <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-wrap items-center justify-between gap-3 p-4 md:p-6">
                <div className="glass-hud pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2 text-white">
                  <div className="grid h-8 w-8 place-items-center rounded-full bg-sky-500/80">
                    <Compass size={16} />
                  </div>
                  <div className="pr-1">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-sky-100/80">
                      {viewMode === 'human' ? `${currentSpotObj.group} · Human View` : 'Bird’s-Eye Orbit'}
                    </div>
                    <div className="text-sm font-bold leading-tight">
                      {viewMode === 'human' ? currentSpotObj.label : cutaway ? 'Dollhouse Cutaway' : 'Exterior View'}
                    </div>
                  </div>
                </div>

                <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                  <div className="glass-hud flex rounded-full p-1 text-white">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('human');
                        setCutaway(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                        viewMode === 'human' ? 'bg-white/90 text-slate-900' : 'text-white/90 hover:bg-white/15'
                      }`}
                    >
                      <User size={14} /> Human View
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('orbit')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                        viewMode === 'orbit' ? 'bg-white/90 text-slate-900' : 'text-white/90 hover:bg-white/15'
                      }`}
                    >
                      <Eye size={14} /> Orbit View
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCutaway((c) => !c)}
                    className={`${cutaway ? 'glass-btn-accent' : 'glass-btn-dark'} inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold`}
                  >
                    <Layers size={14} /> {cutaway ? 'Show Roof' : 'Cutaway Roof'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    className="glass-btn inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-bold"
                  >
                    <Minimize2 size={14} /> Exit (Esc)
                  </button>
                </div>
              </div>

              <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col gap-3 p-4 md:flex-row md:items-end md:justify-between md:p-6">
                <div className="glass-hud pointer-events-auto max-w-full overflow-x-auto rounded-3xl p-2">
                  <div className="flex w-max items-center gap-1.5">
                    {ROOM_SPOTS.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => selectSpot(room.id)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition cursor-pointer ${
                          activeSpot === room.id && viewMode === 'human'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'bg-white/12 text-white hover:bg-white/25'
                        }`}
                      >
                        {room.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 px-2 text-[11px] text-white/80">
                    {viewMode === 'human'
                      ? 'Drag to look 360° · WASD / Arrows to walk · Climb stairs to upper floor · Shift to run'
                      : 'Drag to rotate · Scroll to zoom · Toggle Cutaway Roof to inspect rooms'}
                  </div>
                </div>

                {viewMode === 'human' && (
                  <div
                    className="glass-hud pointer-events-auto grid w-fit grid-cols-3 gap-1.5 self-end rounded-3xl p-2 text-white"
                    aria-label="Walk controls"
                  >
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => holdMove('forward', true)}
                      onPointerUp={() => holdMove('forward', false)}
                      onPointerLeave={() => holdMove('forward', false)}
                      onPointerCancel={() => holdMove('forward', false)}
                      aria-label="Walk forward"
                      className="grid h-10 w-10 place-items-center rounded-full bg-white/20 hover:bg-white/40 active:bg-sky-500/80 cursor-pointer"
                    >
                      <ArrowUp size={17} />
                    </button>
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => holdMove('left', true)}
                      onPointerUp={() => holdMove('left', false)}
                      onPointerLeave={() => holdMove('left', false)}
                      onPointerCancel={() => holdMove('left', false)}
                      aria-label="Walk left"
                      className="grid h-10 w-10 place-items-center rounded-full bg-white/20 hover:bg-white/40 active:bg-sky-500/80 cursor-pointer"
                    >
                      <ArrowLeft size={17} />
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => holdMove('back', true)}
                      onPointerUp={() => holdMove('back', false)}
                      onPointerLeave={() => holdMove('back', false)}
                      onPointerCancel={() => holdMove('back', false)}
                      aria-label="Walk backward"
                      className="grid h-10 w-10 place-items-center rounded-full bg-white/20 hover:bg-white/40 active:bg-sky-500/80 cursor-pointer"
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => holdMove('right', true)}
                      onPointerUp={() => holdMove('right', false)}
                      onPointerLeave={() => holdMove('right', false)}
                      onPointerCancel={() => holdMove('right', false)}
                      aria-label="Walk right"
                      className="grid h-10 w-10 place-items-center rounded-full bg-white/20 hover:bg-white/40 active:bg-sky-500/80 cursor-pointer"
                    >
                      <ArrowRight size={17} />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Hero Foreground Copy & Search */}
        {!expanded && (
          <div className="pointer-events-none relative z-10 mx-auto flex min-h-[calc(100svh-70px)] max-w-[1380px] flex-col justify-center px-5 py-12 md:px-10">
            <div
              className="pointer-events-auto max-w-xl space-y-6 transition-transform duration-300"
              style={{ transform: `translateY(${scrollProgress * -24}px)` }}
            >
              <div className="glass-btn inline-flex items-center gap-2 px-4 py-1.5 text-[13px] font-semibold !cursor-default">
                <Sparkles size={14} className="text-ember" />
                <span>Interactive 3D Real Estate World</span>
              </div>

              <h1
                className={`text-[clamp(2.35rem,4.6vw,4.15rem)] font-extrabold leading-[1.05] tracking-[-0.03em] transition-colors duration-500 ${
                  useLightHeroText
                    ? 'text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]'
                    : mood === 'sunset'
                    ? 'text-[#2c1527]'
                    : 'text-slate-900'
                }`}
              >
                Find Your Perfect Place to Call Home
              </h1>

              <p
                className={`max-w-lg text-[17px] font-medium leading-relaxed transition-colors duration-500 md:text-[18px] ${
                  useLightHeroText
                    ? 'text-sky-100/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]'
                    : mood === 'sunset'
                    ? 'text-[#4a2634]'
                    : 'text-slate-700'
                }`}
              >
                Search real houses and apartments for rent or sale—then click the sunlit 3D house behind this screen to expand it and walk through every room.
              </p>

              {/* Frosted Glass Search Card */}
              <form
                onSubmit={handleSearch}
                className="glass-bar rounded-[2rem] p-3"
              >
                <div className="mb-2.5 flex gap-1.5 px-1">
                  {[
                    { value: '', label: 'All' },
                    { value: 'rent', label: 'For Rent' },
                    { value: 'sale', label: 'For Sale' },
                  ].map((tab) => (
                    <button
                      key={tab.label}
                      type="button"
                      onClick={() => setListingType(tab.value)}
                      className={`px-4 py-1.5 text-[13px] font-semibold ${
                        listingType === tab.value ? 'glass-btn-dark' : 'glass-btn'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="City, locality, or apartment..."
                      aria-label="Search properties"
                      className="w-full rounded-full border border-white/75 bg-white/70 py-3 pl-11 pr-4 text-[15px] text-slate-900 placeholder:text-slate-500 outline-none transition focus:bg-white focus:ring-2 focus:ring-sky-500/50"
                    />
                  </div>
                  <button
                    type="submit"
                    className="glass-btn-accent inline-flex items-center justify-center gap-2 px-6 py-3 text-[15px] font-bold"
                  >
                    <Search size={16} /> Search
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-3">
                {user && (user.role === 'owner' || user.role === 'admin') ? (
                  <>
                    <Link
                      to="/properties/new"
                      className="glass-btn-accent inline-flex items-center gap-2 px-6 py-3 text-[15px] font-bold"
                    >
                      <Plus size={17} /> Upload House (Rent / Sale)
                    </Link>
                    <Link
                      to="/explore"
                      className="glass-btn inline-flex items-center gap-2 px-6 py-3 text-[15px] font-bold"
                    >
                      Explore 38 Districts <ArrowRight size={16} />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/explore"
                      className="glass-btn-accent inline-flex items-center gap-2 px-6 py-3 text-[15px] font-bold"
                    >
                      Explore 38 Districts <ArrowRight size={16} />
                    </Link>
                    {!user && (
                      <Link
                        to="/register?role=owner"
                        className="glass-btn inline-flex items-center gap-2 px-5 py-3 text-[15px] font-bold"
                      >
                        <Plus size={16} /> List your property
                      </Link>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => openExplorer('foyer', 'human')}
                  className="glass-btn-dark inline-flex items-center gap-2 px-5 py-3 text-[15px] font-bold"
                >
                  <Move3d size={17} className="text-sky-300" /> 3D House View
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openExplorer('living', 'human')}
              className="glass-btn pointer-events-auto absolute right-6 top-6 z-20 hidden items-center gap-2 px-4 py-2 text-[13px] font-bold lg:inline-flex"
            >
              <Maximize2 size={14} />
              <span>Click the 3D house to walk inside</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. Real Property Showcase (from existing GET /api/properties API) */}
      <section
        ref={listingsRef}
        className="mx-auto max-w-[1380px] px-5 py-20 md:px-10 md:py-24"
      >
        <div
          className={`mb-10 flex flex-wrap items-end justify-between gap-4 transition-all duration-700 ${
            listingsVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
          }`}
        >
          <div>
            <span className="inline-block rounded-full bg-sky-soft px-3.5 py-1 text-[12px] font-bold uppercase tracking-wide text-sky-mid">
              Featured Listings
            </span>
            <h2 className="mt-3 text-[clamp(1.85rem,3.2vw,2.75rem)] font-extrabold tracking-tight text-slate-900">
              Recently Added Properties
            </h2>
            <p className="mt-2 max-w-xl text-[16px] text-slate-600">
              Click any home below for full details, live <strong>360° Room Tour</strong>, <strong>3D Walkthrough</strong>, <strong>Map &amp; Nearby Places</strong>, Enquiries, and AI Interior Design.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/explore"
              className="glass-btn-accent inline-flex items-center gap-2 px-5 py-2.5 text-[14px] font-bold"
            >
              Explore 38 Districts (360° &amp; Maps) <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <Notice message={error} />

        {loading ? (
          <Loading label="Loading properties..." />
        ) : homes.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-14 text-center shadow-sm">
            <h3 className="text-2xl font-bold text-slate-900">No approved properties yet</h3>
            <p className="mt-2 text-[16px] text-slate-600">
              Be the first to share a home with the NestView community.
            </p>
            <Link
              to={user?.role === 'owner' || user?.role === 'admin' ? '/properties/new' : user ? '/profile' : '/register?role=owner'}
              className="glass-btn-accent mt-6 inline-flex items-center gap-2 px-6 py-3 text-[15px] font-bold"
            >
              <Plus size={16} />
              {user?.role === 'owner' || user?.role === 'admin'
                ? 'Upload a house'
                : user
                  ? 'Update role to list a home'
                  : 'List your property'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {homes.map((home, idx) => {
              const cover = home.images?.[0] ? getMediaUrl(home.images[0]) : PLACEHOLDER_SVG;
              return (
                <article
                  key={home._id}
                  style={{ transitionDelay: `${Math.min(idx * 70, 350)}ms` }}
                  className={`group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(15,23,42,0.06)] transition-all duration-700 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(15,23,42,0.11)] ${
                    listingsVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                  }`}
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    <Link to={`/properties/${home._id}`}>
                      <img
                        src={cover}
                        alt={home.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = PLACEHOLDER_SVG;
                        }}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-3 py-1 text-[12px] font-bold text-white shadow-sm ${
                          home.listingType === 'rent' ? 'bg-slate-900/80' : 'bg-ember/90'
                        }`}
                      >
                        {home.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                      </span>
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
                        360° · 3D · Map
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleFav(home._id);
                      }}
                      aria-label={home.isFavourite ? 'Remove from saved' : 'Save property'}
                      title={home.isFavourite ? 'Saved — click to remove' : 'Save property'}
                      className={`card-save-btn ${home.isFavourite ? 'is-saved' : ''}`}
                    >
                      <Heart size={16} fill={home.isFavourite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[22px] font-extrabold text-slate-900 tabular-nums">
                        {formatPrice(home.price, home.listingType)}
                      </span>
                      <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-[12px] font-semibold capitalize text-sky-mid">
                        {home.propertyType}
                      </span>
                    </div>

                    <Link
                      to={`/properties/${home._id}`}
                      className="line-clamp-2 text-[17px] font-bold leading-snug text-slate-900 transition group-hover:text-sky-mid"
                    >
                      {home.title}
                    </Link>

                    <div className="flex items-center gap-1.5 text-[14px] text-slate-600">
                      <MapPin size={14} className="shrink-0 text-ember" />
                      <span className="truncate">{home.area}, {home.city}</span>
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3.5 text-[13px] font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <BedDouble size={14} className="text-sky-mid" /> {home.bedrooms} Bed
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <Bath size={14} className="text-sky-mid" /> {home.bathrooms} Bath
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <Maximize2 size={13} className="text-sky-mid" /> {home.builtUpArea} {home.areaUnit || 'sqft'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Airy Slate-Sky Value Band */}
      <section ref={featuresRef} className="bg-sky-deep py-20 text-white">
        <div className="mx-auto max-w-[1380px] px-5 md:px-10">
          <div
            className={`mb-12 max-w-2xl transition-all duration-700 ${
              featuresVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
            }`}
          >
            <h2 className="text-[clamp(1.85rem,3vw,2.6rem)] font-extrabold tracking-tight">
              Walk every room smoothly before you visit
            </h2>
            <p className="mt-3 text-[16px] text-sky-100/80">
              Optimized 3D walkthrough with baked lighting and single-lamp interior rendering for responsive movement on laptops and phones.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: User,
                title: 'Smooth Human View',
                desc: 'Use WASD, Arrows, or the glass walk pad to stroll room-to-room and climb the central staircase.',
              },
              {
                icon: Layers,
                title: 'Dollhouse Cutaway',
                desc: 'Switch to Orbit View and hide the roof to inspect the furnished floor plan from above.',
              },
              {
                icon: ShieldCheck,
                title: 'Real Moderated Listings',
                desc: 'Every featured card connects live to our MongoDB backend, search filters, and admin review flow.',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{ transitionDelay: `${i * 90}ms` }}
                  className={`rounded-3xl border border-white/15 bg-white/8 p-7 transition-all duration-700 hover:bg-white/12 ${
                    featuresVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                  }`}
                >
                  <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-sky-500/80 text-white shadow-lg">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-xl font-bold">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-sky-100/80">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Clean CTA Band */}
      <section ref={ctaRef} className="mx-auto max-w-[1380px] px-5 py-20 md:px-10">
        <div
          className={`flex flex-col items-start justify-between gap-6 rounded-[2rem] p-8 transition-all duration-700 md:flex-row md:items-center md:p-12 ${
            isDark
              ? 'border border-sky-500/25 bg-gradient-to-r from-[#0c1d33] via-[#102642] to-[#173352] shadow-[0_22px_54px_rgba(0,0,0,0.45)]'
              : 'bg-gradient-to-r from-[#e6f2fc] via-white to-[#fff2e8] shadow-[0_18px_46px_rgba(15,23,42,0.07)]'
          } ${
            ctaVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
          }`}
        >
          <div className="max-w-xl">
            <h2 className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-extrabold tracking-tight text-slate-900">
              Ready to explore every room or list a home?
            </h2>
            <p className="mt-2 text-[16px] text-slate-600">
              Enter the full 3D house walkthrough above or browse our live approved listings right now.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openExplorer('foyer', 'human')}
              className="glass-btn-dark inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-bold"
            >
              <Move3d size={16} /> Open 3D House
            </button>
            <Link
              to={user?.role === 'owner' || user?.role === 'admin' ? '/properties/new' : user ? '/profile' : '/register?role=owner'}
              className="glass-btn-accent inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-bold"
            >
              {user?.role === 'owner' || user?.role === 'admin'
                ? <><Plus size={16} /> Upload a Property</>
                : user
                  ? <><Plus size={16} /> Update role to list a home</>
                  : <><Plus size={16} /> List your Property</>}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

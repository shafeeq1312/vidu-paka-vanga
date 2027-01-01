import { lazy, Suspense, useEffect, useState } from 'react';
import { useTheme } from './ThemeContext';
import { useWeather } from './WeatherContext';

const HouseScene3D = lazy(() => import('../member2/HouseScene3D'));

function StaticVillaFallback() {
  return (
    <img
      src="/images/nestview-3d-backdrop.jpg"
      alt=""
      className="h-full w-full object-cover object-right-bottom opacity-90"
    />
  );
}

export default function AmbientBackdrop({ enableLive3D = true }) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const { isDark } = useTheme();
  const { mood } = useWeather();

  useEffect(() => {
    if (!enableLive3D) return undefined;
    const isReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isReduced) return undefined;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const progress = Math.min(1, Math.max(0, window.scrollY / Math.min(max, 1200)));
        setScrollProgress(progress);
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enableLive3D]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#cfe6f9] via-[#eaf4fd] to-[#f7fbff]"
    >
      {/* Real-time interactive 3D sunlit house (exact same scene & motion as Home page!) */}
      {enableLive3D ? (
        <Suspense fallback={<StaticVillaFallback />}>
          <div className="h-full w-full">
            <HouseScene3D
              expanded={false}
              viewMode="human"
              cutaway={false}
              activeSpot="foyer"
              scrollProgress={scrollProgress}
            />
          </div>
        </Suspense>
      ) : (
        <StaticVillaFallback />
      )}

      {/* Weather-matched translucent veil so text stays razor-sharp across every sky mood */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: isDark
            ? mood === 'night'
              ? 'linear-gradient(125deg, rgba(0, 0, 0, 0.72) 0%, rgba(4, 4, 6, 0.56) 52%, rgba(0, 0, 0, 0.68) 100%)'
              : mood === 'rain'
              ? 'linear-gradient(125deg, rgba(6, 6, 8, 0.72) 0%, rgba(12, 12, 16, 0.54) 52%, rgba(6, 6, 8, 0.66) 100%)'
              : mood === 'sunset'
              ? 'linear-gradient(125deg, rgba(10, 6, 4, 0.66) 0%, rgba(16, 10, 8, 0.44) 55%, rgba(6, 5, 6, 0.58) 100%)'
              : 'linear-gradient(125deg, rgba(0, 0, 0, 0.68) 0%, rgba(8, 8, 10, 0.48) 52%, rgba(0, 0, 0, 0.62) 100%)'
            : mood === 'night'
            ? 'linear-gradient(125deg, rgba(6, 15, 28, 0.48) 0%, rgba(11, 24, 42, 0.32) 52%, rgba(8, 17, 30, 0.44) 100%)'
            : mood === 'rain'
            ? 'linear-gradient(125deg, rgba(30, 44, 62, 0.46) 0%, rgba(51, 65, 85, 0.28) 52%, rgba(30, 41, 59, 0.38) 100%)'
            : mood === 'sunset'
            ? 'linear-gradient(125deg, rgba(255, 237, 213, 0.42) 0%, rgba(254, 215, 170, 0.2) 52%, rgba(255, 247, 237, 0.12) 100%)'
            : mood === 'morning'
            ? 'linear-gradient(125deg, rgba(255, 243, 224, 0.42) 0%, rgba(240, 249, 255, 0.2) 52%, rgba(255, 255, 255, 0.1) 100%)'
            : 'linear-gradient(125deg, rgba(240, 249, 255, 0.4) 0%, rgba(244, 249, 255, 0.18) 52%, rgba(255, 255, 255, 0.08) 100%)',
        }}
      />
    </div>
  );
}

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
              ? 'linear-gradient(125deg, rgba(6, 15, 28, 0.76) 0%, rgba(11, 24, 42, 0.58) 52%, rgba(8, 17, 30, 0.7) 100%)'
              : mood === 'rain'
              ? 'linear-gradient(125deg, rgba(16, 28, 42, 0.74) 0%, rgba(28, 42, 58, 0.56) 52%, rgba(16, 28, 42, 0.66) 100%)'
              : mood === 'sunset'
              ? 'linear-gradient(125deg, rgba(38, 22, 46, 0.7) 0%, rgba(84, 42, 48, 0.48) 55%, rgba(28, 20, 38, 0.62) 100%)'
              : 'linear-gradient(125deg, rgba(8, 20, 36, 0.72) 0%, rgba(14, 30, 50, 0.54) 52%, rgba(8, 18, 32, 0.66) 100%)'
            : mood === 'night'
            ? 'linear-gradient(125deg, rgba(6, 15, 28, 0.62) 0%, rgba(11, 24, 42, 0.46) 52%, rgba(8, 17, 30, 0.58) 100%)'
            : mood === 'rain'
            ? 'linear-gradient(125deg, rgba(30, 44, 62, 0.56) 0%, rgba(51, 65, 85, 0.38) 52%, rgba(30, 41, 59, 0.48) 100%)'
            : mood === 'sunset'
            ? 'linear-gradient(125deg, rgba(255, 237, 213, 0.56) 0%, rgba(254, 215, 170, 0.32) 52%, rgba(255, 247, 237, 0.2) 100%)'
            : mood === 'morning'
            ? 'linear-gradient(125deg, rgba(255, 243, 224, 0.58) 0%, rgba(240, 249, 255, 0.34) 52%, rgba(255, 255, 255, 0.18) 100%)'
            : 'linear-gradient(125deg, rgba(240, 249, 255, 0.54) 0%, rgba(244, 249, 255, 0.3) 52%, rgba(255, 255, 255, 0.16) 100%)',
        }}
      />
    </div>
  );
}

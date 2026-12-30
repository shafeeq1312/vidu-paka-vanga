import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const WeatherContext = createContext(null);

function detectTimeMood(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 16) return 'sunny';
  if (hour >= 16 && hour < 19) return 'sunset';
  return 'night';
}

function describeRealWeather(current = {}) {
  const code = Number(current.weather_code ?? 0);
  const precipMm = Number(current.precipitation ?? current.rain ?? 0);
  const hasRealRain =
    (code >= 61 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95 ||
    (code >= 51 && code <= 57 && precipMm >= 0.8);

  if (code >= 95) return { text: 'Thunderstorm', isRaining: true, isCloudy: true };
  if (hasRealRain) return { text: 'Rainy', isRaining: true, isCloudy: true };
  if (code >= 51 && code <= 57) return { text: 'Partly Cloudy', isRaining: false, isCloudy: true };
  if (code >= 45 && code <= 48) return { text: 'Misty', isRaining: false, isCloudy: true };
  if (code >= 1 && code <= 3) return { text: 'Partly Cloudy', isRaining: false, isCloudy: true };
  return { text: 'Clear Sky', isRaining: false, isCloudy: false };
}

export function WeatherProvider({ children }) {
  // 'auto' | 'morning' | 'sunny' | 'sunset' | 'rain' | 'night'
  const [overrideMood, setOverrideMood] = useState('auto');
  const [live, setLive] = useState({
    loaded: false,
    tempC: null,
    condition: 'Clear Sky',
    isRaining: false,
    isCloudy: false,
    city: 'Dindigul',
  });

  useEffect(() => {
    let cancelled = false;
    const fetchWeather = async (lat, lng, cityLabel) => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,precipitation,rain,is_day&timezone=auto`
        );
        if (!res.ok) return;
        const data = await res.json();
        const cur = data?.current;
        if (!cur || cancelled) return;
        const desc = describeRealWeather(cur);
        setLive({
          loaded: true,
          tempC: Math.round(Number(cur.temperature_2m ?? 28)),
          condition: desc.text,
          isRaining: desc.isRaining,
          isCloudy: desc.isCloudy,
          city: cityLabel,
        });
      } catch {
        // Silently fall back to local clock time-of-day
      }
    };

    const loadCurrentLocationWeather = async () => {
      // 1) Try exact GPS if user already allowed it
      if (navigator.permissions?.query && navigator.geolocation) {
        try {
          const status = await navigator.permissions.query({ name: 'geolocation' });
          if (status.state === 'granted' && !cancelled) {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                fetchWeather(
                  pos.coords.latitude.toFixed(3),
                  pos.coords.longitude.toFixed(3),
                  'Live GPS'
                );
              },
              () => fetchWeather(10.3673, 77.9803, 'Dindigul'),
              { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 }
            );
            return;
          }
        } catch {
          // continue to IP / default fallback
        }
      }

      // 2) Try backend IP city detection for real current area without popup
      try {
        const ipRes = await fetch('/api/location/ip-locate');
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData?.latitude && ipData?.longitude && !cancelled) {
            await fetchWeather(
              ipData.latitude,
              ipData.longitude,
              ipData.district || ipData.locality || 'Live'
            );
            return;
          }
        }
      } catch {
        // ignore and fall back to Dindigul
      }

      await fetchWeather(10.3673, 77.9803, 'Dindigul');
    };

    loadCurrentLocationWeather();
    const timer = window.setInterval(loadCurrentLocationWeather, 600000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const value = useMemo(() => {
    const autoMood = live.isRaining ? 'rain' : detectTimeMood();
    const effectiveMood = overrideMood !== 'auto' ? overrideMood : autoMood;
    const isRaining = overrideMood === 'rain' || (overrideMood === 'auto' && live.isRaining);

    return {
      mood: effectiveMood,
      overrideMood,
      setOverrideMood,
      isRaining,
      isCloudy: live.isCloudy || isRaining,
      live,
    };
  }, [overrideMood, live]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.weather = value.mood;
    }
  }, [value.mood]);

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

export function useWeather() {
  return (
    useContext(WeatherContext) || {
      mood: 'sunny',
      overrideMood: 'auto',
      setOverrideMood: () => {},
      isRaining: false,
      isCloudy: false,
      live: { loaded: false, tempC: null, condition: 'Clear Sky', city: 'Dindigul' },
    }
  );
}

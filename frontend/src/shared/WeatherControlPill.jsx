import { useState } from 'react';
import { CloudRain, Moon, Sparkles, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { useWeather } from './WeatherContext';

const MOODS = [
  { id: 'auto', label: 'Live Auto', Icon: Sparkles },
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'sunny', label: 'Sunny', Icon: Sun },
  { id: 'sunset', label: 'Sunset', Icon: Sunset },
  { id: 'rain', label: 'Rainy', Icon: CloudRain },
  { id: 'night', label: 'Night', Icon: Moon },
];

export default function WeatherControlPill() {
  const { mood, overrideMood, setOverrideMood, live } = useWeather();
  const [open, setOpen] = useState(false);

  const activeObj = MOODS.find((m) => m.id === mood) || MOODS[2];
  const ActiveIcon = activeObj.Icon;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 [font-family:var(--font-modern)]">
      {open && (
        <div className="glass-bar weather-pill-popover flex flex-col gap-1.5 rounded-3xl p-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-4 px-2.5 pb-1 pt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>3D Weather &amp; Sky</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close weather menu"
              className="cursor-pointer rounded-full p-0.5 hover:bg-white/60"
            >
              <X size={13} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MOODS.map(({ id, label, Icon }) => {
              const isSelected = overrideMood === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOverrideMood(id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                    isSelected
                      ? 'bg-sky-deep text-white shadow-sm'
                      : 'bg-white/60 text-slate-700 hover:bg-white'
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Live weather drives the 3D house — click to preview Morning, Sunny, Sunset, Rain & Night"
        className="glass-bar weather-pill-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-bold text-slate-800 shadow-lg transition hover:scale-105"
      >
        <ActiveIcon
          size={15}
          className={
            mood === 'night'
              ? 'text-sky-300'
              : mood === 'sunset'
              ? 'text-orange-500'
              : mood === 'rain'
              ? 'text-sky-500'
              : mood === 'morning'
              ? 'text-amber-500'
              : 'text-amber-500'
          }
        />
        <span className="capitalize">
          {overrideMood === 'auto' ? `${live.city || 'Live'} · ${mood}` : overrideMood}
        </span>
        {live.loaded && live.tempC !== null && (
          <span className="rounded-full bg-sky-soft px-2 py-0.5 text-[11px] font-bold text-sky-mid">
            {live.tempC}°C
          </span>
        )}
      </button>
    </div>
  );
}

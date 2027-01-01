import React from 'react';
import {
  Bus,
  Car,
  ExternalLink,
  Footprints,
  Fuel,
  GraduationCap,
  Hospital,
  Info,
  Landmark,
  Loader2,
  MapPin,
  ShoppingBag,
  Train,
  Trees,
  Utensils,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'bus_stop', label: 'Bus', full: 'Bus Stands', icon: Bus, color: '#0284c7', bg: 'rgba(2,132,199,0.14)' },
  { id: 'railway_station', label: 'Rail', full: 'Railway / Metro', icon: Train, color: '#6366f1', bg: 'rgba(99,102,241,0.14)' },
  { id: 'school', label: 'Schools', full: 'Schools & Colleges', icon: GraduationCap, color: '#0d9488', bg: 'rgba(13,148,136,0.14)' },
  { id: 'hospital', label: 'Hospitals', full: 'Hospitals & Clinics', icon: Hospital, color: '#e11d48', bg: 'rgba(225,29,72,0.14)' },
  { id: 'supermarket', label: 'Shops', full: 'Supermarkets & Malls', icon: ShoppingBag, color: '#ea580c', bg: 'rgba(234,88,12,0.14)' },
  { id: 'bank', label: 'Banks', full: 'Banks & ATMs', icon: Landmark, color: '#2563eb', bg: 'rgba(37,99,235,0.14)' },
  { id: 'restaurant', label: 'Food', full: 'Restaurants & Cafes', icon: Utensils, color: '#d97706', bg: 'rgba(217,119,6,0.14)' },
  { id: 'park', label: 'Parks', full: 'Parks & Nature', icon: Trees, color: '#16a34a', bg: 'rgba(22,163,74,0.14)' },
  { id: 'fuel', label: 'Fuel', full: 'Petrol Stations', icon: Fuel, color: '#7c3aed', bg: 'rgba(124,58,237,0.14)' },
];

export default function NearbyPlacesPanel({
  category,
  onCategoryChange,
  radiusKm = 5,
  onRadiusChange,
  places = [],
  focusedPlace = null,
  onSelectPlace,
  source,
  loading,
}) {
  const activeCat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
  const ActiveIcon = activeCat.icon;
  const maxKm = Number(radiusKm) || 5;
  const visiblePlaces = places
    .filter((p) => Number.isFinite(Number(p.distanceKm)) && Number(p.distanceKm) <= maxKm)
    .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm));
  const closestDist = visiblePlaces.length > 0 ? Math.min(...visiblePlaces.map((p) => Number(p.distanceKm) || 99)) : null;

  return (
    <div className="space-y-3.5">
      {/* Compact Category Icon Grid */}
      <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Nearby facility categories">
        {CATEGORIES.map(({ id, label, icon: Icon, color }) => {
          const active = category === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onCategoryChange(id)}
              className={`m3-cat-pill flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[12px] font-bold transition ${
                active ? 'active' : ''
              }`}
            >
              <Icon size={14} style={active ? { color: '#fff' } : { color }} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Radius Bar + Live Summary Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/75 bg-sky-50/60 px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span
            className="grid h-8 w-8 place-items-center rounded-xl"
            style={{ background: activeCat.bg, color: activeCat.color }}
          >
            <ActiveIcon size={16} />
          </span>
          <div>
            <div className="text-[12.5px] font-extrabold text-slate-900">
              {activeCat.full}
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              {loading
                ? 'Searching...'
                : `${visiblePlaces.length} within ${maxKm} km${closestDist !== null ? ` · Closest ~${closestDist} km` : ''}`}
            </div>
          </div>
        </div>

        {onRadiusChange && (
          <div className="flex items-center gap-1">
            {[1, 3, 5, 10].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => onRadiusChange(km)}
                className={`m3-cat-pill cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  radiusKm === km ? 'active' : ''
                }`}
              >
                {km}k
              </button>
            ))}
          </div>
        )}
      </div>

      {source === 'estimated-fallback' && (
        <div className="alert alert-info" style={{ padding: '9px 12px', fontSize: '0.78rem' }}>
          <Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>Showing approximate nearby estimates while live map data refreshes.</span>
        </div>
      )}

      {/* Scrollable Glass Place Cards with Walk / Drive ETAs */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/70 py-12 text-center">
          <Loader2 size={24} className="spin text-sky-500" />
          <p className="mt-2.5 text-[13px] font-semibold text-slate-500">
            Scanning {activeCat.full.toLowerCase()} within {radiusKm} km...
          </p>
        </div>
      ) : visiblePlaces.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300/80 py-10 text-center">
          <MapPin size={22} className="mx-auto text-slate-400" />
          <p className="mt-2 text-[13px] font-semibold text-slate-500">
            No {activeCat.full.toLowerCase()} found within {radiusKm} km.
          </p>
        </div>
      ) : (
        <div className="m3-nearby-list max-h-[330px] overflow-y-auto pr-1">
          {visiblePlaces.map((place) => {
            const dist = Number(place.distanceKm) || 0;
            const walkMin = Math.max(2, Math.round(dist * 12));
            const driveMin = place.durationMin || Math.max(2, Math.round(dist * 2.4));
            const isSelected = focusedPlace?.id === place.id;
            return (
              <div
                key={place.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPlace?.(place)}
                onKeyDown={(e) => e.key === 'Enter' && onSelectPlace?.(place)}
                className={`m3-nearby-item cursor-pointer transition ${
                  isSelected ? 'ring-2 ring-orange-400/70' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                    style={{ background: activeCat.bg, color: activeCat.color }}
                  >
                    <ActiveIcon size={16} />
                  </span>
                  <div className="min-w-0">
                    <h4 className="truncate">{place.name}</h4>
                    <div className="m3-distance-meta mt-0.5">
                      <span className="m3-distance-type">~{place.distanceKm} km</span>
                      <span className="inline-flex items-center gap-1">
                        <Footprints size={11} /> {walkMin}m
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Car size={11} /> {driveMin}m
                      </span>
                    </div>
                  </div>
                </div>

                <a
                  href={place.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="btn btn-soft btn-sm shrink-0"
                  title="Open route directions in Google Maps"
                >
                  <ExternalLink size={12} />
                  Go
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

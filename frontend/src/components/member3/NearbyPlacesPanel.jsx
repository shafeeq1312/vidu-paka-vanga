import React from 'react';
import {
  Bus,
  ExternalLink,
  Fuel,
  GraduationCap,
  Hospital,
  Info,
  Landmark,
  Loader2,
  ShoppingBag,
  Train,
  Trees,
  Utensils,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'bus_stop', label: 'Bus Stands', icon: Bus },
  { id: 'railway_station', label: 'Railway / Metro', icon: Train },
  { id: 'school', label: 'Schools & Colleges', icon: GraduationCap },
  { id: 'hospital', label: 'Hospitals', icon: Hospital },
  { id: 'supermarket', label: 'Supermarkets & Malls', icon: ShoppingBag },
  { id: 'bank', label: 'Banks & ATMs', icon: Landmark },
  { id: 'restaurant', label: 'Restaurants', icon: Utensils },
  { id: 'park', label: 'Parks', icon: Trees },
  { id: 'fuel', label: 'Petrol Stations', icon: Fuel },
];

export default function NearbyPlacesPanel({
  category,
  onCategoryChange,
  radiusKm = 5,
  onRadiusChange,
  places,
  source,
  loading,
}) {
  return (
    <div>
      <div className="m3-cat-pills" role="tablist" aria-label="Nearby facility categories">
        {CATEGORIES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`m3-cat-pill ${category === id ? 'active' : ''}`}
            onClick={() => onCategoryChange(id)}
          >
            <Icon size={14} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {onRadiusChange && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 14,
            fontSize: '0.8rem',
            color: 'var(--ink-secondary)',
            flexWrap: 'wrap',
          }}
        >
          <span>Search radius:</span>
          {[1, 3, 5, 10].map((km) => (
            <button
              key={km}
              type="button"
              className={`m3-cat-pill ${radiusKm === km ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: '0.76rem' }}
              onClick={() => onRadiusChange(km)}
            >
              {km} km
            </button>
          ))}
        </div>
      )}

      {source === 'estimated-fallback' && (
        <div
          className="alert alert-info"
          style={{ padding: '10px 14px', fontSize: '0.8rem', marginBottom: 14 }}
        >
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Live map-place server is currently rate-limited; showing approximate nearby facilities with straight-line estimates.
          </span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--ink-secondary)' }}>
          <Loader2 size={24} className="spin" />
          <p style={{ margin: '10px 0 0', fontSize: '0.86rem' }}>
            Checking nearby places and distances...
          </p>
        </div>
      ) : places.length === 0 ? (
        <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
          No nearby facilities found for this category within {radiusKm} km.
        </p>
      ) : (
        <div className="m3-nearby-list">
          {places.map((place) => (
            <div key={place.id} className="m3-nearby-item">
              <div>
                <h4>{place.name}</h4>
                <div className="m3-distance-meta">
                  <strong>~{place.distanceKm} km</strong>
                  {place.durationMin ? <span>· ~{place.durationMin} min drive</span> : null}
                  <span className="m3-distance-type">{place.distanceType}</span>
                </div>
              </div>

              <a
                href={place.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-soft btn-sm"
                title="Open directions in Maps"
              >
                <ExternalLink size={13} />
                Directions
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

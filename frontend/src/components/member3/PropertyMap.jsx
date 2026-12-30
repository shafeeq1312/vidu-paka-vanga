import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';

export default function PropertyMap({
  property,
  multipleProperties = [],
  nearbyPlaces = [],
  radiusKm = 5,
  onSelectMarkerProperty,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const initialCenterRef = useRef([property?.latitude || 10.3673, property?.longitude || 77.9803]);
  const selectCallbackRef = useRef(onSelectMarkerProperty);
  const [userCoords, setUserCoords] = useState(null);
  const [locError, setLocError] = useState('');

  useEffect(() => {
    selectCallbackRef.current = onSelectMarkerProperty;
  }, [onSelectMarkerProperty]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: initialCenterRef.current,
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const invalidateTimer = window.setTimeout(() => map.invalidateSize(), 180);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(mapContainerRef.current);
    }

    return () => {
      window.clearTimeout(invalidateTimer);
      ro?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Multiple property markers mode (overview map)
    if (multipleProperties.length > 0 && !property) {
      const bounds = [];
      multipleProperties.forEach((p) => {
        const latLng = [p.latitude, p.longitude];
        bounds.push(latLng);
        const icon = L.divIcon({
          className: 'm3-prop-pin',
          html: `<div style="width:16px;height:16px;border-radius:50%;background:${
            p.listingType === 'rent' ? '#1f5a6d' : '#1c1917'
          };border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        const marker = L.marker(latLng, { icon })
          .bindPopup(`<strong>${p.name}</strong><br/>${p.priceLabel} · ${p.location}`)
          .addTo(group);
        marker.on('click', () => selectCallbackRef.current?.(p));
      });
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [35, 35], maxZoom: 13 });
      }
    }

    // Single focused property + nearby places
    if (property) {
      const propLatLng = [property.latitude, property.longitude];
      map.setView(propLatLng, 14, { animate: true });

      if (radiusKm > 0) {
        L.circle(propLatLng, {
          radius: radiusKm * 1000,
          color: '#9c7a54',
          fillColor: '#9c7a54',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '5, 6',
        }).addTo(group);
      }

      const propertyIcon = L.divIcon({
        className: 'm3-prop-pin',
        html: `<div style="width:18px;height:18px;border-radius:50%;background:#1c1917;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.4);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      L.marker(propLatLng, { icon: propertyIcon })
        .bindPopup(
          `<strong>${property.name}</strong><br/>${property.location}<br/><small>${property.latitude.toFixed(
            4
          )}, ${property.longitude.toFixed(4)}</small>`
        )
        .addTo(group)
        .openPopup();

      nearbyPlaces.forEach((place) => {
        const placeIcon = L.divIcon({
          className: 'm3-place-pin',
          html: `<div style="width:13px;height:13px;border-radius:50%;background:#9c7a54;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
          iconSize: [13, 13],
          iconAnchor: [6, 6],
        });

        L.marker([place.latitude, place.longitude], { icon: placeIcon })
          .bindPopup(
            `<strong>${place.name}</strong><br/>~${place.distanceKm} km (${place.distanceType})${
              place.durationMin ? `<br/>~${place.durationMin} min drive` : ''
            }`
          )
          .addTo(group);
      });
    }

    // User geolocation marker if enabled
    if (userCoords) {
      const userIcon = L.divIcon({
        className: 'm3-user-pin',
        html: `<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 5px rgba(37,99,235,0.22);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userCoords.lat, userCoords.lng], { icon: userIcon })
        .bindPopup('<strong>Your Current Location</strong>')
        .addTo(group);
    }
  }, [property, multipleProperties, nearbyPlaces, radiusKm, userCoords]);

  const handleUseMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(coords);
        mapInstanceRef.current?.setView([coords.lat, coords.lng], 13, {
          animate: true,
        });
      },
      () => {
        setLocError('Location permission denied or unavailable.');
      },
      { timeout: 6000 }
    );
  };

  return (
    <div>
      <div ref={mapContainerRef} className="m3-map-box" aria-label="Interactive property map" />

      <div
        style={{
          marginTop: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: '0.79rem',
          color: 'var(--ink-secondary, #5c5349)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={handleUseMyLocation}
          >
            <LocateFixed size={13} />
            Use My Location
          </button>
          {property && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => mapInstanceRef.current?.setView([property.latitude, property.longitude], 14, { animate: true })}
            >
              Center Property
            </button>
          )}
          {property && (
            <span>
              Coordinates: <strong>{property.latitude.toFixed(4)}</strong>,{' '}
              <strong>{property.longitude.toFixed(4)}</strong>
            </span>
          )}
        </div>

        {property && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#ff5a1f', fontWeight: 700, textDecoration: 'underline' }}
          >
            Open Property in Maps ↗
          </a>
        )}
      </div>

      {locError && (
        <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#b42318' }}>
          {locError}
        </p>
      )}
    </div>
  );
}

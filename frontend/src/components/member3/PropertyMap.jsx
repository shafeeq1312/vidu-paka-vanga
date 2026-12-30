import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, Layers, LocateFixed, Navigation } from 'lucide-react';
import { useTheme } from '../../shared/ThemeContext';

const TILE_LAYERS = {
  street: {
    label: 'Street',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
  },
  dark: {
    label: 'Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
  },
};

function formatShortPrice(p) {
  if (p.priceLabel) {
    return String(p.priceLabel)
      .replace(/\s*\/\s*month/i, '/mo')
      .replace(/\s*Lakhs?/i, 'L')
      .replace(/\s*Crores?/i, 'Cr')
      .trim();
  }
  const n = Number(p.price || 0);
  if (!n) return p.listingType === 'rent' ? 'Rent' : 'Sale';
  if (p.listingType === 'rent') return `₹${n >= 1000 ? `${Math.round(n / 1000)}k` : n}/mo`;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(0)}L`;
  return `₹${n.toLocaleString('en-IN')}`;
}

export default function PropertyMap({
  property,
  multipleProperties = [],
  nearbyPlaces = [],
  focusedPlace = null,
  radiusKm = 5,
  onSelectMarkerProperty,
}) {
  const { isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [mapStyle, setMapStyle] = useState(isDark ? 'dark' : 'street');
  const [userCoords, setUserCoords] = useState(null);
  const [locError, setLocError] = useState('');

  // Auto-align map style softly with dark mode unless user explicitly chose Satellite
  useEffect(() => {
    setMapStyle((prev) => (prev === 'satellite' ? prev : isDark ? 'dark' : 'street'));
  }, [isDark]);

  // Init Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [property?.latitude || 10.3673, property?.longitude || 77.9803],
      zoom: 13,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    const initialLayer = TILE_LAYERS[isDark ? 'dark' : 'street'];
    tileLayerRef.current = L.tileLayer(initialLayer.url, {
      attribution: initialLayer.attribution,
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Swap map tile style smoothly
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const cfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.street;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [mapStyle]);

  // Render modern Airbnb-style price pills, pulsing property pin, route line & nearby pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Multi-property overview map with clickable Price Pill Pins!
    if (multipleProperties.length > 0 && !property) {
      const bounds = [];
      multipleProperties.forEach((p) => {
        if (!p.latitude || !p.longitude) return;
        const latLng = [p.latitude, p.longitude];
        bounds.push(latLng);
        const isRent = p.listingType === 'rent';
        const pricePill = formatShortPrice(p);
        const icon = L.divIcon({
          className: 'nv-price-pin-wrap',
          html: `<div class="nv-price-pin ${isRent ? 'is-rent' : 'is-sale'}">${pricePill}</div>`,
          iconSize: [74, 28],
          iconAnchor: [37, 14],
        });
        const marker = L.marker(latLng, { icon })
          .bindPopup(
            `<div class="nv-popup">
              <div class="nv-popup-badge ${isRent ? 'rent' : 'sale'}">${isRent ? 'For Rent' : 'For Sale'}</div>
              <strong>${p.name}</strong>
              <div class="nv-popup-price">${p.priceLabel || pricePill}</div>
              <div class="nv-popup-loc">${p.location || p.district || ''}</div>
            </div>`
          )
          .addTo(group);
        if (onSelectMarkerProperty) {
          marker.on('click', () => onSelectMarkerProperty(p));
        }
      });
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 13 });
      }
    }

    // Single property focus + nearby facilities + radius ring
    if (property) {
      const propLatLng = [property.latitude, property.longitude];
      map.setView(propLatLng, focusedPlace ? 14 : 14, { animate: true });

      if (radiusKm > 0) {
        L.circle(propLatLng, {
          radius: radiusKm * 1000,
          color: '#0ea5e9',
          fillColor: '#38bdf8',
          fillOpacity: 0.1,
          weight: 2,
          dashArray: '6, 8',
        }).addTo(group);
      }

      // Draw dashed connecting route line to the selected nearby place!
      if (focusedPlace?.latitude && focusedPlace?.longitude) {
        L.polyline(
          [propLatLng, [focusedPlace.latitude, focusedPlace.longitude]],
          {
            color: '#ea580c',
            weight: 3,
            dashArray: '7, 7',
            opacity: 0.9,
          }
        ).addTo(group);
      }

      // Glowing home pulse marker
      const propertyIcon = L.divIcon({
        className: 'nv-home-pin-wrap',
        html: `<div class="nv-home-pin"><span class="nv-home-pulse"></span><span class="nv-home-dot"></span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker(propLatLng, { icon: propertyIcon, zIndexOffset: 500 })
        .bindPopup(
          `<div class="nv-popup">
            <div class="nv-popup-badge sale">${property.listingType === 'rent' ? 'For Rent' : 'For Sale'}</div>
            <strong>${property.name}</strong>
            <div class="nv-popup-loc">${property.location || property.district || ''}</div>
          </div>`
        )
        .addTo(group);

      nearbyPlaces.forEach((place) => {
        const isFocused = focusedPlace?.id === place.id;
        const placeIcon = L.divIcon({
          className: 'nv-place-pin-wrap',
          html: `<div class="nv-place-pin ${isFocused ? 'active' : ''}"></div>`,
          iconSize: [isFocused ? 20 : 14, isFocused ? 20 : 14],
          iconAnchor: [isFocused ? 10 : 7, isFocused ? 10 : 7],
        });

        const marker = L.marker([place.latitude, place.longitude], {
          icon: placeIcon,
          zIndexOffset: isFocused ? 400 : 100,
        })
          .bindPopup(
            `<div class="nv-popup">
              <strong>${place.name}</strong>
              <div class="nv-popup-price">~${place.distanceKm} km${place.durationMin ? ` · ~${place.durationMin} min` : ''}</div>
              <div class="nv-popup-loc">${place.distanceType || 'Estimated distance'}</div>
            </div>`
          )
          .addTo(group);

        if (isFocused) {
          marker.openPopup();
          map.flyTo([place.latitude, place.longitude], 15, { duration: 0.7 });
        }
      });
    }

    if (userCoords) {
      const userIcon = L.divIcon({
        className: 'nv-user-pin-wrap',
        html: `<div class="nv-user-pin"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userCoords.lat, userCoords.lng], { icon: userIcon, zIndexOffset: 600 })
        .bindPopup('<div class="nv-popup"><strong>Your Current Location</strong></div>')
        .addTo(group);
    }
  }, [property, multipleProperties, nearbyPlaces, focusedPlace, radiusKm, userCoords]);

  const handleUseMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        mapInstanceRef.current?.flyTo([coords.lat, coords.lng], 13, { duration: 0.8 });
      },
      () => setLocError('Location permission denied or unavailable.'),
      { timeout: 6000 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Map Frame with Floating Liquid-Glass Style Switcher & Legend */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 shadow-[0_18px_46px_rgba(15,41,66,0.14)]">
        <div
          ref={mapContainerRef}
          className="m3-map-box"
          style={{ height: property ? 450 : 470, border: 'none', borderRadius: 0 }}
          aria-label="Interactive property map"
        />

        {/* Floating Top-Right Tile Style Switcher */}
        <div className="glass-hud absolute right-3 top-3 z-[400] inline-flex items-center gap-1 rounded-full p-1 text-white">
          <Layers size={13} className="ml-2 mr-0.5 text-sky-300" />
          {Object.entries(TILE_LAYERS).map(([id, cfg]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMapStyle(id)}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                mapStyle === id
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        {/* Floating Bottom-Left Legend Pill */}
        <div className="glass-hud pointer-events-none absolute bottom-3 left-3 z-[400] hidden items-center gap-3 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-white sm:inline-flex">
          {property ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-white" />
                Property
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />
                Nearby ({nearbyPlaces.length})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-dashed border-sky-300" />
                {radiusKm} km ring
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500 ring-2 ring-white" />
                For Sale
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                For Rent
              </span>
            </>
          )}
        </div>
      </div>

      {/* Clean Modern Map Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-soft btn-sm inline-flex items-center gap-1.5"
            onClick={handleUseMyLocation}
          >
            <LocateFixed size={13} className="text-sky-500" />
            Use My Location
          </button>
          {property && (
            <span className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 font-semibold text-slate-600 backdrop-blur-md">
              {property.latitude.toFixed(4)}° N, {property.longitude.toFixed(4)}° E
            </span>
          )}
        </div>

        {property && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3.5 py-1.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-sky-700"
          >
            <Navigation size={12} />
            Open Google Maps
            <ExternalLink size={11} />
          </a>
        )}
      </div>

      {locError && (
        <p className="text-[12px] font-medium text-rose-500">{locError}</p>
      )}
    </div>
  );
}

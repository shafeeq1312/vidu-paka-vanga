import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Droplets,
  Heart,
  Mail,
  MapPin,
  Maximize,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../shared/api';
import { useAuth } from '../../shared/AuthContext';
import {
  isExplorePropertySaved,
  isMongoObjectId,
  subscribeSavedExplore,
  toggleSavedExploreProperty,
} from '../../shared/savedExplore';
import PropertyMap from './PropertyMap.jsx';
import NearbyPlacesPanel from './NearbyPlacesPanel.jsx';
import PanoramaViewer from './PanoramaViewer.jsx';
import Model3DViewer from './Model3DViewer.jsx';
import EmiAffordabilityCalculator from './EmiAffordabilityCalculator.jsx';
import FutureValuePredictor from './FutureValuePredictor.jsx';
import VastuSunlightCompass from './VastuSunlightCompass.jsx';

const OWNER_PROFILES = [
  { name: 'Priya Menon', phone: '+91 98421 45610', email: 'priya.menon@estate360.demo' },
  { name: 'Karthik Sundaram', phone: '+91 94431 78234', email: 'karthik.s@estate360.demo' },
  { name: 'Meenakshi Raman', phone: '+91 97890 33120', email: 'meenakshi.r@estate360.demo' },
  { name: 'Senthil Kumar', phone: '+91 98940 61290', email: 'senthil.k@estate360.demo' },
];

function buildHouseSpecs(property) {
  const idStr = String(property?.id || property?.name || 'home');
  let seed = 0;
  for (let i = 0; i < idStr.length; i++) {
    seed = (seed * 31 + idStr.charCodeAt(i)) >>> 0;
  }

  const waterOptions = [
    '24x7 Borewell + Municipal Water (2,000L Tank)',
    'Corporation Water + Deep Borewell Backup',
    '24x7 Overhead Tank + RO-Ready Line',
  ];
  const powerOptions =
    property?.bedrooms >= 3 || property?.listingType === 'sale'
      ? [
          '3-Phase TNEB Connection + Inverter Backup',
          '3-Phase EB + Solar & DG Power Backup',
        ]
      : [
          'Single-Phase TNEB + Full Inverter Backup',
          '3-Phase TNEB Connection + Power Backup',
        ];

  const floorLabel =
    property?.architectureStyle === 'modern-apartment'
      ? `${(seed % 3) + 1}nd Floor (Lift & Staircase)`
      : 'Ground + 1st Floor (Independent)';

  const owner = OWNER_PROFILES[seed % OWNER_PROFILES.length];

  return {
    waterSupply: property?.waterSupply || waterOptions[seed % waterOptions.length],
    electricity: property?.electricity || powerOptions[seed % powerOptions.length],
    floorInfo: property?.floorInfo || floorLabel,
    ageStatus:
      seed % 2 === 0
        ? 'Newly Built · Ready to Move'
        : `${(seed % 3) + 1} Years Old · Ready to Move`,
    legalOrTerms:
      property?.listingType === 'rent'
        ? `Deposit: ${(seed % 3) + 4} Months · Family / Professionals`
        : 'Freehold · Clear Patta & DTCP Approved',
    ownerName: property?.ownerName || owner.name,
    ownerPhone: property?.ownerPhone || owner.phone,
    ownerEmail: property?.ownerEmail || owner.email,
    visitingHours: '9:30 AM – 6:30 PM (All Days)',
  };
}

export default function PropertyLocationDetails({
  property,
  selectedDistrict,
  onBack,
  nearbyCategory,
  onNearbyCategoryChange,
  radiusKm,
  onRadiusChange,
  nearbyPlaces,
  nearbySource,
  loadingNearby,
  onUploadPanorama,
  onUpload3dModel,
  onDeleteMedia,
  uploadingPano,
  uploading3d,
  onEnquireProperty,
  onDesignProperty,
  statusMsg,
}) {
  const detailsTopRef = useRef(null);
  const { user } = useAuth();
  const userId = user?._id || user?.id || null;
  const isOwnerOrAdmin = Boolean(
    user &&
      (user.role === 'owner' ||
        user.role === 'admin' ||
        (property?.ownerId && String(property.ownerId) === String(userId)))
  );
  const [activeDetailTab, setActiveDetailTab] = useState('overview');
  const [syncedRoomName, setSyncedRoomName] = useState('');
  const [focusedPlace, setFocusedPlace] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const propId = String(property?.id || '');
    if (!propId) return undefined;
    let cancelled = false;

    const syncState = () => {
      if (!isMongoObjectId(propId) || !userId) {
        setIsSaved(isExplorePropertySaved(propId, userId));
      }
    };
    syncState();
    const unsub = subscribeSavedExplore(syncState);

    if (isMongoObjectId(propId) && userId) {
      apiRequest('/api/users/me/favourites')
        .then((data) => {
          if (cancelled) return;
          setIsSaved((data.items || []).some((p) => String(p._id) === propId));
        })
        .catch(() => {
          if (!cancelled) setIsSaved(isExplorePropertySaved(propId, userId));
        });
    }

    return () => {
      cancelled = true;
      unsub();
    };
  }, [property?.id, userId]);

  const handleToggleSave = async () => {
    const propId = String(property?.id || '');
    if (!propId || saving) return;

    if (isMongoObjectId(propId) && userId) {
      setSaving(true);
      const prev = isSaved;
      setIsSaved(!prev);
      try {
        await apiRequest(`/api/properties/${propId}/favourite`, { method: 'POST' });
        window.dispatchEvent(new CustomEvent('nestview:saved-changed'));
      } catch {
        setIsSaved(prev);
      } finally {
        setSaving(false);
      }
      return;
    }

    const { saved } = toggleSavedExploreProperty(property, userId);
    setIsSaved(saved);
  };

  useEffect(() => {
    setSyncedRoomName('');
    setFocusedPlace(null);
    setActiveDetailTab('overview');
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    detailsTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [property?.id]);

  if (!property) return null;

  const specs = buildHouseSpecs(property);

  return (
    <div className="m3-wrap fade-up" ref={detailsTopRef}>
      <div
        className="m3-breadcrumb-pill"
        style={{
          fontSize: '0.8rem',
          color: '#475569',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
          padding: '6px 14px',
          borderRadius: 999,
          background: 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(203, 213, 225, 0.8)',
          width: 'fit-content',
        }}
      >
        <span>Tamil Nadu Homes</span>
        <span>/</span>
        <span>{property.district || selectedDistrict}</span>
        <span>/</span>
        <strong style={{ color: '#0f172a' }}>{property.name}</strong>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to {selectedDistrict === 'All' ? 'All Properties' : `${selectedDistrict} Properties`}
        </button>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleToggleSave}
            disabled={saving}
            className={`btn btn-sm m3-save-btn ${isSaved ? 'is-saved' : ''}`}
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save Property'}
          </button>
        </div>
      </div>

      {statusMsg && <div className="alert alert-info">{statusMsg}</div>}

      {/* Clean 4-Tab Section Switcher (keeps each view uncluttered) */}
      <nav className="m3-details-jumpbar" role="tablist" aria-label="Property sections">
        {[
          { id: 'overview', label: 'Overview & Details' },
          { id: 'pano', label: '360° Room Tour' },
          { id: '3d', label: '3D Walkthrough' },
          { id: 'map', label: 'Map & Nearby Places' },
          { id: 'vastu', label: 'Vastu & Sun' },
          ...(property.listingType !== 'rent'
            ? [
                { id: 'emi', label: 'EMI Calculator' },
                { id: 'future', label: 'Future Value' },
              ]
            : []),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeDetailTab === item.id}
            className={`m3-section-tab ${activeDetailTab === item.id ? 'active' : ''}`}
            style={{ padding: '8px 16px', fontSize: '0.83rem' }}
            onClick={() => setActiveDetailTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* TAB 1: Editorial 2-Column Overview (matches Home Property Details layout!) */}
      {activeDetailTab === 'overview' && (
      <div className="m3-overview-layout fade-up">
        {/* LEFT COLUMN: Title, Gallery, Quick Specs, Highlights & Utilities */}
        <section className="m3-card m3-overview-main">
          <div style={{ marginBottom: 16 }}>
            <div className="step-label">
              {property.listingType === 'rent' ? 'Property For Rent' : 'Property For Sale'}
              {property.type ? ` · ${property.type}` : ''}
            </div>
            <h1 className="step-title" style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.3rem)', marginTop: 4 }}>
              {property.name}
            </h1>
            <p className="step-desc" style={{ margin: '6px 0 0' }}>
              <MapPin size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
              {property.location}
            </p>
          </div>

          {property.photos && property.photos.length > 0 && (
            <div className="m3-gallery-mosaic" style={{ marginBottom: 20 }}>
              <img
                src={property.photos[0]}
                alt={`${property.name} main view`}
                className="m3-gallery-main"
              />
              <div className="m3-gallery-side">
                {(property.photos.slice(1, 3).length > 0
                  ? property.photos.slice(1, 3)
                  : [property.photos[0]]
                ).map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`${property.name} interior ${idx + 2}`}
                  />
                ))}
              </div>
            </div>
          )}

          {property.bedrooms && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 10,
                marginBottom: 18,
              }}
            >
              <div className="m3-nearby-item" style={{ padding: '11px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                  <BedDouble size={16} style={{ color: '#1d5b8c' }} />
                  <strong>{property.bedrooms} Bedrooms</strong>
                </span>
              </div>
              <div className="m3-nearby-item" style={{ padding: '11px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                  <Bath size={16} style={{ color: '#1d5b8c' }} />
                  <strong>{property.bathrooms} Bathrooms</strong>
                </span>
              </div>
              <div className="m3-nearby-item" style={{ padding: '11px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                  <Maximize size={16} style={{ color: '#1d5b8c' }} />
                  <strong>{property.areaSqft}</strong>
                </span>
              </div>
              <div className="m3-nearby-item" style={{ padding: '11px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                  <Car size={16} style={{ color: '#1d5b8c' }} />
                  <strong>{property.parking}</strong>
                </span>
              </div>
              <div className="m3-nearby-item" style={{ padding: '11px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                  <Sparkles size={16} style={{ color: '#1d5b8c' }} />
                  <strong>{property.facing} · {property.furnishing}</strong>
                </span>
              </div>
            </div>
          )}

          {property.description && (
            <p style={{ margin: '0 0 16px', color: 'var(--ink-secondary)', fontSize: '0.94rem', lineHeight: 1.6 }}>
              {property.description}
            </p>
          )}

          {property.highlights && property.highlights.length > 0 && (
            <div className="m3-cat-pills" style={{ marginBottom: 20 }}>
              {property.highlights.map((h) => (
                <span key={h} className="m3-badge">
                  <CheckCircle2 size={12} />
                  {h}
                </span>
              ))}
            </div>
          )}

          {/* Utilities & Building Details */}
          <div className="m3-info-panel" style={{ borderRadius: 16, padding: 18 }}>
            <div
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--ink-primary)',
                marginBottom: 12,
              }}
            >
              Utilities &amp; Building Details
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Droplets size={16} style={{ color: '#2b7a9e', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Water: </span>
                  <strong>{specs.waterSupply}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Zap size={16} style={{ color: '#c4862b', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Power: </span>
                  <strong>{specs.electricity}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Building2 size={16} style={{ color: '#1d5b8c', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Floors: </span>
                  <strong>{specs.floorInfo} · {specs.ageStatus}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <ShieldCheck size={16} style={{ color: '#2c6b3f', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {property.listingType === 'rent' ? 'Terms: ' : 'Title: '}
                  </span>
                  <strong>{specs.legalOrTerms}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT STICKY COLUMN: Price · Owner Contact · Stacked Action CTAs */}
        <aside className="m3-card m3-overview-side">
          <div>
            <span className="m3-side-price-lbl">
              {property.listingType === 'rent' ? 'Monthly rent' : 'Sale price'}
            </span>
            <div className="m3-price-label m3-side-price-val">
              {property.priceLabel}
            </div>
          </div>

          {/* Owner Contact Mini-Card */}
          <div className="m3-owner-card">
            <div className="m3-owner-head">
              <span className="m3-owner-lbl">Owner contact</span>
              <span className="m3-owner-chip">Direct</span>
            </div>

            <div className="m3-owner-person">
              <span className="m3-owner-avatar">
                {String(specs.ownerName || 'O').trim().charAt(0).toUpperCase()}
              </span>
              <div>
                <strong>{specs.ownerName}</strong>
                <span>Visit hours: {specs.visitingHours}</span>
              </div>
            </div>

            <div className="m3-owner-btns">
              <a
                href={`tel:${specs.ownerPhone.replace(/\s+/g, '')}`}
                className="m3-owner-call-btn"
              >
                <Phone size={14} /> Call {specs.ownerPhone}
              </a>
              <a
                href={`mailto:${specs.ownerEmail}`}
                className="m3-owner-email-btn"
              >
                <Mail size={14} /> Email owner
              </a>
            </div>
          </div>

          {/* Stacked Action CTAs */}
          <div className="m3-side-ctas">
            <button
              type="button"
              className="btn btn-primary m3-side-cta"
              onClick={() => setActiveDetailTab('3d')}
            >
              <Sparkles size={15} />
              View Map, 360° &amp; 3D
            </button>

            {onEnquireProperty && !isOwnerOrAdmin && (
              <button
                type="button"
                className="btn btn-secondary m3-side-cta"
                onClick={() => onEnquireProperty(property)}
              >
                <MessageSquare size={15} />
                Send Enquiry / Book Visit
              </button>
            )}

            {onDesignProperty && property.listingType === 'sale' && (
              <button
                type="button"
                className="m3-side-cta m3-side-cta--ai"
                onClick={() => onDesignProperty(property)}
              >
                <Sparkles size={15} />
                AI Design This Room
              </button>
            )}
          </div>
        </aside>
      </div>
      )}

      {/* TAB 2: 360° Interior Panorama Tour (synced with 3D rooms) */}
      {activeDetailTab === 'pano' && (
        <PanoramaViewer
          property={property}
          activeRoomName={syncedRoomName}
          onRoomChange={setSyncedRoomName}
          onUploadPanorama={String(property.id).startsWith('tn-') ? onUploadPanorama : null}
          onDeleteMedia={onDeleteMedia}
          uploading={uploadingPano}
        />
      )}

      {/* TAB 3: Interactive 3D House Walk-Through */}
      {activeDetailTab === '3d' && (
        <Model3DViewer
          property={property}
          activeRoomName={syncedRoomName}
          onRoomChange={setSyncedRoomName}
          onUpload3dModel={String(property.id).startsWith('tn-') ? onUpload3dModel : null}
          onDeleteMedia={onDeleteMedia}
          uploading={uploading3d}
        />
      )}

      {/* TAB 4: Interactive Map & Nearby Facilities */}
      {activeDetailTab === 'map' && (
      <section className="m3-card">
        <div className="step-header" style={{ marginBottom: 20 }}>
          <span className="step-number">
            <MapPin size={17} />
          </span>
          <div>
            <div className="step-label">Location &amp; Nearby Places</div>
            <h2 className="step-title">Map &amp; Nearby Facilities</h2>
            <p className="step-desc">
              Explore bus stands, railway stations, schools, hospitals, banks, restaurants, parks, and petrol stations around {property.name}.
            </p>
          </div>
        </div>

        <div className="m3-grid-2">
          {(() => {
            const maxKm = Number(radiusKm) || 5;
            const strictNearby = (nearbyPlaces || [])
              .filter((p) => Number.isFinite(Number(p.distanceKm)) && Number(p.distanceKm) <= maxKm)
              .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm));
            return (
              <>
                <PropertyMap
                  property={property}
                  nearbyPlaces={strictNearby}
                  focusedPlace={focusedPlace}
                  radiusKm={radiusKm}
                />
                <NearbyPlacesPanel
                  category={nearbyCategory}
                  onCategoryChange={(cat) => {
                    setFocusedPlace(null);
                    onNearbyCategoryChange(cat);
                  }}
                  radiusKm={radiusKm}
                  onRadiusChange={(km) => {
                    setFocusedPlace(null);
                    onRadiusChange(km);
                  }}
                  places={strictNearby}
                  focusedPlace={focusedPlace}
                  onSelectPlace={(p) => setFocusedPlace(p)}
                  source={nearbySource}
                  loading={loadingNearby}
                />
              </>
            );
          })()}
        </div>
      </section>
      )}

      {/* TAB 5: Interactive AI Vastu & Sunlight Path Compass */}
      {activeDetailTab === 'vastu' && (
        <VastuSunlightCompass property={property} />
      )}

      {/* TAB 6: EMI Calculator (For Sale properties only) */}
      {property.listingType !== 'rent' && activeDetailTab === 'emi' && (
        <EmiAffordabilityCalculator property={property} />
      )}

      {/* TAB 6: AI 5-Year Future Value Predictor (For Sale properties only) */}
      {property.listingType !== 'rent' && activeDetailTab === 'future' && (
        <FutureValuePredictor property={property} nearbyPlaces={nearbyPlaces} />
      )}
    </div>
  );
}

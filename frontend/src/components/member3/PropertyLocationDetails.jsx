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
            className="btn btn-sm m3-save-btn"
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            style={
              isSaved
                ? {
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: '#e11d48',
                    color: '#fff',
                    border: '1px solid #e11d48',
                    boxShadow: '0 8px 20px rgba(225, 29, 72, 0.28)',
                  }
                : {
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }
            }
          >
            <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save Property'}
          </button>
          {onDesignProperty && property.listingType === 'sale' && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onDesignProperty(property)}
            >
              <Sparkles size={14} />
              AI Design This Room
            </button>
          )}
          {onEnquireProperty && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onEnquireProperty(property)}
            >
              <MessageSquare size={14} />
              Send Enquiry / Book Visit
            </button>
          )}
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

      {/* TAB 1: Property Overview, Photos, Utilities & Owner Contact */}
      {activeDetailTab === 'overview' && (
      <section className="m3-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <div>
            <div className="step-label">
              {property.listingType === 'rent' ? 'Property For Rent' : 'Property For Sale'}
            </div>
            <h1 className="step-title" style={{ fontSize: '2.2rem' }}>
              {property.name}
            </h1>
            <p className="step-desc">
              <MapPin size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
              {property.location}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="m3-price-label" style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--ink-primary)' }}>
              {property.priceLabel}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              {property.type}
            </div>
          </div>
        </div>

        {property.description && (
          <p style={{ margin: '0 0 18px', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
            {property.description}
          </p>
        )}

        {property.bedrooms && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: 10,
              marginBottom: 18,
            }}
          >
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <BedDouble size={16} style={{ color: '#1d5b8c' }} />
                <strong>{property.bedrooms} Bedrooms</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Bath size={16} style={{ color: '#1d5b8c' }} />
                <strong>{property.bathrooms} Bathrooms</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Maximize size={16} style={{ color: '#1d5b8c' }} />
                <strong>{property.areaSqft}</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Car size={16} style={{ color: '#1d5b8c' }} />
                <strong>{property.parking}</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Sparkles size={16} style={{ color: '#1d5b8c' }} />
                <strong>{property.facing} · {property.furnishing}</strong>
              </span>
            </div>
          </div>
        )}

        {property.highlights && property.highlights.length > 0 && (
          <div className="m3-cat-pills" style={{ marginBottom: 18 }}>
            {property.highlights.map((h) => (
              <span key={h} className="m3-badge">
                <CheckCircle2 size={12} />
                {h}
              </span>
            ))}
          </div>
        )}

        {property.photos && property.photos.length > 0 && (
          <div className="m3-gallery-mosaic">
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

        {/* Complete House Specifications, Water/Electricity & Owner Contact */}
        <div
          className="form-grid-2"
          style={{
            gap: 16,
            marginTop: 22,
            paddingTop: 20,
            borderTop: '1px solid var(--border-soft, #e2e8f0)',
          }}
        >
          {/* Utilities & House Specifications */}
          <div
            className="m3-info-panel"
            style={{
              background: 'rgba(240, 249, 255, 0.72)',
              border: '1px solid var(--border-soft, #e2e8f0)',
              borderRadius: 16,
              padding: 18,
            }}
          >
            <div
              style={{
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--ink-primary)',
                marginBottom: 12,
              }}
            >
              Utilities &amp; Building Details
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Droplets size={16} style={{ color: '#2b7a9e', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Water Availability: </span>
                  <strong>{specs.waterSupply}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Zap size={16} style={{ color: '#c4862b', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Electricity &amp; Power: </span>
                  <strong>{specs.electricity}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <Building2 size={16} style={{ color: '#1d5b8c', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Floors &amp; Age: </span>
                  <strong>{specs.floorInfo} · {specs.ageStatus}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem' }}>
                <ShieldCheck size={16} style={{ color: '#2c6b3f', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {property.listingType === 'rent' ? 'Rental Terms: ' : 'Approval & Title: '}
                  </span>
                  <strong>{specs.legalOrTerms}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Owner Contact Details */}
          <div
            className="m3-info-panel"
            style={{
              background: 'rgba(240, 249, 255, 0.72)',
              border: '1px solid var(--border-soft, #e2e8f0)',
              borderRadius: 16,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--ink-primary)',
                  }}
                >
                  Property Owner Contact
                </span>
                <span className="m3-badge" style={{ fontSize: '0.72rem', padding: '3px 9px' }}>
                  Direct Owner
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem' }}>
                  <User size={15} style={{ color: '#1d5b8c', flexShrink: 0 }} />
                  <strong>{specs.ownerName}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem' }}>
                  <Phone size={15} style={{ color: '#1d5b8c', flexShrink: 0 }} />
                  <a href={`tel:${specs.ownerPhone.replace(/\s+/g, '')}`} style={{ fontWeight: 600 }}>
                    {specs.ownerPhone}
                  </a>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem' }}>
                  <Mail size={15} style={{ color: '#1d5b8c', flexShrink: 0 }} />
                  <span>{specs.ownerEmail}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  <Clock size={14} style={{ color: '#1d5b8c', flexShrink: 0 }} />
                  <span>Visit Hours: {specs.visitingHours}</span>
                </div>
              </div>
            </div>

            {onEnquireProperty && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => onEnquireProperty(property)}
              >
                <MessageSquare size={14} />
                Contact Owner / Schedule Visit
              </button>
            )}
          </div>
        </div>
      </section>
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
          <PropertyMap
            property={property}
            nearbyPlaces={nearbyPlaces}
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
            onRadiusChange={onRadiusChange}
            places={nearbyPlaces}
            focusedPlace={focusedPlace}
            onSelectPlace={(p) => setFocusedPlace(p)}
            source={nearbySource}
            loading={loadingNearby}
          />
        </div>
      </section>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Car,
  CheckCircle2,
  MapPin,
  Maximize,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import PropertyMap from './PropertyMap.jsx';
import NearbyPlacesPanel from './NearbyPlacesPanel.jsx';
import PanoramaViewer from './PanoramaViewer.jsx';
import Model3DViewer from './Model3DViewer.jsx';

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
  const overviewRef = useRef(null);
  const panoRef = useRef(null);
  const model3dRef = useRef(null);
  const mapRef = useRef(null);
  const [syncedRoomName, setSyncedRoomName] = useState('');

  useEffect(() => {
    setSyncedRoomName('');
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    detailsTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [property?.id]);

  if (!property) return null;

  return (
    <div className="m3-wrap fade-up" ref={detailsTopRef}>
      <div
        style={{
          fontSize: '0.8rem',
          color: 'var(--ink-muted, #8a7f72)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
        }}
      >
        <span>Tamil Nadu Homes</span>
        <span>/</span>
        <span>{property.district || selectedDistrict}</span>
        <span>/</span>
        <strong style={{ color: 'var(--ink-primary, #1c1917)' }}>{property.name}</strong>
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
          {onDesignProperty && (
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

      {/* Sticky Section Jump Bar */}
      <nav className="m3-details-jumpbar" aria-label="Property sections">
        {[
          { label: 'Overview & Photos', ref: overviewRef },
          { label: '360° Room Tour', ref: panoRef },
          { label: '3D Walkthrough', ref: model3dRef },
          { label: 'Map & Nearby Places', ref: mapRef },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            className="m3-section-tab"
            style={{ padding: '7px 14px', fontSize: '0.8rem' }}
            onClick={() =>
              item.ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Property Overview & Photo Gallery */}
      <section className="m3-card" ref={overviewRef}>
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
            <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#836442' }}>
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
                <BedDouble size={16} style={{ color: '#9c7a54' }} />
                <strong>{property.bedrooms} Bedrooms</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Bath size={16} style={{ color: '#9c7a54' }} />
                <strong>{property.bathrooms} Bathrooms</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Maximize size={16} style={{ color: '#9c7a54' }} />
                <strong>{property.areaSqft}</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Car size={16} style={{ color: '#9c7a54' }} />
                <strong>{property.parking}</strong>
              </span>
            </div>
            <div className="m3-nearby-item" style={{ padding: '10px 14px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem' }}>
                <Sparkles size={16} style={{ color: '#9c7a54' }} />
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
      </section>

      {/* 360° Interior Panorama Tour (synced with 3D rooms) */}
      <div ref={panoRef}>
        <PanoramaViewer
          property={property}
        activeRoomName={syncedRoomName}
        onRoomChange={setSyncedRoomName}
        onUploadPanorama={String(property.id).startsWith('tn-') ? onUploadPanorama : null}
        onDeleteMedia={onDeleteMedia}
        uploading={uploadingPano}
        />
      </div>

      <div ref={model3dRef}>
        <Model3DViewer
          property={property}
        activeRoomName={syncedRoomName}
        onRoomChange={setSyncedRoomName}
        onUpload3dModel={String(property.id).startsWith('tn-') ? onUpload3dModel : null}
        onDeleteMedia={onDeleteMedia}
        uploading={uploading3d}
        />
      </div>

      {/* Interactive Map & Nearby Facilities */}
      <section className="m3-card" ref={mapRef}>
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
            radiusKm={radiusKm}
          />
          <NearbyPlacesPanel
            category={nearbyCategory}
            onCategoryChange={onNearbyCategoryChange}
            radiusKm={radiusKm}
            onRadiusChange={onRadiusChange}
            places={nearbyPlaces}
            source={nearbySource}
            loading={loadingNearby}
          />
        </div>
      </section>
    </div>
  );
}

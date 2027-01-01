import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Compass, Edit3, Flag, Heart, Mail, MapPin, MessageSquare, Phone, Sparkles } from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { Loading, Notice, StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';
import ReportModal from './ReportModal';
import '../components/member3/member3.css';
import PanoramaViewer from '../components/member3/PanoramaViewer';
import Model3DViewer from '../components/member3/Model3DViewer';
import PropertyMap from '../components/member3/PropertyMap';
import NearbyPlacesPanel from '../components/member3/NearbyPlacesPanel';
import { member3Api } from '../components/member3/member3Api';

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [nearbyCategory, setNearbyCategory] = useState('bus_stop');
  const [radiusKm, setRadiusKm] = useState(5);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbySource, setNearbySource] = useState('openstreetmap');
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [syncedRoomName, setSyncedRoomName] = useState('');

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest(`/api/properties/${id}`);
        if (!cancelled) {
          setProperty(data.property);
          setActiveImage(0);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  useEffect(() => {
    if (!property?.location?.lat || !property?.location?.lng || activeTab !== 'map') return;
    let cancelled = false;
    setLoadingNearby(true);
    member3Api
      .getNearbyByCoords(
        property.location.lat,
        property.location.lng,
        nearbyCategory,
        radiusKm,
        property.area || property.city || property.title
      )
      .then((res) => {
        if (!cancelled) {
          setNearbyPlaces(res.places || []);
          setNearbySource(res.source || 'openstreetmap');
        }
      })
      .catch(() => {
        if (!cancelled) setNearbyPlaces([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingNearby(false);
      });
    return () => {
      cancelled = true;
    };
  }, [property?.location?.lat, property?.location?.lng, nearbyCategory, radiusKm, activeTab]);

  const handleToggleFav = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/properties/${id}` } });
      return;
    }
    try {
      setError('');
      const data = await apiRequest(`/api/properties/${id}/favourite`, { method: 'POST' });
      setProperty((prev) => ({ ...prev, isFavourite: data.saved }));
      setNotice(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Loading label="Loading home" />;

  if (!property) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-6 py-20">
        <Notice message={error || 'Property not found.'} />
        <Link to="/explore" className="inline-flex bg-paper-deep px-4 py-2 text-[15px] font-medium text-espresso">
          Back to Explore
        </Link>
      </div>
    );
  }

  const images = property.images?.length ? property.images.map(getMediaUrl) : [PLACEHOLDER_SVG];
  const isOwnerOrAdmin =
    user && (String(property.ownerId?._id) === String(user._id) || user.role === 'admin');

  // Unified Member 3 property adapter so 360°, 3D, Map & Nearby work directly on every Member 2 house
  const m3Property = {
    id: property._id,
    name: property.title,
    location: `${property.area}, ${property.city}`,
    district: property.city,
    area: property.area,
    listingType: property.listingType,
    priceLabel: formatPrice(property.price, property.listingType),
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaSqft: `${property.builtUpArea} ${property.areaUnit || 'sqft'}`,
    architectureStyle:
      property.propertyType === 'apartment'
        ? 'modern-apartment'
        : property.propertyType === 'townhouse'
        ? 'duplex-garden'
        : 'courtyard-villa',
    latitude: property.location?.lat || 10.3673,
    longitude: property.location?.lng || 77.9803,
    photos: images,
    panoramas:
      property.virtualTour?.panoramas?.length > 0
        ? property.virtualTour.panoramas
        : [
            { roomName: 'Living Room', imageUrl: images[0] },
            { roomName: 'Bedroom', imageUrl: images[1] || images[0] },
            { roomName: 'Kitchen & Dining', imageUrl: images[2] || images[0] },
          ],
    models3d: property.virtualTour?.models3d || [],
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/explore" className="inline-flex items-center gap-1.5 text-[15px] text-tobacco hover:text-espresso">
          <ArrowLeft size={15} /> Back to Explore
        </Link>
        <div className="flex flex-wrap gap-2">
          {isOwnerOrAdmin && (
            <Link to={`/properties/${property._id}/edit`} className="glass-btn inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] font-bold">
              <Edit3 size={14} /> Edit listing
            </Link>
          )}
          <button
            type="button"
            onClick={handleToggleFav}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-bold transition ${
              property.isFavourite ? 'bg-ember text-white shadow-sm' : 'glass-btn'
            }`}
          >
            <Heart size={14} fill={property.isFavourite ? 'currentColor' : 'none'} />
            {property.isFavourite ? 'Saved' : 'Save home'}
          </button>
          {user && !isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => setShowReport(true)}
              className="glass-btn inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[13.5px] font-bold"
            >
              <Flag size={14} /> Report
            </button>
          )}
        </div>
      </div>

      <Notice message={error} />
      <Notice message={notice} variant="success" />

      {property.status !== 'approved' && (
        <Notice
          variant="info"
          message={`Listing status: ${property.status}.${property.moderationNote ? ` Moderator note: ${property.moderationNote}` : ''}`}
        />
      )}

      {/* Unified 4-Member Tab Bar right inside every house */}
      <nav className="inline-flex flex-wrap gap-1.5 rounded-full border border-slate-200/80 bg-white p-1.5 shadow-sm" role="tablist" aria-label="Property experience">
        {[
          { id: 'overview', label: 'Overview & Details' },
          { id: 'pano', label: '360° Room Tour' },
          { id: '3d', label: '3D Walkthrough' },
          { id: 'map', label: 'Map & Nearby Places' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-bold transition ${
              activeTab === tab.id
                ? 'bg-sky-deep text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'pano' && (
        <PanoramaViewer
          property={m3Property}
          activeRoomName={syncedRoomName}
          onRoomChange={setSyncedRoomName}
        />
      )}

      {activeTab === '3d' && (
        <Model3DViewer
          property={m3Property}
          activeRoomName={syncedRoomName}
          onRoomChange={setSyncedRoomName}
        />
      )}

      {activeTab === 'map' && (
        <section className="m3-card">
          <div className="m3-grid-2">
            <PropertyMap
              property={m3Property}
              nearbyPlaces={nearbyPlaces}
              radiusKm={radiusKm}
            />
            <NearbyPlacesPanel
              category={nearbyCategory}
              onCategoryChange={setNearbyCategory}
              radiusKm={radiusKm}
              onRadiusChange={setRadiusKm}
              places={nearbyPlaces}
              source={nearbySource}
              loading={loadingNearby}
            />
          </div>
        </section>
      )}

      {activeTab === 'overview' && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_360px] lg:items-start">
        <div className="space-y-6">
          <div>
            <div className="aspect-[16/10] overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-100 shadow-sm">
              <img
                src={images[activeImage] || PLACEHOLDER_SVG}
                alt={property.title}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER_SVG;
                }}
                className="h-full w-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="mt-2.5 flex gap-2.5 overflow-x-auto pb-1">
                {images.map((src, idx) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-16 w-24 shrink-0 overflow-hidden cursor-pointer ${
                      idx === activeImage ? 'ring-2 ring-olive' : 'opacity-75 hover:opacity-100'
                    }`}
                    aria-label={`Photo ${idx + 1}`}
                  >
                    <img src={src} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_10px_28px_rgba(15,23,42,0.06)] md:p-9">
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-3.5 py-1 text-[12px] font-bold text-white shadow-sm ${
                  property.listingType === 'rent' ? 'bg-slate-900/85' : 'bg-ember'
                }`}
              >
                {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
              </span>
              <StatusLabel status={property.status} />
              <span className="rounded-full bg-sky-soft px-3 py-1 text-[12px] font-semibold capitalize text-sky-mid">
                {property.propertyType}
              </span>
            </div>

            <div>
              <h1 className="text-[clamp(1.75rem,3vw,2.45rem)] font-extrabold leading-tight tracking-tight text-slate-900">
                {property.title}
              </h1>
              <div className="mt-2 flex items-center gap-1.5 text-[15px] text-slate-600">
                <MapPin size={16} className="shrink-0 text-ember" />
                <span>{property.address}, {property.area}, {property.city}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Bedrooms', value: property.bedrooms },
                { label: 'Bathrooms', value: property.bathrooms },
                { label: 'Area', value: `${property.builtUpArea} ${property.areaUnit || 'sqft'}` },
                { label: 'Furnishing', value: property.furnishing },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="text-[12px] font-semibold text-slate-500">{s.label}</div>
                  <div className="mt-0.5 text-[17px] font-bold capitalize text-slate-900 tabular-nums">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">Description</h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-600">
                {property.description}
              </p>
            </div>

            {property.amenities?.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-slate-900">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-slate-100 px-3.5 py-1.5 text-[13px] font-semibold text-slate-700"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_10px_28px_rgba(15,23,42,0.06)] lg:sticky lg:top-24">
          <div>
            <div className="text-[13px] font-semibold text-slate-500">
              {property.listingType === 'rent' ? 'Monthly rent' : 'Sale price'}
            </div>
            <div className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900">
              {formatPrice(property.price, property.listingType)}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-5">
            <div className="text-[12px] font-semibold text-slate-500">Owner contact</div>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-sky-deep text-lg font-bold text-white">
                {(property.ownerId?.name || 'O').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="font-bold text-slate-900">{property.ownerId?.name || 'Owner'}</div>
                <div className="text-[12px] font-medium capitalize text-slate-500">{property.ownerId?.role || 'owner'}</div>
              </div>
            </div>

            {property.ownerId?.phone && (
              <a
                href={`tel:${property.ownerId.phone}`}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-mid py-3 text-[14px] font-bold text-white transition hover:bg-sky-deep"
              >
                <Phone size={15} /> Call {property.ownerId.phone}
              </a>
            )}
            {property.ownerId?.email && (
              <a
                href={`mailto:${property.ownerId.email}`}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3 text-[14px] font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                <Mail size={15} /> Email owner
              </a>
            )}
          </div>

          {/* Connected Member 3 & Member 4 Actions */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-deep py-3 text-[14px] font-bold text-white transition hover:bg-slate-900 cursor-pointer"
            >
              <Compass size={15} /> View Map, 360° &amp; 3D
            </button>

            {!isOwnerOrAdmin && user?.role !== 'owner' && user?.role !== 'admin' && (
              <button
                type="button"
                onClick={() =>
                  navigate('/enquiries', {
                    state: {
                      property: {
                        id: property._id,
                        name: property.title,
                        location: `${property.area}, ${property.city}`,
                        type: property.propertyType,
                        priceLabel: formatPrice(property.price, property.listingType),
                        ownerId: property.ownerId?._id || 'owner-demo-1',
                        photos: images,
                        image: images[0] || '',
                      },
                    },
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-100 py-3 text-[14px] font-bold text-slate-900 transition hover:bg-slate-200 cursor-pointer"
              >
                <MessageSquare size={15} /> Send Enquiry / Book Visit
              </button>
            )}

            {property.listingType === 'sale' && (
              <button
                type="button"
                onClick={() =>
                  navigate('/studio', {
                    state: {
                      property: {
                        id: property._id,
                        name: property.title,
                        location: `${property.area}, ${property.city}`,
                        type: property.propertyType,
                        priceLabel: formatPrice(property.price, property.listingType),
                        ownerId: property.ownerId?._id || 'owner-demo-1',
                        photos: images,
                        image: images[0] || '',
                      },
                    },
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ember py-3 text-[14px] font-bold text-white transition hover:bg-ember-dark cursor-pointer"
              >
                <Sparkles size={15} /> AI Design This Room
              </button>
            )}
          </div>
        </aside>
      </div>
      )}

      {showReport && (
        <ReportModal
          propertyId={property._id}
          propertyTitle={property.title}
          onClose={() => setShowReport(false)}
          onReported={(msg) => setNotice(msg)}
        />
      )}
    </div>
  );
}

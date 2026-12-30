import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Compass, Edit3, Flag, Heart, Mail, MapPin, Move3d, Phone, Send, Sparkles, View } from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { Loading, Notice, StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';
import ReportModal from './ReportModal';
import TourSpecPanel from './TourSpecPanel';
import '../components/member3/member3.css';
import { member3Api } from '../components/member3/member3Api.js';
import { api as member4Api } from '../components/member4/api.js';
import { ENQUIRY_TYPES, VISIT_TIME_SLOTS } from '../components/member4/studioOptions.js';

const PropertyMap = lazy(() => import('../components/member3/PropertyMap.jsx'));
const NearbyPlacesPanel = lazy(() => import('../components/member3/NearbyPlacesPanel.jsx'));
const PanoramaViewer = lazy(() => import('../components/member3/PanoramaViewer.jsx'));
const Model3DViewer = lazy(() => import('../components/member3/Model3DViewer.jsx'));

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

  // Member 3: Nearby places & 3D/360 state
  const [nearbyCategory, setNearbyCategory] = useState('bus_stop');
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState(5);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbySource, setNearbySource] = useState('openstreetmap');
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [activeRoomName, setActiveRoomName] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Member 4: Direct enquiry & visit request state
  const [enquiry, setEnquiry] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    enquiryType: ENQUIRY_TYPES[0],
    message: '',
    visitDate: '',
    visitTime: VISIT_TIME_SLOTS[0],
  });
  const [sendingEnquiry, setSendingEnquiry] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');
  const [enquirySuccess, setEnquirySuccess] = useState('');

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

  // Fetch nearby facilities whenever property coords or filters change (fallback coords guarantee map works for all properties)
  const propLat = typeof property?.location?.lat === 'number' ? property.location.lat : 13.0827;
  const propLng = typeof property?.location?.lng === 'number' ? property.location.lng : 80.2707;

  useEffect(() => {
    if (!property) return undefined;

    let cancelled = false;
    const run = async () => {
      setLoadingNearby(true);
      try {
        const res = await member3Api.getNearbyByCoords(
          propLat,
          propLng,
          nearbyCategory,
          nearbyRadiusKm,
          property.city || property.area || ''
        );
        if (!cancelled) {
          setNearbyPlaces(res.places || []);
          setNearbySource(res.source || 'openstreetmap');
        }
      } catch {
        if (!cancelled) setNearbyPlaces([]);
      } finally {
        if (!cancelled) setLoadingNearby(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [property, propLat, propLng, nearbyCategory, nearbyRadiusKm]);

  const handleUploadPanorama = async (formData) => {
    try {
      setUploadingMedia(true);
      setError('');
      await member3Api.uploadPanorama(property._id, formData);
      const updated = await apiRequest(`/api/properties/${property._id}`);
      setProperty(updated.property);
      setNotice('360° panorama uploaded to property.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUpload3dModel = async (formData) => {
    try {
      setUploadingMedia(true);
      setError('');
      await member3Api.upload3dModel(property._id, formData);
      const updated = await apiRequest(`/api/properties/${property._id}`);
      setProperty(updated.property);
      setNotice('3D model uploaded to property.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingMedia(false);
    }
  };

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

  const handleSendEnquiry = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/properties/${id}` } });
      return;
    }
    setEnquiryError('');
    setEnquirySuccess('');
    try {
      setSendingEnquiry(true);
      const res = await member4Api.createEnquiry(
        property._id,
        {
          name: (enquiry.name || user.name || '').trim(),
          email: (enquiry.email || user.email || '').trim(),
          phone: (enquiry.phone || user.phone || '').trim(),
          enquiryType: enquiry.enquiryType,
          message: enquiry.message.trim(),
          visitDate: enquiry.enquiryType === 'I want to visit the property.' ? enquiry.visitDate : '',
          visitTime: enquiry.enquiryType === 'I want to visit the property.' ? enquiry.visitTime : '',
        },
        user
      );
      setEnquirySuccess(res.message || 'Enquiry sent to the owner.');
      setEnquiry((prev) => ({ ...prev, message: '', visitDate: '' }));
    } catch (err) {
      setEnquiryError(err.message);
    } finally {
      setSendingEnquiry(false);
    }
  };

  if (loading) return <Loading label="Loading home" />;

  if (!property) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-6 py-20">
        <Notice message={error || 'Property not found.'} />
        <Link to="/properties" className="inline-flex bg-paper-deep px-4 py-2 text-[15px] font-medium text-espresso">
          Back to Browse
        </Link>
      </div>
    );
  }

  const images = property.images?.length ? property.images.map(getMediaUrl) : [PLACEHOLDER_SVG];
  const isOwnerOrAdmin =
    user && (String(property.ownerId?._id) === String(user._id) || user.role === 'admin');

  const vtPanoramas = (property.virtualTour?.panoramas || []).map((p) => ({
    roomName: p.roomName || 'Room View',
    imageUrl: getMediaUrl(p.imageUrl),
  }));
  const fallbackPhotoPanoramas =
    vtPanoramas.length === 0 && images.length > 0
      ? images.map((src, idx) => ({ roomName: idx === 0 ? 'Main View' : `Photo ${idx + 1}`, imageUrl: src }))
      : [];

  const mapProperty = {
    id: property._id,
    name: property.title,
    location: `${property.area}, ${property.city}`,
    district: property.city,
    area: property.area,
    listingType: property.listingType,
    type: property.propertyType,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaSqft: `${property.builtUpArea} ${property.areaUnit || 'sqft'}`,
    furnishing: property.furnishing,
    highlights: property.amenities || [],
    latitude: propLat,
    longitude: propLng,
    priceLabel: formatPrice(property.price, property.listingType),
    photos: images,
    panoramas: vtPanoramas.length > 0 ? vtPanoramas : fallbackPhotoPanoramas,
    models3d: (property.virtualTour?.models3d || []).map((m) => ({
      _id: m.modelId,
      title: m.modelName || '3D Model',
      modelUrl: getMediaUrl(m.modelUrl),
      format: (m.format || 'glb').toLowerCase(),
    })),
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/properties" className="inline-flex items-center gap-1.5 text-[15px] text-slate-300 hover:text-white">
          <ArrowLeft size={15} /> Back to homes
        </Link>
        <div className="flex flex-wrap gap-2">
          <a href="#section-3d" className="glass-btn-dark inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold">
            <Move3d size={14} /> 3D House View
          </a>
          <a href="#section-map" className="glass-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold">
            <Compass size={14} /> Map &amp; Nearby
          </a>
          <a href="#section-360" className="glass-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold">
            <View size={14} /> 360° View
          </a>
          {isOwnerOrAdmin && (
            <Link to={`/properties/${property._id}/edit`} className="inline-flex items-center gap-1.5 rounded-full bg-paper-deep px-3.5 py-2 text-[13px] font-medium text-white hover:bg-sand-light">
              <Edit3 size={14} /> Edit listing
            </Link>
          )}
          <button
            type="button"
            onClick={() => navigate('/studio', { state: { property: { id: property._id, name: property.title, location: `${property.area}, ${property.city}`, photos: images } } })}
            className="glass-btn-accent inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold cursor-pointer"
          >
            <Sparkles size={14} /> AI Interior Preview
          </button>
          <button
            type="button"
            onClick={handleToggleFav}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition cursor-pointer ${
              property.isFavourite ? 'bg-rust text-white' : 'bg-paper-deep text-white hover:bg-ochre'
            }`}
          >
            <Heart size={14} fill={property.isFavourite ? 'currentColor' : 'none'} />
            {property.isFavourite ? 'Saved' : 'Save home'}
          </button>
          {user && !isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => setShowReport(true)}
              className="inline-flex items-center gap-1.5 bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light cursor-pointer"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_380px] lg:items-start">
        <div className="space-y-6">
          <div>
            <div className="aspect-[16/10] overflow-hidden bg-paper-deep">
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

          <div className="space-y-6 rounded-2xl bg-paper-soft p-7 ring-1 ring-white/10 md:p-9">
            <div className="flex flex-wrap gap-2">
              <StatusLabel
                status={property.listingType}
                label={property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
              />
              <StatusLabel status={property.status} />
              <span className="rounded-full bg-paper-deep px-2.5 py-1 text-[13px] font-medium capitalize text-white">
                {property.propertyType}
              </span>
              <span className="rounded-full bg-ochre px-2.5 py-1 text-[13px] font-semibold text-white">
                Interactive 3D &amp; Map Ready
              </span>
            </div>

            <div>
              <h1 className="text-[clamp(1.85rem,3vw,2.6rem)] font-semibold leading-tight tracking-tight text-espresso">
                {property.title}
              </h1>
              <div className="mt-2 flex items-center gap-1.5 text-[16px] text-tobacco">
                <MapPin size={16} />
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
                <div key={s.label} className="bg-paper p-4">
                  <div className="text-[13px] text-sand">{s.label}</div>
                  <div className="mt-0.5 text-[18px] font-semibold capitalize text-espresso tabular-nums">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-espresso">Description</h2>
              <p className="whitespace-pre-line text-[17px] leading-relaxed text-walnut">
                {property.description}
              </p>
            </div>

            {property.amenities?.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-espresso">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((a) => (
                    <span key={a} className="bg-paper px-3 py-1.5 text-[14px] font-medium text-espresso">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive 3D House View (always available for every DB property!) */}
          <section id="section-3d" className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl md:p-8">
            <Suspense fallback={<Loading label="Loading interactive 3D house viewer..." />}>
              <Model3DViewer
                property={mapProperty}
                activeRoomName={activeRoomName}
                onRoomChange={setActiveRoomName}
                onUpload3dModel={isOwnerOrAdmin ? handleUpload3dModel : undefined}
                uploading={uploadingMedia}
              />
            </Suspense>
          </section>

          {/* 360° Panorama Viewer (panoramas or property gallery fallback) */}
          <section id="section-360" className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl md:p-8">
            <Suspense fallback={<Loading label="Loading 360° viewer..." />}>
              <PanoramaViewer
                property={mapProperty}
                activeRoomName={activeRoomName}
                onRoomChange={setActiveRoomName}
                onUploadPanorama={isOwnerOrAdmin ? handleUploadPanorama : undefined}
                uploading={uploadingMedia}
              />
            </Suspense>
          </section>

          {/* Accurate Interactive Map & Nearby Places */}
          <section id="section-map" className="space-y-6 rounded-3xl bg-white p-6 text-slate-900 shadow-2xl md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass size={20} className="text-orange-600" />
                <h2 className="text-2xl font-bold text-slate-900">Location &amp; Nearby Places</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[13px] font-semibold text-slate-700 tabular-nums">
                {propLat.toFixed(4)}, {propLng.toFixed(4)}
              </span>
            </div>

            <Suspense fallback={<Loading label="Loading interactive map..." />}>
              <PropertyMap
                property={mapProperty}
                nearbyPlaces={nearbyPlaces}
                radiusKm={nearbyRadiusKm}
              />

              <NearbyPlacesPanel
                category={nearbyCategory}
                onCategoryChange={setNearbyCategory}
                radiusKm={nearbyRadiusKm}
                onRadiusChange={setNearbyRadiusKm}
                places={nearbyPlaces}
                source={nearbySource}
                loading={loadingNearby}
              />
            </Suspense>
          </section>

          {/* Structured 3D & 360° capture spec */}
          <TourSpecPanel property={property} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20">
          <div className="space-y-5 rounded-2xl bg-paper-soft p-7 ring-1 ring-white/10">
            <div>
              <div className="text-[14px] text-slate-300">
                {property.listingType === 'rent' ? 'Monthly rent' : 'Sale price'}
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums text-white">
                {formatPrice(property.price, property.listingType)}
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-paper p-5 ring-1 ring-white/10">
              <div className="text-[13px] text-sand">Owner contact</div>
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-ochre text-lg font-semibold text-white">
                  {(property.ownerId?.name || 'O').slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-white">{property.ownerId?.name || 'Owner'}</div>
                  <div className="text-[13px] capitalize text-sand">{property.ownerId?.role || 'owner'}</div>
                </div>
              </div>

              {property.ownerId?.phone && (
                <a
                  href={`tel:${property.ownerId.phone}`}
                  className="glass-btn-accent flex w-full items-center justify-center gap-2 py-3 text-[15px] font-semibold"
                >
                  <Phone size={15} /> Call {property.ownerId.phone}
                </a>
              )}
              {property.ownerId?.email && (
                <a
                  href={`mailto:${property.ownerId.email}`}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-paper-deep py-3 text-[15px] font-medium text-white transition hover:bg-sand-light"
                >
                  <Mail size={15} /> Email owner
                </a>
              )}
            </div>

            {/* Member 4: Direct Enquiry & Visit Request form */}
            <form onSubmit={handleSendEnquiry} className="space-y-3 rounded-xl bg-paper p-5 ring-1 ring-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Send Enquiry</h3>
                <Link to="/enquiries" className="text-[13px] font-medium text-olive underline">
                  My enquiries
                </Link>
              </div>

              <Notice message={enquiryError} />
              <Notice message={enquirySuccess} variant="success" />

              {!user && (
                <p className="text-[13px] text-slate-300">
                  Log in when submitting to send this enquiry or request a property visit.
                </p>
              )}

              <select
                value={enquiry.enquiryType}
                onChange={(e) => setEnquiry({ ...enquiry, enquiryType: e.target.value })}
                className="w-full rounded-lg bg-paper-soft px-3 py-2.5 text-[14px] text-white outline-none ring-1 ring-white/10"
                aria-label="Enquiry type"
              >
                {ENQUIRY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              {enquiry.enquiryType === 'I want to visit the property.' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={enquiry.visitDate}
                    onChange={(e) => setEnquiry({ ...enquiry, visitDate: e.target.value })}
                    className="w-full rounded-lg bg-paper-soft px-3 py-2 text-[13px] text-white outline-none ring-1 ring-white/10"
                    aria-label="Preferred visit date"
                  />
                  <select
                    value={enquiry.visitTime}
                    onChange={(e) => setEnquiry({ ...enquiry, visitTime: e.target.value })}
                    className="w-full rounded-lg bg-paper-soft px-2 py-2 text-[13px] text-white outline-none ring-1 ring-white/10"
                    aria-label="Preferred visit time"
                  >
                    {VISIT_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              )}

              <input
                type="text"
                placeholder="Your name"
                value={enquiry.name || user?.name || ''}
                onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                className="w-full rounded-lg bg-paper-soft px-3 py-2 text-[14px] text-white outline-none ring-1 ring-white/10"
                required
              />
              <input
                type="email"
                placeholder="Your email"
                value={enquiry.email || user?.email || ''}
                onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                className="w-full rounded-lg bg-paper-soft px-3 py-2 text-[14px] text-white outline-none ring-1 ring-white/10"
                required
              />
              <input
                type="tel"
                placeholder="Your phone number"
                value={enquiry.phone || user?.phone || ''}
                onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                className="w-full rounded-lg bg-paper-soft px-3 py-2 text-[14px] text-white outline-none ring-1 ring-white/10"
                required
              />
              <textarea
                rows={3}
                minLength={10}
                placeholder="Write a message (at least 10 characters)..."
                value={enquiry.message}
                onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                className="w-full rounded-lg bg-paper-soft px-3 py-2 text-[14px] text-white outline-none ring-1 ring-white/10"
                required
              />
              <button
                type="submit"
                disabled={sendingEnquiry}
                className="glass-btn-dark flex w-full items-center justify-center gap-2 py-2.5 text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                <Send size={14} /> {sendingEnquiry ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
          </div>
        </aside>
      </div>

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

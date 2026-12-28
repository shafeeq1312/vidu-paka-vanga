import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Flag, Heart, Mail, MapPin, Phone } from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { Loading, Notice, StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';
import ReportModal from './ReportModal';
import TourSpecPanel from './TourSpecPanel';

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
        <Link to="/properties" className="inline-flex bg-paper-deep px-4 py-2 text-[15px] font-medium text-espresso">
          Back to Browse
        </Link>
      </div>
    );
  }

  const images = property.images?.length ? property.images.map(getMediaUrl) : [PLACEHOLDER_SVG];
  const isOwnerOrAdmin =
    user && (String(property.ownerId?._id) === String(user._id) || user.role === 'admin');

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/properties" className="inline-flex items-center gap-1.5 text-[15px] text-tobacco hover:text-espresso">
          <ArrowLeft size={15} /> Back to homes
        </Link>
        <div className="flex flex-wrap gap-2">
          {isOwnerOrAdmin && (
            <Link to={`/properties/${property._id}/edit`} className="inline-flex items-center gap-1.5 bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
              <Edit3 size={14} /> Edit listing
            </Link>
          )}
          <button
            type="button"
            onClick={handleToggleFav}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[14px] font-medium transition cursor-pointer ${
              property.isFavourite ? 'bg-rust text-paper' : 'bg-paper-deep text-espresso hover:bg-ochre'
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_360px] lg:items-start">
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

          <div className="space-y-6 bg-paper-soft p-7 md:p-9">
            <div className="flex flex-wrap gap-2">
              <StatusLabel
                status={property.listingType}
                label={property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
              />
              <StatusLabel status={property.status} />
              <span className="bg-paper-deep px-2.5 py-1 text-[13px] font-medium capitalize text-espresso">
                {property.propertyType}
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

          {/* Structured 3D & 360° capture spec for teammate's converter */}
          <TourSpecPanel property={property} />
        </div>

        <aside className="space-y-4 bg-paper-soft p-7 lg:sticky lg:top-20">
          <div>
            <div className="text-[14px] text-tobacco">
              {property.listingType === 'rent' ? 'Monthly rent' : 'Sale price'}
            </div>
            <div className="mt-1 text-3xl font-semibold tabular-nums text-espresso">
              {formatPrice(property.price, property.listingType)}
            </div>
          </div>

          <div className="space-y-3 bg-paper p-5">
            <div className="text-[13px] text-sand">Owner contact</div>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center bg-tobacco text-lg font-semibold text-paper">
                {(property.ownerId?.name || 'O').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-espresso">{property.ownerId?.name || 'Owner'}</div>
                <div className="text-[13px] capitalize text-sand">{property.ownerId?.role || 'owner'}</div>
              </div>
            </div>

            {property.ownerId?.phone && (
              <a
                href={`tel:${property.ownerId.phone}`}
                className="flex w-full items-center justify-center gap-2 bg-olive py-3 text-[15px] font-semibold text-paper transition hover:bg-olive-dark"
              >
                <Phone size={15} /> Call {property.ownerId.phone}
              </a>
            )}
            {property.ownerId?.email && (
              <a
                href={`mailto:${property.ownerId.email}`}
                className="flex w-full items-center justify-center gap-2 bg-paper-deep py-3 text-[15px] font-medium text-espresso transition hover:bg-sand-light"
              >
                <Mail size={15} /> Email owner
              </a>
            )}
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

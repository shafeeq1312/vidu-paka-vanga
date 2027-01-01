import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react';
import { apiRequest } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import {
  getSavedExploreProperties,
  removeSavedExploreProperty,
  subscribeSavedExplore,
} from '../shared/savedExplore';
import { Loading, Notice } from '../shared/ui';
import PropertyCard from './PropertyCard';
import { PLACEHOLDER_SVG } from './constants';

export default function SavedPropertiesPage() {
  const { user } = useAuth();
  const userId = user?._id || user?.id || null;
  const [items, setItems] = useState([]);
  const [exploreSaved, setExploreSaved] = useState(() => getSavedExploreProperties(userId));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setExploreSaved(getSavedExploreProperties(userId));
    return subscribeSavedExplore(() => {
      setExploreSaved(getSavedExploreProperties(userId));
    });
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest('/api/users/me/favourites');
        if (!cancelled) {
          setItems((data.items || []).map((p) => ({ ...p, isFavourite: true })));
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
  }, []);

  const handleUnsave = async (propertyId) => {
    try {
      await apiRequest(`/api/properties/${propertyId}/favourite`, { method: 'POST' });
      setItems((prev) => prev.filter((p) => p._id !== propertyId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnsaveExplore = (propertyId) => {
    const next = removeSavedExploreProperty(propertyId, userId);
    setExploreSaved(next);
  };

  const totalSaved = items.length + exploreSaved.length;

  return (
    <div className="mx-auto max-w-[1380px] space-y-6 px-5 py-10 md:px-8">
      <div className="saved-page-header">
        <span className="inline-flex rounded-full bg-sky-soft px-3 py-1 text-[12px] font-bold text-sky-mid">
          Your Shortlist {totalSaved > 0 ? `· ${totalSaved}` : ''}
        </span>
        <h1 className="mt-2.5 text-[clamp(1.85rem,3vw,2.5rem)] font-extrabold tracking-tight text-slate-900">
          Saved homes
        </h1>
        <p className="mt-1 text-[15px] text-slate-500">
          Properties you bookmarked to compare and revisit later.
        </p>
      </div>

      <Notice message={error} />

      {loading ? (
        <Loading label="Loading saved homes" />
      ) : totalSaved === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-14 text-center shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
          <h3 className="text-2xl font-bold text-slate-900">No saved homes yet</h3>
          <p className="mt-2 text-[15px] text-slate-500">
            Tap the heart icon on any listing to keep it in your shortlist.
          </p>
          <Link to="/explore" className="mt-6 inline-flex rounded-full bg-sky-deep px-6 py-3 text-[14px] font-bold text-white transition hover:bg-sky-mid">
            Explore homes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((property) => (
            <PropertyCard
              key={property._id}
              property={property}
              onToggleFavourite={handleUnsave}
            />
          ))}
          {exploreSaved.map((prop) => {
            const isRent = prop.listingType === 'rent';
            const cover = prop.image || prop.photos?.[0] || PLACEHOLDER_SVG;
            return (
              <article
                key={prop.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/88 shadow-[0_12px_30px_rgba(15,41,66,0.07)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(15,41,66,0.13)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <Link to={`/explore?property=${encodeURIComponent(prop.id)}`}>
                    <img
                      src={cover}
                      alt={prop.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = PLACEHOLDER_SVG;
                      }}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full px-3 py-1 text-[12px] font-bold text-white shadow-sm ${
                        isRent ? 'bg-slate-900/80' : 'bg-ember/90'
                      }`}
                    >
                      {isRent ? 'For Rent' : 'For Sale'}
                    </span>
                    <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
                      360° · 3D · Map
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnsaveExplore(prop.id)}
                    aria-label="Remove from saved"
                    title="Remove from saved"
                    className="absolute right-3.5 top-3.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-rose-300/80 bg-rose-500 text-white shadow-md shadow-rose-500/35 transition hover:scale-110 active:scale-95"
                  >
                    <Heart size={15} fill="currentColor" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[22px] font-extrabold tabular-nums text-slate-900">
                      {prop.priceLabel}
                    </span>
                    {prop.type && (
                      <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-[12px] font-semibold capitalize text-sky-mid">
                        {prop.type}
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/explore?property=${encodeURIComponent(prop.id)}`}
                    className="line-clamp-2 text-[17px] font-bold leading-snug text-slate-900 transition group-hover:text-sky-mid"
                  >
                    {prop.name}
                  </Link>

                  <div className="flex items-center gap-1.5 text-[14px] text-slate-600">
                    <MapPin size={14} className="shrink-0 text-ember" />
                    <span className="truncate">{prop.location}</span>
                  </div>

                  {prop.bedrooms && (
                    <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3.5 text-[13px] font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <BedDouble size={14} className="text-sky-mid" /> {prop.bedrooms} Bed
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <Bath size={14} className="text-sky-mid" /> {prop.bathrooms} Bath
                      </span>
                      {prop.areaSqft && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                          <Maximize2 size={13} className="text-sky-mid" /> {prop.areaSqft}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

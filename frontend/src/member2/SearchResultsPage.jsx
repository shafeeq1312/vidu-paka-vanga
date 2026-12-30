import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, X } from 'lucide-react';
import { apiRequest } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { Loading, Notice } from '../shared/ui';
import { AMENITIES_LIST, FURNISHING_OPTIONS, PROPERTY_TYPES } from './constants';
import PropertyCard from './PropertyCard';

const EMPTY = {
  q: '',
  listingType: '',
  propertyType: '',
  captureMode: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  bathrooms: '',
  furnishing: '',
  amenities: [],
  sort: 'newest',
  page: 1,
};

function readParams(params) {
  const raw = params.get('amenities') || '';
  return {
    q: params.get('q') || '',
    listingType: params.get('listingType') || '',
    propertyType: params.get('propertyType') || '',
    captureMode: params.get('captureMode') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    bedrooms: params.get('bedrooms') || '',
    bathrooms: params.get('bathrooms') || '',
    furnishing: params.get('furnishing') || '',
    amenities: raw ? raw.split(',').filter(Boolean) : [],
    sort: params.get('sort') || 'newest',
    page: Math.max(1, parseInt(params.get('page') || '1', 10) || 1),
  };
}

export default function SearchResultsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramsKey = searchParams.toString();
  const [prevKey, setPrevKey] = useState(paramsKey);
  const [draft, setDraft] = useState(() => readParams(searchParams));
  const [results, setResults] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (prevKey !== paramsKey) {
    setPrevKey(paramsKey);
    setDraft(readParams(searchParams));
  }

  useEffect(() => {
    let cancelled = false;
    const p = readParams(searchParams);
    const run = async () => {
      try {
        const qs = new URLSearchParams();
        ['q', 'listingType', 'propertyType', 'captureMode', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'furnishing'].forEach(
          (k) => {
            if (p[k]) qs.set(k, p[k]);
          }
        );
        if (p.amenities.length > 0) qs.set('amenities', p.amenities.join(','));
        qs.set('sort', p.sort || 'newest');
        qs.set('page', String(p.page || 1));
        qs.set('limit', '9');

        const data = await apiRequest(`/api/properties?${qs.toString()}`);
        if (!cancelled) {
          setResults(data);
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
  }, [searchParams, user]);

  const apply = (overrides = {}) => {
    const next = { ...draft, ...overrides };
    const qs = new URLSearchParams();
    if (next.q.trim()) qs.set('q', next.q.trim());
    ['listingType', 'propertyType', 'captureMode', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'furnishing'].forEach(
      (k) => {
        if (next[k]) qs.set(k, next[k]);
      }
    );
    if (next.amenities.length > 0) qs.set('amenities', next.amenities.join(','));
    if (next.sort && next.sort !== 'newest') qs.set('sort', next.sort);
    if (next.page > 1) qs.set('page', String(next.page));
    setSearchParams(qs);
  };

  const resetAll = () => {
    setDraft(EMPTY);
    setSearchParams(new URLSearchParams());
  };

  const removeActive = (key, amenityValue) => {
    if (key === 'amenity') {
      apply({ amenities: draft.amenities.filter((a) => a !== amenityValue), page: 1 });
    } else {
      apply({ [key]: '', page: 1 });
    }
  };

  const toggleAmenity = (amenity) => {
    setDraft((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleToggleFav = async (propertyId) => {
    if (!user) {
      navigate('/login', { state: { from: `/properties?${paramsKey}` } });
      return;
    }
    try {
      const data = await apiRequest(`/api/properties/${propertyId}/favourite`, { method: 'POST' });
      setResults((prev) => ({
        ...prev,
        items: prev.items.map((p) => (p._id === propertyId ? { ...p, isFavourite: data.saved } : p)),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const active = readParams(searchParams);
  const tags = [];
  if (active.q) tags.push({ key: 'q', label: `"${active.q}"` });
  if (active.listingType) tags.push({ key: 'listingType', label: active.listingType === 'rent' ? 'Rent' : 'Sale' });
  if (active.propertyType) tags.push({ key: 'propertyType', label: active.propertyType });
  if (active.captureMode) tags.push({ key: 'captureMode', label: active.captureMode === 'any_tour' ? '3D / 360° Ready' : active.captureMode.replace(/_/g, ' ') });
  if (active.minPrice) tags.push({ key: 'minPrice', label: `Min ₹${active.minPrice}` });
  if (active.maxPrice) tags.push({ key: 'maxPrice', label: `Max ₹${active.maxPrice}` });
  if (active.bedrooms) tags.push({ key: 'bedrooms', label: `${active.bedrooms}+ bed` });
  if (active.bathrooms) tags.push({ key: 'bathrooms', label: `${active.bathrooms}+ bath` });
  if (active.furnishing) tags.push({ key: 'furnishing', label: active.furnishing });
  active.amenities.forEach((a) => tags.push({ key: 'amenity', value: a, label: a }));

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,3.4vw,3rem)] font-semibold tracking-tight text-espresso">
            Browse homes
          </h1>
          <p className="mt-1 text-[17px] text-walnut">
            Filter by city, budget, amenities, or 3D / 360-degree capture readiness.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[15px] text-tobacco tabular-nums">
            {results.total} {results.total === 1 ? 'listing' : 'listings'}
          </span>
          <button
            type="button"
            onClick={() =>
              navigate(
                draft.q
                  ? `/explore?q=${encodeURIComponent(draft.q)}`
                  : '/explore'
              )
            }
            className="inline-flex items-center gap-1.5 bg-espresso px-4 py-2 text-[14px] font-semibold text-paper transition hover:bg-walnut cursor-pointer"
          >
            Explore on 360° &amp; Maps →
          </button>
        </div>
      </div>

      {/* Top Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply({ page: 1 });
        }}
        className="grid grid-cols-1 gap-2 bg-paper-soft p-3 md:grid-cols-[1.5fr_0.7fr_0.8fr_0.7fr_auto]"
      >
        <input
          type="text"
          value={draft.q}
          onChange={(e) => setDraft({ ...draft, q: e.target.value })}
          placeholder="Search city, area, or keyword"
          className="bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
        />
        <select
          value={draft.listingType}
          onChange={(e) => {
            setDraft({ ...draft, listingType: e.target.value });
            apply({ listingType: e.target.value, page: 1 });
          }}
          className="bg-paper px-3 py-3 text-[15px] text-espresso outline-none"
          aria-label="Listing type"
        >
          <option value="">Rent &amp; Buy</option>
          <option value="rent">For Rent</option>
          <option value="sale">For Sale</option>
        </select>
        <select
          value={draft.captureMode}
          onChange={(e) => {
            setDraft({ ...draft, captureMode: e.target.value });
            apply({ captureMode: e.target.value, page: 1 });
          }}
          className="bg-paper px-3 py-3 text-[15px] text-espresso outline-none"
          aria-label="3D or 360 capture filter"
        >
          <option value="">Any media</option>
          <option value="any_tour">3D / 360° ready</option>
          <option value="panorama_360">360° panorama</option>
          <option value="model_3d">3D model</option>
          <option value="both">Both 3D &amp; 360°</option>
        </select>
        <select
          value={draft.sort}
          onChange={(e) => apply({ sort: e.target.value, page: 1 })}
          className="bg-paper px-3 py-3 text-[15px] text-espresso outline-none"
          aria-label="Sort order"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price low–high</option>
          <option value="price_desc">Price high–low</option>
          <option value="area_desc">Largest area</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 bg-olive px-5 py-3 text-[15px] font-semibold text-paper hover:bg-olive-dark cursor-pointer"
        >
          <Search size={16} /> Search
        </button>
      </form>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] text-tobacco">Active filters:</span>
          {tags.map((t) => (
            <span
              key={`${t.key}-${t.value || t.label}`}
              className="inline-flex items-center gap-1.5 bg-ochre px-3 py-1 text-[13px] font-semibold capitalize text-espresso"
            >
              {t.label}
              <button
                type="button"
                onClick={() => removeActive(t.key, t.value)}
                aria-label={`Remove ${t.label}`}
                className="cursor-pointer"
              >
                <X size={13} />
              </button>
            </span>
          ))}
          <button type="button" onClick={resetAll} className="text-[14px] text-olive underline underline-offset-4 cursor-pointer">
            Clear all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
        <aside className="space-y-5 bg-paper-soft p-6 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-espresso">Refine</h2>
            <button type="button" onClick={resetAll} className="inline-flex items-center gap-1 text-[13px] text-tobacco hover:text-espresso cursor-pointer">
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              apply({ page: 1 });
            }}
          >
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Property type</span>
              <select
                value={draft.propertyType}
                onChange={(e) => setDraft({ ...draft, propertyType: e.target.value })}
                className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
              >
                <option value="">Any type</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[14px] font-medium text-espresso">Min price</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={draft.minPrice}
                  onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
                  className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[14px] font-medium text-espresso">Max price</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={draft.maxPrice}
                  onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
                  className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[14px] font-medium text-espresso">Beds</span>
                <select
                  value={draft.bedrooms}
                  onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })}
                  className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}+</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[14px] font-medium text-espresso">Baths</span>
                <select
                  value={draft.bathrooms}
                  onChange={(e) => setDraft({ ...draft, bathrooms: e.target.value })}
                  className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n}+</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Furnishing</span>
              <select
                value={draft.furnishing}
                onChange={(e) => setDraft({ ...draft, furnishing: e.target.value })}
                className="w-full bg-paper px-3 py-2.5 text-[15px] text-espresso outline-none"
              >
                <option value="">Any</option>
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <span className="text-[14px] font-medium text-espresso">Amenities</span>
              <div className="flex flex-wrap gap-1.5">
                {AMENITIES_LIST.slice(0, 8).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`px-2.5 py-1 text-[13px] font-medium transition cursor-pointer ${
                      draft.amenities.includes(a)
                        ? 'bg-tobacco text-paper'
                        : 'bg-paper text-espresso hover:bg-paper-deep'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-olive py-3 text-[15px] font-semibold text-paper hover:bg-olive-dark cursor-pointer"
            >
              Apply filters
            </button>
          </form>
        </aside>

        <section className="space-y-6">
          <Notice message={error} />

          {loading ? (
            <Loading label="Searching homes" />
          ) : results.items.length === 0 ? (
            <div className="bg-paper-soft p-12 text-center">
              <h3 className="text-2xl font-semibold text-espresso">No matching homes</h3>
              <p className="mt-2 text-[16px] text-walnut">
                Clear a filter or try searching another locality.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-6 bg-olive px-5 py-2.5 text-[15px] font-medium text-paper cursor-pointer"
              >
                Show all homes
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.items.map((property) => (
                  <PropertyCard
                    key={property._id}
                    property={property}
                    onToggleFavourite={handleToggleFav}
                  />
                ))}
              </div>

              {results.totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4">
                  <button
                    type="button"
                    disabled={results.page <= 1}
                    onClick={() => apply({ page: results.page - 1 })}
                    className="bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="text-[15px] text-tobacco tabular-nums">
                    Page {results.page} of {results.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={results.page >= results.totalPages}
                    onClick={() => apply({ page: results.page + 1 })}
                    className="bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

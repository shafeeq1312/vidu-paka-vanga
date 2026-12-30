import React, { useEffect, useState } from 'react';
import {
  Bath,
  BedDouble,
  CheckSquare,
  Heart,
  MapPin,
  Maximize,
  RotateCcw,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { apiRequest } from '../../shared/api';
import { useAuth } from '../../shared/AuthContext';
import {
  getSavedExploreProperties,
  isMongoObjectId,
  subscribeSavedExplore,
  toggleSavedExploreProperty,
} from '../../shared/savedExplore';

const FILTER_CATEGORIES = [
  { id: 'railway_station', label: 'Railway / Metro Station' },
  { id: 'bus_stop', label: 'Bus Stand / Stop' },
  { id: 'hospital', label: 'Hospital / Clinic' },
  { id: 'school', label: 'School / College' },
  { id: 'supermarket', label: 'Supermarket / Mall' },
  { id: 'bank', label: 'Bank / ATM' },
];

export default function DistanceFilter({
  districts = [],
  selectedDistrict,
  onDistrictChange,
  listingType,
  onListingTypeChange,
  bhk,
  onBhkChange,
  areaRange,
  onAreaRangeChange,
  budget,
  onBudgetChange,
  filterCategory,
  onFilterCategoryChange,
  maxDistanceKm,
  onMaxDistanceChange,
  onResetFilters,
  properties,
  onSelectProperty,
  loading,
}) {
  const { user } = useAuth();
  const userId = user?._id || user?.id || null;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    let cancelled = false;
    const syncLocal = () => {
      const localList = getSavedExploreProperties(userId);
      setSavedIds((prev) => {
        const next = new Set();
        localList.forEach((item) => next.add(String(item.id)));
        prev.forEach((id) => {
          if (isMongoObjectId(id)) next.add(id);
        });
        return next;
      });
    };
    syncLocal();
    const unsub = subscribeSavedExplore(syncLocal);

    if (userId) {
      apiRequest('/api/users/me/favourites')
        .then((data) => {
          if (cancelled) return;
          const localList = getSavedExploreProperties(userId);
          const next = new Set(localList.map((item) => String(item.id)));
          (data.items || []).forEach((p) => next.add(String(p._id)));
          setSavedIds(next);
        })
        .catch(() => {
          // keep local saved ids cleanly
        });
    } else {
      setSavedIds(new Set(getSavedExploreProperties(null).map((item) => String(item.id))));
    }

    return () => {
      cancelled = true;
      unsub();
    };
  }, [userId]);

  const toggleSave = async (e, prop) => {
    e.stopPropagation();
    const propId = String(prop.id || '');
    if (!propId || savingId === propId) return;

    if (isMongoObjectId(propId) && userId) {
      setSavingId(propId);
      const wasSaved = savedIds.has(propId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(propId);
        else next.add(propId);
        return next;
      });
      try {
        await apiRequest(`/api/properties/${propId}/favourite`, { method: 'POST' });
        window.dispatchEvent(new CustomEvent('nestview:saved-changed'));
      } catch {
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(propId);
          else next.delete(propId);
          return next;
        });
      } finally {
        setSavingId('');
      }
      return;
    }

    const { saved } = toggleSavedExploreProperty(prop, userId);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(propId);
      else next.delete(propId);
      return next;
    });
  };

  const toggleCompare = (e, id) => {
    e.stopPropagation();
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 3
        ? [...prev, id]
        : [...prev.slice(1), id]
    );
  };

  const activeFilterCount = [
    listingType !== 'all',
    Boolean(bhk),
    Boolean(areaRange),
    Boolean(budget),
    maxDistanceKm !== 10,
  ].filter(Boolean).length;

  const comparedProperties = properties.filter((p) => compareIds.includes(p.id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="m3-card">
        {/* Compact Header Bar with Single Filter Toggle Button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            marginBottom: filtersOpen ? 20 : 18,
          }}
        >
          <div>
            <div className="step-label">Tamil Nadu Discovery</div>
            <h2 className="step-title" style={{ marginBottom: 4 }}>
              {selectedDistrict === 'All' ? 'Tamil Nadu' : selectedDistrict} Properties
            </h2>
            <p className="step-desc" style={{ margin: 0 }}>
              {loading
                ? 'Loading properties...'
                : `${properties.length} Rent & Sale propert${
                    properties.length === 1 ? 'y' : 'ies'
                  } available`}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {activeFilterCount > 0 && onResetFilters && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={onResetFilters}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            )}

            <button
              type="button"
              className={`btn btn-sm ${filtersOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFiltersOpen((prev) => !prev)}
            >
              <SlidersHorizontal size={15} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span
                  style={{
                    background: filtersOpen ? '#0284c7' : '#0f2942',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '1px 7px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Organized Filter Drawer (Opens on Filter Click) */}
        {filtersOpen && (
          <div
            className="m3-filter-drawer fade-up"
            style={{
              background: 'rgba(240, 249, 255, 0.72)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(186, 230, 253, 0.8)',
              borderRadius: 20,
              padding: 20,
              marginBottom: 22,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <strong style={{ fontSize: '0.92rem' }}>Filter Properties</strong>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setFiltersOpen(false)}
              >
                <X size={14} />
                Done
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 16,
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <div>
                <span className="field-label" style={{ marginBottom: 6 }}>
                  Listing Type
                </span>
                <div className="m3-cat-pills" style={{ marginBottom: 0 }}>
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'sale', label: 'For Sale' },
                    { id: 'rent', label: 'For Rent' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`m3-cat-pill ${listingType === opt.id ? 'active' : ''}`}
                      onClick={() => onListingTypeChange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="field-label" style={{ marginBottom: 6 }}>
                  Bedrooms (BHK)
                </span>
                <div className="m3-cat-pills" style={{ marginBottom: 0 }}>
                  {[
                    { id: '', label: 'Any' },
                    { id: '2', label: '2 BHK' },
                    { id: '3', label: '3 BHK' },
                    { id: '4', label: '4+ BHK' },
                  ].map((opt) => (
                    <button
                      key={opt.id || 'all-bhk'}
                      type="button"
                      className={`m3-cat-pill ${bhk === opt.id ? 'active' : ''}`}
                      onClick={() => onBhkChange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              className="m3-filter-bar"
              style={{
                gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                marginBottom: 0,
              }}
            >
              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Location (District)
                </label>
                <select
                  className="select"
                  value={selectedDistrict}
                  onChange={(e) => onDistrictChange(e.target.value)}
                >
                  <option value="All">All 38 Districts</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Area (Sq.ft)
                </label>
                <select
                  className="select"
                  value={areaRange}
                  onChange={(e) => onAreaRangeChange(e.target.value)}
                >
                  <option value="">Any Area Size</option>
                  <option value="under1200">Under 1,200 sq.ft</option>
                  <option value="1200to1800">1,200 – 1,800 sq.ft</option>
                  <option value="above1800">Above 1,800 sq.ft</option>
                </select>
              </div>

              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Budget
                </label>
                <select
                  className="select"
                  value={budget}
                  onChange={(e) => onBudgetChange(e.target.value)}
                >
                  <option value="">Any Budget</option>
                  <optgroup label="Rent Budget (Monthly)">
                    <option value="rent_under18k">Rent: Under ₹18,000/mo</option>
                    <option value="rent_18kto30k">Rent: ₹18,000 – ₹30,000/mo</option>
                    <option value="rent_above30k">Rent: Above ₹30,000/mo</option>
                  </optgroup>
                  <optgroup label="Sale Budget">
                    <option value="sale_under75l">Sale: Under ₹75 Lakhs</option>
                    <option value="sale_75lto120l">Sale: ₹75L – ₹1.2 Cr</option>
                    <option value="sale_above120l">Sale: Above ₹1.2 Cr</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Nearest Facility
                </label>
                <select
                  className="select"
                  value={filterCategory}
                  onChange={(e) => onFilterCategoryChange(e.target.value)}
                >
                  {FILTER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Max Distance: <strong>{maxDistanceKm} km</strong>
                </label>
                <input
                  type="range"
                  min="1"
                  max="15"
                  step="1"
                  value={maxDistanceKm}
                  onChange={(e) => onMaxDistanceChange(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#0284c7' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Property Cards */}
        {properties.length === 0 && !loading ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <h3>No Properties Match Your Filters</h3>
            <p>Try clearing BHK, Area, or Budget filters to see more Rent &amp; Sale homes.</p>
            {onResetFilters && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onResetFilters}>
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((prop) => {
              const isRent = prop.listingType === 'rent';
              const isCompared = compareIds.includes(prop.id);
              const isSaved = savedIds.has(String(prop.id));
              return (
                <article
                  key={prop.id}
                  onClick={() => onSelectProperty(prop)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(15,23,42,0.11)]"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    <img
                      src={prop.photos?.[0]}
                      alt={prop.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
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
                      onClick={(e) => toggleSave(e, prop)}
                      disabled={savingId === String(prop.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save property'}
                      title={isSaved ? 'Saved — click to remove' : 'Save property'}
                      className={`absolute right-3.5 top-3.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full border shadow-md backdrop-blur-md transition duration-200 hover:scale-110 active:scale-95 ${
                        isSaved
                          ? 'border-rose-300/80 bg-rose-500 text-white shadow-rose-500/35'
                          : 'border-white/70 bg-slate-900/55 text-white hover:bg-rose-500/90'
                      }`}
                    >
                      <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleCompare(e, prop.id)}
                      className={`absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md transition ${
                        isCompared
                          ? 'bg-ember text-white'
                          : 'bg-slate-900/75 text-white hover:bg-slate-900'
                      }`}
                    >
                      {isCompared ? <CheckSquare size={12} /> : <Square size={12} />}
                      Compare
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[22px] font-extrabold text-slate-900 tabular-nums">
                        {prop.priceLabel}
                      </span>
                      {prop.type && (
                        <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-[12px] font-semibold capitalize text-sky-mid">
                          {prop.type}
                        </span>
                      )}
                    </div>

                    <h4 className="line-clamp-2 text-[17px] font-bold leading-snug text-slate-900 transition group-hover:text-sky-mid">
                      {prop.name}
                    </h4>

                    <div className="flex items-center gap-1.5 text-[14px] text-slate-600">
                      <MapPin size={14} className="shrink-0 text-ember" />
                      <span className="truncate">{prop.location}</span>
                    </div>

                    {prop.nearestFacility && (
                      <div className="text-[12px] font-semibold text-sky-mid">
                        Nearest: {prop.nearestFacility.name} (~{prop.nearestFacility.distanceKm} km)
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <div className="flex flex-wrap gap-1.5 text-[13px] font-semibold text-slate-700">
                        {prop.bedrooms && (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                              <BedDouble size={14} className="text-sky-mid" /> {prop.bedrooms} Bed
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                              <Bath size={14} className="text-sky-mid" /> {prop.bathrooms} Bath
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                              <Maximize size={13} className="text-sky-mid" /> {prop.areaSqft}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {comparedProperties.length >= 2 && (
        <section className="m3-compare-drawer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div className="step-label">Side-by-Side Comparison</div>
              <h3 className="step-title" style={{ fontSize: '1.45rem' }}>
                Comparing {comparedProperties.length} Selected Properties
              </h3>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setCompareIds([])}>
              <X size={14} /> Clear Comparison
            </button>
          </div>

          <div className="m3-compare-table">
            {comparedProperties.map((p) => (
              <div key={p.id} className="m3-nearby-item" style={{ flexDirection: 'column', alignItems: 'flex-start', background: '#fff' }}>
                <h4 style={{ fontSize: '0.96rem' }}>{p.name}</h4>
                <div style={{ fontSize: '0.82rem', color: '#1d5b8c', fontWeight: 700 }}>
                  {p.priceLabel} ({p.listingType === 'rent' ? 'Rent' : 'Sale'})
                </div>
                <div style={{ fontSize: '0.79rem', color: 'var(--ink-secondary)' }}>
                  {p.bedrooms} BHK · {p.bathrooms} Baths · {p.areaSqft}
                </div>
                {p.nearestFacility && (
                  <div style={{ fontSize: '0.78rem', color: '#21633a', fontWeight: 600 }}>
                    Nearest {p.nearestFacility.name}: ~{p.nearestFacility.distanceKm} km
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', marginTop: 6 }}
                  onClick={() => onSelectProperty(p)}
                >
                  Open Full Tour
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

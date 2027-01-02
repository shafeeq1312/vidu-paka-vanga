import React, { useEffect, useState } from 'react';
import {
  Bath,
  BedDouble,
  CheckSquare,
  Heart,
  MapPin,
  Maximize,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import PropertyCompareModal from './PropertyCompareModal.jsx';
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
  const [draft, setDraft] = useState({
    district: selectedDistrict,
    listingType,
    bhk,
    areaRange,
    budget,
    filterCategory,
    maxDistanceKm,
  });

  useEffect(() => {
    if (filtersOpen) {
      setDraft({
        district: selectedDistrict,
        listingType,
        bhk,
        areaRange,
        budget,
        filterCategory,
        maxDistanceKm,
      });
    }
  }, [
    filtersOpen,
    selectedDistrict,
    listingType,
    bhk,
    areaRange,
    budget,
    filterCategory,
    maxDistanceKm,
  ]);

  const draftFilterCount = [
    draft.listingType !== 'all',
    Boolean(draft.bhk),
    Boolean(draft.areaRange),
    Boolean(draft.budget),
    draft.maxDistanceKm !== 10,
    draft.district !== 'All',
  ].filter(Boolean).length;

  const handleApplyFilters = () => {
    if (onDistrictChange && draft.district !== selectedDistrict) {
      onDistrictChange(draft.district);
    }
    if (onListingTypeChange && draft.listingType !== listingType) {
      onListingTypeChange(draft.listingType);
    }
    if (onBhkChange && draft.bhk !== bhk) {
      onBhkChange(draft.bhk);
    }
    if (onAreaRangeChange && draft.areaRange !== areaRange) {
      onAreaRangeChange(draft.areaRange);
    }
    if (onBudgetChange && draft.budget !== budget) {
      onBudgetChange(draft.budget);
    }
    if (onFilterCategoryChange && draft.filterCategory !== filterCategory) {
      onFilterCategoryChange(draft.filterCategory);
    }
    if (onMaxDistanceChange && draft.maxDistanceKm !== maxDistanceKm) {
      onMaxDistanceChange(draft.maxDistanceKm);
    }
    setFiltersOpen(false);
  };

  const handleResetDraft = () => {
    setDraft({
      district: 'All',
      listingType: 'all',
      bhk: '',
      areaRange: '',
      budget: '',
      filterCategory: filterCategory || 'bus_stop',
      maxDistanceKm: 10,
    });
  };
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState('');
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

  const comparedProperties = properties.filter((p) => compareIds.includes(p.id));
  const compareListingType = comparedProperties[0]?.listingType || null;

  const toggleCompare = (e, id) => {
    e.stopPropagation();
    const targetProp = properties.find((p) => p.id === id);
    if (!targetProp) return;

    setCompareIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        setCompareNotice('');
        return next;
      }

      const activeType = properties.find((p) => p.id === prev[0])?.listingType;
      if (activeType && targetProp.listingType && activeType !== targetProp.listingType) {
        const activeLbl = activeType === 'rent' ? 'Rent' : 'Sale';
        const targetLbl = targetProp.listingType === 'rent' ? 'Rent' : 'Sale';
        setCompareNotice(
          `You can only compare ${activeLbl} with ${activeLbl} properties (cannot mix ${activeLbl} & ${targetLbl}).`
        );
        return prev;
      }

      setCompareNotice('');
      const next = prev.length < 3 ? [...prev, id] : [...prev.slice(1), id];
      if (next.length >= 2) {
        setCompareOpen(true);
      }
      return next;
    });
  };

  const activeFilterCount = [
    listingType !== 'all',
    Boolean(bhk),
    Boolean(areaRange),
    Boolean(budget),
    maxDistanceKm !== 10,
  ].filter(Boolean).length;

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
            {comparedProperties.length >= 1 && (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${comparedProperties.length >= 2 ? 'btn-primary' : 'btn-soft'}`}
                  disabled={comparedProperties.length < 2}
                  onClick={() => setCompareOpen(true)}
                  title={
                    comparedProperties.length < 2
                      ? 'Select 1 more property to compare'
                      : 'Open full AI comparison view'
                  }
                >
                  <Sparkles size={14} />
                  {comparedProperties.length < 2
                    ? `Compare (1/2)`
                    : `Compare (${comparedProperties.length})`}
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => {
                    setCompareOpen(false);
                    setCompareIds([]);
                  }}
                  title="Clear selected compare properties"
                >
                  <X size={13} />
                </button>
              </>
            )}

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

        {compareNotice && (
          <div
            className="alert alert-info"
            style={{
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: '0.84rem',
            }}
          >
            <span>{compareNotice}</span>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              style={{ padding: '2px 8px' }}
              onClick={() => setCompareNotice('')}
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* Collapsible Organized Filter Drawer (Opens on Filter Click) */}
        {filtersOpen && (
          <div className="m3-filter-drawer fade-up">
            <div className="m3-filter-head">
              <div>
                <h3 className="m3-filter-title">Filter Properties</h3>
                <p className="m3-filter-sub">
                  Choose your preferences below and click <strong>Apply Filters</strong>.
                </p>
              </div>
              <button
                type="button"
                className="m3-filter-close"
                aria-label="Close filters"
                onClick={() => setFiltersOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Section 1: Listing Type & Bedrooms */}
            <div className="m3-filter-section">
              <div className="m3-filter-row-2">
                <div className="m3-filter-group">
                  <span className="m3-filter-lbl">Listing Type</span>
                  <div className="m3-cat-pills" style={{ marginBottom: 0 }}>
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'sale', label: 'For Sale' },
                      { id: 'rent', label: 'For Rent' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`m3-cat-pill ${draft.listingType === opt.id ? 'active' : ''}`}
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            listingType: opt.id,
                            budget:
                              opt.id === 'sale' && d.budget.startsWith('rent_')
                                ? ''
                                : opt.id === 'rent' && d.budget.startsWith('sale_')
                                ? ''
                                : d.budget,
                          }))
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="m3-filter-group">
                  <span className="m3-filter-lbl">Bedrooms (BHK)</span>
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
                        className={`m3-cat-pill ${draft.bhk === opt.id ? 'active' : ''}`}
                        onClick={() => setDraft((d) => ({ ...d, bhk: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Location, Area & Budget */}
            <div className="m3-filter-section">
              <div className="m3-filter-row-3">
                <div className="m3-filter-group">
                  <label className="m3-filter-lbl">Location (District)</label>
                  <select
                    className="select"
                    value={draft.district}
                    onChange={(e) => setDraft((d) => ({ ...d, district: e.target.value }))}
                  >
                    <option value="All">All 38 Districts</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="m3-filter-group">
                  <label className="m3-filter-lbl">Area (Sq.ft)</label>
                  <select
                    className="select"
                    value={draft.areaRange}
                    onChange={(e) => setDraft((d) => ({ ...d, areaRange: e.target.value }))}
                  >
                    <option value="">Any Area Size</option>
                    <option value="under1200">Under 1,200 sq.ft</option>
                    <option value="1200to1800">1,200 – 1,800 sq.ft</option>
                    <option value="above1800">Above 1,800 sq.ft</option>
                  </select>
                </div>

                <div className="m3-filter-group">
                  <label className="m3-filter-lbl">Budget</label>
                  <select
                    className="select"
                    value={draft.budget}
                    onChange={(e) => setDraft((d) => ({ ...d, budget: e.target.value }))}
                  >
                    <option value="">Any Budget</option>
                    {draft.listingType !== 'sale' && (
                      <optgroup label="Rent Budget (Monthly)">
                        <option value="rent_under18k">Rent: Under ₹18,000/mo</option>
                        <option value="rent_18kto30k">Rent: ₹18,000 – ₹30,000/mo</option>
                        <option value="rent_above30k">Rent: Above ₹30,000/mo</option>
                      </optgroup>
                    )}
                    {draft.listingType !== 'rent' && (
                      <optgroup label="Sale Budget">
                        <option value="sale_under75l">Sale: Under ₹75 Lakhs</option>
                        <option value="sale_75lto120l">Sale: ₹75L – ₹1.2 Cr</option>
                        <option value="sale_above120l">Sale: Above ₹1.2 Cr</option>
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 3: Proximity & Distance */}
            <div className="m3-filter-section m3-filter-section--last">
              <div className="m3-filter-row-2">
                <div className="m3-filter-group">
                  <label className="m3-filter-lbl">Nearest Facility</label>
                  <select
                    className="select"
                    value={draft.filterCategory}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, filterCategory: e.target.value }))
                    }
                  >
                    {FILTER_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="m3-filter-group">
                  <div className="m3-filter-lbl-row">
                    <label className="m3-filter-lbl">Max Distance</label>
                    <span className="m3-filter-dist-val">{draft.maxDistanceKm} km</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="1"
                    value={draft.maxDistanceKm}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, maxDistanceKm: Number(e.target.value) }))
                    }
                    className="m3-filter-slider"
                  />
                  <div className="m3-filter-slider-ticks">
                    <span>1 km</span>
                    <span>8 km</span>
                    <span>15 km</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Footer with Apply Filters CTA */}
            <div className="m3-filter-footer">
              <span className="m3-filter-count-pill">
                {draftFilterCount === 0
                  ? 'No extra filters selected'
                  : `${draftFilterCount} filter${draftFilterCount > 1 ? 's' : ''} ready to apply`}
              </span>
              <div className="m3-filter-footer-btns">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={handleResetDraft}
                >
                  <RotateCcw size={13} />
                  Reset All
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFiltersOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm m3-filter-apply-btn"
                  onClick={handleApplyFilters}
                >
                  <SlidersHorizontal size={14} />
                  Apply Filters
                </button>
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
                    {(() => {
                      const isTypeMismatch = Boolean(
                        compareListingType &&
                          prop.listingType &&
                          compareListingType !== prop.listingType
                      );
                      return (
                        <button
                          type="button"
                          onClick={(e) => toggleCompare(e, prop.id)}
                          title={
                            isTypeMismatch
                              ? `Only ${compareListingType === 'rent' ? 'Rent' : 'Sale'} homes can be compared together`
                              : isCompared
                              ? 'Remove from compare'
                              : 'Add to compare'
                          }
                          className={`absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md transition ${
                            isCompared
                              ? 'bg-ember text-white'
                              : isTypeMismatch
                              ? 'bg-slate-900/40 text-white/60 cursor-not-allowed'
                              : 'bg-slate-900/75 text-white hover:bg-slate-900'
                          }`}
                        >
                          {isCompared ? <CheckSquare size={12} /> : <Square size={12} />}
                          {isTypeMismatch
                            ? `${compareListingType === 'rent' ? 'Rent' : 'Sale'} only`
                            : 'Compare'}
                        </button>
                      );
                    })()}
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

                    {Number.isFinite(Number(prop.distanceFromSearchKm)) && (
                      <div className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-bold text-emerald-700 border border-emerald-200/80">
                        <MapPin size={11} />
                        {Number(prop.distanceFromSearchKm).toFixed(2)} km from your live location
                      </div>
                    )}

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

      <PropertyCompareModal
        open={compareOpen && comparedProperties.length >= 2}
        properties={comparedProperties}
        onClose={() => setCompareOpen(false)}
        onOpenProperty={onSelectProperty}
        onRemoveProperty={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
      />
    </div>
  );
}

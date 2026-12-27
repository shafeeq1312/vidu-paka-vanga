import React, { useState } from 'react';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  CheckSquare,
  Eye,
  MapPin,
  Maximize,
  RotateCcw,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareIds, setCompareIds] = useState([]);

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
                    background: filtersOpen ? '#9c7a54' : '#1c1917',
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
            className="fade-up"
            style={{
              background: '#faf7f2',
              border: '1px solid var(--border-soft, #e6ded1)',
              borderRadius: 18,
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
                  style={{ width: '100%', accentColor: '#9c7a54' }}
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
          <div className="m3-prop-compare-grid">
            {properties.map((prop) => {
              const isRent = prop.listingType === 'rent';
              const isCompared = compareIds.includes(prop.id);
              return (
                <article
                  key={prop.id}
                  className="m3-prop-card"
                  onClick={() => onSelectProperty(prop)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="m3-prop-card-img-wrap">
                    <img src={prop.photos?.[0]} alt={prop.name} loading="lazy" />
                    <span
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        padding: '4px 11px',
                        borderRadius: 999,
                        fontSize: '0.71rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        background: isRent ? '#1f5a6d' : '#1c1917',
                        color: '#fff',
                      }}
                    >
                      {isRent ? 'For Rent' : 'For Sale'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleCompare(e, prop.id)}
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        padding: '5px 10px',
                        borderRadius: 999,
                        border: 'none',
                        background: isCompared ? '#9c7a54' : 'rgba(28, 25, 23, 0.72)',
                        color: '#fff',
                        fontSize: '0.71rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {isCompared ? <CheckSquare size={12} /> : <Square size={12} />}
                      Compare
                    </button>
                  </div>

                  <div className="m3-prop-card-body">
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                      {prop.name}
                    </h4>

                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      <MapPin size={12} style={{ verticalAlign: -1, marginRight: 3 }} />
                      {prop.location}
                    </p>

                    <div style={{ marginTop: 10, fontSize: '1.15rem', fontWeight: 700, color: '#836442' }}>
                      {prop.priceLabel}
                    </div>

                    {prop.bedrooms && (
                      <div className="m3-card-specs">
                        <span><BedDouble size={13} /> {prop.bedrooms} BHK</span>
                        <span><Bath size={13} /> {prop.bathrooms} Baths</span>
                        <span><Maximize size={13} /> {prop.areaSqft}</span>
                      </div>
                    )}

                    {prop.nearestFacility && (
                      <p
                        style={{
                          margin: '10px 0 0',
                          fontSize: '0.77rem',
                          color: '#6b4d2b',
                          fontWeight: 600,
                        }}
                      >
                        Nearest: {prop.nearestFacility.name} (~{prop.nearestFacility.distanceKm} km)
                      </p>
                    )}

                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div className="m3-prop-badges" style={{ marginTop: 0 }}>
                        <span className="m3-badge"><Eye size={11} /> 360°</span>
                        <span className="m3-badge"><Box size={11} /> 3D</span>
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1c1917', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        View Details <ArrowRight size={13} />
                      </span>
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
                <div style={{ fontSize: '0.82rem', color: '#836442', fontWeight: 700 }}>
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

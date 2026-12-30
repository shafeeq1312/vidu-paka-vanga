import React, { useEffect, useState } from 'react';
import {
  BadgeIndianRupee,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  LocateFixed,
  MapPin,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { member3Api } from './member3Api.js';

export default function MarketCostAnalyzer({ district = 'Dindigul' }) {
  const [open, setOpen] = useState(false);
  const [activeDistrict, setActiveDistrict] = useState(
    district === 'All' ? 'Dindigul' : district
  );
  const [selectedArea, setSelectedArea] = useState('');
  const [customArea, setCustomArea] = useState('');
  const [districtsMap, setDistrictsMap] = useState({});
  const [availableAreas, setAvailableAreas] = useState([]);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [locating, setLocating] = useState(false);

  const [intent, setIntent] = useState('both');
  const [bedrooms, setBedrooms] = useState(3);
  const [sqft, setSqft] = useState(1500);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    member3Api
      .getDistricts()
      .then((res) => {
        const map = {};
        (res.data || []).forEach((d) => {
          map[d.name.toLowerCase()] = d.areas || [];
        });
        setDistrictsMap(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const nextDist = district === 'All' ? 'Dindigul' : district;
    setActiveDistrict(nextDist);
    setSelectedArea('');
    setCustomArea('');
    setGpsCoords(null);
    setAvailableAreas([]);
    setAnalysis(null);
  }, [district]);

  const runAnalysis = async ({
    districtOverride = activeDistrict,
    intentOverride = intent,
    areaOverride = customArea.trim() || selectedArea,
    coordsOverride = gpsCoords,
  } = {}) => {
    setLoading(true);
    setError('');
    try {
      const res = await member3Api.getMarketAnalysis({
        district: districtOverride,
        area: areaOverride,
        intent: intentOverride,
        bedrooms,
        sqft,
        lat: coordsOverride?.lat ?? null,
        lng: coordsOverride?.lng ?? null,
      });
      setAnalysis(res);
      if (Array.isArray(res.availableAreas)) {
        setAvailableAreas(res.availableAreas);
      }
    } catch (err) {
      setError(err.message || 'Unable to analyze market cost right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleUseCurrentLocation = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Location permission is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setGpsCoords(coords);
        try {
          const rev = await member3Api.reverseGeocode(coords.lat, coords.lng);
          const detectedDist = rev?.data?.district || activeDistrict;
          const detectedArea = rev?.data?.locality || '';
          setActiveDistrict(detectedDist);
          setSelectedArea('');
          setCustomArea(detectedArea);
          await runAnalysis({
            districtOverride: detectedDist,
            areaOverride: detectedArea,
            coordsOverride: coords,
          });
        } catch {
          await runAnalysis({ coordsOverride: coords });
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError(
          'Location permission denied. Please turn on browser location or choose a place manually below.'
        );
      },
      { timeout: 8000 }
    );
  };

  const displayAreas =
    districtsMap[activeDistrict.toLowerCase()] ||
    analysis?.availableAreas ||
    availableAreas;

  return (
    <section className="m3-card" style={{ padding: '20px 26px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="step-number">
            <BarChart3 size={17} />
          </span>
          <div>
            <div className="step-label">Locality Price Intelligence</div>
            <h3 className="step-title" style={{ fontSize: '1.38rem' }}>
              Rent &amp; Sale Price Analyzer —{' '}
              {customArea.trim() || selectedArea
                ? `${customArea.trim() || selectedArea}, `
                : ''}
              {activeDistrict}
            </h3>
          </div>
        </div>

        <button
          type="button"
          className={`btn btn-sm ${open ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setOpen((prev) => !prev)}
        >
          <Sparkles size={14} />
          <span>{open ? 'Hide Price Analysis' : 'Analyze Locality Cost'}</span>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {open && (
        <div className="fade-up" style={{ marginTop: 20 }}>
          {/* Step 1: Turn On Current Location OR Choose Any Place */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              alignItems: 'flex-end',
              marginBottom: 18,
              padding: 16,
              borderRadius: 16,
              background: 'rgba(240, 249, 255, 0.72)',
              border: '1px solid var(--border-soft, #e2e8f0)',
            }}
          >
            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Detect My Place
              </label>
              <button
                type="button"
                className={`btn btn-sm ${gpsCoords ? 'btn-primary' : 'btn-accent'}`}
                onClick={handleUseCurrentLocation}
                disabled={locating}
              >
                {locating ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <LocateFixed size={14} />
                )}
                {locating ? 'Finding Location...' : 'Use Current Location (GPS)'}
              </button>
            </div>

            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Or Select Locality / Town
              </label>
              <select
                className="select"
                value={selectedArea}
                onChange={(e) => {
                  const nextArea = e.target.value;
                  setSelectedArea(nextArea);
                  setCustomArea('');
                  setGpsCoords(null);
                }}
              >
                <option value="">All {activeDistrict} Areas</option>
                {displayAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Or Type Street / Village
              </label>
              <input
                type="text"
                className="input"
                style={{ width: 185 }}
                placeholder={`Any place in ${activeDistrict}`}
                value={customArea}
                onChange={(e) => {
                  setCustomArea(e.target.value);
                  setGpsCoords(null);
                }}
              />
            </div>

            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Analyze For
              </label>
              <div className="m3-cat-pills" style={{ marginBottom: 0 }}>
                {[
                  { id: 'both', label: 'Both' },
                  { id: 'rent', label: 'For Rent' },
                  { id: 'sale', label: 'For Sale' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`m3-cat-pill ${intent === opt.id ? 'active' : ''}`}
                    onClick={() => {
                      setIntent(opt.id);
                      if (analysis) runAnalysis({ intentOverride: opt.id });
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Bedrooms
              </label>
              <select
                className="select"
                value={bedrooms}
                onChange={(e) => setBedrooms(Number(e.target.value))}
              >
                <option value={2}>2 BHK</option>
                <option value={3}>3 BHK</option>
                <option value={4}>4 BHK</option>
              </select>
            </div>

            <div>
              <label className="field-label" style={{ marginBottom: 5 }}>
                Area (Sq.ft)
              </label>
              <select
                className="select"
                value={sqft}
                onChange={(e) => setSqft(Number(e.target.value))}
              >
                <option value={1000}>1,000 sq.ft</option>
                <option value={1500}>1,500 sq.ft</option>
                <option value={2000}>2,000 sq.ft</option>
                <option value={2500}>2,500 sq.ft</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => runAnalysis()}
              disabled={loading}
            >
              {loading ? <Loader2 size={14} className="spin" /> : <TrendingUp size={14} />}
              Analyze
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div style={{ padding: '26px 0', textAlign: 'center', color: 'var(--ink-secondary)' }}>
              <Loader2 size={24} className="spin" />
              <p style={{ margin: '8px 0 0', fontSize: '0.86rem' }}>
                Analyzing {customArea.trim() || selectedArea || activeDistrict} with local proof...
              </p>
            </div>
          ) : !analysis ? (
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              <MapPin size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Click <strong>Use Current Location (GPS)</strong> or select/type a <strong>Locality / Town</strong> above, then click <strong>Analyze</strong> to view Rent &amp; Sale estimates with local proof.
              </span>
            </div>
          ) : (
            analysis && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 14,
                  }}
                >
                  {(analysis.intent === 'both' || analysis.intent === 'sale') && (
                    <div className="m3-nearby-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                      <span className="step-label">Estimated Sale Cost</span>
                      <strong style={{ fontSize: '1.35rem', color: '#0f172a' }}>
                        {analysis.metrics.saleRange}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                        Avg ~₹{analysis.metrics.avgPricePerSqft.toLocaleString('en-IN')} / sq.ft
                      </span>
                    </div>
                  )}

                  {(analysis.intent === 'both' || analysis.intent === 'rent') && (
                    <div className="m3-nearby-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                      <span className="step-label">Estimated Monthly Rent</span>
                      <strong style={{ fontSize: '1.35rem', color: '#1f5a6d' }}>
                        {analysis.metrics.rentRange}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                        Gross Rental Yield: ~{analysis.metrics.rentalYieldPercent}% / yr
                      </span>
                    </div>
                  )}

                  <div className="m3-nearby-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span className="step-label">Market Demand</span>
                    <strong style={{ fontSize: '0.96rem', color: '#21633a' }}>
                      {analysis.insights.demandOutlook}
                    </strong>
                    <span className="m3-distance-type">
                      {analysis.source === 'gemini-3.5-flash-lite'
                        ? 'Live AI Analysis (Gemini 3.5)'
                        : analysis.source === 'cloudflare-llama-3.1'
                        ? 'Live AI Analysis (Cloudflare)'
                        : `Data Estimate (${analysis.metrics.listingsAnalyzed} local listings)`}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'rgba(240, 249, 255, 0.72)',
                    border: '1px solid var(--border-soft, #e2e8f0)',
                    borderRadius: 16,
                    padding: 18,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.9rem', marginBottom: 10 }}>
                    <BadgeIndianRupee size={16} style={{ color: '#1d5b8c' }} />
                    Why {analysis.location} Costs This Much (AI + Local Proof)
                  </div>
                  <ul style={{ margin: '0 0 12px 18px', padding: 0, fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                    {analysis.insights.drivers.map((d, i) => (
                      <li key={i} style={{ marginBottom: 5 }}>
                        {d}
                      </li>
                    ))}
                  </ul>
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: '#f5ede3',
                      border: '1px solid #e4d4be',
                      fontSize: '0.84rem',
                      color: '#3a2e22',
                      marginBottom: 16,
                    }}
                  >
                    <strong>Smart Tip:</strong> {analysis.insights.advice}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {analysis.evidence?.benchmarkListings?.length > 0 && (
                      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 14 }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#0f2942', marginBottom: 10 }}>
                          Local Listing Proof ({analysis.evidence.benchmarkListings.length})
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                          {analysis.evidence.benchmarkListings.map((b, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 10,
                                background: 'rgba(240, 249, 255, 0.72)',
                                border: '1px solid #ebe3d6',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  <CheckCircle2 size={12} style={{ verticalAlign: -1, marginRight: 5, color: '#21633a' }} />
                                  {b.name}
                                </div>
                                {(b.area || b.areaSqft) && (
                                  <div style={{ fontSize: '0.73rem', color: '#7a6c5d', marginTop: 2 }}>
                                    {[b.area, b.areaSqft].filter(Boolean).join(' · ')}
                                  </div>
                                )}
                              </div>
                              <strong style={{ fontSize: '0.82rem', color: '#0f2942', whiteSpace: 'nowrap' }}>
                                {b.priceLabel}
                              </strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {analysis.evidence?.nearbyProof?.length > 0 && (
                      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#0f2942' }}>
                            Nearby Connectivity Proof ({analysis.evidence.nearbySource === 'openstreetmap' ? 'Live Map Data' : 'Estimated'})
                          </span>
                          <span style={{ fontSize: '0.73rem', color: '#7a6c5d' }}>
                            Estimated driving distances via OSRM
                          </span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 10 }}>
                          {analysis.evidence.nearbyProof.map((n, idx) => {
                            const catMeta = {
                              bus_stop: { label: 'Bus', bg: '#eef3f8', color: '#28527a' },
                              railway_station: { label: 'Railway', bg: '#f3effa', color: '#5b3b8c' },
                              hospital: { label: 'Hospital', bg: '#fbeeee', color: '#993232' },
                              school: { label: 'School', bg: '#edf6ef', color: '#236136' },
                              college: { label: 'College', bg: '#fdf4e7', color: '#8a5a19' },
                            }[n.category] || { label: n.category, bg: '#e6f1fa', color: '#5c5349' };
                            return (
                              <div
                                key={idx}
                                style={{
                                  padding: '10px 12px',
                                  borderRadius: 10,
                                  background: 'rgba(240, 249, 255, 0.72)',
                                  border: '1px solid #ebe3d6',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 5,
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                  <span
                                    style={{
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      textTransform: 'uppercase',
                                      padding: '2px 7px',
                                      borderRadius: 999,
                                      background: catMeta.bg,
                                      color: catMeta.color,
                                    }}
                                  >
                                    {catMeta.label}
                                  </span>
                                  <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>
                                    ~{n.distanceKm} km
                                  </strong>
                                </div>
                                <div style={{ fontSize: '0.81rem', fontWeight: 600, color: '#2b241d', lineHeight: 1.35 }}>
                                  <MapPin size={11} style={{ verticalAlign: -1, marginRight: 4, color: '#1d5b8c' }} />
                                  {n.name}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}

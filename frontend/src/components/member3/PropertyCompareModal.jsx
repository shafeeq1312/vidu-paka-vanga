import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Bath,
  BedDouble,
  Building2,
  Bus,
  Car,
  CheckCircle2,
  Compass,
  GraduationCap,
  Hospital,
  Landmark,
  Loader2,
  MapPin,
  Maximize,
  ShoppingCart,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  X,
} from 'lucide-react';
import { apiRequest } from '../../shared/api';

const RADIUS_OPTIONS = [1, 2, 3, 5];

const AMENITY_META = [
  { key: 'school', label: 'Schools', icon: GraduationCap, color: '#3b82f6' },
  { key: 'hospital', label: 'Hospitals', icon: Hospital, color: '#ef4444' },
  { key: 'bus_stop', label: 'Transit / Bus', icon: Bus, color: '#10b981' },
  { key: 'bank', label: 'Banks & ATMs', icon: Landmark, color: '#f59e0b' },
  { key: 'supermarket', label: 'Supermarkets', icon: ShoppingCart, color: '#a855f7' },
];

export default function PropertyCompareModal({
  open,
  properties = [],
  onClose,
  onOpenProperty,
  onRemoveProperty,
}) {
  const [radiusKm, setRadiusKm] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!open || properties.length < 2) return undefined;
    let cancelled = false;

    const loadComparison = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/api/ai/compare', {
          method: 'POST',
          body: {
            propertyIds: properties.map((p) => p.id),
            properties,
            radiusKm,
          },
        });
        if (!cancelled && res?.success) {
          setData(res);
        } else if (!cancelled) {
          setError(res?.message || 'Could not load AI comparison.');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not compare properties right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadComparison();
    return () => {
      cancelled = true;
    };
  }, [open, radiusKm, properties.map((p) => p.id).join(',')]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const items = data?.properties?.length === properties.length ? data.properties : properties;
  const analysis = data?.analysis || null;
  const perMap = new Map(
    (analysis?.perProperty || []).map((entry) => [String(entry.propertyId), entry])
  );
  const isGemini = analysis?.source === 'gemini-ai';

  return createPortal(
    <div
      className="m3-cmp-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Properties with AI"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="m3-cmp-modal">
        {/* Header */}
        <header className="m3-cmp-header">
          <div>
            <div className="m3-cmp-eyebrow">
              <Sparkles size={13} />
              {isGemini ? 'Gemini AI Live Comparison' : 'Live Data & Smart AI Comparison'}
            </div>
            <h2 className="m3-cmp-title">
              Comparing {items.length} Properties Side-by-Side
            </h2>
          </div>

          <div className="m3-cmp-header-actions">
            <div className="m3-cmp-radius" role="group" aria-label="Nearby radius">
              <span className="m3-cmp-radius-lbl">Live radius:</span>
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`m3-cmp-radius-btn ${radiusKm === r ? 'active' : ''}`}
                >
                  {r} km
                </button>
              ))}
            </div>
            <button
              type="button"
              className="m3-cmp-close"
              onClick={onClose}
              aria-label="Close comparison"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="m3-cmp-body">
          {loading && (
            <div className="m3-cmp-loading">
              <Loader2 size={20} className="spin" />
              <span>
                Fetching live schools, hospitals, banks &amp; transit within {radiusKm} km and running AI comparison...
              </span>
            </div>
          )}

          {error && !loading && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          {/* AI Verdict Banner */}
          {analysis && !loading && (
            <section className="m3-ai-verdict">
              <div className="m3-ai-verdict-top">
                <div className="m3-ai-verdict-badge">
                  <Trophy size={15} />
                  Winner: <strong>{analysis.winnerName}</strong>
                </div>
                <span className={`m3-ai-source-pill ${isGemini ? 'is-gemini' : ''}`}>
                  <Sparkles size={12} />
                  {isGemini ? 'Powered by Google Gemini' : 'Live OSM + Smart Analysis'}
                </span>
              </div>
              <p className="m3-ai-verdict-summary">{analysis.summary}</p>

              <div className="m3-ai-cats">
                {[
                  { key: 'bestOverall', label: 'Best Overall', icon: Trophy },
                  { key: 'bestValue', label: 'Best Value', icon: Award },
                  { key: 'bestSchools', label: 'Best for Schools', icon: GraduationCap },
                  { key: 'bestTransit', label: 'Best Transit', icon: Bus },
                ].map(({ key, label, icon: Icon }) => {
                  const cat = analysis.categories?.[key];
                  if (!cat) return null;
                  return (
                    <div key={key} className="m3-ai-cat-card">
                      <div className="m3-ai-cat-lbl">
                        <Icon size={13} /> {label}
                      </div>
                      <div className="m3-ai-cat-name">{cat.propertyName}</div>
                      <div className="m3-ai-cat-reason">{cat.reason}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Side-by-Side Detailed Matrix */}
          <div className="m3-cmp-table-wrap">
            <table
              className="m3-cmp-table"
              style={{ '--cmp-cols': items.length }}
            >
              <thead>
                <tr>
                  <th className="m3-cmp-sticky-col">Feature</th>
                  {items.map((p) => {
                    const isWinner = analysis?.winnerId && String(analysis.winnerId) === String(p.id);
                    const scoreInfo = perMap.get(String(p.id));
                    return (
                      <th key={p.id} className={isWinner ? 'is-winner' : ''}>
                        <div className="m3-cmp-prop-head">
                          {p.photos?.[0] && (
                            <img src={p.photos[0]} alt={p.name} className="m3-cmp-prop-img" />
                          )}
                          {isWinner && (
                            <span className="m3-cmp-winner-ribbon">
                              <Trophy size={11} /> AI Top Pick
                            </span>
                          )}
                          {onRemoveProperty && items.length > 2 && (
                            <button
                              type="button"
                              className="m3-cmp-remove"
                              onClick={() => onRemoveProperty(p.id)}
                              title="Remove from comparison"
                            >
                              <X size={13} />
                            </button>
                          )}
                          <div className="m3-cmp-prop-name">{p.name}</div>
                          <div className="m3-cmp-prop-loc">
                            <MapPin size={12} /> {p.location}
                          </div>
                          {scoreInfo && (
                            <div className="m3-cmp-score-wrap">
                              <div className="m3-cmp-score-top">
                                <span>{scoreInfo.bestFor}</span>
                                <strong>{scoreInfo.score}/100</strong>
                              </div>
                              <div className="m3-cmp-score-bar">
                                <span style={{ width: `${scoreInfo.score}%` }} />
                              </div>
                            </div>
                          )}
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', marginTop: 8 }}
                            onClick={() => {
                              onClose();
                              onOpenProperty(p);
                            }}
                          >
                            Open Full Tour
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="m3-cmp-sticky-col">Price / Type</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <div className="m3-cmp-price">{p.priceLabel}</div>
                      <div className="m3-cmp-sub">
                        {p.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="m3-cmp-sticky-col">Rate / sq.ft</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <strong>
                        {p.pricePerSqft
                          ? `₹${Number(p.pricePerSqft).toLocaleString('en-IN')} / sq.ft`
                          : '—'}
                      </strong>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="m3-cmp-sticky-col">Configuration</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <div className="m3-cmp-spec-cell">
                        <span><BedDouble size={13} /> {p.bedrooms || '—'} Bed</span>
                        <span><Bath size={13} /> {p.bathrooms || '—'} Bath</span>
                        <span><Maximize size={13} /> {p.areaSqft || '—'}</span>
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="m3-cmp-sticky-col">Facing &amp; Furnishing</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <div className="m3-cmp-spec-cell">
                        <span><Compass size={13} /> {p.facing || '—'}</span>
                        <span><Building2 size={13} /> {p.furnishing || '—'}</span>
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="m3-cmp-sticky-col">Parking &amp; Style</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <div className="m3-cmp-spec-cell">
                        <span><Car size={13} /> {p.parking || '—'}</span>
                        <span className="m3-cmp-sub">{p.type || p.architectureStyle || 'Residential'}</span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* LIVE Nearby Amenities Rows */}
                {AMENITY_META.map(({ key, label, icon: Icon, color }) => (
                  <tr key={key} className="m3-cmp-amenity-row">
                    <td className="m3-cmp-sticky-col">
                      <span className="m3-cmp-row-lbl">
                        <Icon size={14} style={{ color }} /> {label}
                        <small>{radiusKm} km</small>
                      </span>
                    </td>
                    {items.map((p) => {
                      const info = p.nearby?.[key];
                      return (
                        <td key={p.id}>
                          {loading && !data ? (
                            <span className="m3-cmp-sub">Checking live...</span>
                          ) : info && info.count > 0 ? (
                            <div className="m3-cmp-amenity-box">
                              <div className="m3-cmp-amenity-count">
                                <strong>{info.count}</strong> within {radiusKm} km
                              </div>
                              {info.nearest && (
                                <div className="m3-cmp-amenity-near">
                                  Nearest: {info.nearest.name} ({info.nearest.distanceKm} km)
                                </div>
                              )}
                              {key === 'school' && info.top?.length > 1 && (
                                <ul className="m3-cmp-amenity-list">
                                  {info.top.slice(1, 3).map((pl, idx) => (
                                    <li key={idx}>
                                      {pl.name} · {pl.distanceKm} km
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ) : (
                            <span className="m3-cmp-sub">None found in {radiusKm} km</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr>
                  <td className="m3-cmp-sticky-col">Highlights</td>
                  {items.map((p) => (
                    <td key={p.id}>
                      <div className="m3-cmp-tags">
                        {(p.highlights || []).slice(0, 4).map((h) => (
                          <span key={h} className="m3-cmp-tag">
                            <CheckCircle2 size={11} /> {h}
                          </span>
                        ))}
                        {(!p.highlights || p.highlights.length === 0) && (
                          <span className="m3-cmp-sub">—</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                {analysis && (
                  <tr>
                    <td className="m3-cmp-sticky-col">AI Pros &amp; Cons</td>
                    {items.map((p) => {
                      const info = perMap.get(String(p.id));
                      return (
                        <td key={p.id}>
                          <div className="m3-cmp-proscons">
                            {(info?.pros || []).map((pro, i) => (
                              <div key={`p-${i}`} className="m3-cmp-pro">
                                <ThumbsUp size={12} /> <span>{pro}</span>
                              </div>
                            ))}
                            {(info?.cons || []).map((con, i) => (
                              <div key={`c-${i}`} className="m3-cmp-con">
                                <ThumbsDown size={12} /> <span>{con}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

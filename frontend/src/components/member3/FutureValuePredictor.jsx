import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, Sparkles, Info, Loader2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../shared/api';

function formatCompactINR(val) {
  const n = Math.abs(Number(val) || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function formatINR(val) {
  return `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;
}

function parseSqft(val, fallback = 1500) {
  if (typeof val === 'number' && val > 0) return val;
  const match = String(val || '').replace(/,/g, '').match(/\d+/);
  return match ? Number(match[0]) : fallback;
}

function parsePropertyValue(property, fallback = 6500000) {
  if (typeof property?.price === 'number' && property.price > 0) {
    const isRent = String(property?.listingType || '').toLowerCase() === 'rent';
    return isRent ? property.price * 320 : property.price;
  }
  const raw = String(property?.priceLabel || property?.price || '').toLowerCase().replace(/,/g, '');
  const isRent = String(property?.listingType || '').toLowerCase() === 'rent' || raw.includes('/mo');
  const m = raw.match(/[\d.]+/);
  const n = m ? parseFloat(m[0]) : 0;
  if (!n) return fallback;
  if (raw.includes('cr') || raw.includes('crore')) return Math.round(n * 10000000);
  if (raw.includes('lakh') || raw.includes('lac') || /\d\s*l\b/.test(raw)) return Math.round(n * 100000);
  if (isRent) return Math.round(n * 320); // rough capitalized asset value from monthly rent
  return Math.round(n);
}

export default function FutureValuePredictor({ analysis, property, nearbyPlaces = [], sqft = 1500 }) {
  const [years, setYears] = useState(5);
  const [scenario, setScenario] = useState('expected'); // 'conservative' | 'expected' | 'high'
  const [aiForecast, setAiForecast] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const isPropertyMode = Boolean(property && !analysis);
  const areaSqft = isPropertyMode ? parseSqft(property?.areaSqft || property?.builtUpArea, 1500) : Number(sqft) || 1500;
  const baseRate = isPropertyMode
    ? Math.round(parsePropertyValue(property) / Math.max(300, areaSqft))
    : Number(analysis?.metrics?.avgPricePerSqft) || 4500;
  const currentValue = isPropertyMode
    ? parsePropertyValue(property)
    : Math.round(baseRate * areaSqft);
  const yieldPct = Number(analysis?.metrics?.rentalYieldPercent) || 2.9;
  const currentRent = Math.round((currentValue * (yieldPct / 100)) / 12);
  const locationLabel = isPropertyMode
    ? property?.location || property?.district || 'Tamil Nadu'
    : analysis?.location || 'Locality';

  const nearbyList = isPropertyMode
    ? nearbyPlaces.slice(0, 5)
    : Array.isArray(analysis?.evidence?.nearbyProof)
    ? analysis.evidence.nearbyProof.slice(0, 5)
    : [];
  const nearbyCount = nearbyList.length;
  const nearbySummary = nearbyList.map((n) => n?.name).filter(Boolean).join(', ');
  const infraBoost = Math.min(1.6, nearbyCount * 0.25);

  const runLiveAiPredict = async () => {
    setLoadingAi(true);
    try {
      const res = await apiRequest('/api/location/future-value', {
        method: 'POST',
        body: {
          name: property?.name || analysis?.location || 'Property',
          location: locationLabel,
          district: property?.district || analysis?.district || locationLabel,
          listingType: property?.listingType || analysis?.intent || 'sale',
          priceLabel: property?.priceLabel || formatCompactINR(currentValue),
          currentValue,
          areaSqft,
          bedrooms: property?.bedrooms || 3,
          nearbySummary,
        },
      });
      if (res?.growthRates) {
        setAiForecast(res);
      }
    } catch {
      // keep local projection gracefully
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    setAiForecast(null);
    if (isPropertyMode && property?.id) {
      runLiveAiPredict();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property?.id, analysis?.location]);

  const scenarios = useMemo(() => {
    if (aiForecast?.growthRates) {
      return {
        conservative: { label: 'Conservative', rate: aiForecast.growthRates.conservative },
        expected: { label: 'Expected', rate: aiForecast.growthRates.expected },
        high: { label: 'High Growth', rate: aiForecast.growthRates.high },
      };
    }
    return {
      conservative: { label: 'Conservative', rate: 4.5 + infraBoost * 0.35 },
      expected: { label: 'Expected', rate: 7.2 + infraBoost * 0.65 },
      high: { label: 'High Growth', rate: 10.2 + infraBoost * 0.9 },
    };
  }, [aiForecast, infraBoost]);

  const activeRate = scenarios[scenario].rate;

  const projection = useMemo(() => {
    const rows = [];
    const thisYear = new Date().getFullYear();
    for (let y = 0; y <= 5; y += 1) {
      const val = Math.round(currentValue * Math.pow(1 + activeRate / 100, y));
      const rateSqft = Math.round(baseRate * Math.pow(1 + activeRate / 100, y));
      const estRent = Math.round(currentRent * Math.pow(1.05, y));
      rows.push({
        yearOffset: y,
        label: y === 0 ? 'Today' : `+${y}y`,
        calYear: thisYear + y,
        value: val,
        rateSqft,
        estRent,
      });
    }
    return rows;
  }, [currentValue, baseRate, currentRent, activeRate]);

  const maxVal = projection[projection.length - 1]?.value || currentValue || 1;
  const minBar = currentValue * 0.72;
  const selected = projection[years] || projection[5];
  const gain = selected.value - currentValue;
  const gainPct = currentValue > 0 ? Math.round((gain / currentValue) * 100) : 0;

  const sourceLabel =
    aiForecast?.source === 'gemini-ai'
      ? 'Live Gemini AI Forecast'
      : aiForecast?.source === 'cloudflare-ai'
      ? 'Live Cloudflare AI Forecast'
      : '5-Year Time-Travel Forecast';

  return (
    <div className={isPropertyMode ? 'm3-card fvp-card fade-up' : 'fvp-card'}>
      <div className="fvp-header">
        <div>
          <div className="fvp-eyebrow">
            {loadingAi ? <Loader2 size={12} className="spin" /> : <Sparkles size={12} />}
            {loadingAi ? 'Predicting with AI...' : sourceLabel}
          </div>
          <h4 className="fvp-title">
            <TrendingUp size={17} className="mca-accent-icon" />
            Future Value Predictor — {locationLabel}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="fvp-scenarios" role="tablist" aria-label="Growth scenario">
            {Object.entries(scenarios).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={scenario === key}
                onClick={() => setScenario(key)}
                className={`fvp-scenario-btn ${scenario === key ? 'active' : ''}`}
              >
                {meta.label} · {Number(meta.rate).toFixed(1)}%
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={runLiveAiPredict}
            disabled={loadingAi}
            className="btn btn-secondary btn-sm"
            title="Re-run live Gemini / Cloudflare AI 5-year forecast"
          >
            {loadingAi ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
            AI Predict
          </button>
        </div>
      </div>

      {/* Year Horizon Slider */}
      <div className="fvp-slider-row">
        <div className="fvp-slider-top">
          <span>Forecast Horizon</span>
          <span className="fvp-year-pill">
            {years === 0 ? 'Today' : `In ${years} Year${years > 1 ? 's' : ''} (${selected.calYear})`}
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={years}
          onChange={(e) => setYears(Number(e.target.value))}
          className="emi-range"
        />
      </div>

      {/* Visual Animated 6-Bar Growth Timeline */}
      <div className="fvp-chart">
        {projection.map((pt) => {
          const hPct = Math.max(
            24,
            Math.min(100, Math.round(((pt.value - minBar) / Math.max(1, maxVal - minBar)) * 88 + 12))
          );
          const isSelected = pt.yearOffset === years;
          const isPast = pt.yearOffset < years;
          return (
            <button
              key={pt.yearOffset}
              type="button"
              onClick={() => setYears(Math.max(1, pt.yearOffset))}
              className={`fvp-bar-col ${isSelected ? 'is-selected' : isPast ? 'is-past' : ''}`}
              title={`${pt.calYear}: ${formatCompactINR(pt.value)} (${formatINR(pt.rateSqft)}/sq.ft)`}
            >
              <span className="fvp-bar-val">{formatCompactINR(pt.value)}</span>
              <div className="fvp-bar-track">
                <div className="fvp-bar-fill" style={{ height: `${hPct}%` }} />
              </div>
              <span className="fvp-bar-lbl">{pt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Key Forecast KPIs */}
      <div className="fvp-kpi-grid">
        <div className="fvp-kpi">
          <span>Projected Value ({selected.calYear})</span>
          <strong>{formatCompactINR(selected.value)}</strong>
        </div>
        <div className="fvp-kpi">
          <span>Estimated Gain</span>
          <strong className="fvp-gain">
            +{formatCompactINR(gain)} (+{gainPct}%)
          </strong>
        </div>
        <div className="fvp-kpi">
          <span>Est. Rate / Sq.ft</span>
          <strong>{formatINR(selected.rateSqft)}</strong>
        </div>
        <div className="fvp-kpi">
          <span>Est. Rent / Month</span>
          <strong>{formatINR(selected.estRent)}</strong>
        </div>
      </div>

      {/* AI Drivers & Outlook */}
      {aiForecast?.drivers?.length > 0 && (
        <div className="fvp-kpi" style={{ gap: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={12} style={{ color: '#10b981' }} />
            AI Outlook: {aiForecast.outlook}
          </span>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', lineHeight: 1.5 }}>
            {aiForecast.drivers.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
          {aiForecast.advice && (
            <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>
              <strong>Tip:</strong> {aiForecast.advice}
            </div>
          )}
        </div>
      )}

      <p className="fvp-note">
        <Info size={12} /> Indicative projection
        {aiForecast?.source === 'gemini-ai'
          ? ' powered by live Gemini AI'
          : ` based on local rates${nearbyCount > 0 ? ` & ${nearbyCount} nearby connectivity points` : ''} (add GEMINI_API_KEY in backend/.env for live Gemini AI)`}. Not financial advice.
      </p>
    </div>
  );
}

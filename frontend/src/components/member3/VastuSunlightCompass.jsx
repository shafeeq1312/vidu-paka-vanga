import React, { useMemo, useState } from 'react';
import { Compass, Sun, CheckCircle2, AlertTriangle, Info, Wind } from 'lucide-react';

const DIRECTIONS = [
  { id: 'N', label: 'North', angle: 0, score: 92, verdict: 'Highly Auspicious', note: 'Wealth & calm daylight — ideal for steady balanced cooling.' },
  { id: 'NE', label: 'North-East', angle: 45, score: 96, verdict: 'Prime Ishan Facing', note: 'Best Vastu direction for morning sunlight, clarity & serenity.' },
  { id: 'E', label: 'East', angle: 90, score: 94, verdict: 'Highly Auspicious', note: 'Fresh golden sunrise enters living areas; naturally healthy airflow.' },
  { id: 'SE', label: 'South-East', angle: 135, score: 74, verdict: 'Balanced (Agni)', note: 'Warm morning sun; great for kitchens, keep living area shaded.' },
  { id: 'S', label: 'South', angle: 180, score: 68, verdict: 'Moderate', note: 'Strong afternoon warmth; curtains, trees & cross-ventilation help.' },
  { id: 'SW', label: 'South-West', angle: 225, score: 66, verdict: 'Needs Shade Care', note: 'Ideal zone for Master Bedroom; shade west/south windows well.' },
  { id: 'W', label: 'West', angle: 270, score: 78, verdict: 'Good Evening Light', note: 'Warm golden sunset views; use balcony plants for summer cooling.' },
  { id: 'NW', label: 'North-West', angle: 315, score: 82, verdict: 'Good (Vayu Zone)', note: 'Strong breeze & airflow; suits dynamic families & guest suites.' },
];

function detectFacing(rawFacing) {
  const s = String(rawFacing || '').toLowerCase();
  if (s.includes('north-east') || s.includes('northeast') || s === 'ne') return 'NE';
  if (s.includes('north-west') || s.includes('northwest') || s === 'nw') return 'NW';
  if (s.includes('south-east') || s.includes('southeast') || s === 'se') return 'SE';
  if (s.includes('south-west') || s.includes('southwest') || s === 'sw') return 'SW';
  if (s.includes('north')) return 'N';
  if (s.includes('south')) return 'S';
  if (s.includes('west')) return 'W';
  return 'E';
}

function getSunInsight(hour) {
  if (hour < 9.5) {
    return {
      period: 'Morning',
      sunSide: 'East & North-East',
      coolSide: 'West & South-West',
      tip: 'Soft, healthy sunrise enters East windows — ideal for morning yoga, living room & pooja.',
    };
  }
  if (hour < 14.5) {
    return {
      period: 'Noon / Peak Day',
      sunSide: 'Overhead & South',
      coolSide: 'North & Shaded Veranda',
      tip: 'Highest sunlight overhead; North-facing rooms and shaded balconies stay coolest indoors.',
    };
  }
  return {
    period: 'Golden Sunset',
    sunSide: 'West & South-West',
    coolSide: 'East & North-East',
    tip: 'Warm sunset light illuminates West windows — balcony plants & curtains soften afternoon heat.',
  };
}

function formatHour(h) {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  const suffix = whole >= 12 ? 'PM' : 'AM';
  const hr12 = whole > 12 ? whole - 12 : whole === 0 ? 12 : whole;
  return `${hr12}:${mins.toString().padStart(2, '0')} ${suffix}`;
}

export default function VastuSunlightCompass({ property }) {
  const initialDir = useMemo(() => detectFacing(property?.facing), [property?.facing]);
  const [facingId, setFacingId] = useState(initialDir);
  const [sunHour, setSunHour] = useState(9); // 6 AM -> 6 PM

  const activeDir = DIRECTIONS.find((d) => d.id === facingId) || DIRECTIONS[2];
  const sunInfo = getSunInsight(sunHour);

  // Position glowing Sun orb along an East (right: 90°) -> Overhead (top) -> West (left: 270°) arc
  const sunProgress = (sunHour - 6) / 12; // 0 (6 AM) -> 1 (6 PM)
  const sunTheta = Math.PI * (1 - sunProgress); // right-to-left upper arc
  const sunCx = 130 - Math.cos(sunTheta) * 96; // starts East (+96) -> ends West (-96)
  const sunCy = 130 - Math.sin(sunTheta) * 92;

  const vastuChecks = [
    {
      room: 'Main Entrance',
      zone: activeDir.label,
      status: activeDir.score >= 80 ? 'good' : activeDir.score >= 70 ? 'mid' : 'warn',
      detail: activeDir.verdict,
    },
    {
      room: 'Kitchen (Agni)',
      zone: 'South-East (SE)',
      status: 'good',
      detail: 'Captures clean morning sunlight & warm dry airflow.',
    },
    {
      room: 'Master Bedroom',
      zone: 'South-West (SW)',
      status: 'good',
      detail: 'Grounded, quiet rear corner for restful sleep.',
    },
    {
      room: 'Pooja / Study',
      zone: 'North-East (NE)',
      status: 'good',
      detail: 'Receives brightest soft morning daylight.',
    },
    {
      room: 'Cross-Ventilation',
      zone: 'N ↔ S / E ↔ W',
      status: 'good',
      detail: 'Wide front windows & opposite openings promote breeze.',
    },
  ];

  return (
    <section className="m3-card vastu-shell fade-up">
      <div className="emi-header">
        <div>
          <div className="step-label">Vastu &amp; Daylight Intelligence</div>
          <h2 className="step-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Compass size={22} className="mca-accent-icon" />
            AI Vastu &amp; Sunlight Path Compass
          </h2>
          <p className="step-desc" style={{ margin: '4px 0 0' }}>
            Explore the facing direction, hourly sun arc, and Vastu score for {property?.name || 'this home'}.
          </p>
        </div>

        <div className={`vastu-score-pill vastu-score--${activeDir.score >= 80 ? 'good' : activeDir.score >= 70 ? 'mid' : 'warn'}`}>
          <span>Vastu Score</span>
          <strong>{activeDir.score}/100</strong>
        </div>
      </div>

      {/* Direction Quick Selector */}
      <div className="vastu-dir-row" role="tablist" aria-label="House facing direction">
        {DIRECTIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={facingId === d.id}
            onClick={() => setFacingId(d.id)}
            className={`vastu-dir-btn ${facingId === d.id ? 'active' : ''}`}
          >
            {d.id}
            <span className="hidden sm:inline"> · {d.label}</span>
          </button>
        ))}
      </div>

      <div className="vastu-grid">
        {/* Interactive Rotating Compass + Sunlight Arc */}
        <div className="vastu-compass-card">
          <svg viewBox="0 0 260 260" className="vastu-svg" aria-label="Interactive Vastu and sunlight compass">
            {/* Soft outer ambient ring */}
            <circle cx="130" cy="130" r="108" className="vastu-ring-outer" />
            <circle cx="130" cy="130" r="82" className="vastu-ring-inner" />

            {/* Sunlight East-to-West Arc */}
            <path
              d="M 226 130 A 96 92 0 0 0 34 130"
              fill="none"
              className="vastu-sun-arc"
              strokeDasharray="6 6"
            />

            {/* Glowing animated Sun Orb along the arc */}
            <circle cx={sunCx} cy={sunCy} r="17" className="vastu-sun-halo" />
            <circle cx={sunCx} cy={sunCy} r="9" className="vastu-sun-core" />

            {/* Cardinal Labels */}
            <text x="130" y="18" textAnchor="middle" className="vastu-cardinal">N</text>
            <text x="245" y="135" textAnchor="middle" className="vastu-cardinal">E</text>
            <text x="130" y="252" textAnchor="middle" className="vastu-cardinal">S</text>
            <text x="15" y="135" textAnchor="middle" className="vastu-cardinal">W</text>

            {/* Vastu Zone Badges */}
            <text x="192" y="72" textAnchor="middle" className="vastu-zone">NE · Pooja</text>
            <text x="196" y="198" textAnchor="middle" className="vastu-zone">SE · Kitchen</text>
            <text x="64" y="198" textAnchor="middle" className="vastu-zone">SW · Master</text>
            <text x="64" y="72" textAnchor="middle" className="vastu-zone">NW · Guest</text>

            {/* Rotating House Entrance Pointer */}
            <g transform={`rotate(${activeDir.angle} 130 130)`} className="vastu-needle-group">
              <polygon points="130,52 142,130 130,118 118,130" className="vastu-needle" />
              <circle cx="130" cy="130" r="9" className="vastu-center-dot" />
            </g>
          </svg>

          {/* Sunlight Time Slider */}
          <div className="vastu-sun-slider">
            <div className="fvp-slider-top">
              <span className="inline-flex items-center gap-1.5">
                <Sun size={14} className="mca-accent-icon" /> {sunInfo.period}
              </span>
              <span className="fvp-year-pill">{formatHour(sunHour)}</span>
            </div>
            <input
              type="range"
              min={6}
              max={18}
              step={0.5}
              value={sunHour}
              onChange={(e) => setSunHour(Number(e.target.value))}
              className="emi-range"
            />
            <div className="emi-range-marks">
              <span>6:00 AM (Sunrise)</span>
              <span>12:00 PM</span>
              <span>6:00 PM (Sunset)</span>
            </div>
          </div>
        </div>

        {/* Right Column: Instant Sunlight Insights + Vastu Checklist */}
        <div className="vastu-details">
          <div className="vastu-highlight-box">
            <div className="vastu-highlight-row">
              <div>
                <span className="vastu-mini-lbl">Selected Facing</span>
                <strong>{activeDir.label} ({activeDir.verdict})</strong>
              </div>
            </div>
            <p>{activeDir.note}</p>
          </div>

          <div className="vastu-sun-cards">
            <div className="emi-stat-box">
              <span className="inline-flex items-center gap-1">
                <Sun size={11} /> Sunlit Side Now
              </span>
              <strong>{sunInfo.sunSide}</strong>
            </div>
            <div className="emi-stat-box">
              <span className="inline-flex items-center gap-1">
                <Wind size={11} /> Naturally Cool Side
              </span>
              <strong>{sunInfo.coolSide}</strong>
            </div>
          </div>

          <p className="vastu-daylight-tip">
            <Info size={13} className="shrink-0" />
            <span>{sunInfo.tip}</span>
          </p>

          <div className="vastu-checks">
            {vastuChecks.map((c) => (
              <div key={c.room} className="vastu-check-row">
                <span className={`vastu-check-icon vastu-check--${c.status}`}>
                  {c.status === 'good' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                </span>
                <div className="min-w-0">
                  <div className="vastu-check-top">
                    <strong>{c.room}</strong>
                    <span>{c.zone}</span>
                  </div>
                  <p>{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

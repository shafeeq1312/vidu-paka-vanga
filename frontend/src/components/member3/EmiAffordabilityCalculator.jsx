import React, { useMemo, useState } from 'react';
import { Calculator, IndianRupee, Percent, Calendar, Wallet } from 'lucide-react';

function parsePropertyPrice(property) {
  if (typeof property?.price === 'number' && property.price > 0) {
    return property.price;
  }
  const raw = String(property?.priceLabel || property?.price || '').toLowerCase().replace(/,/g, '');
  const numMatch = raw.match(/[\d.]+/);
  const num = numMatch ? parseFloat(numMatch[0]) : 0;

  if (!num) return 6500000;
  if (raw.includes('cr') || raw.includes('crore')) return Math.round(num * 10000000);
  if (raw.includes('lakh') || raw.includes('lac') || /\d\s*l\b/.test(raw)) return Math.round(num * 100000);
  if (raw.includes('k')) return Math.round(num * 1000);
  return Math.round(num);
}

function formatINR(val) {
  return `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;
}

function formatCompactINR(val) {
  const n = Math.abs(Number(val) || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function DonutChart({ primaryRatio, primaryColor, secondaryColor, centerLabel, centerValue }) {
  const r = 68;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0.02, Math.min(0.98, primaryRatio || 0.5));
  const primaryDash = circ * clamped;
  const secondaryDash = circ - primaryDash;

  return (
    <div className="emi-donut-wrap">
      <svg viewBox="0 0 180 180" className="emi-donut-svg" aria-hidden="true">
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={secondaryColor}
          strokeWidth="18"
          strokeOpacity="0.92"
        />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={primaryColor}
          strokeWidth="18"
          strokeLinecap="round"
          strokeDasharray={`${primaryDash} ${secondaryDash}`}
          transform="rotate(-90 90 90)"
          className="emi-donut-arc"
        />
      </svg>
      <div className="emi-donut-center">
        <span className="emi-donut-sub">{centerLabel}</span>
        <strong className="emi-donut-val">{centerValue}</strong>
      </div>
    </div>
  );
}

export default function EmiAffordabilityCalculator({ property }) {
  const initialPrice = useMemo(() => parsePropertyPrice(property), [property]);
  const [propertyPrice, setPropertyPrice] = useState(initialPrice);
  const [downPct, setDownPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.6);
  const [tenureYears, setTenureYears] = useState(20);

  const emiStats = useMemo(() => {
    const downPayment = Math.round((propertyPrice * downPct) / 100);
    const principal = Math.max(0, propertyPrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let monthlyEmi = 0;
    if (monthlyRate > 0 && months > 0) {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
    } else if (months > 0) {
      monthlyEmi = principal / months;
    }

    const totalPayment = monthlyEmi * months;
    const totalInterest = Math.max(0, totalPayment - principal);
    const principalRatio = totalPayment > 0 ? principal / totalPayment : 0.5;
    const recommendedIncome = monthlyEmi / 0.4;

    return {
      downPayment,
      principal,
      monthlyEmi,
      totalPayment,
      totalInterest,
      principalRatio,
      interestPct: Math.round((1 - principalRatio) * 100),
      principalPct: Math.round(principalRatio * 100),
      recommendedIncome,
    };
  }, [propertyPrice, downPct, interestRate, tenureYears]);

  return (
    <section className="m3-card emi-shell fade-up">
      <div className="emi-header">
        <div>
          <div className="step-label">Smart Finance Planner</div>
          <h2 className="step-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calculator size={22} className="mca-accent-icon" />
            Home Loan EMI Calculator
          </h2>
          <p className="step-desc" style={{ margin: '4px 0 0' }}>
            Adjust the sliders below for {property?.name || 'this property'} to calculate your monthly EMI, total interest, and down payment.
          </p>
        </div>
      </div>

      <div className="emi-grid">
        <div className="emi-sliders">
          <div className="emi-slider-block">
            <div className="emi-slider-top">
              <label className="emi-slider-label">
                <IndianRupee size={14} /> Property Price
              </label>
              <span className="emi-value-pill">{formatCompactINR(propertyPrice)}</span>
            </div>
            <input
              type="range"
              min={1000000}
              max={30000000}
              step={100000}
              value={Math.min(30000000, Math.max(1000000, propertyPrice))}
              onChange={(e) => setPropertyPrice(Number(e.target.value))}
              className="emi-range"
            />
            <div className="emi-range-marks">
              <span>₹10 L</span>
              <span>₹1.5 Cr</span>
              <span>₹3 Cr</span>
            </div>
          </div>

          <div className="emi-slider-block">
            <div className="emi-slider-top">
              <label className="emi-slider-label">
                <Wallet size={14} /> Down Payment
              </label>
              <span className="emi-value-pill">
                {downPct}% · {formatCompactINR(emiStats.downPayment)}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={1}
              value={downPct}
              onChange={(e) => setDownPct(Number(e.target.value))}
              className="emi-range"
            />
            <div className="emi-range-marks">
              <span>10%</span>
              <span>35%</span>
              <span>60%</span>
            </div>
          </div>

          <div className="emi-slider-block">
            <div className="emi-slider-top">
              <label className="emi-slider-label">
                <Percent size={14} /> Interest Rate (p.a.)
              </label>
              <span className="emi-value-pill">{interestRate.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={6.5}
              max={14}
              step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="emi-range"
            />
            <div className="emi-range-marks">
              <span>6.5%</span>
              <span>10%</span>
              <span>14%</span>
            </div>
          </div>

          <div className="emi-slider-block">
            <div className="emi-slider-top">
              <label className="emi-slider-label">
                <Calendar size={14} /> Loan Tenure
              </label>
              <span className="emi-value-pill">{tenureYears} Years</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="emi-range"
            />
            <div className="emi-range-marks">
              <span>5 yrs</span>
              <span>15 yrs</span>
              <span>30 yrs</span>
            </div>
          </div>
        </div>

        <div className="emi-summary-card">
          <DonutChart
            primaryRatio={emiStats.principalRatio}
            primaryColor="var(--emi-primary)"
            secondaryColor="var(--emi-secondary)"
            centerLabel="Monthly EMI"
            centerValue={formatINR(emiStats.monthlyEmi)}
          />

          <div className="emi-legend">
            <div className="emi-legend-item">
              <span className="emi-legend-dot" style={{ background: 'var(--emi-primary)' }} />
              <span>Principal ({emiStats.principalPct}%)</span>
              <strong>{formatCompactINR(emiStats.principal)}</strong>
            </div>
            <div className="emi-legend-item">
              <span className="emi-legend-dot" style={{ background: 'var(--emi-secondary)' }} />
              <span>Total Interest ({emiStats.interestPct}%)</span>
              <strong>{formatCompactINR(emiStats.totalInterest)}</strong>
            </div>
          </div>

          <div className="emi-totals-grid">
            <div className="emi-stat-box">
              <span>Loan Amount</span>
              <strong>{formatCompactINR(emiStats.principal)}</strong>
            </div>
            <div className="emi-stat-box">
              <span>Total Interest</span>
              <strong>{formatCompactINR(emiStats.totalInterest)}</strong>
            </div>
            <div className="emi-stat-box">
              <span>Total Payment</span>
              <strong>{formatCompactINR(emiStats.totalPayment)}</strong>
            </div>
            <div className="emi-stat-box">
              <span>Ideal Income</span>
              <strong>{formatINR(emiStats.recommendedIncome)}/mo</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

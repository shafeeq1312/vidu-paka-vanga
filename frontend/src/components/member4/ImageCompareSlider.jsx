import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export default function ImageCompareSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Original Room',
  afterLabel = 'AI Designed Room',
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="compare-wrapper" aria-label="Before and after comparison slider">
      <img src={afterSrc} alt={afterLabel} className="compare-img" />

      <div
        className="compare-before-clip"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img src={beforeSrc} alt={beforeLabel} className="compare-img" />
      </div>

      <span className="compare-tag left">{beforeLabel}</span>
      <span className="compare-tag right">{afterLabel}</span>

      <div
        className="compare-divider"
        style={{ left: `${position}%` }}
        aria-hidden="true"
      >
        <span className="compare-handle">
          <MoveHorizontal size={20} />
        </span>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        className="compare-range"
        aria-label="Drag to compare before and after images"
      />
    </div>
  );
}

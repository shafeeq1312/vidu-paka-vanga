import * as THREE from 'three';

function makeSeededRandom(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createSunGlowTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;

  // Deep radial atmospheric scatter + bright solar corona
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 255, 248, 1.0)');
  g.addColorStop(0.09, 'rgba(255, 244, 200, 0.96)');
  g.addColorStop(0.2, 'rgba(255, 214, 130, 0.62)');
  g.addColorStop(0.38, 'rgba(255, 178, 92, 0.24)');
  g.addColorStop(0.65, 'rgba(255, 152, 74, 0.07)');
  g.addColorStop(1.0, 'rgba(255, 140, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle diffraction light rays
  ctx.save();
  ctx.translate(half, half);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.save();
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(-half * 0.9, 0, half * 0.9, 0);
    rg.addColorStop(0.0, 'rgba(255, 232, 180, 0.0)');
    rg.addColorStop(0.35, 'rgba(255, 238, 195, 0.05)');
    rg.addColorStop(0.5, 'rgba(255, 250, 230, 0.16)');
    rg.addColorStop(0.65, 'rgba(255, 238, 195, 0.05)');
    rg.addColorStop(1.0, 'rgba(255, 232, 180, 0.0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-half * 0.9, -4 - (i % 2) * 3, half * 1.8, 8 + (i % 2) * 6);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSunDiskTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(42);

  // Warm solar photosphere base
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#fffdf2');
  grad.addColorStop(0.5, '#ffe8a3');
  grad.addColorStop(1, '#ffd073');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle solar granulation cells
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 2 + rng() * 9;
    const bright = rng() > 0.45;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 240, ${0.12 + rng() * 0.16})`
      : `rgba(255, 168, 64, ${0.08 + rng() * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMoonSurfaceTexture() {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(1969);

  // Pale cool lunar regolith base
  ctx.fillStyle = '#d4d8df';
  ctx.fillRect(0, 0, w, h);

  // Soft tonal variation across highlands
  for (let i = 0; i < 160; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 12 + rng() * 38;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rng() > 0.5 ? '232,236,242' : '168,176,188';
    g.addColorStop(0, `rgba(${tone}, ${0.12 + rng() * 0.16})`);
    g.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic dark lunar maria (basaltic seas)
  const maria = [
    [180, 95, 58, 42],
    [235, 118, 46, 36],
    [282, 92, 40, 32],
    [142, 132, 44, 34],
    [332, 126, 38, 28],
    [210, 152, 34, 24],
    [98, 108, 30, 26],
  ];
  maria.forEach(([mx, my, rx, ry]) => {
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, Math.max(rx, ry));
    mg.addColorStop(0, 'rgba(92, 100, 114, 0.52)');
    mg.addColorStop(0.55, 'rgba(110, 118, 132, 0.34)');
    mg.addColorStop(1, 'rgba(125, 133, 146, 0.0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  });

  // Layered realistic craters (shadowed interior + crisp lit rim)
  for (let i = 0; i < 190; i++) {
    const x = rng() * w;
    const y = 18 + rng() * (h - 36);
    const r = 1.6 + Math.pow(rng(), 2.2) * 18;
    // Soft bright ejecta halo on major craters
    if (r > 9) {
      const eg = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
      eg.addColorStop(0, 'rgba(244, 246, 250, 0.34)');
      eg.addColorStop(1, 'rgba(244, 246, 250, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rim highlight
    ctx.strokeStyle = 'rgba(245, 248, 255, 0.42)';
    ctx.lineWidth = Math.max(0.8, r * 0.14);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crater basin shadow
    const bg = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
    bg.addColorStop(0, 'rgba(104, 112, 126, 0.38)');
    bg.addColorStop(0.75, 'rgba(128, 136, 150, 0.2)');
    bg.addColorStop(1, 'rgba(128, 136, 150, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMoonHaloTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;

  const g = ctx.createRadialGradient(half, half, half * 0.14, half, half, half);
  g.addColorStop(0.0, 'rgba(226, 238, 255, 0.56)');
  g.addColorStop(0.28, 'rgba(186, 214, 252, 0.3)');
  g.addColorStop(0.55, 'rgba(147, 197, 253, 0.11)');
  g.addColorStop(0.82, 'rgba(96, 165, 250, 0.03)');
  g.addColorStop(1.0, 'rgba(96, 165, 250, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCloudPuffTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(2026);

  // Soft billowing cumulus silhouette using overlapping radial puffs
  const puffs = [
    [128, 138, 72],
    [82, 146, 54],
    [176, 148, 56],
    [110, 108, 48],
    [152, 114, 44],
    [54, 160, 34],
    [206, 160, 36],
  ];
  puffs.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.18, r * 0.08, x, y, r);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.45, 'rgba(248, 251, 255, 0.56)');
    g.addColorStop(0.78, 'rgba(232, 240, 250, 0.18)');
    g.addColorStop(1.0, 'rgba(232, 240, 250, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Fine wispy edge variation
  for (let i = 0; i < 18; i++) {
    const x = 44 + rng() * 168;
    const y = 94 + rng() * 68;
    const r = 16 + rng() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMeteorTrailTexture() {
  const w = 256;
  const h = 32;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const lg = ctx.createLinearGradient(0, h / 2, w, h / 2);
  lg.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  lg.addColorStop(0.65, 'rgba(219, 234, 254, 0.35)');
  lg.addColorStop(0.92, 'rgba(254, 249, 195, 0.92)');
  lg.addColorStop(1.0, 'rgba(255, 255, 255, 1.0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w - 6, h * 0.24);
  ctx.lineTo(w, h / 2);
  ctx.lineTo(w - 6, h * 0.76);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCelestialTextures() {
  const sunDisk = createSunDiskTexture();
  const sunGlow = createSunGlowTexture();
  const moonSurface = createMoonSurfaceTexture();
  const moonHalo = createMoonHaloTexture();
  const cloudPuff = createCloudPuffTexture();
  const meteorTrail = createMeteorTrailTexture();

  return {
    sunDisk,
    sunGlow,
    moonSurface,
    moonHalo,
    cloudPuff,
    meteorTrail,
    dispose() {
      sunDisk.dispose();
      sunGlow.dispose();
      moonSurface.dispose();
      moonHalo.dispose();
      cloudPuff.dispose();
      meteorTrail.dispose();
    },
  };
}

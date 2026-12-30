import * as THREE from 'three';

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return {
    r: Math.round(c.r * 255),
    g: Math.round(c.g * 255),
    b: Math.round(c.b * 255),
  };
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbStr(r, g, b, a = 1) {
  return a === 1 ? `rgb(${clamp(r)},${clamp(g)},${clamp(b)})` : `rgba(${clamp(r)},${clamp(g)},${clamp(b)},${a})`;
}

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHouseTextures(palette) {
  const textures = [];
  const track = (t) => {
    textures.push(t);
    return t;
  };

  // 1. Stucco / Architectural Plaster (subtle trowel texture)
  const stucco = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.stucco);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const d = (Math.random() - 0.5) * 18;
        ctx.fillStyle = rgbStr(r + d, g + d, b + d, 0.35);
        ctx.fillRect(x, y, 2 + Math.random() * 6, 2 + Math.random() * 4);
      }
    }, 2, 1.5)
  );

  // 2. Wood Planks (warm oak grain + plank seams)
  const wood = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.oak);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      const planks = 6;
      const ph = s / planks;
      for (let p = 0; p < planks; p++) {
        const py = p * ph;
        const tone = (p % 2 === 0 ? 1 : -1) * (6 + Math.random() * 10);
        ctx.fillStyle = rgbStr(r + tone, g + tone * 0.8, b + tone * 0.6);
        ctx.fillRect(0, py, s, ph - 1.5);
        // Fine wood grain fibers
        for (let gLine = 0; gLine < 18; gLine++) {
          const gy = py + Math.random() * ph;
          const gd = (Math.random() - 0.5) * 26;
          ctx.fillStyle = rgbStr(r + tone + gd, g + tone + gd * 0.8, b + tone + gd * 0.6, 0.28);
          ctx.fillRect(0, gy, s, 1 + Math.random() * 1.4);
        }
        // Dark seam groove
        ctx.fillStyle = rgbStr(r - 48, g - 40, b - 34, 0.65);
        ctx.fillRect(0, py + ph - 2, s, 2);
      }
    }, 2.4, 2.4)
  );

  // 3. Veined Luxury Marble Tile
  const marble = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.marble);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      // Soft diagonal mineral veins
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 12; i++) {
        ctx.strokeStyle = rgbStr(r - 36, g - 34, b - 28, 0.22 + Math.random() * 0.16);
        ctx.beginPath();
        let x = Math.random() * s;
        let y = 0;
        ctx.moveTo(x, y);
        for (let step = 0; step < 8; step++) {
          x += (Math.random() - 0.5) * 44;
          y += s / 8;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Tile grout grid
      ctx.strokeStyle = rgbStr(r - 45, g - 45, b - 42, 0.4);
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, s / 2, s / 2);
      ctx.strokeRect(s / 2, 0, s / 2, s / 2);
      ctx.strokeRect(0, s / 2, s / 2, s / 2);
      ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
    }, 2.2, 2.2)
  );

  // 4. Kitchen / Exterior Slate Tile
  const tile = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.tileDark);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      const n = 4;
      const cs = s / n;
      for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
          const d = (Math.random() - 0.5) * 14;
          ctx.fillStyle = rgbStr(r + d, g + d, b + d);
          ctx.fillRect(col * cs + 1.5, row * cs + 1.5, cs - 3, cs - 3);
        }
      }
      ctx.strokeStyle = rgbStr(r + 28, g + 28, b + 32, 0.35);
      ctx.lineWidth = 2;
      for (let k = 0; k <= n; k++) {
        ctx.beginPath();
        ctx.moveTo(k * cs, 0);
        ctx.lineTo(k * cs, s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, k * cs);
        ctx.lineTo(s, k * cs);
        ctx.stroke();
      }
    }, 2, 2)
  );

  // 5. Lush Natural Grass Lawn (organic dappled blades)
  const grass = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.grass);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const d = (Math.random() - 0.5) * 34;
        ctx.fillStyle = rgbStr(r + d * 0.7, g + d, b + d * 0.55, 0.5);
        ctx.fillRect(x, y, 2, 4 + Math.random() * 6);
      }
    }, 4, 4)
  );

  // 6. Architectural Stone Paver Deck / Driveway
  const deck = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.deck);
      ctx.fillStyle = rgbStr(r - 18, g - 18, b - 18);
      ctx.fillRect(0, 0, s, s);
      const rows = 4;
      const cols = 4;
      const rw = s / cols;
      const rh = s / rows;
      for (let row = 0; row < rows; row++) {
        const off = row % 2 === 1 ? rw / 2 : 0;
        for (let col = -1; col <= cols; col++) {
          const d = (Math.random() - 0.5) * 14;
          ctx.fillStyle = rgbStr(r + d, g + d, b + d);
          ctx.fillRect(col * rw + off + 2, row * rh + 2, rw - 4, rh - 4);
        }
      }
    }, 3.5, 3.5)
  );

  // 7. Asphalt Road Grit
  const road = track(
    makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const shade = 38 + Math.random() * 44;
        ctx.fillStyle = rgbStr(shade, shade + 6, shade + 14, 0.45);
        ctx.fillRect(x, y, 2, 2);
      }
    }, 8, 1.5)
  );

  // 8. Curved Terracotta Roof Tiles
  const roofTile = track(
    makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#8b3019';
      ctx.fillRect(0, 0, s, s);
      const cols = 10;
      const rows = 8;
      const cw = s / cols;
      const rh = s / rows;
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const x = cIdx * cw;
          const y = rIdx * rh;
          const grad = ctx.createLinearGradient(x, y, x + cw, y);
          const shade = (Math.random() - 0.5) * 18;
          grad.addColorStop(0, rgbStr(110 + shade, 36 + shade * 0.4, 20));
          grad.addColorStop(0.45, rgbStr(192 + shade, 78 + shade * 0.5, 42));
          grad.addColorStop(1, rgbStr(102 + shade, 32 + shade * 0.4, 18));
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, cw, rh - 2);
          ctx.fillStyle = 'rgba(42,10,5,0.45)';
          ctx.fillRect(x, y + rh - 3, cw, 3);
        }
      }
    }, 3, 2)
  );

  // 9. Pool Water Caustic Shimmer
  const poolCaustic = track(
    makeCanvasTex(256, (ctx, s) => {
      const { r, g, b } = hexToRgb(palette.poolWater);
      ctx.fillStyle = rgbStr(r, g, b);
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 42; i++) {
        const cx = Math.random() * s;
        const cy = Math.random() * s;
        const rad = 14 + Math.random() * 28;
        ctx.strokeStyle = 'rgba(224, 247, 255, 0.32)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }, 2, 2)
  );

  return {
    maps: { stucco, wood, marble, tile, grass, deck, road, roofTile, poolCaustic },
    dispose: () => textures.forEach((t) => t.dispose()),
  };
}

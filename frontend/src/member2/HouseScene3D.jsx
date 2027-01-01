import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../shared/ThemeContext';
import { useWeather } from '../shared/WeatherContext';
import { HOUSE_STYLES } from './houseStyles3D.js';
import { createHouseTextures } from './houseTextures3D.js';
import { createCelestialTextures } from './celestialTextures3D.js';

const HOUSE_SPOTS = [
  { id: 'street', label: 'Street & Gate', floor: 'Outside', pos: [3.2, 2.05, 15.25], yaw: 0.21, pitch: -0.02 },
  { id: 'garden', label: 'Front Garden', floor: 'Outside', pos: [0.0, 1.6, 8.1], yaw: 0, pitch: 0.06 },
  { id: 'pool', label: 'Pool Deck', floor: 'Outside', pos: [6.8, 1.65, 4.9], yaw: 0.52, pitch: -0.06 },
  { id: 'backyard', label: 'Back Garden', floor: 'Outside', pos: [0.0, 1.65, -7.1], yaw: Math.PI, pitch: 0.05 },
  { id: 'foyer', label: 'Foyer', floor: 'Ground', pos: [0.0, 1.56, 2.65], yaw: 0, pitch: -0.02 },
  { id: 'living', label: 'Living Room', floor: 'Ground', pos: [-1.85, 1.56, 2.65], yaw: 0.62, pitch: -0.07 },
  { id: 'dining', label: 'Dining', floor: 'Ground', pos: [1.85, 1.56, 2.65], yaw: -0.62, pitch: -0.06 },
  { id: 'kitchen', label: 'Kitchen', floor: 'Ground', pos: [1.85, 1.56, -0.35], yaw: -0.65, pitch: -0.07 },
  { id: 'study', label: 'Study / Guest', floor: 'Ground', pos: [-1.85, 1.56, -0.55], yaw: 0.68, pitch: -0.07 },
  { id: 'landing', label: 'Upper Hall', floor: 'Upper', pos: [0.0, 4.28, 2.55], yaw: Math.PI, pitch: -0.05 },
  { id: 'master', label: 'Master Bed', floor: 'Upper', pos: [-1.85, 4.28, 2.55], yaw: 0.45, pitch: -0.07 },
  { id: 'bedroom2', label: 'Bedroom 2', floor: 'Upper', pos: [1.95, 4.28, 2.65], yaw: -0.52, pitch: -0.07 },
  { id: 'bathroom', label: 'Bathroom', floor: 'Upper', pos: [1.85, 4.28, -0.45], yaw: -0.68, pitch: -0.09 },
  { id: 'balcony', label: 'Balcony', floor: 'Upper', pos: [-2.2, 4.28, 4.1], yaw: -0.2, pitch: -0.06 },
  { id: 'rooftop', label: 'Rooftop', floor: 'Roof', pos: [2.6, 7.02, 2.35], yaw: 0.68, pitch: -0.08 },
];

const GROUND_Y = 0;
const UPPER_Y = 2.75;
const ROOF_Y = 5.45;
const EYE_OFFSET = 1.52;

// Stairwell X in [-1.1, 1.1], Z climbing from -2.15 (Ground back) up to +0.85 (Front Upper Hall!)
const STAIR_MIN_X = -1.1;
const STAIR_MAX_X = 1.1;
const STAIR_START_Z = -2.15;
const STAIR_END_Z = 0.85;

function detectWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function getTargetFloorY(x, z, currentFloorY) {
  // Rooftop stays at roof height when user is on the roof deck
  if (currentFloorY > UPPER_Y + 1.5) {
    if (x >= -4.8 && x <= 4.8 && z >= -3.3 && z <= 3.3) return ROOF_Y;
    return UPPER_Y;
  }

  // Walkable staircase ramp between Ground (back) and Upper Hall (front)
  if (x >= STAIR_MIN_X && x <= STAIR_MAX_X && z >= STAIR_START_Z && z <= STAIR_END_Z) {
    const t = (z - STAIR_START_Z) / (STAIR_END_Z - STAIR_START_Z);
    const stairY = THREE.MathUtils.lerp(GROUND_Y, UPPER_Y, THREE.MathUtils.clamp(t, 0, 1));
    // Only engage stairs when entering within step height (prevents snapping up from underneath)
    if (Math.abs(stairY - currentFloorY) <= 1.05) {
      return stairY;
    }
    return currentFloorY;
  }

  // Upper floor vs ground floor
  if (currentFloorY >= UPPER_Y - 0.85) {
    const onMainUpper = x >= -4.85 && x <= 4.85 && z >= -3.3 && z <= 3.3;
    const onBalcony = x >= -4.8 && x <= 1.8 && z > 3.2 && z <= 4.65;
    if (onMainUpper || onBalcony) {
      return UPPER_Y;
    }
    return GROUND_Y;
  }

  return GROUND_Y;
}

// Lightweight AABB wall blocker for solid outer & partition walls (doorways stay wide open)
function resolveCollisions(nextX, nextZ, curY, colliders) {
  const radius = 0.28;
  let x = THREE.MathUtils.clamp(nextX, -15, 15);
  let z = THREE.MathUtils.clamp(nextZ, -13, 16.5);
  const footY = curY - EYE_OFFSET;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (footY + 1.4 < c.minY || footY + 0.35 > c.maxY) continue;
    const closestX = Math.max(c.minX, Math.min(x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = radius - dist;
      x += (dx / dist) * push;
      z += (dz / dist) * push;
    }
  }
  return { x, z };
}

function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(62, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#2563a8') },
      midColor: { value: new THREE.Color('#78b4e8') },
      bottomColor: { value: new THREE.Color('#eaf4fd') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.08, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.82, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

function buildWalkableHouse(isLowPower, styleId = 'modern-villa', showStreetGate = false, signInfo = null) {
  const style = HOUSE_STYLES[styleId] || HOUSE_STYLES['modern-villa'];
  const p = style.palette;
  const root = new THREE.Group();
  const roofGroup = new THREE.Group();
  const upperGroup = new THREE.Group();
  const groundFurnish = new THREE.Group();
  const upperFurnish = new THREE.Group();
  root.add(groundFurnish);
  upperGroup.add(upperFurnish);
  const colliders = [];
  const arrangeItems = {};
  const makeArrangeGroup = (id, parent, ox, oy, oz) => {
    const g = new THREE.Group();
    g.position.set(ox, oy, oz);
    parent.add(g);
    arrangeItems[id] = {
      group: g,
      baseX: ox,
      baseY: oy,
      baseZ: oz,
      targetX: ox,
      targetZ: oz,
      targetRotY: 0,
    };
    return g;
  };
  const movingVehicles = [];
  const walkingPeople = [];
  const headlightCones = [];
  const birds = [];
  const gateLeaves = [];
  const ceilingFans = [];
  const lampPools = [];
  let cautionBeaconMat = null;
  let fountainJet = null;
  let walkingDog = null;
  let fireflies = null;
  let sunOrb = null;
  let moonOrb = null;
  let airplane = null;
  let rainbowGroup = null;
  let swingSeat = null;
  let hotAirBalloon = null;
  let poolFloat = null;
  const bbqSmoke = [];
  const trafficLights = [];
  const butterflies = [];
  let towerBeaconMat = null;
  let fairyMats = [];

  // Procedural high-detail architectural textures (zero external fetch, instant load!)
  const { maps: texMaps, dispose: disposeTextures } = createHouseTextures(p);

  const mat = {
    stucco: new THREE.MeshStandardMaterial({ map: texMaps.stucco, roughness: 0.86, metalness: 0.02 }),
    stuccoWarm: new THREE.MeshLambertMaterial({ color: p.stuccoWarm }),
    interiorWall: new THREE.MeshLambertMaterial({ color: p.interiorWall }),
    violet: new THREE.MeshStandardMaterial({ color: p.accent, roughness: 0.65, metalness: 0.08 }),
    violetSoft: new THREE.MeshLambertMaterial({ color: p.accentSoft }),
    charcoal: new THREE.MeshStandardMaterial({ color: p.charcoal, roughness: 0.58, metalness: 0.18 }),
    oak: new THREE.MeshStandardMaterial({ map: texMaps.wood, roughness: 0.56, metalness: 0.04 }),
    cedar: new THREE.MeshLambertMaterial({ color: p.cedar }),
    marble: new THREE.MeshStandardMaterial({ map: texMaps.marble, roughness: 0.18, metalness: 0.12 }),
    tileDark: new THREE.MeshStandardMaterial({ map: texMaps.tile, roughness: 0.34, metalness: 0.08 }),
    grass: new THREE.MeshLambertMaterial({ map: texMaps.grass }),
    meadow: new THREE.MeshLambertMaterial({ color: p.meadow }),
    foliageDark: new THREE.MeshLambertMaterial({ color: p.foliageDark }),
    foliageLight: new THREE.MeshLambertMaterial({ color: p.foliageLight }),
    deck: new THREE.MeshStandardMaterial({ map: texMaps.deck, roughness: 0.72, metalness: 0.03 }),
    linen: new THREE.MeshLambertMaterial({ color: p.linen }),
    orange: new THREE.MeshLambertMaterial({ color: p.pop }),
    glowOrange: new THREE.MeshBasicMaterial({ color: 0xffa657 }),
    glowWarm: new THREE.MeshBasicMaterial({ color: 0xfff3d6 }),
    tvGlow: new THREE.MeshBasicMaterial({ color: 0x2c4b6e }),
    glass: new THREE.MeshPhysicalMaterial({
      color: p.glass,
      transparent: true,
      opacity: style.id === 'obsidian-penthouse' ? 0.42 : 0.32,
      roughness: 0.08,
      metalness: 0.2,
      depthWrite: false,
    }),
    poolWater: new THREE.MeshPhongMaterial({
      map: texMaps.poolCaustic,
      color: 0xffffff,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.26,
      shininess: 115,
      transparent: true,
      opacity: 0.88,
    }),
    steel: new THREE.MeshStandardMaterial({ color: p.steel, roughness: 0.24, metalness: 0.78 }),
    terracotta: new THREE.MeshStandardMaterial({ map: texMaps.roofTile, roughness: 0.78, metalness: 0.04 }),
    gold: new THREE.MeshBasicMaterial({ color: 0xf6c967 }),
    cyanGlow: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  };

  const addBox = (parent, w, h, d, m, x, y, z, opts = {}) => {
    const { cast = false, receive = true, collide = false } = opts;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if (!isLowPower) {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
    parent.add(mesh);
    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  };

  // --- World Meadow & Foundation Terrace ---
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(showStreetGate ? 52 : 36, isLowPower ? 24 : 40), mat.meadow);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.18;
  if (!isLowPower) meadow.receiveShadow = true;
  root.add(meadow);

  // Properly layered vertical elevations (eliminates ALL Z-fighting / glittering stripes!)
  addBox(root, 15.6, 0.22, 12.6, mat.deck, 0.8, -0.16, 0.7);      // top = -0.05
  addBox(root, 14.8, 0.14, 11.8, mat.grass, 0.8, -0.09, 0.7);     // top = -0.02
  // Concrete patio around house + pool
  addBox(root, 12.0, 0.08, 7.6, mat.deck, 0.6, -0.02, 0.1);       // top = +0.02 (0.04m above grass)
  // Pool deck extension
  addBox(root, 4.4, 0.08, 5.4, mat.oak, 6.2, 0.0, 2.0);           // top = +0.04 (0.02m above patio)
  // Back patio
  addBox(root, 6.8, 0.08, 3.4, mat.deck, 0, -0.02, -4.9);         // top = +0.02 (0.04m above grass)

  // Stepping stones leading to front entrance
  for (let i = 0; i < 6; i++) {
    addBox(root, 1.35, 0.07, 0.56, mat.stucco, 0, 0.025, 3.9 + i * 0.92); // top = +0.06
  }

  // --- Swimming Pool & Patio Furniture ---
  addBox(root, 3.1, 0.10, 4.1, mat.charcoal, 6.2, 0.02, 1.5);     // top = +0.07
  const poolWater = addBox(root, 2.8, 0.08, 3.8, mat.poolWater, 6.2, 0.065, 1.5); // top = +0.105
  // Lounge chairs by pool
  for (const lz of [0.5, 2.3]) {
    addBox(root, 0.75, 0.22, 1.55, mat.stucco, 8.05, 0.16, lz, { cast: true });
    addBox(root, 0.72, 0.12, 0.55, mat.orange, 8.05, 0.34, lz - 0.45);
  }
  // --- Style-Specific Poolside Feature ---
  if (style.poolFeature === 'cabana-sail') {
    // Mediterranean white angled shade sail canopy over 4 cobalt poles
    for (const [px, pz] of [[7.35, 0.0], [8.85, 0.0], [7.35, 2.95], [8.85, 2.95]]) {
      const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.25, 8), mat.violet);
      pMesh.position.set(px, 1.12, pz);
      root.add(pMesh);
    }
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 3.1), mat.linen);
    sail.position.set(8.1, 2.26, 1.48);
    sail.rotation.z = -0.14;
    root.add(sail);
  } else if (style.poolFeature === 'courtyard-lanterns') {
    // Heritage brass pillar lanterns framing the pool + terracotta planters
    for (const [lx, lz] of [[4.75, -0.45], [7.65, -0.45], [4.75, 3.55], [7.65, 3.55]]) {
      addBox(root, 0.28, 0.85, 0.28, mat.charcoal, lx, 0.42, lz, { cast: true });
      addBox(root, 0.34, 0.08, 0.34, mat.steel, lx, 0.88, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat.glowWarm);
      bulb.position.set(lx, 1.06, lz);
      root.add(bulb);
    }
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.45, 10), mat.terracotta);
    pot.position.set(8.45, 0.22, -0.2);
    root.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), mat.foliageLight);
    bush.position.set(8.45, 0.65, -0.2);
    root.add(bush);
  } else if (style.poolFeature === 'timber-deck') {
    // Nordic floating slatted timber walkway bridge across front pool edge
    for (let i = 0; i < 6; i++) {
      addBox(root, 2.7, 0.06, 0.14, mat.oak, 6.2, 0.11, 2.7 + i * 0.22);
    }
    addBox(root, 0.24, 1.8, 3.6, mat.charcoal, 8.65, 0.9, 1.5, { cast: true });
    for (let i = 0; i < 5; i++) {
      addBox(root, 0.08, 1.65, 0.12, mat.oak, 8.5, 0.85, 0.2 + i * 0.65);
    }
  } else if (style.poolFeature === 'stepping-deck') {
    // Tropical floating stone pads & lush side fern planter
    for (let i = 0; i < 4; i++) {
      addBox(root, 0.88, 0.07, 0.62, mat.stucco, 5.2, 0.07, 0.15 + i * 0.95);
    }
    addBox(root, 0.9, 0.34, 4.2, mat.violet, 8.35, 0.17, 1.5, { cast: true });
    for (const fz of [0.1, 1.1, 2.1, 2.9]) {
      const fern = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), mat.foliageDark);
      fern.position.set(8.35, 0.56, fz);
      root.add(fern);
    }
  } else if (style.poolFeature === 'infinity-edge') {
    // Obsidian Skybox glowing cyan infinity edge + basalt fin privacy wall
    addBox(root, 3.16, 0.06, 0.12, mat.cyanGlow, 6.2, 0.1, 3.55);
    addBox(root, 0.12, 0.06, 4.16, mat.cyanGlow, 7.75, 0.1, 1.5);
    addBox(root, 0.22, 2.35, 4.4, mat.charcoal, 8.95, 1.18, 1.5, { cast: true });
    addBox(root, 0.26, 0.06, 4.42, mat.gold, 8.95, 2.36, 1.5);
    addBox(root, 0.05, 1.9, 0.06, mat.gold, 8.83, 1.1, 0.15);
    addBox(root, 0.05, 1.9, 0.06, mat.gold, 8.83, 1.1, 2.85);
  } else {
    // Classic Modern Villa pool umbrella
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), mat.charcoal);
    pole.position.set(8.05, 1.1, 1.4);
    root.add(pole);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 8), mat.orange);
    canopy.position.set(8.05, 2.18, 1.4);
    root.add(canopy);
  }

  // Ground floor interior flooring zones — DISTINCT per architectural style!
  const livingFloorMat =
    style.id === 'obsidian-penthouse'
      ? mat.tileDark
      : style.id === 'coastal-santorini'
      ? mat.marble
      : mat.oak;
  const diningFloorMat =
    style.id === 'heritage-chettinad'
      ? mat.oak
      : style.id === 'obsidian-penthouse'
      ? mat.tileDark
      : mat.marble;
  addBox(root, 6.2, 0.08, 6.4, livingFloorMat, -1.7, 0.0, 0.0); // living + study + foyer
  addBox(root, 3.4, 0.08, 3.4, diningFloorMat, 3.1, 0.0, 1.5); // dining
  addBox(root, 3.4, 0.08, 3.0, mat.tileDark, 3.1, 0.0, -1.7); // kitchen

  // Signature style-specific interior feature wall & decor accent inside Living Room!
  if (style.id === 'coastal-santorini') {
    // Crisp Santorini cobalt feature backing panel behind TV + sky-blue lounge rug border
    addBox(root, 2.8, 2.35, 0.05, mat.violet, -3.2, 1.25, 3.06);
    addBox(root, 2.35, 0.03, 1.85, mat.cyanGlow, -3.2, 0.045, 1.5);
  } else if (style.id === 'heritage-chettinad') {
    // Rich Chettinad teak wall slats + antique brass framing strips
    for (let sx = -4.25; sx <= -2.15; sx += 0.35) {
      addBox(root, 0.08, 2.35, 0.06, mat.cedar, sx, 1.25, 3.05);
    }
    addBox(root, 2.45, 0.04, 1.9, mat.orange, -3.2, 0.042, 1.5);
    addBox(root, 0.06, 2.35, 0.06, mat.gold, -4.45, 1.25, 3.04);
    addBox(root, 0.06, 2.35, 0.06, mat.gold, -1.95, 1.25, 3.04);
  } else if (style.id === 'forest-scandi') {
    // Nordic vertical warm oak acoustic slats along TV wall + cozy cream rug
    for (let sx = -4.3; sx <= -2.0; sx += 0.22) {
      addBox(root, 0.06, 2.32, 0.05, mat.oak, sx, 1.24, 3.06);
    }
    addBox(root, 2.5, 0.035, 1.95, mat.linen, -3.2, 0.044, 1.5);
  } else if (style.id === 'emerald-courtyard') {
    // Tropical emerald botanical wall panel + twin indoor corner palms
    addBox(root, 2.9, 2.35, 0.05, mat.violet, -3.2, 1.25, 3.06);
    for (const px of [-4.45, -1.85]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10), mat.orange);
      pot.position.set(px, 0.19, 2.65);
      root.add(pot);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 8), mat.foliageLight);
      leaf.position.set(px, 0.72, 2.65);
      root.add(leaf);
    }
  } else if (style.id === 'obsidian-penthouse') {
    // Moody penthouse obsidian TV wall + backlit champagne-gold LED frame bars
    addBox(root, 3.1, 2.4, 0.06, mat.charcoal, -3.2, 1.26, 3.06);
    addBox(root, 2.6, 0.045, 0.04, mat.gold, -3.2, 2.15, 3.02);
    addBox(root, 2.6, 0.045, 0.04, mat.gold, -3.2, 0.56, 3.02);
    addBox(root, 2.45, 0.03, 1.9, mat.charcoal, -3.2, 0.042, 1.5);
  } else {
    // Modern Villa warm walnut accent strip + contemporary art gallery trim
    addBox(root, 2.7, 2.25, 0.04, mat.stuccoWarm, -3.2, 1.22, 3.06);
    addBox(root, 0.18, 2.25, 0.06, mat.oak, -4.45, 1.22, 3.04);
    addBox(root, 0.18, 2.25, 0.06, mat.oak, -1.95, 1.22, 3.04);
  }

  // =========================================================================
  // GROUND FLOOR WALLS (y: 0 -> 2.75) with wide open doorways & panoramic glass
  // =========================================================================
  const T = 0.2;
  const GH = 2.7;
  const GY = GH / 2;

  // Back wall (Z = -3.2) with big back-garden doorway at X in [-0.7, 0.7]
  addBox(root, 4.1, GH, T, mat.stucco, -2.75, GY, -3.2, { cast: true, collide: true });
  addBox(root, 4.1, GH, T, mat.stucco, 2.75, GY, -3.2, { cast: true, collide: true });
  addBox(root, 1.4, 0.55, T, mat.stucco, 0, GH - 0.275, -3.2, { cast: true });

  // Front wall (Z = +3.2) with grand open front door at X in [-0.85, 0.85]
  addBox(root, 3.95, GH, T, mat.stucco, -2.82, GY, 3.2, { cast: true, collide: true });
  addBox(root, 3.95, GH, T, mat.stucco, 2.82, GY, 3.2, { cast: true, collide: true });
  addBox(root, 1.7, 0.52, T, mat.violet, 0, GH - 0.26, 3.2, { cast: true });
  // --- Style-Specific Front Entrance Porch & Facade Fins ---
  if (style.porchType === 'arch-columns') {
    // Coastal Aegean fluted white columns + cobalt cornice lintel
    addBox(root, 3.6, 0.22, 1.65, mat.stucco, 0, 2.54, 4.0, { cast: true });
    addBox(root, 3.68, 0.12, 1.72, mat.violet, 0, 2.68, 4.0);
    for (const cx of [-1.45, 1.45]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 2.48, 14), mat.stucco);
      col.position.set(cx, 1.24, 4.55);
      col.castShadow = !isLowPower;
      root.add(col);
      addBox(root, 0.5, 0.14, 0.5, mat.violet, cx, 0.07, 4.55);
      addBox(root, 0.52, 0.12, 0.52, mat.violet, cx, 2.44, 4.55);
    }
    addBox(root, 1.8, 0.06, 0.16, mat.cyanGlow, 0, 2.41, 3.7);
  } else if (style.porchType === 'veranda-pillars') {
    // Heritage Bungalow deep veranda + 4 carved teak pillars with brass bases + warm lanterns
    addBox(root, 6.2, 0.2, 1.85, mat.charcoal, 0, 2.52, 4.1, { cast: true });
    addBox(root, 6.32, 0.12, 1.95, mat.terracotta, 0, 2.66, 4.1);
    for (const cx of [-2.6, -1.25, 1.25, 2.6]) {
      addBox(root, 0.24, 2.44, 0.24, mat.cedar, cx, 1.22, 4.78, { cast: true });
      addBox(root, 0.34, 0.28, 0.34, mat.steel, cx, 0.14, 4.78);
    }
    for (const lx of [-1.92, 1.92]) {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat.glowWarm);
      globe.position.set(lx, 2.28, 4.65);
      root.add(globe);
    }
  } else if (style.porchType === 'timber-frame') {
    // Nordic bold angular oak portal frame + vertical timber slats
    addBox(root, 3.3, 0.26, 1.6, mat.oak, 0, 2.58, 3.95, { cast: true });
    addBox(root, 0.26, 2.65, 1.6, mat.oak, -1.52, 1.32, 3.95, { cast: true });
    addBox(root, 0.26, 2.65, 1.6, mat.oak, 1.52, 1.32, 3.95, { cast: true });
    addBox(root, 1.55, 0.05, 0.14, mat.glowOrange, 0, 2.42, 3.65);
    for (let i = 0; i < 6; i++) {
      addBox(root, 0.09, GH, 0.12, mat.oak, 1.95 + i * 0.26, GY, 3.34);
      addBox(root, 0.09, GH, 0.12, mat.oak, -1.95 - i * 0.26, GY, 3.34);
    }
  } else if (style.porchType === 'louver-fin') {
    // Tropical sweeping sandstone eyebrow canopy + emerald architectural fins
    addBox(root, 7.6, 0.18, 1.45, mat.stuccoWarm, 0, 2.56, 3.9, { cast: true });
    addBox(root, 7.66, 0.07, 0.09, mat.violet, 0, 2.64, 4.6);
    for (let i = 0; i < 6; i++) {
      addBox(root, 0.1, GH, 0.34, mat.violet, 1.2 + i * 0.42, GY, 3.42, { cast: true });
      addBox(root, 0.1, GH, 0.34, mat.violet, -1.2 - i * 0.42, GY, 3.42, { cast: true });
    }
    addBox(root, 2.0, 0.05, 0.14, mat.glowWarm, 0, 2.45, 3.6);
  } else if (style.porchType === 'floating-gold') {
    // Obsidian Skybox razor-thin cantilevered canopy with champagne-gold light edge + fins
    addBox(root, 4.6, 0.14, 1.8, mat.charcoal, 0, 2.55, 4.05, { cast: true });
    addBox(root, 4.66, 0.05, 1.86, mat.gold, 0, 2.48, 4.05);
    addBox(root, 0.12, GH, 0.36, mat.violet, -2.2, GY, 3.45);
    addBox(root, 0.12, GH, 0.36, mat.violet, 2.2, GY, 3.45);
    addBox(root, 0.05, GH - 0.1, 0.06, mat.gold, -1.05, GY, 3.36);
    addBox(root, 0.05, GH - 0.1, 0.06, mat.gold, 1.05, GY, 3.36);
  } else {
    // Default Modern Villa porch canopy + cedar slats
    addBox(root, 2.8, 0.16, 1.35, mat.charcoal, 0, 2.48, 3.85, { cast: true });
    addBox(root, 1.6, 0.05, 0.14, mat.glowOrange, 0, 2.38, 3.55);
    for (let i = 0; i < (isLowPower ? 3 : 5); i++) {
      addBox(root, 0.08, GH, 0.1, mat.cedar, 1.05 + i * 0.22, GY, 3.33);
      addBox(root, 0.08, GH, 0.1, mat.cedar, -1.05 - i * 0.22, GY, 3.33);
    }
  }
  // Glass front window inserts with sleek dark aluminum architectural mullions!
  const addWindowFrame = (parent, w, h, x, y, z, side = false) => {
    const fw = 0.08;
    if (!side) {
      addBox(parent, w, fw, 0.14, mat.charcoal, x, y + h / 2, z);
      addBox(parent, w, fw, 0.14, mat.charcoal, x, y - h / 2, z);
      addBox(parent, fw, h, 0.14, mat.charcoal, x - w / 2, y, z);
      addBox(parent, fw, h, 0.14, mat.charcoal, x + w / 2, y, z);
      addBox(parent, fw * 0.7, h, 0.12, mat.charcoal, x, y, z);
    } else {
      addBox(parent, 0.14, fw, w, mat.charcoal, x, y + h / 2, z);
      addBox(parent, 0.14, fw, w, mat.charcoal, x, y - h / 2, z);
      addBox(parent, 0.14, h, fw, mat.charcoal, x, y, z - w / 2);
      addBox(parent, 0.14, h, fw, mat.charcoal, x, y, z + w / 2);
      addBox(parent, 0.12, h, fw * 0.7, mat.charcoal, x, y, z);
    }
  };
  addBox(root, 2.4, 1.6, 0.06, mat.glass, -2.9, 1.25, 3.22);
  addWindowFrame(root, 2.4, 1.6, -2.9, 1.25, 3.22);
  addBox(root, 2.2, 1.6, 0.06, mat.glass, 3.0, 1.25, 3.22);
  addWindowFrame(root, 2.2, 1.6, 3.0, 1.25, 3.22);

  // Left wall (X = -4.8)
  addBox(root, T, GH, 2.0, mat.violet, -4.8, GY, -2.2, { cast: true, collide: true });
  addBox(root, T, 0.5, 2.6, mat.stucco, -4.8, GH - 0.25, 0.1);
  addBox(root, T, 0.65, 2.6, mat.stucco, -4.8, 0.32, 0.1, { collide: true });
  addBox(root, 0.06, 1.55, 2.6, mat.glass, -4.8, 1.42, 0.1);
  addWindowFrame(root, 2.6, 1.55, -4.8, 1.42, 0.1, true);
  addBox(root, T, GH, 1.8, mat.violet, -4.8, GY, 2.3, { cast: true, collide: true });

  // Right wall (X = +4.8) with wide open sliding pool doorway at Z in [0.9, 2.4]
  addBox(root, T, GH, 4.1, mat.stucco, 4.8, GY, -1.15, { cast: true, collide: true });
  addBox(root, T, GH, 0.8, mat.stucco, 4.8, GY, 2.8, { cast: true, collide: true });
  addBox(root, T, 0.52, 1.5, mat.charcoal, 4.8, GH - 0.26, 1.65);

  // Interior Ground Partitions (with wide doorways!)
  // Left divider X = -1.4 (openings for Living Room Z: 1.0..2.7 and Study Z: -2.0..-0.6)
  addBox(root, 0.14, GH, 0.6, mat.interiorWall, -1.4, GY, 2.9, { collide: true });
  addBox(root, 0.14, GH, 1.4, mat.interiorWall, -1.4, GY, 0.2, { collide: true });
  addBox(root, 0.14, GH, 1.0, mat.interiorWall, -1.4, GY, -2.7, { collide: true });
  // Study / Living horizontal wall Z = -0.2 (open doorway X: -3.6..-2.3)
  addBox(root, 1.2, GH, 0.14, mat.interiorWall, -4.2, GY, -0.2, { collide: true });
  addBox(root, 0.9, GH, 0.14, mat.interiorWall, -1.85, GY, -0.2, { collide: true });

  // Right divider X = +1.4 (openings for Dining Z: 0.9..2.6 and Kitchen Z: -1.8..-0.4)
  addBox(root, 0.14, GH, 0.6, mat.interiorWall, 1.4, GY, 2.9, { collide: true });
  addBox(root, 0.14, GH, 1.2, mat.interiorWall, 1.4, GY, 0.3, { collide: true });
  addBox(root, 0.14, GH, 1.2, mat.interiorWall, 1.4, GY, -2.6, { collide: true });

  // --- GROUND FLOOR FURNITURE (toggled by Furnished / Empty button!) ---
  // Living Room: sofa, rug, coffee table, TV console, floor lamp
  addBox(groundFurnish, 2.2, 0.04, 1.7, mat.stuccoWarm, -3.2, 0.05, 1.5);
  const sofaGrp = makeArrangeGroup('sofa', groundFurnish, -3.25, 0, 0.85);
  addBox(sofaGrp, 2.1, 0.42, 0.85, mat.violet, 0, 0.28, -0.25, { cast: true });
  addBox(sofaGrp, 2.1, 0.55, 0.22, mat.violet, 0, 0.62, -0.57, { cast: true });
  addBox(sofaGrp, 0.72, 0.42, 1.2, mat.violet, -0.77, 0.28, 0.6, { cast: true });
  addBox(sofaGrp, 0.35, 0.3, 0.35, mat.orange, 0.7, 0.62, -0.2);
  addBox(sofaGrp, 0.35, 0.3, 0.35, mat.orange, -0.6, 0.62, -0.2);
  const tableGrp = makeArrangeGroup('table', groundFurnish, -3.15, 0, 1.55);
  addBox(tableGrp, 1.1, 0.28, 0.62, mat.oak, 0, 0.22, 0, { cast: true });
  // TV wall unit
  addBox(groundFurnish, 1.65, 0.38, 0.38, mat.charcoal, -3.2, 0.22, 2.86, { cast: true });
  addBox(groundFurnish, 1.42, 0.82, 0.07, mat.tvGlow, -3.2, 1.35, 3.04);
  // Living lamp
  const lStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), mat.charcoal);
  lStand.position.set(-4.35, 0.8, 2.65);
  groundFurnish.add(lStand);
  const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 10), mat.glowWarm);
  lShade.position.set(-4.35, 1.62, 2.65);
  groundFurnish.add(lShade);

  // Foyer console & art (ceiling pendant stays fixed)
  addBox(groundFurnish, 1.1, 0.78, 0.34, mat.oak, -0.82, 0.42, 1.85);
  addBox(groundFurnish, 0.42, 0.42, 0.05, mat.orange, -0.82, 1.55, 1.32);
  addBox(root, 0.34, 0.09, 0.34, mat.glowWarm, 0, 2.32, 2.25);

  // Dining Room: oak table & 4 chairs (pendant light stays fixed)
  const diningGrp = makeArrangeGroup('dining', groundFurnish, 3.15, 0, 1.75);
  addBox(diningGrp, 1.75, 0.09, 1.0, mat.oak, 0, 0.76, 0, { cast: true });
  addBox(diningGrp, 0.14, 0.74, 0.7, mat.charcoal, -0.6, 0.38, 0);
  addBox(diningGrp, 0.14, 0.74, 0.7, mat.charcoal, 0.6, 0.38, 0);
  for (const cx of [-0.4, 0.4]) {
    for (const cz of [-0.7, 0.7]) {
      addBox(diningGrp, 0.44, 0.08, 0.44, mat.violetSoft, cx, 0.46, cz);
      addBox(diningGrp, 0.44, 0.42, 0.08, mat.violetSoft, cx, 0.68, cz + (cz > 0 ? 0.18 : -0.18));
    }
  }
  const dCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), mat.charcoal);
  dCord.position.set(3.15, 2.35, 1.75);
  root.add(dCord);
  const dShade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 12), mat.orange);
  dShade.position.set(3.15, 1.98, 1.75);
  root.add(dShade);

  // Kitchen: L-counters, upper cabinets, island, bar stools, fridge
  addBox(root, 3.1, 0.88, 0.65, mat.violet, 3.1, 0.46, -2.75, { cast: true });
  addBox(root, 3.14, 0.06, 0.69, mat.marble, 3.1, 0.92, -2.75);
  addBox(root, 2.3, 0.72, 0.42, mat.stucco, 2.75, 2.02, -2.86);
  addBox(root, 0.78, 1.95, 0.76, mat.steel, 4.25, 0.98, -2.68, { cast: true });
  // Island
  addBox(root, 1.75, 0.9, 0.82, mat.violet, 3.25, 0.47, -1.25, { cast: true });
  addBox(root, 1.82, 0.07, 0.9, mat.marble, 3.25, 0.94, -1.25);
  // Warm under-cabinet glow strip
  addBox(root, 2.1, 0.04, 0.06, mat.glowWarm, 2.75, 1.62, -2.98);
  // 2 Bar stools (removable in Empty mode!)
  for (const sx of [2.8, 3.65]) {
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.66, 8), mat.charcoal);
    sLeg.position.set(sx, 0.34, -0.62);
    groundFurnish.add(sLeg);
    const sTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), mat.orange);
    sTop.position.set(sx, 0.68, -0.62);
    groundFurnish.add(sTop);
  }

  // Study / Guest Bedroom (Ground left-back — removable in Empty mode!)
  const studyBedGrp = makeArrangeGroup('studyBed', groundFurnish, -4.02, 0, -2.05);
  addBox(studyBedGrp, 1.3, 0.4, 1.95, mat.linen, 0, 0.22, 0, { cast: true });
  addBox(studyBedGrp, 1.32, 0.18, 1.0, mat.orange, 0, 0.44, 0.45);
  addBox(studyBedGrp, 1.32, 0.75, 0.14, mat.violet, 0, 0.62, -0.97);
  addBox(groundFurnish, 1.1, 0.08, 0.56, mat.oak, -2.35, 0.74, -2.75);
  addBox(groundFurnish, 0.46, 0.44, 0.46, mat.violetSoft, -2.35, 0.46, -2.25);
  addBox(groundFurnish, 0.22, 0.24, 0.22, mat.glowWarm, -2.65, 0.9, -2.75);

  // --- WALKABLE FLOATING STAIRCASE (Ground -> Upper) ---
  const stepCount = 12;
  for (let i = 0; i < stepCount; i++) {
    const t = i / (stepCount - 1);
    const sz = THREE.MathUtils.lerp(STAIR_START_Z, STAIR_END_Z, t);
    const sy = THREE.MathUtils.lerp(0.18, UPPER_Y - 0.1, t);
    addBox(root, 1.65, 0.1, 0.28, mat.oak, 0, sy, sz, { cast: true });
  }
  // Stair glass side guard
  addBox(root, 0.05, 0.95, 3.1, mat.glass, -0.88, 1.65, -0.7);
  addBox(root, 0.05, 0.95, 3.1, mat.glass, 0.88, 1.65, -0.7);

  // =========================================================================
  // UPPER FLOOR (y = 2.75 -> 5.45) — put in upperGroup for Dollhouse Cutaway!
  // =========================================================================
  // Master Bedroom headboard feature wall — UNIQUE per style!
  if (style.id === 'obsidian-penthouse') {
    addBox(upperGroup, 3.0, 2.2, 0.06, mat.charcoal, -3.55, UPPER_Y + 1.15, -3.06);
    addBox(upperGroup, 2.6, 0.04, 0.05, mat.gold, -3.55, UPPER_Y + 1.95, -3.01);
  } else if (style.id === 'heritage-chettinad') {
    addBox(upperGroup, 2.8, 2.1, 0.06, mat.cedar, -3.55, UPPER_Y + 1.1, -3.06);
    addBox(upperGroup, 2.4, 0.05, 0.05, mat.gold, -3.55, UPPER_Y + 1.85, -3.01);
  } else if (style.id === 'coastal-santorini') {
    addBox(upperGroup, 2.8, 2.1, 0.05, mat.violetSoft, -3.55, UPPER_Y + 1.1, -3.06);
  } else if (style.id === 'emerald-courtyard') {
    addBox(upperGroup, 2.8, 2.1, 0.05, mat.violet, -3.55, UPPER_Y + 1.1, -3.06);
  } else if (style.id === 'forest-scandi') {
    for (let sx = -4.6; sx <= -2.5; sx += 0.26) {
      addBox(upperGroup, 0.06, 2.1, 0.05, mat.oak, sx, UPPER_Y + 1.1, -3.06);
    }
  }

  // Upper floor slab with REAL stairwell cutout (X: -1.1..1.1, Z: -2.2..0.85)
  addBox(upperGroup, 3.4, 0.16, 6.4, mat.oak, -3.1, UPPER_Y - 0.06, 0.0); // left wing
  addBox(upperGroup, 3.4, 0.16, 6.4, mat.oak, 3.1, UPPER_Y - 0.06, 0.0); // right wing
  addBox(upperGroup, 2.8, 0.16, 2.35, mat.oak, 0, UPPER_Y - 0.06, 2.02); // front upper landing
  addBox(upperGroup, 2.8, 0.16, 0.95, mat.oak, 0, UPPER_Y - 0.06, -2.72); // rear stair bridge

  // Bathroom marble floor patch (right-back upper)
  addBox(upperGroup, 3.3, 0.05, 3.2, mat.marble, 3.1, UPPER_Y + 0.03, -1.6);

  // Cantilevered Front Upper Balcony
  addBox(upperGroup, 6.6, 0.18, 1.5, mat.oak, -1.5, UPPER_Y - 0.05, 3.95, { cast: true });
  addBox(upperGroup, 6.6, 0.95, 0.05, mat.glass, -1.5, UPPER_Y + 0.52, 4.68);
  addBox(upperGroup, 0.05, 0.95, 1.48, mat.glass, -4.78, UPPER_Y + 0.52, 3.95);
  addBox(upperGroup, 0.05, 0.95, 1.48, mat.glass, 1.78, UPPER_Y + 0.52, 3.95);
  addBox(upperGroup, 6.64, 0.06, 0.09, mat.charcoal, -1.5, UPPER_Y + 1.0, 4.68);
  // Balcony chairs (removable in Empty mode; balcony plants remain!)
  addBox(upperFurnish, 0.65, 0.42, 0.65, mat.violet, -3.5, UPPER_Y + 0.25, 3.98);
  addBox(upperFurnish, 0.65, 0.42, 0.65, mat.violet, -2.0, UPPER_Y + 0.25, 3.98);
  addBox(upperFurnish, 0.48, 0.34, 0.48, mat.orange, -2.75, UPPER_Y + 0.21, 3.98);
  // Lush Balcony Plants: Tall Corner Potted Palms, Railing Flower Boxes & Mini Tabletop Pot!
  const bFlowerColors = [0xf472b6, 0xfacc15, 0xfb923c, 0xc084fc];
  for (const px of [-4.4, 1.38]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.46, 10), mat.terracotta);
    pot.position.set(px, UPPER_Y + 0.24, 3.68);
    upperGroup.add(pot);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.72, 7), mat.cedar);
    stem.position.set(px, UPPER_Y + 0.76, 3.68);
    upperGroup.add(stem);
    const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), mat.foliageDark);
    crown1.position.set(px, UPPER_Y + 1.15, 3.68);
    upperGroup.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat.foliageLight);
    crown2.position.set(px + (px < 0 ? 0.18 : -0.18), UPPER_Y + 1.35, 3.74);
    upperGroup.add(crown2);
  }
  // Railing timber planter boxes with dense greenery & colorful blooms + trailing vines
  for (let i = 0; i < 4; i++) {
    const bx = -3.8 + i * 1.55;
    addBox(upperGroup, 1.1, 0.22, 0.28, mat.cedar, bx, UPPER_Y + 0.94, 4.54);
    addBox(upperGroup, 1.0, 0.18, 0.22, mat.foliageDark, bx, UPPER_Y + 1.12, 4.54);
    for (let f = 0; f < 3; f++) {
      const bloom = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.085, 0),
        new THREE.MeshLambertMaterial({ color: bFlowerColors[(i + f) % bFlowerColors.length] })
      );
      bloom.position.set(bx - 0.3 + f * 0.3, UPPER_Y + 1.24, 4.55);
      upperGroup.add(bloom);
    }
    // Soft trailing ivy vine hanging slightly over the glass rail
    addBox(upperGroup, 0.12, 0.42, 0.06, mat.foliageLight, bx + 0.28, UPPER_Y + 0.72, 4.73);
    addBox(upperGroup, 0.1, 0.3, 0.06, mat.foliageDark, bx - 0.26, UPPER_Y + 0.78, 4.73);
  }
  // Mini terracotta succulent pot on the balcony side table
  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 8), mat.terracotta);
  miniPot.position.set(-2.75, UPPER_Y + 0.44, 3.98);
  upperGroup.add(miniPot);
  const miniLeaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), mat.foliageLight);
  miniLeaf.position.set(-2.75, UPPER_Y + 0.56, 3.98);
  upperGroup.add(miniLeaf);

  // Upper floor outer walls (y: 2.75 -> 5.45)
  const UH = 2.65;
  const UY = UPPER_Y + UH / 2;

  addBox(upperGroup, 9.8, UH, T, mat.stucco, 0, UY, -3.2, { cast: true, collide: true }); // back
  addBox(upperGroup, T, UH, 6.4, mat.violet, -4.8, UY, 0.0, { cast: true, collide: true }); // left
  addBox(upperGroup, T, UH, 6.4, mat.stucco, 4.8, UY, 0.0, { cast: true, collide: true }); // right
  // Front upper wall with balcony doorway (X: -3.2..-1.7) and large windows
  addBox(upperGroup, 1.6, UH, T, mat.violet, -4.0, UY, 3.2, { cast: true, collide: true });
  addBox(upperGroup, 6.5, UH, T, mat.stucco, 1.55, UY, 3.2, { cast: true, collide: true });
  addBox(upperGroup, 1.5, 0.5, T, mat.violet, -2.45, UPPER_Y + UH - 0.25, 3.2);
  addBox(upperGroup, 2.4, 1.45, 0.06, mat.glass, 3.0, UPPER_Y + 1.4, 3.22);
  addWindowFrame(upperGroup, 2.4, 1.45, 3.0, UPPER_Y + 1.4, 3.22);
  addBox(upperGroup, 1.4, 1.45, 0.06, mat.glass, 0.0, UPPER_Y + 1.4, 3.22);
  addWindowFrame(upperGroup, 1.4, 1.45, 0.0, UPPER_Y + 1.4, 3.22);

  // Upper interior partitions with wide doorways
  addBox(upperGroup, 0.14, UH, 1.1, mat.interiorWall, -1.4, UY, 2.65, { collide: true });
  addBox(upperGroup, 0.14, UH, 3.7, mat.interiorWall, -1.4, UY, -1.35, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.0, mat.interiorWall, 1.4, UY, 2.7, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.2, mat.interiorWall, 1.4, UY, 0.3, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.0, mat.interiorWall, 1.4, UY, -2.7, { collide: true });
  // Bedroom 2 / Bathroom divider with doorway gap X: 1.5..2.65
  addBox(upperGroup, 2.1, UH, 0.14, mat.interiorWall, 3.75, UY, 0.2, { collide: true });

  // Stairwell glass safety railing at rear stair opening (front opens straight onto Upper Hall!)
  addBox(upperGroup, 2.2, 0.85, 0.05, mat.glass, 0, UPPER_Y + 0.45, -2.25);
  addBox(upperGroup, 2.24, 0.05, 0.08, mat.charcoal, 0, UPPER_Y + 0.9, -2.25);

  // --- UPPER FLOOR FURNITURE (toggled by Furnished / Empty button!) ---
  // Master Bedroom (left wing)
  const masterBedGrp = makeArrangeGroup('masterBed', upperFurnish, -3.55, UPPER_Y, -1.55);
  addBox(masterBedGrp, 2.1, 0.42, 2.2, mat.linen, 0, 0.25, 0.2, { cast: true });
  addBox(masterBedGrp, 2.12, 0.18, 0.95, mat.violetSoft, 0, 0.48, 0.77);
  addBox(masterBedGrp, 2.14, 0.88, 0.16, mat.violet, 0, 0.65, -0.97);
  addBox(masterBedGrp, 0.65, 0.24, 0.34, mat.orange, -0.47, 0.56, -0.63);
  addBox(masterBedGrp, 0.65, 0.24, 0.34, mat.orange, 0.47, 0.56, -0.63);
  // Nightstands & lamps
  for (const nx of [-4.4, -2.7]) {
    addBox(upperFurnish, 0.42, 0.42, 0.42, mat.oak, nx, UPPER_Y + 0.22, -2.25);
    addBox(upperFurnish, 0.18, 0.24, 0.18, mat.glowWarm, nx, UPPER_Y + 0.56, -2.25);
  }
  // Wardrobe
  addBox(upperFurnish, 0.58, 2.05, 1.85, mat.stuccoWarm, -4.45, UPPER_Y + 1.04, 1.25);

  // Bedroom 2 (right front)
  addBox(upperFurnish, 1.45, 0.4, 2.0, mat.linen, 3.85, UPPER_Y + 0.24, 1.45, { cast: true });
  addBox(upperFurnish, 1.47, 0.16, 1.0, mat.orange, 3.85, UPPER_Y + 0.46, 1.88);
  addBox(upperFurnish, 1.1, 0.08, 0.55, mat.oak, 2.55, UPPER_Y + 0.74, 2.75);
  addBox(upperFurnish, 0.45, 0.44, 0.45, mat.violetSoft, 2.55, UPPER_Y + 0.46, 2.25);

  // Spa Bathroom (right back)
  addBox(upperGroup, 1.55, 0.56, 0.8, mat.stucco, 3.7, UPPER_Y + 0.32, -2.48, { cast: true });
  addBox(upperGroup, 1.32, 0.12, 0.58, mat.poolWater, 3.7, UPPER_Y + 0.56, -2.48);
  // Glass walk-in shower
  addBox(upperGroup, 1.1, 2.05, 0.05, mat.glass, 2.15, UPPER_Y + 1.06, -2.0);
  // Vanity & glowing mirror
  addBox(upperGroup, 1.25, 0.82, 0.5, mat.oak, 3.7, UPPER_Y + 0.45, -0.35);
  addBox(upperGroup, 1.05, 0.85, 0.05, mat.glowWarm, 3.7, UPPER_Y + 1.48, -0.14);

  root.add(upperGroup);

  // =========================================================================
  // STYLE-SPECIFIC ROOF & ROOFTOP TERRACE (toggled in Dollhouse Cutaway!)
  // =========================================================================
  addBox(roofGroup, 10.6, 0.24, 7.2, mat.charcoal, 0, ROOF_Y - 0.1, 0.0, { cast: true });
  addBox(roofGroup, 9.8, 0.08, 6.4, mat.deck, 0, ROOF_Y + 0.04, 0.0);

  if (style.roofType === 'dome-terrace') {
    // Iconic Mediterranean white drum + cobalt domed cupola + scalloped terrace trim
    addBox(roofGroup, 9.86, 0.56, 0.16, mat.stucco, 0, ROOF_Y + 0.3, 3.16);
    addBox(roofGroup, 9.86, 0.56, 0.16, mat.stucco, 0, ROOF_Y + 0.3, -3.16);
    addBox(roofGroup, 0.16, 0.56, 6.4, mat.stucco, -4.84, ROOF_Y + 0.3, 0.0);
    addBox(roofGroup, 0.16, 0.56, 6.4, mat.stucco, 4.84, ROOF_Y + 0.3, 0.0);
    addBox(roofGroup, 10.0, 0.1, 0.22, mat.violet, 0, ROOF_Y + 0.62, 3.16);
    addBox(roofGroup, 10.0, 0.1, 0.22, mat.violet, 0, ROOF_Y + 0.62, -3.16);
    // White drum + Cobalt Aegean dome
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 1.35, 20), mat.stucco);
    drum.position.set(-2.3, ROOF_Y + 0.72, -0.5);
    drum.castShadow = !isLowPower;
    roofGroup.add(drum);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.78, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      mat.violet
    );
    dome.position.set(-2.3, ROOF_Y + 1.38, -0.5);
    dome.castShadow = !isLowPower;
    roofGroup.add(dome);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), mat.linen);
    spire.position.set(-2.3, ROOF_Y + 3.35, -0.5);
    roofGroup.add(spire);
    // Rooftop white daybed lounge
    addBox(roofGroup, 2.2, 0.42, 1.15, mat.linen, 2.5, ROOF_Y + 0.28, -0.8);
    addBox(roofGroup, 0.85, 0.22, 0.85, mat.violetSoft, 2.5, ROOF_Y + 0.56, -1.1);
  } else if (style.roofType === 'pitched-tile') {
    // Heritage Bungalow sloped terracotta gable tiled roof + brass ridge beam!
    const slopeGeo = new THREE.BoxGeometry(11.1, 0.22, 4.45);
    const frontSlope = new THREE.Mesh(slopeGeo, mat.terracotta);
    frontSlope.position.set(0, ROOF_Y + 1.28, 1.98);
    frontSlope.rotation.x = 0.54;
    frontSlope.castShadow = !isLowPower;
    roofGroup.add(frontSlope);

    const backSlope = new THREE.Mesh(slopeGeo, mat.terracotta);
    backSlope.position.set(0, ROOF_Y + 1.28, -1.98);
    backSlope.rotation.x = -0.54;
    backSlope.castShadow = !isLowPower;
    roofGroup.add(backSlope);

    // Gable wall ends (triangular prisms via ConeGeometry with 4 sides rotated? Use extruded shape!)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.6, 0);
    gableShape.lineTo(3.6, 0);
    gableShape.lineTo(0, 2.28);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    const leftGable = new THREE.Mesh(gableGeo, mat.stucco);
    leftGable.position.set(-4.95, ROOF_Y + 0.08, 0);
    roofGroup.add(leftGable);
    const rightGable = new THREE.Mesh(gableGeo, mat.stucco);
    rightGable.position.set(4.75, ROOF_Y + 0.08, 0);
    roofGroup.add(rightGable);
    // Ornamental brass ridge beam & finials
    addBox(roofGroup, 11.2, 0.18, 0.24, mat.steel, 0, ROOF_Y + 2.48, 0);
    for (const fx of [-5.5, 5.5]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat.steel);
      fin.position.set(fx, ROOF_Y + 2.75, 0);
      roofGroup.add(fin);
    }
  } else if (style.roofType === 'slanted-shed') {
    // Nordic asymmetric slanted mono-pitch roof soaring up toward the front!
    const shed = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.26, 8.2), mat.charcoal);
    shed.position.set(0, ROOF_Y + 1.25, 0.15);
    shed.rotation.x = -0.22;
    shed.castShadow = !isLowPower;
    roofGroup.add(shed);
    // Warm blonde-oak soffit underside visible from front
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 7.8), mat.oak);
    soffit.position.set(0, ROOF_Y + 1.09, 0.15);
    soffit.rotation.x = -0.22;
    roofGroup.add(soffit);
    // Glowing clerestory window strip under high front eaves
    addBox(roofGroup, 9.5, 1.35, 0.08, mat.glass, 0, ROOF_Y + 0.78, 3.2);
    addBox(roofGroup, 9.5, 0.09, 0.18, mat.oak, 0, ROOF_Y + 1.5, 3.2);
    addBox(roofGroup, 9.6, 0.24, 0.14, mat.oak, 0, ROOF_Y + 0.14, 3.2);
  } else if (style.roofType === 'glass-pavilion') {
    // Tropical elevated glass skylight pavilion framed by emerald hedges!
    addBox(roofGroup, 9.8, 0.42, 0.14, mat.stuccoWarm, 0, ROOF_Y + 0.26, 3.16);
    addBox(roofGroup, 9.8, 0.42, 0.14, mat.stuccoWarm, 0, ROOF_Y + 0.26, -3.16);
    addBox(roofGroup, 0.14, 0.42, 6.4, mat.stuccoWarm, -4.84, ROOF_Y + 0.26, 0.0);
    addBox(roofGroup, 0.14, 0.42, 6.4, mat.stuccoWarm, 4.84, ROOF_Y + 0.26, 0.0);
    // Glass atrium box
    addBox(roofGroup, 5.4, 0.18, 4.1, mat.violet, 0, ROOF_Y + 2.35, -0.2, { cast: true });
    for (const [px, pz] of [[-2.45, -2.0], [2.45, -2.0], [-2.45, 1.6], [2.45, 1.6]]) {
      addBox(roofGroup, 0.18, 2.3, 0.18, mat.oak, px, ROOF_Y + 1.18, pz);
    }
    addBox(roofGroup, 4.9, 1.9, 0.06, mat.glass, 0, ROOF_Y + 1.25, 1.6);
    addBox(roofGroup, 4.9, 1.9, 0.06, mat.glass, 0, ROOF_Y + 1.25, -2.0);
    addBox(roofGroup, 3.6, 0.14, 2.4, mat.glowWarm, 0, ROOF_Y + 2.46, -0.2);
    // Lush perimeter rooftop hedge planters
    for (const hx of [-3.9, 3.9]) {
      addBox(roofGroup, 1.35, 0.34, 4.8, mat.stuccoWarm, hx, ROOF_Y + 0.2, 0.0);
      addBox(roofGroup, 1.15, 0.48, 4.5, mat.foliageLight, hx, ROOF_Y + 0.56, 0.0);
    }
  } else if (style.roofType === 'skybox-firepit') {
    // Obsidian Skybox glowing gold crown edge + circular fire-pit lounge + twin cabanas
    addBox(roofGroup, 10.66, 0.09, 0.14, mat.gold, 0, ROOF_Y + 0.06, 3.55);
    addBox(roofGroup, 10.66, 0.09, 0.14, mat.gold, 0, ROOF_Y + 0.06, -3.55);
    addBox(roofGroup, 0.14, 0.09, 7.2, mat.gold, -5.28, ROOF_Y + 0.06, 0.0);
    addBox(roofGroup, 0.14, 0.09, 7.2, mat.gold, 5.28, ROOF_Y + 0.06, 0.0);
    // Glass parapet
    addBox(roofGroup, 9.8, 0.9, 0.06, mat.glass, 0, ROOF_Y + 0.5, 3.16);
    // Sunken glowing fire-pit
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.42, 16), mat.charcoal);
    pit.position.set(1.9, ROOF_Y + 0.25, 0.2);
    roofGroup.add(pit);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.72, 10), mat.glowOrange);
    flame.position.set(1.9, ROOF_Y + 0.68, 0.2);
    roofGroup.add(flame);
    // Curved dark sofa boxes flanking fire pit
    addBox(roofGroup, 2.4, 0.42, 0.78, mat.charcoal, 1.9, ROOF_Y + 0.26, -1.65);
    addBox(roofGroup, 0.78, 0.42, 2.2, mat.charcoal, 3.7, ROOF_Y + 0.26, 0.2);
    // Sleek cantilevered skybox canopy on left side
    addBox(roofGroup, 3.6, 0.18, 4.6, mat.charcoal, -2.8, ROOF_Y + 2.38, -0.3, { cast: true });
    addBox(roofGroup, 3.66, 0.06, 4.66, mat.gold, -2.8, ROOF_Y + 2.28, -0.3);
    for (const [px, pz] of [[-4.35, -2.35], [-1.25, -2.35], [-4.35, 1.75]]) {
      addBox(roofGroup, 0.16, 2.25, 0.16, mat.steel, px, ROOF_Y + 1.15, pz);
    }
  } else {
    // Classic Modern Villa flat terrace + skylight + timber pergola
    addBox(roofGroup, 2.4, 0.22, 1.85, mat.charcoal, 0, ROOF_Y + 0.18, -0.4);
    addBox(roofGroup, 2.12, 0.12, 1.58, mat.glowWarm, 0, ROOF_Y + 0.28, -0.4);
    addBox(roofGroup, 9.8, 0.42, 0.14, mat.stucco, 0, ROOF_Y + 0.26, 3.16);
    addBox(roofGroup, 9.8, 0.42, 0.14, mat.stucco, 0, ROOF_Y + 0.26, -3.16);
    addBox(roofGroup, 0.14, 0.42, 6.4, mat.stucco, -4.84, ROOF_Y + 0.26, 0.0);
    addBox(roofGroup, 0.14, 0.42, 6.4, mat.stucco, 4.84, ROOF_Y + 0.26, 0.0);
    for (const px of [1.5, 4.2]) {
      for (const pz of [-2.0, 2.0]) {
        addBox(roofGroup, 0.16, 2.25, 0.16, mat.charcoal, px, ROOF_Y + 1.15, pz);
      }
    }
    for (let i = 0; i < 6; i++) {
      addBox(roofGroup, 0.12, 0.12, 4.4, mat.cedar, 1.55 + i * 0.52, ROOF_Y + 2.32, 0);
    }
    addBox(roofGroup, 2.0, 0.42, 0.85, mat.violet, 2.85, ROOF_Y + 0.26, -1.05);
    addBox(roofGroup, 1.1, 0.3, 0.65, mat.orange, 2.85, ROOF_Y + 0.2, 0.1);
    addBox(roofGroup, 2.4, 0.32, 1.6, mat.stuccoWarm, -3.1, ROOF_Y + 0.2, 1.6);
    addBox(roofGroup, 2.15, 0.16, 1.35, mat.grass, -3.1, ROOF_Y + 0.34, 1.6);
    const rShrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), mat.foliageLight);
    rShrub.position.set(-3.1, ROOF_Y + 0.82, 1.6);
    roofGroup.add(rShrub);
  }
  root.add(roofGroup);

  // --- Style-Specific Exterior Trees (Canopy, Cypress, Pine, Palm) ---
  const addTree = (x, z, scale = 1) => {
    const g = new THREE.Group();
    if (style.treeType === 'cypress') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.9 * scale, 7),
        mat.cedar
      );
      trunk.position.y = 0.45 * scale;
      g.add(trunk);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.54 * scale, 3.6 * scale, 10), mat.foliageDark);
      spire.position.y = 2.45 * scale;
      spire.castShadow = !isLowPower;
      g.add(spire);
    } else if (style.treeType === 'pine') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.2 * scale, 7),
        mat.cedar
      );
      trunk.position.y = 0.6 * scale;
      g.add(trunk);
      for (let tier = 0; tier < 3; tier++) {
        const c = new THREE.Mesh(
          new THREE.ConeGeometry((1.25 - tier * 0.28) * scale, 1.35 * scale, 8),
          tier === 2 ? mat.foliageLight : mat.foliageDark
        );
        c.position.y = (1.65 + tier * 0.9) * scale;
        c.castShadow = !isLowPower;
        g.add(c);
      }
    } else if (style.treeType === 'palm') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 3.2 * scale, 8),
        mat.oak
      );
      trunk.position.y = 1.6 * scale;
      trunk.rotation.z = 0.08;
      g.add(trunk);
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.06 * scale, 1.55 * scale), mat.foliageLight);
        frond.position.set(
          -0.12 * scale + Math.sin(ang) * 0.65 * scale,
          3.15 * scale,
          Math.cos(ang) * 0.65 * scale
        );
        frond.rotation.y = ang;
        frond.rotation.x = 0.34;
        g.add(frond);
      }
    } else {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.45 * scale, isLowPower ? 6 : 9),
        mat.cedar
      );
      trunk.position.y = 0.72 * scale;
      g.add(trunk);
      const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * scale, 1), mat.foliageDark);
      c1.position.set(0, 1.95 * scale, 0);
      if (!isLowPower) c1.castShadow = true;
      g.add(c1);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 10, 10), mat.foliageLight);
      c2.position.set(0.48 * scale, 2.35 * scale, 0.3 * scale);
      g.add(c2);
    }
    g.position.set(x, 0, z);
    root.add(g);
  };
  addTree(-6.2, 4.2, 1.05);
  addTree(-6.5, -2.5, 1.2);
  addTree(6.8, -4.4, 1.1);
  if (!isLowPower) addTree(9.6, 5.2, 0.88);
  if (!isLowPower) addTree(-2.5, -6.5, 0.95);

  // Back garden bench
  addBox(root, 1.8, 0.42, 0.56, mat.oak, 0, 0.24, -5.6);

  // Bollard lights along pathway & pool
  for (const [bx, bz] of [
    [-1.15, 4.5], [1.15, 4.5], [-1.15, 7.2], [1.15, 7.2], [4.6, 4.1], [7.8, 4.1],
  ]) {
    addBox(root, 0.1, 0.5, 0.1, mat.charcoal, bx, 0.25, bz);
    addBox(root, 0.13, 0.12, 0.13, mat.glowOrange, bx, 0.52, bz);
  }

  // --- Luxury Interior Clarity Decor (Wall Art, Plants, Centerpiece, Range Hood) ---
  // Living room framed canvas art + corner plant (removable in Empty mode!)
  addBox(groundFurnish, 1.35, 0.85, 0.05, mat.charcoal, -3.2, 1.65, 0.16);
  addBox(groundFurnish, 1.2, 0.7, 0.06, mat.orange, -3.2, 1.65, 0.14);
  addBox(groundFurnish, 0.55, 0.48, 0.07, mat.stuccoWarm, -3.45, 1.72, 0.13);
  const livPot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), mat.terracotta);
  livPot.position.set(-4.35, 0.21, 0.35);
  groundFurnish.add(livPot);
  const livLeaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), mat.foliageLight);
  livLeaf.position.set(-4.35, 0.72, 0.35);
  groundFurnish.add(livLeaf);

  // Dining centerpiece vase & greenery
  const dVase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 10), mat.linen);
  dVase.position.set(3.15, 0.94, 1.75);
  groundFurnish.add(dVase);
  const dLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mat.foliageLight);
  dLeaf.position.set(3.15, 1.16, 1.75);
  groundFurnish.add(dLeaf);

  // Kitchen range hood & glowing backsplash strip (built-in — stays visible!)
  addBox(root, 0.85, 0.45, 0.56, mat.steel, 2.75, 2.2, -2.72);
  addBox(root, 0.36, 0.5, 0.32, mat.steel, 2.75, 2.58, -2.84);
  addBox(root, 2.9, 0.12, 0.05, mat.glowWarm, 3.1, 1.08, -3.02);

  // Master Bedroom floor rug + headboard art
  addBox(upperFurnish, 2.8, 0.04, 2.5, mat.stuccoWarm, -3.55, UPPER_Y + 0.05, -1.25);
  addBox(upperFurnish, 1.5, 0.72, 0.05, mat.charcoal, -3.55, UPPER_Y + 1.55, -2.98);
  addBox(upperFurnish, 1.34, 0.58, 0.06, mat.violetSoft, -3.55, UPPER_Y + 1.55, -2.96);

  // --- Rich Magazine-Grade Interior Styling Across ALL 8 Rooms (removable in Empty mode!) ---
  const curtainMat = new THREE.MeshLambertMaterial({ color: 0xf8f4ec, transparent: true, opacity: 0.86 });
  const bookPalette = [0x0ea5e9, 0xf97316, 0x10b981, 0xfacc15, 0xa855f7, 0xef4444];
  const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  // 1. Living Room: Sheer window curtains, TV soundbar, coffee table styling, floating bookshelf
  addBox(groundFurnish, 0.36, 2.35, 0.12, curtainMat, -4.18, 1.22, 3.04);
  addBox(groundFurnish, 0.36, 2.35, 0.12, curtainMat, -1.62, 1.22, 3.04);
  addBox(groundFurnish, 1.08, 0.09, 0.1, mat.charcoal, -3.2, 0.76, 2.94); // soundbar
  addBox(groundFurnish, 0.34, 0.06, 0.24, mat.violetSoft, -3.38, 0.39, 1.52); // art book 1
  addBox(groundFurnish, 0.28, 0.05, 0.2, mat.orange, -3.35, 0.44, 1.54); // art book 2
  const livVase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 8), mat.linen);
  livVase.position.set(-2.9, 0.45, 1.52);
  groundFurnish.add(livVase);
  addBox(groundFurnish, 0.12, 0.07, 0.85, mat.oak, -4.64, 1.65, 1.75); // side wall shelf
  for (let b = 0; b < 4; b++) {
    addBox(groundFurnish, 0.09, 0.24, 0.09, new THREE.MeshLambertMaterial({ color: bookPalette[b] }), -4.64, 1.8, 1.48 + b * 0.16);
  }

  // 2. Dining Room: 4 place settings, sideboard mirror (ceiling chandelier stays fixed)
  for (const [px, pz] of [[2.75, 1.45], [3.55, 1.45], [2.75, 2.05], [3.55, 2.05]]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.025, 12), mat.linen);
    plate.position.set(px, 0.82, pz);
    groundFurnish.add(plate);
  }
  for (const gx of [2.78, 3.52]) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat.glowWarm);
    globe.position.set(gx, 2.02, 1.75);
    root.add(globe);
  }
  addBox(groundFurnish, 0.34, 0.72, 1.25, mat.oak, 4.54, 0.36, 0.3); // sideboard
  const dMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16), mat.glowWarm);
  dMirror.rotation.z = Math.PI / 2;
  dMirror.position.set(4.67, 1.48, 0.3);
  groundFurnish.add(dMirror);

  // 3. Kitchen built-ins stay fixed; espresso & fruit bowl go into groundFurnish
  addBox(root, 0.86, 0.03, 0.56, mat.charcoal, 3.25, 0.99, -1.25); // cooktop glass
  for (const [bx, bz] of [[3.02, -1.12], [3.48, -1.12], [3.02, -1.38], [3.48, -1.38]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 12), mat.glowOrange);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 1.01, bz);
    root.add(ring);
  }
  addBox(root, 0.05, 0.34, 0.05, mat.steel, 2.25, 1.12, -2.75); // sink faucet stem
  addBox(root, 0.05, 0.05, 0.18, mat.steel, 2.25, 1.28, -2.68); // faucet spout
  addBox(groundFurnish, 0.28, 0.34, 0.26, mat.charcoal, 3.72, 1.12, -2.72); // espresso machine
  addBox(groundFurnish, 0.08, 0.08, 0.04, mat.cyanGlow, 3.72, 1.18, -2.58);
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.1, 10), mat.linen);
  fBowl.position.set(2.55, 1.03, -1.25);
  groundFurnish.add(fBowl);
  addBox(root, 0.54, 0.44, 0.05, mat.glowOrange, 3.1, 0.48, -2.41); // oven door glow

  // 4. Study / Guest: Glowing laptop, floating bookshelf with colorful books
  addBox(groundFurnish, 0.4, 0.03, 0.28, mat.charcoal, -2.35, 0.8, -2.75);
  addBox(groundFurnish, 0.38, 0.24, 0.03, screenGlowMat, -2.35, 0.92, -2.88);
  addBox(groundFurnish, 1.15, 0.06, 0.22, mat.oak, -2.35, 1.62, -2.98);
  for (let b = 0; b < 5; b++) {
    addBox(groundFurnish, 0.09, 0.25, 0.14, new THREE.MeshLambertMaterial({ color: bookPalette[b] }), -2.75 + b * 0.18, 1.78, -2.98);
  }

  // 5. Foyer: Warm woven runner rug & round mirror above console
  addBox(groundFurnish, 1.1, 0.035, 2.35, mat.stuccoWarm, 0, 0.055, 1.65);
  const fMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), mat.steel);
  fMirror.rotation.x = Math.PI / 2;
  fMirror.position.set(-0.82, 1.48, 1.68);
  groundFurnish.add(fMirror);

  // 6. Master Bedroom: Balcony curtains, plush end-of-bed bench, hanging bedside pendants
  addBox(upperFurnish, 0.32, 2.25, 0.1, curtainMat, -3.28, UPPER_Y + 1.15, 3.04);
  addBox(upperFurnish, 0.32, 2.25, 0.1, curtainMat, -1.62, UPPER_Y + 1.15, 3.04);
  addBox(upperFurnish, 1.45, 0.38, 0.44, mat.violetSoft, -3.55, UPPER_Y + 0.22, -0.05); // bench
  for (const px of [-4.4, -2.7]) {
    addBox(upperFurnish, 0.02, 0.72, 0.02, mat.charcoal, px, UPPER_Y + 2.15, -2.25);
    const pend = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat.glowWarm);
    pend.position.set(px, UPPER_Y + 1.76, -2.25);
    upperFurnish.add(pend);
  }

  // 7. Bedroom 2: Round woven rug, glowing study laptop, framed wall art
  const b2Rug = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.03, 16), mat.stuccoWarm);
  b2Rug.position.set(3.25, UPPER_Y + 0.05, 1.5);
  upperFurnish.add(b2Rug);
  addBox(upperFurnish, 0.36, 0.03, 0.26, mat.charcoal, 2.55, UPPER_Y + 0.8, 2.75);
  addBox(upperFurnish, 0.34, 0.22, 0.03, screenGlowMat, 2.55, UPPER_Y + 0.92, 2.86);
  addBox(upperFurnish, 0.88, 0.62, 0.05, mat.charcoal, 4.65, UPPER_Y + 1.58, 1.45);
  addBox(upperFurnish, 0.76, 0.5, 0.06, mat.orange, 4.64, UPPER_Y + 1.58, 1.45);

  // 8. Spa Bathroom: Modern ceramic toilet, towel rack with folded towels, shower bottles
  addBox(upperGroup, 0.42, 0.42, 0.54, mat.linen, 4.42, UPPER_Y + 0.22, -1.42);
  addBox(upperGroup, 0.42, 0.46, 0.2, mat.linen, 4.62, UPPER_Y + 0.58, -1.42);
  addBox(upperGroup, 0.06, 0.06, 0.62, mat.steel, 4.64, UPPER_Y + 1.25, -0.55); // towel bar
  addBox(upperGroup, 0.14, 0.42, 0.26, mat.orange, 4.58, UPPER_Y + 1.05, -0.45); // folded towel 1
  addBox(upperGroup, 0.14, 0.36, 0.22, mat.violetSoft, 4.58, UPPER_Y + 1.08, -0.72); // folded towel 2
  addBox(upperGroup, 0.16, 0.04, 0.38, mat.steel, 2.0, UPPER_Y + 1.28, -2.8); // shower caddy
  addBox(upperGroup, 0.07, 0.16, 0.07, mat.cyanGlow, 2.0, UPPER_Y + 1.38, -2.72);
  addBox(upperGroup, 0.07, 0.18, 0.07, mat.orange, 2.0, UPPER_Y + 1.39, -2.88);

  // --- Street, Compound Wall, Grand Open Gate & Sidewalk Lamps (Explore Houses!) ---
  if (showStreetGate) {
    const roadMat = new THREE.MeshStandardMaterial({ map: texMaps.road, roughness: 0.9, metalness: 0.04 });
    const curbMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const flowerMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });

    // Wide paved avenue + raised stone sidewalks on BOTH sides of the street
    addBox(root, 58, 0.08, 4.4, roadMat, 0.5, -0.14, 12.6);
    for (let lx = -24; lx <= 24; lx += 3.6) {
      addBox(root, 1.65, 0.09, 0.16, laneMat, lx, -0.135, 12.6);
    }
    addBox(root, 58, 0.14, 1.55, curbMat, 0.5, -0.09, 9.8);
    addBox(root, 58, 0.14, 1.55, curbMat, 0.5, -0.09, 15.4);
    // Clean wide driveway apron connecting road right through open gate
    addBox(root, 5.2, 0.09, 5.6, mat.deck, 0.0, -0.06, 8.2);

    // Designer Compound Wall flanking wide open gate (X: -2.6..2.6 open!)
    addBox(root, 5.8, 1.38, 0.28, mat.stucco, -5.5, 0.69, 9.0, { cast: true, collide: true });
    addBox(root, 5.9, 0.12, 0.36, mat.violet, -5.5, 1.44, 9.0);
    addBox(root, 7.6, 1.38, 0.28, mat.stucco, 6.4, 0.69, 9.0, { cast: true, collide: true });
    addBox(root, 7.7, 0.12, 0.36, mat.violet, 6.4, 1.44, 9.0);

    // Grand Gate Entrance Pillars + Warm Lantern Caps
    for (const gx of [-2.6, 2.6]) {
      addBox(root, 0.66, 2.15, 0.66, mat.stuccoWarm, gx, 1.08, 9.0, { cast: true, collide: true });
      addBox(root, 0.78, 0.14, 0.78, mat.violet, gx, 2.2, 9.0);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), mat.glowWarm);
      lamp.position.set(gx, 2.4, 9.0);
      root.add(lamp);
    }
    // Glowing address plaque on left pillar
    addBox(root, 0.38, 0.22, 0.05, mat.charcoal, -2.6, 1.6, 9.35);
    addBox(root, 0.28, 0.08, 0.06, mat.gold, -2.6, 1.6, 9.36);

    // Open Designer Double Gate Leaves swung invitingly inward
    for (const side of [-1, 1]) {
      const gateGroup = new THREE.Group();
      gateGroup.position.set(side * 2.28, 0, 8.92);
      gateGroup.rotation.y = side * -1.15;
      addBox(gateGroup, 2.05, 0.12, 0.08, mat.charcoal, side * -1.02, 1.52, 0);
      addBox(gateGroup, 2.05, 0.12, 0.08, mat.charcoal, side * -1.02, 0.22, 0);
      for (let s = 0; s < 6; s++) {
        addBox(gateGroup, 0.14, 1.24, 0.07, style.id === 'obsidian-penthouse' ? mat.gold : mat.cedar, side * (-0.28 - s * 0.3), 0.87, 0);
      }
      root.add(gateGroup);
      gateLeaves.push({ group: gateGroup, side });
    }

    // Lush manicured front garden hedges & colorful flowering bougainvillea beds
    const flowerPalette = [0xf472b6, 0xfb923c, 0xfacc15, 0xa855f7];
    for (let i = 0; i < 5; i++) {
      const hx = [-5.2, -3.9, 4.1, 5.6, 7.1][i];
      addBox(root, 1.15, 0.62, 0.65, mat.foliageDark, hx, 0.32, 8.35);
      const fMat = new THREE.MeshLambertMaterial({ color: flowerPalette[i % flowerPalette.length] });
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), fMat);
      fl.position.set(hx, 0.72, 8.3);
      root.add(fl);
    }

    // Modern Mailbox Post right beside the driveway pillar
    addBox(root, 0.08, 1.05, 0.08, mat.charcoal, -3.45, 0.52, 9.48);
    addBox(root, 0.36, 0.24, 0.26, mat.violet, -3.45, 1.08, 9.48);
    addBox(root, 0.06, 0.14, 0.04, mat.orange, -3.26, 1.18, 9.52);

    // Painted White Zebra Crosswalk across the avenue (just left of the gate)
    for (let cz = 10.95; cz <= 14.35; cz += 0.68) {
      addBox(root, 1.85, 0.092, 0.34, laneMat, -6.1, -0.135, cz);
    }

    // Ornamental Front Garden Tiered Water Fountain with Animated Jet!
    const fGroup = new THREE.Group();
    const fBasin = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.36, 18), mat.stuccoWarm);
    fBasin.position.y = 0.18;
    fBasin.castShadow = !isLowPower;
    fGroup.add(fBasin);
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.1, 18), mat.poolWater);
    fWater.position.y = 0.34;
    fGroup.add(fWater);
    const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.68, 12), mat.stucco);
    fCol.position.y = 0.6;
    fGroup.add(fCol);
    const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.22, 0.18, 14), mat.stuccoWarm);
    fBowl.position.y = 0.95;
    fGroup.add(fBowl);
    fountainJet = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.62, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 })
    );
    fountainJet.position.y = 1.26;
    fGroup.add(fountainJet);
    fGroup.position.set(-4.3, 0, 5.95);
    root.add(fGroup);

    // Warm Tree Uplight Glow Rings beneath front garden trees
    for (const [ux, uz] of [[-6.2, 4.2], [-11.5, 16.6], [11.8, 16.6]]) {
      const ring = new THREE.Mesh(new THREE.CircleGeometry(0.65, 12), mat.glowWarm);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(ux, -0.02, uz);
      root.add(ring);
    }

    // Modern Street Lamps along both sidewalks + glowing pavement light pools
    for (const slx of [-14.5, -6.8, 7.8, 15.5]) {
      addBox(root, 0.14, 3.65, 0.14, mat.charcoal, slx, 1.8, 10.15, { cast: true });
      addBox(root, 0.85, 0.1, 0.16, mat.charcoal, slx + (slx < 0 ? 0.35 : -0.35), 3.62, 10.15);
      addBox(root, 0.42, 0.08, 0.18, mat.glowWarm, slx + (slx < 0 ? 0.56 : -0.56), 3.56, 10.15);
      const poolMat = new THREE.MeshBasicMaterial({
        color: 0xffe4a8,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const poolDisc = new THREE.Mesh(new THREE.CircleGeometry(2.35, 18), poolMat);
      poolDisc.rotation.x = -Math.PI / 2;
      poolDisc.position.set(slx + (slx < 0 ? 0.56 : -0.56), -0.08, 11.1);
      root.add(poolDisc);
      lampPools.push(poolMat);
    }

    // Modern Glass Bus-Stop Shelter down the avenue (opposite sidewalk)
    const bsGroup = new THREE.Group();
    addBox(bsGroup, 3.6, 0.12, 1.45, mat.charcoal, 0, 2.38, 0, { cast: true });
    addBox(bsGroup, 3.6, 0.05, 0.1, mat.cyanGlow, 0, 2.31, -0.68);
    for (const bx of [-1.62, 1.62]) {
      addBox(bsGroup, 0.1, 2.36, 0.1, mat.charcoal, bx, 1.18, 0.56);
      addBox(bsGroup, 0.1, 2.36, 0.1, mat.charcoal, bx, 1.18, -0.56);
    }
    addBox(bsGroup, 3.24, 1.82, 0.05, mat.glass, 0, 1.25, 0.58);
    // Bus bench
    addBox(bsGroup, 2.1, 0.09, 0.44, mat.oak, 0, 0.48, 0.25);
    addBox(bsGroup, 0.09, 0.46, 0.36, mat.charcoal, -0.82, 0.23, 0.25);
    addBox(bsGroup, 0.09, 0.46, 0.36, mat.charcoal, 0.82, 0.23, 0.25);
    // Bus Stop pole sign
    addBox(bsGroup, 0.08, 2.65, 0.08, mat.charcoal, 2.25, 1.32, -0.35);
    addBox(bsGroup, 0.56, 0.42, 0.08, new THREE.MeshBasicMaterial({ color: 0x0284c7 }), 2.25, 2.48, -0.35);
    bsGroup.position.set(-10.8, -0.02, 15.85);
    root.add(bsGroup);

    // Opposite Sidewalk Park Bench + Curbside Red Fire Hydrant
    addBox(root, 1.85, 0.09, 0.48, mat.oak, 8.8, 0.44, 15.65, { cast: true });
    addBox(root, 1.85, 0.42, 0.08, mat.oak, 8.8, 0.68, 15.85);
    addBox(root, 0.1, 0.44, 0.42, mat.charcoal, 8.05, 0.22, 15.65);
    addBox(root, 0.1, 0.44, 0.42, mat.charcoal, 9.55, 0.22, 15.65);
    const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.35 });
    const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.62, 10), hydrantMat);
    hBody.position.set(6.3, 0.31, 10.18);
    root.add(hBody);
    const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hydrantMat);
    hCap.position.set(6.3, 0.62, 10.18);
    root.add(hCap);

    // Blinking Yellow Street Caution Beacon on right sidewalk corner
    addBox(root, 0.12, 2.85, 0.12, mat.charcoal, 11.4, 1.42, 10.22);
    addBox(root, 0.34, 0.56, 0.26, mat.charcoal, 11.4, 2.75, 10.22);
    cautionBeaconMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), cautionBeaconMat);
    beaconBulb.position.set(11.4, 2.75, 10.36);
    root.add(beaconBulb);

    // --- Dynamic Illuminated FOR SALE / TO LET Signboard Outside Gate ---
    const isRent = String(signInfo?.listingType || 'sale').toLowerCase() === 'rent';
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 300;
    const sctx = signCanvas.getContext('2d');
    const bgGrad = sctx.createLinearGradient(0, 0, 512, 300);
    if (isRent) {
      bgGrad.addColorStop(0, '#065f46');
      bgGrad.addColorStop(1, '#047857');
    } else {
      bgGrad.addColorStop(0, '#991b1b');
      bgGrad.addColorStop(1, '#c2410c');
    }
    sctx.fillStyle = bgGrad;
    sctx.fillRect(0, 0, 512, 300);
    // Crisp gold inner border
    sctx.strokeStyle = '#fde68a';
    sctx.lineWidth = 12;
    sctx.strokeRect(14, 14, 484, 272);
    // Subtle dark footer ribbon
    sctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    sctx.fillRect(20, 202, 472, 78);
    // Big bold header text
    sctx.fillStyle = '#ffffff';
    sctx.font = 'bold 88px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(isRent ? 'TO LET' : 'FOR SALE', 256, 114);
    // Subtle BHK / Property tag
    if (signInfo?.badge) {
      sctx.fillStyle = '#fef3c7';
      sctx.font = 'bold 28px sans-serif';
      sctx.fillText(String(signInfo.badge).slice(0, 26).toUpperCase(), 256, 178);
    }
    // Bottom price / CTA
    sctx.fillStyle = '#fef08a';
    sctx.font = 'bold 34px sans-serif';
    const bottomText = signInfo?.priceText
      ? `${signInfo.priceText}`
      : isRent
        ? 'CALL OWNER · VISIT'
        : 'DIRECT OWNER · VISIT';
    sctx.fillText(String(bottomText).slice(0, 24), 256, 242);

    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signGroup = new THREE.Group();
    // Sturdy twin steel posts planted just right of the open gate facing the street
    addBox(signGroup, 0.1, 2.35, 0.1, mat.charcoal, -0.78, 1.15, 0, { cast: true });
    addBox(signGroup, 0.1, 2.35, 0.1, mat.charcoal, 0.78, 1.15, 0, { cast: true });
    // Sign frame box + crisp gold trim
    addBox(signGroup, 1.92, 1.14, 0.12, mat.charcoal, 0, 1.95, 0, { cast: true });
    addBox(signGroup, 1.98, 0.06, 0.15, mat.gold, 0, 2.54, 0);
    addBox(signGroup, 1.98, 0.06, 0.15, mat.gold, 0, 1.36, 0);
    // Front & back readable faces
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.04), signFaceMat);
    frontFace.position.set(0, 1.95, 0.066);
    signGroup.add(frontFace);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.04), signFaceMat);
    backFace.position.set(0, 1.95, -0.066);
    backFace.rotation.y = Math.PI;
    signGroup.add(backFace);
    // Warm top downlight strip so it glows at night
    addBox(signGroup, 1.1, 0.06, 0.18, mat.glowWarm, 0, 2.58, 0.12);
    signGroup.position.set(4.1, 0, 9.48);
    signGroup.rotation.y = -0.14;
    root.add(signGroup);

    // --- Neighboring Houses & Across-the-Street Residences ---
    const addNeighborHouse = (nx, nz, rotY, wallHex, trimHex, roofHex, pitched = false) => {
      const nh = new THREE.Group();
      const wMat = new THREE.MeshLambertMaterial({ color: wallHex });
      const tMat = new THREE.MeshLambertMaterial({ color: trimHex });
      const rMat = new THREE.MeshLambertMaterial({ color: roofHex });
      const winMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.72 });

      // Yard & low boundary wall
      addBox(nh, 9.6, 0.14, 8.8, mat.grass, 0, -0.04, 0);
      addBox(nh, 9.6, 0.9, 0.22, wMat, 0, 0.45, 4.35);
      addBox(nh, 9.68, 0.1, 0.28, tMat, 0, 0.94, 4.35);
      // Main 2-story structure
      addBox(nh, 7.2, 2.55, 5.4, wMat, 0, 1.28, -0.4, { cast: true });
      addBox(nh, 7.0, 2.45, 5.2, wMat, 0, 3.78, -0.4, { cast: true });
      // Porch overhang + twin entry columns + front gate pillars
      addBox(nh, 3.0, 0.16, 1.45, tMat, 0, 2.45, 2.85);
      addBox(nh, 0.16, 2.42, 0.16, tMat, -1.25, 1.21, 3.35);
      addBox(nh, 0.16, 2.42, 0.16, tMat, 1.25, 1.21, 3.35);
      addBox(nh, 0.42, 1.38, 0.42, tMat, -1.65, 0.69, 4.35);
      addBox(nh, 0.42, 1.38, 0.42, tMat, 1.65, 0.69, 4.35);
      // Balcony slab & rail
      addBox(nh, 3.8, 0.16, 1.15, tMat, 0, 2.6, 2.6);
      addBox(nh, 3.8, 0.75, 0.06, mat.glass, 0, 3.04, 3.12);
      // Lit windows (front & side)
      for (const wx of [-2.1, 2.1]) {
        addBox(nh, 1.35, 1.1, 0.08, winMat, wx, 1.45, 2.32);
        addBox(nh, 1.35, 1.05, 0.08, winMat, wx, 3.88, 2.22);
      }
      addBox(nh, 1.2, 2.0, 0.1, tMat, 0, 1.0, 2.32);
      if (pitched) {
        const slopeG = new THREE.BoxGeometry(7.9, 0.2, 3.4);
        const fs = new THREE.Mesh(slopeG, rMat);
        fs.position.set(0, 5.75, 1.2);
        fs.rotation.x = 0.5;
        nh.add(fs);
        const bs = new THREE.Mesh(slopeG, rMat);
        bs.position.set(0, 5.75, -2.0);
        bs.rotation.x = -0.5;
        nh.add(bs);
      } else {
        addBox(nh, 7.6, 0.22, 5.8, rMat, 0, 5.1, -0.4);
        addBox(nh, 7.6, 0.28, 0.14, tMat, 0, 5.32, 2.45);
        // Modern rooftop solar panel array
        const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.22, metalness: 0.65 });
        for (const sx of [-1.4, 1.2]) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.35), solarMat);
          sp.position.set(sx, 5.45, -1.1);
          sp.rotation.x = 0.28;
          nh.add(sp);
        }
      }
      nh.position.set(nx, 0, nz);
      nh.rotation.y = rotY;
      root.add(nh);
    };
    addNeighborHouse(-14.6, 1.2, 0.04, 0xf6efe4, 0x3b6052, 0x9c4a32, true);
    addNeighborHouse(16.2, 1.2, -0.04, 0xeaf0f6, 0x2c4a6b, 0x263447, false);
    addNeighborHouse(-14.5, 21.8, Math.PI, 0xf2ece1, 0x6b4c35, 0x3f4e5e, false);
    addNeighborHouse(15.2, 21.8, Math.PI, 0xeee6d8, 0x4b5d4e, 0x8f3f2b, true);

    // Extra avenue trees lining the opposite sidewalk (away from main house sightline)
    addTree(-11.5, 16.6, 0.92);
    addTree(11.8, 16.6, 0.96);
    addTree(-21.5, 10.6, 1.05);
    addTree(22.0, 10.6, 1.02);

    // --- Realistic Vehicles (Cars & Scooter/Bike) ---
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12);
    wheelGeo.rotateX(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.22, 8);
    rimGeo.rotateX(Math.PI / 2);
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x15181e });
    const rimMat = new THREE.MeshPhongMaterial({ color: 0xdbe2ea, shininess: 70 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff6cc });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    const carGlassMat = new THREE.MeshLambertMaterial({ color: 0x1e3a5f });

    const createCar = (colorHex, isSuv = false) => {
      const car = new THREE.Group();
      const bodyMat = new THREE.MeshPhongMaterial({ color: colorHex, shininess: 85 });
      const bodyH = isSuv ? 0.62 : 0.48;
      const len = isSuv ? 3.55 : 3.35;
      addBox(car, len, bodyH, 1.48, bodyMat, 0, 0.28 + bodyH / 2, 0, { cast: true });
      addBox(car, isSuv ? 2.15 : 1.72, isSuv ? 0.58 : 0.44, 1.32, bodyMat, isSuv ? -0.18 : -0.12, 0.28 + bodyH + (isSuv ? 0.28 : 0.2), 0);
      addBox(car, isSuv ? 2.0 : 1.56, isSuv ? 0.42 : 0.34, 1.35, carGlassMat, isSuv ? -0.18 : -0.12, 0.28 + bodyH + (isSuv ? 0.28 : 0.2), 0);
      // Roof rails on SUV
      if (isSuv) {
        addBox(car, 1.75, 0.06, 0.06, rimMat, -0.22, 0.28 + bodyH + 0.6, -0.52);
        addBox(car, 1.75, 0.06, 0.06, rimMat, -0.22, 0.28 + bodyH + 0.6, 0.52);
      }
      // Headlights (+X front) & Taillights (-X rear) + Soft Projected Beam Cones!
      for (const lz of [-0.46, 0.46]) {
        addBox(car, 0.08, 0.14, 0.28, headLightMat, len / 2 + 0.01, 0.52, lz);
        addBox(car, 0.08, 0.12, 0.32, tailLightMat, -len / 2 - 0.01, 0.56, lz);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xfff5cc,
          transparent: true,
          opacity: 0.06,
          depthWrite: false,
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.8, 10, 1, true), beamMat);
        beam.rotation.z = Math.PI / 2;
        beam.position.set(len / 2 + 1.42, 0.46, lz);
        car.add(beam);
        headlightCones.push(beamMat);
      }
      const wheels = [];
      for (const wx of [-1.02, 1.02]) {
        for (const wz of [-0.72, 0.72]) {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(wx, 0.28, wz);
          const rim = new THREE.Mesh(rimGeo, rimMat);
          w.add(rim);
          car.add(w);
          wheels.push(w);
        }
      }
      car.userData.wheels = wheels;
      return car;
    };

    // Moving Crimson Sedan (left -> right on near lane)
    const car1 = createCar(0xd63638, false);
    car1.position.set(-14, -0.09, 11.75);
    root.add(car1);
    movingVehicles.push({ mesh: car1, speed: 5.2, dir: 1, minX: -28, maxX: 28, wheels: car1.userData.wheels });

    // Moving Pearl-White SUV (right -> left on far lane)
    const car2 = createCar(0xf8fafc, true);
    car2.position.set(16, -0.09, 13.45);
    car2.rotation.y = Math.PI;
    root.add(car2);
    movingVehicles.push({ mesh: car2, speed: 4.3, dir: -1, minX: -28, maxX: 28, wheels: car2.userData.wheels });

    // Parked Teal Hatchback near opposite curb
    const parkedCar = createCar(0x0d9488, false);
    parkedCar.position.set(-8.6, -0.09, 14.0);
    parkedCar.rotation.y = Math.PI;
    root.add(parkedCar);

    // Moving Commuter Bike / Scooter with Helmeted Rider!
    const bike = new THREE.Group();
    const bikeBodyMat = new THREE.MeshPhongMaterial({ color: 0x0284c7, shininess: 90 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xe6b89c });
    const helmetMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 95 });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
    const pantMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const bWheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10);
    bWheelGeo.rotateX(Math.PI / 2);
    const bw1 = new THREE.Mesh(bWheelGeo, tireMat);
    bw1.position.set(-0.48, 0.22, 0);
    const bw2 = new THREE.Mesh(bWheelGeo, tireMat);
    bw2.position.set(0.48, 0.22, 0);
    bike.add(bw1, bw2);
    addBox(bike, 0.92, 0.28, 0.24, bikeBodyMat, 0, 0.42, 0, { cast: true });
    addBox(bike, 0.14, 0.56, 0.12, mat.charcoal, 0.36, 0.72, 0);
    addBox(bike, 0.08, 0.08, 0.54, mat.charcoal, 0.36, 0.98, 0);
    addBox(bike, 0.08, 0.11, 0.14, headLightMat, 0.46, 0.74, 0);
    addBox(bike, 0.07, 0.09, 0.12, tailLightMat, -0.49, 0.52, 0);
    // Rider
    addBox(bike, 0.28, 0.48, 0.3, shirtMat, -0.05, 0.96, 0);
    addBox(bike, 0.14, 0.36, 0.14, pantMat, -0.1, 0.58, -0.14);
    addBox(bike, 0.14, 0.36, 0.14, pantMat, -0.1, 0.58, 0.14);
    const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), helmetMat);
    riderHead.position.set(-0.03, 1.34, 0);
    bike.add(riderHead);
    bike.position.set(-4, -0.09, 10.95);
    root.add(bike);
    movingVehicles.push({ mesh: bike, speed: 6.4, dir: 1, minX: -28, maxX: 28, wheels: [bw1, bw2] });

    // --- Walking People on Both Sidewalks ---
    const createPerson = (shirtHex, pantsHex) => {
      const person = new THREE.Group();
      const sMat = new THREE.MeshLambertMaterial({ color: shirtHex });
      const pMat = new THREE.MeshLambertMaterial({ color: pantsHex });
      const legGeo = new THREE.BoxGeometry(0.14, 0.58, 0.14);
      const armGeo = new THREE.BoxGeometry(0.11, 0.48, 0.11);

      const leftLeg = new THREE.Mesh(legGeo, pMat);
      leftLeg.position.set(0, 0.29, -0.09);
      const rightLeg = new THREE.Mesh(legGeo, pMat);
      rightLeg.position.set(0, 0.29, 0.09);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.36), sMat);
      torso.position.set(0, 0.86, 0);
      torso.castShadow = !isLowPower;
      const leftArm = new THREE.Mesh(armGeo, sMat);
      leftArm.position.set(0, 0.84, -0.25);
      const rightArm = new THREE.Mesh(armGeo, sMat);
      rightArm.position.set(0, 0.84, 0.25);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), skinMat);
      head.position.set(0, 1.32, 0);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.156, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), tireMat);
      hair.position.set(0, 1.35, 0);

      person.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair);
      return { group: person, leftLeg, rightLeg, leftArm, rightArm };
    };

    const pedDefs = [
      { x: -10.5, z: 9.75, dir: 1, speed: 1.15, shirt: 0x0ea5e9, pants: 0x1e293b, phase: 0 },
      { x: 9.2, z: 9.85, dir: -1, speed: 1.0, shirt: 0xec4899, pants: 0x334155, phase: 1.7 },
      { x: -2.0, z: 15.1, dir: 1, speed: 1.25, shirt: 0xf59e0b, pants: 0x1e3a5f, phase: 0.9 },
      { x: 11.4, z: 15.35, dir: -1, speed: 1.08, shirt: 0x10b981, pants: 0x1e293b, phase: 2.6 },
    ];
    pedDefs.forEach((pd) => {
      const p = createPerson(pd.shirt, pd.pants);
      p.group.position.set(pd.x, -0.02, pd.z);
      p.group.rotation.y = pd.dir === 1 ? 0 : Math.PI;
      root.add(p.group);
      walkingPeople.push({ ...p, dir: pd.dir, speed: pd.speed, phase: pd.phase, minX: -24, maxX: 24 });
    });

    // --- Cute Animated Pet Dog trotting along near sidewalk ---
    const dog = new THREE.Group();
    const dogFur = new THREE.MeshLambertMaterial({ color: 0xc88a4b });
    addBox(dog, 0.56, 0.24, 0.22, dogFur, 0, 0.3, 0, { cast: true });
    addBox(dog, 0.2, 0.2, 0.2, dogFur, 0.32, 0.44, 0);
    addBox(dog, 0.12, 0.08, 0.1, mat.charcoal, 0.44, 0.4, 0);
    addBox(dog, 0.06, 0.1, 0.05, mat.charcoal, 0.26, 0.52, -0.09);
    addBox(dog, 0.06, 0.1, 0.05, mat.charcoal, 0.26, 0.52, 0.09);
    const dogTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), dogFur);
    dogTail.position.set(-0.32, 0.42, 0);
    dogTail.rotation.z = 0.65;
    dog.add(dogTail);
    for (const [lx, lz] of [[-0.19, -0.07], [-0.19, 0.07], [0.19, -0.07], [0.19, 0.07]]) {
      addBox(dog, 0.07, 0.22, 0.07, dogFur, lx, 0.11, lz);
    }
    dog.position.set(-9.4, -0.02, 9.48);
    root.add(dog);
    walkingDog = { group: dog, tail: dogTail, dir: 1, speed: 1.15, minX: -24, maxX: 24 };

    // --- Second Moving Vehicle: Coral-Red Delivery Scooter with Cargo Box (far lane) ---
    const dBike = new THREE.Group();
    const dBodyMat = new THREE.MeshPhongMaterial({ color: 0xef4444, shininess: 90 });
    const dBoxMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const dWheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10);
    dWheelGeo.rotateX(Math.PI / 2);
    const dbw1 = new THREE.Mesh(dWheelGeo, tireMat);
    dbw1.position.set(-0.48, 0.22, 0);
    const dbw2 = new THREE.Mesh(dWheelGeo, tireMat);
    dbw2.position.set(0.48, 0.22, 0);
    dBike.add(dbw1, dbw2);
    addBox(dBike, 0.92, 0.28, 0.24, dBodyMat, 0, 0.42, 0, { cast: true });
    addBox(dBike, 0.44, 0.42, 0.44, dBoxMat, -0.44, 0.78, 0, { cast: true });
    addBox(dBike, 0.14, 0.56, 0.12, mat.charcoal, 0.36, 0.72, 0);
    addBox(dBike, 0.08, 0.08, 0.54, mat.charcoal, 0.36, 0.98, 0);
    addBox(dBike, 0.08, 0.11, 0.14, headLightMat, 0.46, 0.74, 0);
    addBox(dBike, 0.07, 0.09, 0.12, tailLightMat, -0.49, 0.52, 0);
    addBox(dBike, 0.26, 0.46, 0.28, mat.charcoal, -0.02, 0.94, 0);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), dBoxMat);
    dHead.position.set(0.0, 1.32, 0);
    dBike.add(dHead);
    dBike.position.set(12, -0.09, 14.12);
    dBike.rotation.y = Math.PI;
    root.add(dBike);
    movingVehicles.push({ mesh: dBike, speed: 5.8, dir: -1, minX: -28, maxX: 28, wheels: [dbw1, dbw2] });

    // --- Street-Name Signpost ("NESTVIEW AVENUE") beside crosswalk ---
    const stCanvas = document.createElement('canvas');
    stCanvas.width = 512;
    stCanvas.height = 112;
    const stCtx = stCanvas.getContext('2d');
    stCtx.fillStyle = '#065f46';
    stCtx.fillRect(0, 0, 512, 112);
    stCtx.strokeStyle = '#ffffff';
    stCtx.lineWidth = 6;
    stCtx.strokeRect(8, 8, 496, 96);
    stCtx.fillStyle = '#ffffff';
    stCtx.font = 'bold 42px sans-serif';
    stCtx.textAlign = 'center';
    stCtx.textBaseline = 'middle';
    stCtx.fillText('NESTVIEW AVENUE', 256, 56);
    const stTex = new THREE.CanvasTexture(stCanvas);
    stTex.colorSpace = THREE.SRGBColorSpace;
    const stMat = new THREE.MeshBasicMaterial({ map: stTex });
    addBox(root, 0.08, 2.75, 0.08, mat.charcoal, -7.25, 1.35, 10.22);
    const stBoard = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.05), stMat);
    stBoard.position.set(-7.25, 2.65, 10.22);
    root.add(stBoard);

    // --- Overhead Utility Poles & Sagging Power Lines (far sidewalk depth!) ---
    const wireMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.55 });
    const poleXs = [-20, -4, 12, 26];
    for (const px of poleXs) {
      addBox(root, 0.16, 5.8, 0.16, mat.charcoal, px, 2.85, 16.15);
      addBox(root, 1.35, 0.09, 0.09, mat.charcoal, px, 5.55, 16.15);
    }
    for (let i = 0; i < poleXs.length - 1; i++) {
      for (const zOff of [-0.45, 0.45]) {
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const wx = THREE.MathUtils.lerp(poleXs[i], poleXs[i + 1], t);
          const sag = Math.sin(t * Math.PI) * 0.42;
          pts.push(new THREE.Vector3(wx, 5.52 - sag, 16.15 + zOff));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        root.add(new THREE.Line(geo, wireMat));
      }
    }

    // --- Storm Drain Grates + Painted Curb Warning Stripes + Trash Bin ---
    for (const gx of [-11.8, -1.6, 8.2]) {
      addBox(root, 0.72, 0.03, 0.44, mat.charcoal, gx, -0.09, 10.65);
      addBox(root, 0.72, 0.03, 0.44, mat.charcoal, gx, -0.09, 14.55);
    }
    // Yellow/Black curb caution stripes near driveway apron
    for (let s = 0; s < 6; s++) {
      const col = s % 2 === 0 ? 0xfacc15 : 0x1e293b;
      addBox(root, 0.42, 0.15, 0.12, new THREE.MeshLambertMaterial({ color: col }), -3.8 - s * 0.42, -0.08, 10.55);
      addBox(root, 0.42, 0.15, 0.12, new THREE.MeshLambertMaterial({ color: col }), 3.8 + s * 0.42, -0.08, 10.55);
    }
    // Street Trash Bin beside Bus Stop
    addBox(root, 0.42, 0.78, 0.42, mat.violet, -8.35, 0.37, 15.65, { cast: true });
    addBox(root, 0.48, 0.09, 0.48, mat.charcoal, -8.35, 0.79, 15.65);

    // --- Classic Indian Yellow-Green Auto-Rickshaw (3-Wheeler!) ---
    const auto = new THREE.Group();
    const autoGreen = new THREE.MeshPhongMaterial({ color: 0x15803d, shininess: 80 });
    const autoYellow = new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 85 });
    const autoTop = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const aWheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10);
    aWheelGeo.rotateX(Math.PI / 2);
    const awFront = new THREE.Mesh(aWheelGeo, tireMat);
    awFront.position.set(0.82, 0.2, 0);
    const awRL = new THREE.Mesh(aWheelGeo, tireMat);
    awRL.position.set(-0.62, 0.2, -0.52);
    const awRR = new THREE.Mesh(aWheelGeo, tireMat);
    awRR.position.set(-0.62, 0.2, 0.52);
    auto.add(awFront, awRL, awRR);
    addBox(auto, 1.85, 0.52, 1.12, autoGreen, -0.05, 0.46, 0, { cast: true });
    addBox(auto, 0.55, 0.54, 1.04, autoYellow, 0.62, 0.72, 0);
    addBox(auto, 1.72, 0.12, 1.16, autoTop, -0.06, 1.56, 0, { cast: true });
    addBox(auto, 1.1, 0.42, 1.08, autoYellow, -0.45, 0.96, 0);
    addBox(auto, 0.08, 0.58, 0.98, carGlassMat, 0.66, 1.24, 0);
    addBox(auto, 0.08, 0.14, 0.16, headLightMat, 0.93, 0.54, 0);
    addBox(auto, 0.07, 0.1, 0.18, tailLightMat, -0.99, 0.52, -0.35);
    addBox(auto, 0.07, 0.1, 0.18, tailLightMat, -0.99, 0.52, 0.35);
    // Support rods
    for (const [rx, rz] of [[0.62, -0.5], [0.62, 0.5], [-0.85, -0.5], [-0.85, 0.5]]) {
      addBox(auto, 0.05, 0.85, 0.05, mat.charcoal, rx, 1.14, rz);
    }
    auto.position.set(4.5, -0.09, 12.1);
    root.add(auto);
    movingVehicles.push({ mesh: auto, speed: 3.9, dir: 1, minX: -28, maxX: 28, wheels: [awFront, awRL, awRR] });

    // --- Road Speed Bump Ahead of Crosswalk ---
    for (let s = 0; s < 5; s++) {
      const col = s % 2 === 0 ? 0xfacc15 : 0x1e293b;
      addBox(root, 0.48, 0.08, 0.82, new THREE.MeshLambertMaterial({ color: col }), -3.4, -0.09, 10.95 + s * 0.82);
    }

    // --- Roadside Coffee / Juice Kiosk Cart (far-right sidewalk) ---
    const kGroup = new THREE.Group();
    addBox(kGroup, 2.2, 0.95, 1.15, mat.oak, 0, 0.48, 0, { cast: true });
    addBox(kGroup, 2.35, 0.08, 1.28, mat.marble, 0, 0.98, 0);
    for (const kx of [-1.0, 1.0]) {
      addBox(kGroup, 0.08, 1.25, 0.08, mat.charcoal, kx, 1.6, -0.46);
      addBox(kGroup, 0.08, 1.25, 0.08, mat.charcoal, kx, 1.6, 0.46);
    }
    for (let st = 0; st < 5; st++) {
      const stripeCol = st % 2 === 0 ? 0xea580c : 0xffffff;
      addBox(kGroup, 0.48, 0.14, 1.55, new THREE.MeshLambertMaterial({ color: stripeCol }), -0.96 + st * 0.48, 2.22, 0);
    }
    addBox(kGroup, 0.18, 0.18, 0.18, mat.glowWarm, 0, 2.02, -0.15);
    kGroup.position.set(13.8, -0.02, 16.0);
    root.add(kGroup);

    // --- Distant Soft City Skyline Silhouettes Behind Hills ---
    const skyBuildMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const skyWinMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.45 });
    const skylineSpecs = [
      [-26, -46, 3.8, 14],
      [-20, -48, 3.2, 19],
      [-14, -47, 4.0, 12],
      [14, -49, 3.6, 17],
      [21, -46, 4.4, 22],
      [28, -48, 3.4, 15],
    ];
    skylineSpecs.forEach(([sx, sz, sw, sh]) => {
      addBox(root, sw, sh, 3.2, skyBuildMat, sx, sh / 2 - 0.5, sz);
      addBox(root, sw * 0.65, sh * 0.62, 0.1, skyWinMat, sx, sh * 0.56, sz + 1.65);
    });

    // --- Animated Garden Fireflies (sparkling at Sunset & Night!) ---
    const ffCount = 42;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * 18;
      ffPos[i * 3 + 1] = 0.6 + Math.random() * 2.8;
      ffPos[i * 3 + 2] = 4.5 + Math.random() * 5.2;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({ color: 0xfef08a, size: 0.16, transparent: true, opacity: 0, depthWrite: false });
    fireflies = new THREE.Points(ffGeo, ffMat);
    root.add(fireflies);

    // --- Visible Sun & Moon Sky Orbs handled globally with photorealistic rigs ---

    // --- Modern City Transit Bus (Blue & White) cruising on far lane! ---
    const bus = new THREE.Group();
    const busBlue = new THREE.MeshPhongMaterial({ color: 0x0284c7, shininess: 80 });
    const busWhite = new THREE.MeshPhongMaterial({ color: 0xf8fafc, shininess: 80 });
    const busWinMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 });
    addBox(bus, 7.2, 1.95, 1.88, busWhite, 0, 1.28, 0, { cast: true });
    addBox(bus, 7.24, 0.62, 1.9, busBlue, 0, 0.62, 0);
    addBox(bus, 7.26, 0.14, 1.92, busBlue, 0, 2.26, 0);
    // Passenger window strip + windshield
    for (let wx = -2.4; wx <= 2.4; wx += 1.2) {
      addBox(bus, 0.96, 0.72, 1.94, busWinMat, wx, 1.62, 0);
    }
    addBox(bus, 0.1, 0.92, 1.72, carGlassMat, 3.6, 1.56, 0);
    for (const lz of [-0.62, 0.62]) {
      addBox(bus, 0.08, 0.18, 0.3, headLightMat, 3.64, 0.64, lz);
      addBox(bus, 0.08, 0.22, 0.26, tailLightMat, -3.64, 0.68, lz);
    }
    const busWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
    busWheelGeo.rotateX(Math.PI / 2);
    const busWheels = [];
    for (const wx of [-2.25, 2.25]) {
      for (const wz of [-0.9, 0.9]) {
        const w = new THREE.Mesh(busWheelGeo, tireMat);
        w.position.set(wx, 0.36, wz);
        bus.add(w);
        busWheels.push(w);
      }
    }
    bus.position.set(-18, -0.09, 13.45);
    bus.rotation.y = Math.PI;
    root.add(bus);
    movingVehicles.push({ mesh: bus, speed: 3.1, dir: -1, minX: -32, maxX: 32, wheels: busWheels });

    // --- Home EV Charger Pillar beside Driveway ---
    addBox(root, 0.22, 1.22, 0.2, mat.stucco, -2.35, 0.61, 4.65, { cast: true });
    addBox(root, 0.24, 0.1, 0.22, mat.cyanGlow, -2.35, 1.06, 4.65);
    addBox(root, 0.08, 0.42, 0.08, mat.charcoal, -2.35, 0.62, 4.76);

    // --- Gently Swaying Front Garden Swing Frame ---
    const swGroup = new THREE.Group();
    for (const sx of [-1.0, 1.0]) {
      addBox(swGroup, 0.1, 1.95, 0.1, mat.cedar, sx, 0.96, 0, { cast: true });
    }
    addBox(swGroup, 2.2, 0.12, 0.12, mat.cedar, 0, 1.94, 0);
    swingSeat = new THREE.Group();
    swingSeat.position.set(0, 1.9, 0);
    addBox(swingSeat, 0.04, 1.25, 0.04, mat.charcoal, -0.58, -0.62, 0);
    addBox(swingSeat, 0.04, 1.25, 0.04, mat.charcoal, 0.58, -0.62, 0);
    addBox(swingSeat, 1.32, 0.1, 0.52, mat.oak, 0, -1.25, 0);
    addBox(swingSeat, 1.32, 0.42, 0.1, mat.orange, 0, -1.04, -0.22);
    swGroup.add(swingSeat);
    swGroup.position.set(5.4, 0, 6.2);
    swGroup.rotation.y = -0.35;
    root.add(swGroup);

    // --- Animated Garden Butterflies fluttering around Front Flowers ---
    const bfColors = [0xfacc15, 0xf472b6, 0x38bdf8, 0xfb923c, 0xc084fc, 0x4ade80];
    for (let i = 0; i < bfColors.length; i++) {
      const bf = new THREE.Group();
      const bMat = new THREE.MeshBasicMaterial({ color: bfColors[i], side: THREE.DoubleSide });
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), bMat);
      lw.position.x = -0.08;
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), bMat);
      rw.position.x = 0.08;
      bf.add(lw, rw);
      const baseX = -5.2 + i * 1.9;
      const baseZ = 6.2 + (i % 2) * 1.8;
      bf.position.set(baseX, 1.15, baseZ);
      root.add(bf);
      butterflies.push({ group: bf, lw, rw, baseX, baseZ, phase: i * 1.3 });
    }

    // --- Distant Cruising Airplane with Wingtip Navigation Lights ---
    const planeG = new THREE.Group();
    const pWhite = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.8, 8), pWhite);
    pBody.rotation.z = Math.PI / 2;
    planeG.add(pBody);
    addBox(planeG, 0.55, 0.08, 3.2, pWhite, 0, 0, 0);
    addBox(planeG, 0.45, 0.65, 0.08, pWhite, -1.25, 0.35, 0);
    const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    navRed.position.set(0, 0, -1.62);
    const navGreen = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    navGreen.position.set(0, 0, 1.62);
    planeG.add(navRed, navGreen);
    planeG.position.set(-28, 22, -22);
    root.add(planeG);
    airplane = planeG;

    // --- Soft Rainbow Arc (appears softly in Morning / Rain weather!) ---
    rainbowGroup = new THREE.Group();
    const rbColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x8b5cf6];
    rbColors.forEach((col, idx) => {
      const rMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(28 - idx * 0.72, 0.32, 8, 42, Math.PI),
        rMat
      );
      rainbowGroup.add(arc);
    });
    rainbowGroup.position.set(0, -2, -38);
    root.add(rainbowGroup);

    // --- Animated Hot-Air Balloon drifting over the distant hills! ---
    const balG = new THREE.Group();
    const balBody = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 16, 14),
      new THREE.MeshLambertMaterial({ color: 0xf97316 })
    );
    balBody.scale.set(1, 1.22, 1);
    balBody.position.y = 2.6;
    const balStripe = new THREE.Mesh(
      new THREE.TorusGeometry(1.98, 0.28, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    balStripe.rotation.x = Math.PI / 2;
    balStripe.position.y = 2.55;
    const balBasket = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.72, 0.92),
      new THREE.MeshLambertMaterial({ color: 0x78350f })
    );
    balBasket.position.y = -0.35;
    const balBurner = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    balBurner.position.y = 0.25;
    balG.add(balBody, balStripe, balBasket, balBurner);
    balG.position.set(-22, 16.5, -26);
    root.add(balG);
    hotAirBalloon = balG;

    // --- Rooftop Solar Panel Array & Satellite Dish ---
    const roofSolarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.2, metalness: 0.7 });
    for (const sx of [-3.1, -1.35]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.15), roofSolarMat);
      sp.position.set(sx, ROOF_Y + 0.36, -1.85);
      sp.rotation.x = 0.3;
      roofGroup.add(sp);
    }
    const satDish = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2),
      mat.stucco
    );
    satDish.position.set(4.15, ROOF_Y + 0.55, -2.65);
    satDish.rotation.set(-0.6, -0.5, 0);
    roofGroup.add(satDish);

    // --- Cycling Red / Amber / Green Traffic Signal at Right Intersection ---
    addBox(root, 0.14, 3.6, 0.14, mat.charcoal, -13.2, 1.8, 10.2);
    addBox(root, 0.42, 1.08, 0.32, mat.charcoal, -13.2, 3.15, 10.2);
    [0xef4444, 0xfacc15, 0x22c55e].forEach((hex, idx) => {
      const tm = new THREE.MeshBasicMaterial({ color: hex });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), tm);
      bulb.position.set(-13.2, 3.45 - idx * 0.3, 10.38);
      root.add(bulb);
      trafficLights.push(tm);
    });

    // --- Painted Bicycle Lane Strip along Near Side of Avenue ---
    addBox(root, 58, 0.09, 0.09, laneMat, 0.5, -0.134, 10.85);

    // --- Backyard BBQ Grill with Gentle Animated Smoke Puffs ---
    addBox(root, 0.92, 0.88, 0.54, mat.charcoal, 2.35, 0.44, -4.85, { cast: true });
    addBox(root, 0.96, 0.08, 0.58, mat.steel, 2.35, 0.9, -4.85);
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.42, depthWrite: false });
    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16 + s * 0.05, 8, 8), smokeMat);
      puff.position.set(2.35 + (s % 2 === 0 ? 0.06 : -0.06), 1.15 + s * 0.38, -4.85);
      root.add(puff);
      bbqSmoke.push({ mesh: puff, baseY: 1.08, phase: s * 0.85 });
    }

    // --- Floating Turquoise/Coral Pool Ring Bobbing on the Swimming Pool ---
    poolFloat = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.14, 10, 18),
      new THREE.MeshPhongMaterial({ color: 0xf43f5e, shininess: 90 })
    );
    poolFloat.rotation.x = Math.PI / 2;
    poolFloat.position.set(6.05, 0.16, 1.35);
    root.add(poolFloat);

    // --- Front Door Welcome Mat & Twin Potted Entry Palms ---
    addBox(root, 1.35, 0.04, 0.72, mat.cedar, 0, 0.04, 3.62);
    for (const px of [-1.25, 1.25]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), mat.terracotta);
      pot.position.set(px, 0.21, 3.72);
      root.add(pot);
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mat.foliageLight);
      leaf.position.set(px, 0.68, 3.72);
      root.add(leaf);
    }

    // --- Warm Fairy String Lights Draped Along Front Compound Wall ---
    const fairyMat = new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.25 });
    fairyMats.push(fairyMat);
    for (let fx = -8.0; fx <= 9.6; fx += 0.65) {
      if (fx > -2.55 && fx < 2.55) continue; // keep gate opening clear
      const sag = Math.abs(Math.sin(fx * 0.9)) * 0.14;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), fairyMat);
      bulb.position.set(fx, 1.38 - sag, 9.18);
      root.add(bulb);
    }

    // --- Distant Hilltop Telecom Tower with Blinking Red Beacon ---
    addBox(root, 0.36, 4.6, 0.36, mat.charcoal, -8, 12.6, -40);
    towerBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    const tBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), towerBeaconMat);
    tBulb.position.set(-8, 15.1, -40);
    root.add(tBulb);

    // Distant scenic rolling hills wrapping smoothly around the horizon!
    const hillMat = new THREE.MeshLambertMaterial({ color: 0x6c9c78 });
    const hillSpecs = [
      [-32, -34, 18, 9.5],
      [-8, -40, 22, 11.5],
      [20, -36, 19, 10.2],
      [42, -24, 16, 8.2],
      [-42, -14, 15, 7.6],
    ];
    hillSpecs.forEach(([hx, hz, rad, hh]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(rad, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
      hill.scale.set(1.35, hh / rad, 0.85);
      hill.position.set(hx, -0.4, hz);
      root.add(hill);
    });

    // Animated soaring birds gliding gracefully in the sky
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    for (let b = 0; b < 5; b++) {
      const bg = new THREE.Group();
      const lw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.16), birdMat);
      lw.position.set(-0.22, 0, 0);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.16), birdMat);
      rw.position.set(0.22, 0, 0);
      bg.add(lw, rw);
      bg.position.set(-18 + b * 7.5, 11.5 + (b % 3) * 1.8, -10 - b * 2.5);
      root.add(bg);
      birds.push({ group: bg, lw, rw, speed: 1.5 + b * 0.25, phase: b * 1.4 });
    }
  }

  // --- Realistic Spinning 3D Ceiling Fans (Living Room & Master Bedroom) ---
  const addCeilingFan = (parent, fx, fy, fz) => {
    const fg = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), mat.charcoal);
    rod.position.y = 0.14;
    fg.add(rod);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 12), mat.steel);
    fg.add(hub);
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.14), mat.oak);
      blade.position.set(Math.cos(ang) * 0.48, -0.02, Math.sin(ang) * 0.48);
      blade.rotation.y = -ang;
      fg.add(blade);
    }
    const lightDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), mat.glowWarm);
    lightDisk.position.y = -0.07;
    fg.add(lightDisk);
    fg.position.set(fx, fy, fz);
    parent.add(fg);
    ceilingFans.push(fg);
  };
  addCeilingFan(root, -3.15, 2.46, 1.45);
  addCeilingFan(upperGroup, -3.45, 5.2, -1.2);

  // Keep empty group so legacy animation hooks remain harmless
  const orbGroup = new THREE.Group();
  root.add(orbGroup);

  // Warm Edison rooftop string light garland (looks magical at Sunset & Night!)
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const lx = THREE.MathUtils.lerp(-4.2, 4.2, t);
    const sag = Math.sin(t * Math.PI) * 0.32;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat.glowWarm);
    bulb.position.set(lx, ROOF_Y + 2.2 - sag, 3.12);
    roofGroup.add(bulb);
  }

  // Soft realistic drifting clouds are mounted globally on the scene
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
  root.add(cloudGroup);

  return {
    root,
    roofGroup,
    upperGroup,
    groundFurnish,
    upperFurnish,
    orbGroup,
    cloudGroup,
    cloudMat,
    poolWater,
    poolTex: texMaps.poolCaustic,
    glassMat: mat.glass,
    stuccoMat: mat.stucco,
    fabricMat: mat.violet,
    fabricSoftMat: mat.violetSoft,
    arrangeItems,
    colliders,
    movingVehicles,
    walkingPeople,
    headlightCones,
    birds,
    gateLeaves,
    ceilingFans,
    lampPools,
    cautionBeaconMat,
    fountainJet,
    walkingDog,
    fireflies,
    sunOrb,
    moonOrb,
    airplane,
    rainbowGroup,
    swingSeat,
    hotAirBalloon,
    poolFloat,
    bbqSmoke,
    trafficLights,
    butterflies,
    towerBeaconMat,
    fairyMats,
    tvMat: mat.tvGlow,
    disposeTextures,
  };
}

const HouseScene3D = forwardRef(function HouseScene3D(
  {
    expanded = false,
    viewMode = 'human', // 'human' | 'orbit'
    cutaway = false,
    activeSpot = 'foyer',
    scrollProgress = 0,
    stylePreset = 'modern-villa',
    showStreetGate = false,
    signInfo = null,
    lightingOverride = null,
    gateOpen = true,
    furnished = true,
    wallPaintColor = null,
    onRequestExpand,
    onSpotArrive,
  },
  ref
) {
  const { isDark } = useTheme();
  const { mood, isRaining } = useWeather();
  const containerRef = useRef(null);
  const stateRef = useRef({
    expanded,
    viewMode,
    cutaway,
    scrollProgress,
    isDark,
    mood,
    isRaining,
    lightingOverride,
    gateOpen,
    furnished,
    wallPaintColor,
    onRequestExpand,
    onSpotArrive,
  });

  // Live control refs updated imperatively from React buttons / mobile pad
  const moveKeysRef = useRef({ forward: false, back: false, left: false, right: false, fast: false });
  const teleportRef = useRef(null);
  const canvasRef = useRef(null);
  const arrangeRef = useRef(null);
  const fabricRef = useRef({ hex: null });
  const [fallback, setFallback] = useState(() => !detectWebGL());

  useEffect(() => {
    stateRef.current = { expanded, viewMode, cutaway, scrollProgress, isDark, mood, isRaining, lightingOverride, gateOpen, furnished, wallPaintColor, onRequestExpand, onSpotArrive };
  }, [expanded, viewMode, cutaway, scrollProgress, isDark, mood, isRaining, lightingOverride, gateOpen, furnished, wallPaintColor, onRequestExpand, onSpotArrive]);

  useImperativeHandle(ref, () => ({
    teleportTo(spotId) {
      const spot = HOUSE_SPOTS.find((s) => s.id === spotId);
      if (spot) {
        teleportRef.current = {
          pos: new THREE.Vector3(...spot.pos),
          yaw: spot.yaw,
          pitch: spot.pitch,
          id: spot.id,
        };
      }
    },
    setVirtualMove(dir, active) {
      if (dir in moveKeysRef.current) {
        moveKeysRef.current[dir] = active;
      }
    },
    captureSnapshot() {
      try {
        return canvasRef.current?.toDataURL('image/png') || null;
      } catch {
        return null;
      }
    },
    moveFurniture(id, dx, dz) {
      const item = arrangeRef.current?.[id];
      if (!item) return;
      item.targetX = THREE.MathUtils.clamp(item.targetX + dx, item.baseX - 1.65, item.baseX + 1.65);
      item.targetZ = THREE.MathUtils.clamp(item.targetZ + dz, item.baseZ - 1.65, item.baseZ + 1.65);
    },
    rotateFurniture(id, deltaRad) {
      const item = arrangeRef.current?.[id];
      if (!item) return;
      item.targetRotY += deltaRad;
    },
    setFurnitureColor(hex) {
      fabricRef.current.hex = hex || null;
    },
    resetFurniture() {
      const map = arrangeRef.current;
      if (map) {
        Object.values(map).forEach((item) => {
          item.targetX = item.baseX;
          item.targetZ = item.baseZ;
          item.targetRotY = 0;
        });
      }
      fabricRef.current.hex = null;
    },
  }));

  // Trigger teleport when activeSpot changes while in expanded human view
  useEffect(() => {
    if (!expanded || viewMode !== 'human') return;
    const spot = HOUSE_SPOTS.find((s) => s.id === activeSpot);
    if (spot) {
      teleportRef.current = {
        pos: new THREE.Vector3(...spot.pos),
        yaw: spot.yaw,
        pitch: spot.pitch,
        id: spot.id,
      };
    }
  }, [activeSpot, expanded, viewMode]);

  useEffect(() => {
    if (fallback || !containerRef.current) return undefined;

    const container = containerRef.current;
    const isReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowPower =
      window.innerWidth < 768 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowPower,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: isLowPower ? 'low-power' : 'high-performance',
      });
      canvasRef.current = renderer.domElement;
    } catch {
      queueMicrotask(() => setFallback(true));
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.0 : 1.5));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    if (!isLowPower) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
    }
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xecf3fa, 0.015);
    const skyDome = createSkyDome();
    scene.add(skyDome);

    const celestialTex = createCelestialTextures();

    // Night sky dome (midnight indigo gradient nested cleanly inside radius-62 base sky)
    const nightCanvas = document.createElement('canvas');
    nightCanvas.width = 4;
    nightCanvas.height = 128;
    const nctx = nightCanvas.getContext('2d');
    const ngrad = nctx.createLinearGradient(0, 0, 0, 128);
    ngrad.addColorStop(0.0, '#020614');
    ngrad.addColorStop(0.5, '#07152e');
    ngrad.addColorStop(1.0, '#12284c');
    nctx.fillStyle = ngrad;
    nctx.fillRect(0, 0, 4, 128);
    const nightSkyMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(nightCanvas),
      side: THREE.BackSide,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    const nightSkyDome = new THREE.Mesh(new THREE.SphereGeometry(58.5, 22, 14), nightSkyMat);
    scene.add(nightSkyDome);

    // Rich 750-star multi-color twinkling starfield visible down to the horizon!
    const starCount = 750;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xbae6fd),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xe0e7ff),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 42 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.49;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 1.5;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const col = starPalette[i % starPalette.length];
      starColors[i * 3] = col.r;
      starColors[i * 3 + 1] = col.g;
      starColors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Photorealistic tapered Shooting Star / Meteor streaking across the night sky
    const meteorMat = new THREE.SpriteMaterial({
      map: celestialTex.meteorTrail,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const meteor = new THREE.Sprite(meteorMat);
    meteor.scale.set(6.2, 0.72, 1);
    meteor.material.rotation = -0.34;
    scene.add(meteor);

    // --- Photorealistic Sun Rig (VISIBLE on Home, ALL pages & Explore 3D!) ---
    const realSunRig = new THREE.Group();
    const realSunMat = new THREE.MeshBasicMaterial({
      map: celestialTex.sunDisk,
      color: 0xfffdf5,
      transparent: true,
      opacity: 1,
      fog: false,
      depthWrite: false,
    });
    const realSunCore = new THREE.Mesh(new THREE.SphereGeometry(1.95, 28, 28), realSunMat);
    realSunRig.add(realSunCore);

    const realSunInnerMat = new THREE.SpriteMaterial({
      map: celestialTex.sunGlow,
      color: 0xffe6a3,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const realSunInner = new THREE.Sprite(realSunInnerMat);
    realSunInner.scale.set(14.5, 14.5, 1);
    realSunRig.add(realSunInner);

    const realSunOuterMat = new THREE.SpriteMaterial({
      map: celestialTex.sunGlow,
      color: 0xffc66d,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const realSunOuter = new THREE.Sprite(realSunOuterMat);
    realSunOuter.scale.set(28, 28, 1);
    realSunRig.add(realSunOuter);

    realSunRig.position.set(-12, 13.5, -28);
    scene.add(realSunRig);

    // --- Photorealistic Moon Rig (detailed maria & craters + soft Rayleigh halo!) ---
    const realMoonRig = new THREE.Group();
    const realMoonMat = new THREE.MeshStandardMaterial({
      map: celestialTex.moonSurface,
      color: 0xf1f5f9,
      roughness: 0.92,
      metalness: 0.0,
      emissive: new THREE.Color(0xcbd5e1),
      emissiveMap: celestialTex.moonSurface,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const realMoonCore = new THREE.Mesh(new THREE.SphereGeometry(2.05, 32, 24), realMoonMat);
    realMoonCore.rotation.y = 0.65;
    realMoonCore.rotation.z = 0.14;
    realMoonRig.add(realMoonCore);

    const moonHaloMat = new THREE.SpriteMaterial({
      map: celestialTex.moonHalo,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.scale.set(15.5, 15.5, 1);
    realMoonRig.add(moonHalo);

    realMoonRig.position.set(-11, 13.2, -27);
    scene.add(realMoonRig);

    // --- Soft Layered Volumetric-Style Drifting Clouds (global across ALL pages!) ---
    const realCloudGroup = new THREE.Group();
    const realCloudSprites = [];
    const realCloudDefs = [
      [-18, 12.2, -24, 15.5, 6.8, 0.22, 0.78],
      [-5, 14.6, -30, 18.0, 7.6, 0.18, 0.72],
      [9, 13.4, -26, 16.5, 7.0, 0.25, 0.7],
      [21, 11.8, -22, 14.5, 6.2, 0.2, 0.66],
      [-26, 15.0, -28, 17.0, 7.2, 0.16, 0.68],
      [3, 16.2, -34, 21.0, 8.6, 0.14, 0.62],
      [15, 15.4, -32, 19.0, 8.0, 0.22, 0.64],
    ];
    realCloudDefs.forEach(([cx, cy, cz, sx, sy, speed, baseOp]) => {
      const matC = new THREE.SpriteMaterial({
        map: celestialTex.cloudPuff,
        color: 0xffffff,
        transparent: true,
        opacity: baseOp,
        depthWrite: false,
        fog: false,
      });
      const sp = new THREE.Sprite(matC);
      sp.position.set(cx, cy, cz);
      sp.scale.set(sx, sy, 1);
      realCloudGroup.add(sp);
      realCloudSprites.push({ sprite: sp, mat: matC, speed, baseOp });
    });
    scene.add(realCloudGroup);

    // Helper for Sunset / Morning / Rain tinted sky domes (nested inside radius-62 base sky!)
    const makeSkyTex = (top, mid, bot) => {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 128;
      const g = c.getContext('2d').createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, top);
      g.addColorStop(0.55, mid);
      g.addColorStop(1.0, bot);
      c.getContext('2d').fillStyle = g;
      c.getContext('2d').fillRect(0, 0, 4, 128);
      return new THREE.CanvasTexture(c);
    };
    const sunsetSkyMat = new THREE.MeshBasicMaterial({
      map: makeSkyTex('#2d1f4e', '#c2604c', '#fbc982'),
      side: THREE.BackSide,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(60, 22, 14), sunsetSkyMat));

    const morningSkyMat = new THREE.MeshBasicMaterial({
      map: makeSkyTex('#5ea8df', '#cce4f7', '#ffe8ca'),
      side: THREE.BackSide,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(59.5, 22, 14), morningSkyMat));

    const rainSkyMat = new THREE.MeshBasicMaterial({
      map: makeSkyTex('#283648', '#475b70', '#708599'),
      side: THREE.BackSide,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(59, 22, 14), rainSkyMat));

    // Real 3D Falling Rain Particle System (activates smoothly in Rainy weather!)
    const rainCount = 650;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 34;
      rainPositions[i * 3 + 1] = Math.random() * 18;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbe8ff,
      size: 0.14,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    const camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );

    // Performance-friendly lighting: 1 hemi + 1 sunlit/moon key + 1 fill + room/night lights
    const hemi = new THREE.HemisphereLight(0xf8fbff, 0x99b0a1, 1.35);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff8eb, 1.45);
    sun.position.set(13, 19, 14);
    if (!isLowPower) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 48;
      const sc = 12;
      sun.shadow.camera.left = -sc;
      sun.shadow.camera.right = sc;
      sun.shadow.camera.top = sc;
      sun.shadow.camera.bottom = -sc;
      sun.shadow.bias = -0.0008;
    }
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xcbe4ff, 0.45);
    fill.position.set(-14, 8, -12);
    scene.add(fill);

    // Bright, crisp interior illumination so every single room looks magazine-ready!
    const activeRoomLight = new THREE.PointLight(0xfff1d6, 4.8, 16, 1.15);
    activeRoomLight.position.set(0, 2.3, 2.0);
    scene.add(activeRoomLight);

    const groundInteriorFill = new THREE.PointLight(0xfff7ea, 2.4, 15, 1.2);
    groundInteriorFill.position.set(0, 2.45, 0.3);
    scene.add(groundInteriorFill);

    const upperInteriorFill = new THREE.PointLight(0xfff7ea, 2.3, 15, 1.2);
    upperInteriorFill.position.set(0, 5.1, 0.2);
    scene.add(upperInteriorFill);

    // Cozy warm night house lights + turquoise glowing pool light (turn ON in Dark Mode!)
    const nightLivingGlow = new THREE.PointLight(0xffb457, 0, 15, 1.3);
    nightLivingGlow.position.set(-1.5, 1.9, 1.9);
    scene.add(nightLivingGlow);

    const nightUpperGlow = new THREE.PointLight(0xffcf78, 0, 14, 1.3);
    nightUpperGlow.position.set(1.2, 4.4, 2.1);
    scene.add(nightUpperGlow);

    const nightPoolGlow = new THREE.PointLight(0x38bdf8, 0, 11, 1.4);
    nightPoolGlow.position.set(5.8, 0.9, 3.6);
    scene.add(nightPoolGlow);

    const nightRoofGlow = new THREE.PointLight(0xffa94d, 0, 12, 1.4);
    nightRoofGlow.position.set(1.8, 6.7, 1.6);
    scene.add(nightRoofGlow);

    const activeStyle = HOUSE_STYLES[stylePreset] || HOUSE_STYLES['modern-villa'];
    const {
      root,
      roofGroup,
      groundFurnish,
      upperFurnish,
      orbGroup,
      cloudGroup,
      cloudMat,
      poolWater,
      poolTex,
      glassMat,
      stuccoMat,
      fabricMat,
      fabricSoftMat,
      arrangeItems,
      colliders,
      movingVehicles,
      walkingPeople,
      headlightCones,
      birds,
      gateLeaves,
      ceilingFans,
      lampPools,
      cautionBeaconMat,
      fountainJet,
      walkingDog,
      fireflies,
      sunOrb,
      moonOrb,
      airplane,
      rainbowGroup,
      swingSeat,
      hotAirBalloon,
      poolFloat,
      bbqSmoke,
      trafficLights,
      butterflies,
      towerBeaconMat,
      fairyMats,
      tvMat,
      disposeTextures,
    } = buildWalkableHouse(isLowPower, activeStyle.id, showStreetGate, signInfo);
    scene.add(root);

    const dayFogCol = new THREE.Color(0xecf3fa);
    const nightFogCol = new THREE.Color(0x0b182c);
    const dayHemiSky = new THREE.Color(0xf8fbff);
    const nightHemiSky = new THREE.Color(0x284775);
    const dayHemiGnd = new THREE.Color(0x99b0a1);
    const nightHemiGnd = new THREE.Color(0x0e1d30);
    const daySunCol = new THREE.Color(0xfff8eb);
    const nightMoonCol = new THREE.Color(0x93c5fd);
    const dayGlassCol = new THREE.Color(activeStyle.palette.glass);
    const nightGlassCol = new THREE.Color(0xffcf7d);
    const dayPoolEmissive = new THREE.Color(0x0c4a6e);
    const nightPoolEmissive = new THREE.Color(0x0ea5e9);
    const targetFog = new THREE.Color();
    const targetHemiSky = new THREE.Color();
    const targetHemiGnd = new THREE.Color();
    const targetSunCol = new THREE.Color();
    const targetGlassCol = new THREE.Color();
    const targetWallCol = new THREE.Color('#ffffff');
    const targetFabricCol = new THREE.Color();
    const baseFabricHex = fabricMat ? fabricMat.color.getHex() : 0x475569;
    const baseFabricSoftHex = fabricSoftMat ? fabricSoftMat.color.getHex() : 0x64748b;
    arrangeRef.current = arrangeItems;
    const targetPoolCol = new THREE.Color();
    let nightBlend = stateRef.current.mood === 'night' ? 1 : 0;
    let sunsetBlend = stateRef.current.mood === 'sunset' ? 1 : 0;
    let morningBlend = stateRef.current.mood === 'morning' ? 1 : 0;
    let rainBlend = stateRef.current.isRaining ? 1 : 0;

    // Bake static shadows once on startup instead of recomputing every single frame
    if (!isLowPower) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Camera state
    const heroOffset = { pointerX: 0, pointerY: 0 };
    const orbit = { theta: 0.62, phi: 1.08, radius: 16.5, targetTheta: 0.62, targetPhi: 1.08, targetRadius: 16.5 };
    const human = {
      pos: new THREE.Vector3(0, 1.55, 8.8),
      yaw: 0,
      pitch: 0.04,
      targetYaw: 0,
      targetPitch: 0.04,
      floorY: 0,
    };

    const drag = { active: false, moved: false, lastX: 0, lastY: 0 };
    const raycaster = new THREE.Raycaster();

    const onPointerDown = (e) => {
      drag.active = true;
      drag.moved = false;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      heroOffset.pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      heroOffset.pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;

      if (!drag.active) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      const { expanded: exp, viewMode: mode } = stateRef.current;
      if (!exp) return;

      if (mode === 'human') {
        human.targetYaw -= dx * 0.0052;
        human.targetPitch = THREE.MathUtils.clamp(human.targetPitch - dy * 0.0042, -1.05, 1.05);
      } else {
        orbit.targetTheta -= dx * 0.0068;
        orbit.targetPhi = THREE.MathUtils.clamp(orbit.targetPhi - dy * 0.0055, 0.28, 1.46);
      }
    };

    const onPointerUp = (e) => {
      const wasClick = drag.active && !drag.moved;
      drag.active = false;
      if (!wasClick) return;

      const { expanded: exp, onRequestExpand: expandCb } = stateRef.current;
      if (!exp && expandCb) {
        const rect = container.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(root.children, true);
        if (hits.length > 0) {
          expandCb();
        }
      }
    };

    const onWheel = (e) => {
      const { expanded: exp, viewMode: mode } = stateRef.current;
      if (!exp || mode !== 'orbit') return;
      e.preventDefault();
      orbit.targetRadius = THREE.MathUtils.clamp(orbit.targetRadius + e.deltaY * 0.012, 8.5, 28);
    };

    const onKeyDown = (e) => {
      if (!stateRef.current.expanded) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') moveKeysRef.current.forward = true;
      if (k === 's' || e.key === 'ArrowDown') moveKeysRef.current.back = true;
      if (k === 'a' || e.key === 'ArrowLeft') moveKeysRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') moveKeysRef.current.right = true;
      if (e.key === 'Shift') moveKeysRef.current.fast = true;
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') moveKeysRef.current.forward = false;
      if (k === 's' || e.key === 'ArrowDown') moveKeysRef.current.back = false;
      if (k === 'a' || e.key === 'ArrowLeft') moveKeysRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') moveKeysRef.current.right = false;
      if (e.key === 'Shift') moveKeysRef.current.fast = false;
    };

    const onContextLost = (e) => {
      e.preventDefault();
      setFallback(true);
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const lookDir = new THREE.Vector3();
    const heroDesiredPos = new THREE.Vector3();
    const heroLookTarget = new THREE.Vector3();
    const orbitCenter = new THREE.Vector3(0.4, 2.2, 0.2);
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');

    let rafId = 0;
    let prevTime = performance.now();
    const startTime = prevTime;

    const animate = (now) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      const { expanded: exp, viewMode: mode, cutaway: cut, scrollProgress: scroll, mood: liveMood, isRaining: liveRain, lightingOverride: override } = stateRef.current;
      const curMood = override || liveMood;
      const rainNow = override ? false : liveRain;

      // Live Weather + Time-of-Day presets (Morning, Sunny, Sunset, Rain, Night)
      const isNight = curMood === 'night';
      const isSunset = curMood === 'sunset';
      const isMorning = curMood === 'morning';
      const isRain = rainNow || curMood === 'rain';

      nightBlend += ((isNight ? 1 : 0) - nightBlend) * 0.06;
      sunsetBlend += ((isSunset ? 1 : 0) - sunsetBlend) * 0.06;
      morningBlend += ((isMorning ? 1 : 0) - morningBlend) * 0.06;
      rainBlend += ((isRain ? 1 : 0) - rainBlend) * 0.06;

      nightSkyMat.opacity = nightBlend;
      sunsetSkyMat.opacity = sunsetBlend;
      morningSkyMat.opacity = morningBlend;
      rainSkyMat.opacity = rainBlend;
      const starFade = Math.max(nightBlend, sunsetBlend * 0.42);
      starMat.opacity = starFade * (0.85 + Math.sin(elapsed * 2.4) * 0.14);
      stars.rotation.y = elapsed * 0.008;

      // Animate photorealistic Sun Rig (position, tint, corona breathing) across all moods
      // Positioned cleanly in the visible sky horizon band above the villa on Home & ALL pages!
      const sunTargetX = isSunset ? -15.0 : isMorning ? -7.5 : -11.5;
      const sunTargetY = isSunset ? 7.2 : isMorning ? 8.8 : 10.6;
      const sunTargetZ = isSunset ? -26.0 : -28.0;
      realSunRig.position.x = THREE.MathUtils.lerp(realSunRig.position.x, sunTargetX, 0.05);
      realSunRig.position.y = THREE.MathUtils.lerp(realSunRig.position.y, sunTargetY, 0.05);
      realSunRig.position.z = THREE.MathUtils.lerp(realSunRig.position.z, sunTargetZ, 0.05);
      const sunVis = Math.max(0, 1 - nightBlend * 1.15 - rainBlend * 0.85);
      realSunRig.visible = sunVis > 0.02;
      realSunMat.opacity = sunVis;
      const coronaPulse = isReducedMotion ? 1 : 1 + Math.sin(elapsed * 1.2) * 0.04;
      const sunSizeMult = isSunset ? 1.22 : isMorning ? 1.08 : 0.96;
      realSunCore.scale.setScalar(sunSizeMult);
      realSunInner.scale.set(13.5 * sunSizeMult * coronaPulse, 13.5 * sunSizeMult * coronaPulse, 1);
      realSunOuter.scale.set(25 * sunSizeMult * coronaPulse, 25 * sunSizeMult * coronaPulse, 1);
      realSunInnerMat.opacity = sunVis * (isSunset ? 0.96 : 0.88);
      realSunOuterMat.opacity = sunVis * (isSunset ? 0.56 : 0.36);
      realSunMat.color.setHex(isSunset ? 0xffc07a : isMorning ? 0xfff0cc : 0xffffff);
      realSunInnerMat.color.setHex(isSunset ? 0xff7e38 : isMorning ? 0xffd18a : 0xffe9ad);
      realSunOuterMat.color.setHex(isSunset ? 0xf97316 : isMorning ? 0xfbbf74 : 0xffd27a);

      // Animate photorealistic Moon Rig (craters/maria sphere + soft Rayleigh halo!)
      const moonVis = Math.max(nightBlend, sunsetBlend * 0.22);
      realMoonRig.visible = moonVis > 0.02;
      realMoonMat.opacity = moonVis;
      realMoonCore.rotation.y += isReducedMotion ? 0 : 0.02 * dt;
      moonHaloMat.opacity = moonVis * (0.68 + (isReducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.04));
      realMoonRig.position.x = THREE.MathUtils.lerp(realMoonRig.position.x, isNight ? -11.0 : -4.5, 0.04);
      realMoonRig.position.y = THREE.MathUtils.lerp(realMoonRig.position.y, isNight ? 10.4 : 13.0, 0.04);

      // Animate soft volumetric-style drifting clouds tinted to match time & weather
      const cloudTintHex = isSunset
        ? 0xffcfb0
        : isMorning
        ? 0xfff0dc
        : isRain
        ? 0x64748b
        : isNight
        ? 0x334155
        : 0xffffff;
      const cloudMult = isNight ? 0.22 : isRain ? 0.85 : isSunset ? 0.88 : 0.82;
      for (let i = 0; i < realCloudSprites.length; i++) {
        const cl = realCloudSprites[i];
        if (!isReducedMotion) {
          cl.sprite.position.x += cl.speed * dt * (isRain ? 1.85 : 1.0);
          if (cl.sprite.position.x > 34) cl.sprite.position.x = -34;
        }
        cl.mat.color.setHex(cloudTintHex);
        cl.mat.opacity = THREE.MathUtils.lerp(cl.mat.opacity, cl.baseOp * cloudMult, 0.05);
      }
      // Animated shooting star every ~6 seconds at Night!
      if (!isReducedMotion && nightBlend > 0.25) {
        const mCycle = elapsed % 6.2;
        if (mCycle < 1.15) {
          const p = mCycle / 1.15;
          meteor.position.set(THREE.MathUtils.lerp(-24, 24, p), THREE.MathUtils.lerp(24, 13, p), -32);
          meteorMat.opacity = nightBlend * Math.sin(p * Math.PI) * 0.92;
        } else {
          meteorMat.opacity = 0;
        }
      } else {
        meteorMat.opacity = 0;
      }
      if (towerBeaconMat) {
        towerBeaconMat.color.setHex(Math.sin(elapsed * 2.6) > 0.2 ? 0xff3b30 : 0x3b1212);
      }

      // Animate real 3D rain drops when raining!
      rainPoints.visible = rainBlend > 0.04;
      if (rainPoints.visible) {
        rainMat.opacity = rainBlend * 0.72;
        const posAttr = rainGeo.getAttribute('position');
        for (let i = 0; i < rainCount; i++) {
          let y = posAttr.getY(i) - 0.38;
          if (y < 0) y = 16 + Math.random() * 4;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      // Compute dynamic sky fog, sun color & elevation per time/weather
      const moodKey = isNight ? 'night' : isRain ? 'rain' : isSunset ? 'sunset' : isMorning ? 'morning' : 'sunny';
      const PRESET = {
        morning: { fog: 0xffeede, hemiSky: 0xfff3e0, hemiGnd: 0x9ab39e, hemiInt: 1.25, sunCol: 0xffd7a3, sunInt: 1.32, sunPos: [18, 9, 10], fillInt: 0.42, exp: 1.04, glow: 0.2, glass: 0xfff1dc, pool: 0x0c4a6e, poolInt: 0.2 },
        sunny:   { fog: 0xecf3fa, hemiSky: 0xf8fbff, hemiGnd: 0x99b0a1, hemiInt: 1.35, sunCol: 0xfff8eb, sunInt: 1.5,  sunPos: [13, 19, 14], fillInt: 0.45, exp: 1.05, glow: 0.0, glass: 0xdbeeff, pool: 0x0c4a6e, poolInt: 0.18 },
        sunset:  { fog: 0xf0c29e, hemiSky: 0xffbfa0, hemiGnd: 0x5c4c63, hemiInt: 0.92, sunCol: 0xff8c42, sunInt: 1.4,  sunPos: [-17, 6, 12], fillInt: 0.38, exp: 0.98, glow: 0.55, glass: 0xffd08a, pool: 0x0284c7, poolInt: 0.45 },
        rain:    { fog: 0x62748a, hemiSky: 0x8ea3ba, hemiGnd: 0x2f3f4f, hemiInt: 0.72, sunCol: 0xc2d5e8, sunInt: 0.65, sunPos: [6, 16, 10],  fillInt: 0.32, exp: 0.92, glow: 0.72, glass: 0xffcf7d, pool: 0x0284c7, poolInt: 0.55 },
        night:   { fog: 0x0b182c, hemiSky: 0x284775, hemiGnd: 0x0e1d30, hemiInt: 0.44, sunCol: 0x93c5fd, sunInt: 0.46, sunPos: [-10, 14, -8], fillInt: 0.2, exp: 0.88, glow: 1.0, glass: 0xffcf7d, pool: 0x0ea5e9, poolInt: 0.82 },
      }[moodKey];

      targetFog.setHex(PRESET.fog);
      targetHemiSky.setHex(PRESET.hemiSky);
      targetHemiGnd.setHex(PRESET.hemiGnd);
      targetSunCol.setHex(PRESET.sunCol);
      targetGlassCol.setHex(PRESET.glass);
      targetPoolCol.setHex(PRESET.pool);

      scene.fog.color.lerp(targetFog, 0.05);
      hemi.color.lerp(targetHemiSky, 0.05);
      hemi.groundColor.lerp(targetHemiGnd, 0.05);
      hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, PRESET.hemiInt, 0.05);
      sun.color.lerp(targetSunCol, 0.05);
      sun.intensity = THREE.MathUtils.lerp(sun.intensity, PRESET.sunInt, 0.05);
      sun.position.x = THREE.MathUtils.lerp(sun.position.x, PRESET.sunPos[0], 0.04);
      sun.position.y = THREE.MathUtils.lerp(sun.position.y, PRESET.sunPos[1], 0.04);
      sun.position.z = THREE.MathUtils.lerp(sun.position.z, PRESET.sunPos[2], 0.04);
      fill.intensity = THREE.MathUtils.lerp(fill.intensity, PRESET.fillInt, 0.05);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, PRESET.exp, 0.05);

      nightLivingGlow.intensity = THREE.MathUtils.lerp(nightLivingGlow.intensity, PRESET.glow * 8.5, 0.06);
      nightUpperGlow.intensity = THREE.MathUtils.lerp(nightUpperGlow.intensity, PRESET.glow * 7.2, 0.06);
      nightPoolGlow.intensity = THREE.MathUtils.lerp(nightPoolGlow.intensity, PRESET.glow * 5.8, 0.06);
      nightRoofGlow.intensity = THREE.MathUtils.lerp(nightRoofGlow.intensity, PRESET.glow * 4.8, 0.06);
      if (glassMat) {
        glassMat.color.lerp(targetGlassCol, 0.06);
        glassMat.opacity = THREE.MathUtils.lerp(glassMat.opacity, PRESET.glow > 0.3 ? 0.46 : 0.28, 0.06);
      }
      if (stuccoMat) {
        targetWallCol.set(stateRef.current.wallPaintColor || '#ffffff');
        stuccoMat.color.lerp(targetWallCol, 0.12);
      }
      if (arrangeItems) {
        Object.values(arrangeItems).forEach((item) => {
          item.group.position.x = THREE.MathUtils.lerp(item.group.position.x, item.targetX, 0.16);
          item.group.position.z = THREE.MathUtils.lerp(item.group.position.z, item.targetZ, 0.16);
          item.group.rotation.y = THREE.MathUtils.lerp(item.group.rotation.y, item.targetRotY, 0.16);
        });
      }
      if (fabricMat) {
        targetFabricCol.set(fabricRef.current.hex || baseFabricHex);
        fabricMat.color.lerp(targetFabricCol, 0.12);
      }
      if (fabricSoftMat) {
        targetFabricCol.set(fabricRef.current.hex || baseFabricSoftHex);
        fabricSoftMat.color.lerp(targetFabricCol, 0.12);
      }
      if (poolWater?.material) {
        poolWater.material.emissive.lerp(targetPoolCol, 0.06);
        poolWater.material.emissiveIntensity = THREE.MathUtils.lerp(poolWater.material.emissiveIntensity, PRESET.poolInt, 0.06);
      }
      if (fairyMats.length > 0) {
        const targetFairy = PRESET.glow > 0.35 ? 0.98 : PRESET.glow > 0.1 ? 0.5 : 0.15;
        fairyMats.forEach((fm) => {
          fm.opacity = THREE.MathUtils.lerp(fm.opacity, targetFairy, 0.06);
        });
      }

      // Toggle roof cutaway cleanly when exploring
      const nextRoofVisible = !(exp && cut);
      if (roofGroup.visible !== nextRoofVisible) {
        roofGroup.visible = nextRoofVisible;
        if (!isLowPower) renderer.shadowMap.needsUpdate = true;
      }
      // Instant Furnished vs Empty toggle (zero WebGL reload!)
      const wantFurn = stateRef.current.furnished !== false;
      if (groundFurnish.visible !== wantFurn) {
        groundFurnish.visible = wantFurn;
        upperFurnish.visible = wantFurn;
        if (!isLowPower) renderer.shadowMap.needsUpdate = true;
      }

      // Animate living street traffic (cars, scooter) & walking sidewalk pedestrians!
      if (!isReducedMotion && movingVehicles.length > 0) {
        for (let i = 0; i < movingVehicles.length; i++) {
          const v = movingVehicles[i];
          v.mesh.position.x += v.dir * v.speed * dt;
          if (v.dir > 0 && v.mesh.position.x > v.maxX) v.mesh.position.x = v.minX;
          if (v.dir < 0 && v.mesh.position.x < v.minX) v.mesh.position.x = v.maxX;
          if (v.wheels) {
            for (let w = 0; w < v.wheels.length; w++) {
              v.wheels[w].rotation.z -= v.speed * dt * 2.8;
            }
          }
        }
      }
      if (!isReducedMotion && walkingPeople.length > 0) {
        for (let i = 0; i < walkingPeople.length; i++) {
          const p = walkingPeople[i];
          p.group.position.x += p.dir * p.speed * dt;
          if (p.dir > 0 && p.group.position.x > p.maxX) p.group.position.x = p.minX;
          if (p.dir < 0 && p.group.position.x < p.minX) p.group.position.x = p.maxX;
          const swing = Math.sin(elapsed * 5.2 * p.speed + p.phase) * 0.42;
          p.leftLeg.rotation.z = swing;
          p.rightLeg.rotation.z = -swing;
          p.leftArm.rotation.z = -swing * 0.85;
          p.rightArm.rotation.z = swing * 0.85;
          p.group.position.y = -0.02 + Math.abs(Math.sin(elapsed * 5.2 * p.speed + p.phase)) * 0.04;
        }
      }
      if (!isReducedMotion && walkingDog) {
        walkingDog.group.position.x += walkingDog.dir * walkingDog.speed * dt;
        if (walkingDog.group.position.x > walkingDog.maxX) walkingDog.group.position.x = walkingDog.minX;
        walkingDog.group.position.y = -0.02 + Math.abs(Math.sin(elapsed * 9.5)) * 0.05;
        walkingDog.tail.rotation.y = Math.sin(elapsed * 14) * 0.45;
      }

      // Animate glowing car headlight cones (brighter at Sunset, Rain & Night!)
      if (headlightCones.length > 0) {
        const targetBeam = PRESET.glow > 0.4 ? 0.26 : PRESET.glow > 0.1 ? 0.12 : 0.02;
        for (let i = 0; i < headlightCones.length; i++) {
          headlightCones[i].opacity = THREE.MathUtils.lerp(headlightCones[i].opacity, targetBeam, 0.05);
        }
      }
      // Animate soaring birds & front garden water fountain jet
      if (!isReducedMotion && birds.length > 0) {
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          b.group.visible = !isNight;
          b.group.position.x += b.speed * dt;
          if (b.group.position.x > 34) b.group.position.x = -34;
          const flap = Math.sin(elapsed * 6.5 + b.phase) * 0.42;
          b.lw.rotation.z = flap;
          b.rw.rotation.z = -flap;
        }
      }
      if (!isReducedMotion && fountainJet) {
        fountainJet.scale.y = 0.88 + Math.sin(elapsed * 7.2) * 0.16;
      }
      // Smoothly swing front designer double gate leaves open or closed!
      if (gateLeaves.length > 0) {
        const wantOpen = stateRef.current.gateOpen !== false;
        for (let i = 0; i < gateLeaves.length; i++) {
          const gl = gateLeaves[i];
          const targetRot = wantOpen ? gl.side * -1.15 : 0;
          gl.group.rotation.y += (targetRot - gl.group.rotation.y) * 0.08;
        }
      }
      // Spin realistic ceiling fans & softly animate smart TV glow + blinking street beacon + lamp pools
      if (!isReducedMotion && ceilingFans.length > 0) {
        for (let i = 0; i < ceilingFans.length; i++) {
          ceilingFans[i].rotation.y += dt * 3.1;
        }
      }
      if (tvMat) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.9);
        tvMat.color.setRGB(0.14 + pulse * 0.14, 0.28 + pulse * 0.22, 0.44 + pulse * 0.3);
      }
      if (cautionBeaconMat) {
        const blink = Math.sin(elapsed * 4.5) > 0;
        cautionBeaconMat.color.setHex(blink ? 0xfacc15 : 0x423a12);
      }
      if (lampPools.length > 0) {
        const targetPool = PRESET.glow > 0.35 ? 0.34 : PRESET.glow > 0.1 ? 0.14 : 0.0;
        for (let i = 0; i < lampPools.length; i++) {
          lampPools[i].opacity = THREE.MathUtils.lerp(lampPools[i].opacity, targetPool, 0.06);
        }
      }
      // Visible Sun / Moon orbs + twinkling Garden Fireflies
      if (sunOrb) {
        sunOrb.visible = !isNight && !isRain;
        sunOrb.position.y = isSunset ? 8.5 : isMorning ? 12.5 : 22.0;
        sunOrb.position.x = isSunset ? -22.0 : 16.0;
        sunOrb.material.color.setHex(isSunset ? 0xff8a3d : 0xffe699);
      }
      if (moonOrb) {
        moonOrb.visible = isNight;
      }
      // Animate distant airplane, swaying garden swing, butterflies & morning/rain rainbow!
      if (!isReducedMotion && airplane) {
        airplane.position.x += 2.2 * dt;
        if (airplane.position.x > 40) airplane.position.x = -40;
      }
      if (!isReducedMotion && swingSeat) {
        swingSeat.rotation.x = Math.sin(elapsed * 1.45) * 0.16;
      }
      if (!isReducedMotion && butterflies.length > 0) {
        for (let i = 0; i < butterflies.length; i++) {
          const bf = butterflies[i];
          bf.group.visible = !isNight && !isRain;
          bf.group.position.x = bf.baseX + Math.sin(elapsed * 1.1 + bf.phase) * 0.9;
          bf.group.position.z = bf.baseZ + Math.cos(elapsed * 0.9 + bf.phase) * 0.7;
          bf.group.position.y = 1.05 + Math.sin(elapsed * 2.8 + bf.phase) * 0.25;
          const fl = Math.sin(elapsed * 18 + bf.phase) * 0.85;
          bf.lw.rotation.y = fl;
          bf.rw.rotation.y = -fl;
        }
      }
      if (rainbowGroup) {
        const targetRb = isRain ? 0.24 : isMorning ? 0.12 : 0.0;
        rainbowGroup.children.forEach((arc) => {
          arc.material.opacity = THREE.MathUtils.lerp(arc.material.opacity, targetRb, 0.03);
        });
      }
      // Animate floating hot-air balloon, pool ring, BBQ smoke puffs & traffic signal cycle!
      if (!isReducedMotion && hotAirBalloon) {
        hotAirBalloon.position.x += 0.55 * dt;
        if (hotAirBalloon.position.x > 34) hotAirBalloon.position.x = -34;
        hotAirBalloon.position.y = 16.5 + Math.sin(elapsed * 0.7) * 1.1;
      }
      if (!isReducedMotion && poolFloat) {
        poolFloat.position.y = 0.16 + Math.sin(elapsed * 2.1) * 0.035;
        poolFloat.position.x = 6.05 + Math.sin(elapsed * 0.55) * 0.3;
        poolFloat.rotation.z = elapsed * 0.3;
      }
      if (!isReducedMotion && bbqSmoke.length > 0) {
        bbqSmoke.forEach((sm) => {
          const cycle = (elapsed * 0.65 + sm.phase) % 2.2;
          sm.mesh.position.y = sm.baseY + cycle * 0.85;
          sm.mesh.scale.setScalar(0.65 + cycle * 0.55);
        });
      }
      if (trafficLights.length === 3) {
        const stage = Math.floor(elapsed * 0.45) % 3; // 0: red, 1: green, 2: amber
        trafficLights[0].color.setHex(stage === 0 ? 0xff3b30 : 0x3b1212);
        trafficLights[1].color.setHex(stage === 2 ? 0xfacc15 : 0x3a3210);
        trafficLights[2].color.setHex(stage === 1 ? 0x22c55e : 0x0f2f1c);
      }
      if (fireflies) {
        const targetFf = isNight ? 0.9 : isSunset ? 0.45 : 0.0;
        fireflies.material.opacity = THREE.MathUtils.lerp(fireflies.material.opacity, targetFf, 0.05);
        if (!isReducedMotion && fireflies.material.opacity > 0.03) {
          fireflies.position.y = Math.sin(elapsed * 1.4) * 0.22;
        }
      }

      // Skip sky orb animation indoors for zero wasted work
      if (!isReducedMotion && (!exp || mode === 'orbit')) {
        orbGroup.children.forEach((orb, idx) => {
          orb.position.y += Math.sin(elapsed * 0.85 + idx * 1.6) * 0.0035;
        });
        poolWater.position.y = 0.065 + Math.sin(elapsed * 1.8) * 0.004;
      }
      // Always animate realistic water caustic shimmer & gently drifting sky clouds
      if (!isReducedMotion) {
        if (poolTex) {
          poolTex.offset.x = (elapsed * 0.045) % 1;
          poolTex.offset.y = (elapsed * 0.028) % 1;
        }
        if (cloudGroup) {
          cloudGroup.children.forEach((cg, idx) => {
            cg.position.x += (0.28 + idx * 0.05) * dt;
            if (cg.position.x > 30) cg.position.x = -30;
          });
        }
        if (cloudMat) {
          const targetCloudOp = isNight ? 0.14 : isRain ? 0.56 : 0.72;
          cloudMat.opacity = THREE.MathUtils.lerp(cloudMat.opacity, targetCloudOp, 0.04);
          cloudMat.color.setHex(isSunset ? 0xffdfc2 : isRain ? 0x64748b : isNight ? 0x1e293b : 0xffffff);
        }
      }

      if (!exp) {
        // HERO BACKGROUND MODE: house framed gracefully to the right on desktop
        const isDesktop = container.clientWidth >= 1024;
        const sway = isReducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.2;
        const heroTheta = 0.58 + sway + heroOffset.pointerX * 0.14;
        const heroPhi = THREE.MathUtils.clamp(1.32 - heroOffset.pointerY * 0.06 + scroll * 0.1, 0.95, 1.44);
        const zoomWave = isReducedMotion ? 0 : Math.sin(elapsed * 0.3) * 1.8;
        const heroDist = (isDesktop ? 17.8 : 21.5) - zoomWave;

        if (isDesktop) heroLookTarget.set(-2.35, 3.05, 0.2);
        else heroLookTarget.set(0, 3.1, 0.2);

        heroDesiredPos.set(
          heroLookTarget.x + Math.sin(heroPhi) * Math.sin(heroTheta) * heroDist,
          heroLookTarget.y + Math.cos(heroPhi) * heroDist + 1.1,
          heroLookTarget.z + Math.sin(heroPhi) * Math.cos(heroTheta) * heroDist
        );

        camera.position.lerp(heroDesiredPos, 0.06);
        camera.lookAt(heroLookTarget);
        activeRoomLight.position.set(0, 2.3, 2.0);
      } else if (mode === 'drone') {
        // CINEMATIC AERIAL DRONE SWEEP over entire neighborhood, traffic, pool & hills!
        const droneAngle = elapsed * 0.22;
        const droneRadius = 26.5;
        heroDesiredPos.set(
          Math.sin(droneAngle) * droneRadius,
          14.5 + Math.sin(elapsed * 0.45) * 1.8,
          Math.cos(droneAngle) * droneRadius + 2.5
        );
        camera.position.lerp(heroDesiredPos, 0.04);
        camera.lookAt(0, 2.1, 4.2);
      } else if (mode === 'orbit') {
        // EXPANDED BIRD'S-EYE / DOLLHOUSE ORBIT
        orbit.theta += (orbit.targetTheta - orbit.theta) * 0.1;
        orbit.phi += (orbit.targetPhi - orbit.phi) * 0.1;
        orbit.radius += (orbit.targetRadius - orbit.radius) * 0.1;

        camera.position.set(
          orbitCenter.x + Math.sin(orbit.phi) * Math.sin(orbit.theta) * orbit.radius,
          orbitCenter.y + Math.cos(orbit.phi) * orbit.radius,
          orbitCenter.z + Math.sin(orbit.phi) * Math.cos(orbit.theta) * orbit.radius
        );
        camera.lookAt(orbitCenter);
      } else {
        // EXPANDED HUMAN FIRST-PERSON WALKTHROUGH (ultra smooth!)
        const tp = teleportRef.current;
        if (tp) {
          human.pos.lerp(tp.pos, 0.18);
          human.targetYaw = tp.yaw;
          human.targetPitch = tp.pitch;
          human.floorY = tp.pos.y - EYE_OFFSET;
          if (human.pos.distanceTo(tp.pos) < 0.08) {
            human.pos.copy(tp.pos);
            teleportRef.current = null;
            stateRef.current.onSpotArrive?.(tp.id);
          }
        }

        human.yaw += (human.targetYaw - human.yaw) * 0.18;
        human.pitch += (human.targetPitch - human.pitch) * 0.18;

        const keys = moveKeysRef.current;
        const moveZ = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
        const moveX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

        if (moveZ !== 0 || moveX !== 0) {
          teleportRef.current = null;
          const speed = (keys.fast ? 5.8 : 3.6) * dt;
          forwardVec.set(-Math.sin(human.yaw), 0, -Math.cos(human.yaw));
          rightVec.set(Math.cos(human.yaw), 0, -Math.sin(human.yaw));

          const deltaX = (forwardVec.x * moveZ + rightVec.x * moveX) * speed;
          const deltaZ = (forwardVec.z * moveZ + rightVec.z * moveX) * speed;

          const resolved = resolveCollisions(human.pos.x + deltaX, human.pos.z + deltaZ, human.pos.y, colliders);
          human.pos.x = resolved.x;
          human.pos.z = resolved.z;

          const targetFloor = getTargetFloorY(human.pos.x, human.pos.z, human.floorY);
          human.floorY += (targetFloor - human.floorY) * 0.18;
          human.pos.y += (human.floorY + EYE_OFFSET - human.pos.y) * 0.18;
        }

        // Move the single lightweight interior lamp gently overhead with the player
        activeRoomLight.position.set(human.pos.x, human.pos.y + 0.8, human.pos.z);

        euler.set(human.pitch, human.yaw, 0, 'YXZ');
        lookDir.set(0, 0, -1).applyEuler(euler);
        camera.position.copy(human.pos);
        camera.lookAt(human.pos.x + lookDir.x, human.pos.y + lookDir.y, human.pos.z + lookDir.z);
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      disposeTextures?.();
      celestialTex.dispose();
      canvasRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [fallback, stylePreset, showStreetGate, signInfo?.listingType, signInfo?.priceText, signInfo?.badge]);

  if (fallback) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#d9ecfa] via-[#f4f8fc] to-white">
        <img
          src="/images/arch-1081.jpg"
          alt="Modern architectural residence"
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/88 via-white/55 to-transparent" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`h-full w-full touch-none select-none ${
        expanded ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      }`}
      aria-label="Interactive 3D house world"
    />
  );
});

export default HouseScene3D;

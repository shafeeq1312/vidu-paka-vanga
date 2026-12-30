import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';

const HOUSE_SPOTS = [
  { id: 'garden', label: 'Front Garden', floor: 'Outside', pos: [0.0, 1.55, 8.8], yaw: 0, pitch: 0.04 },
  { id: 'pool', label: 'Pool Deck', floor: 'Outside', pos: [6.4, 1.55, 4.4], yaw: 0.72, pitch: -0.04 },
  { id: 'backyard', label: 'Back Garden', floor: 'Outside', pos: [0.0, 1.55, -6.8], yaw: Math.PI, pitch: 0.05 },
  { id: 'foyer', label: 'Foyer', floor: 'Ground', pos: [0.0, 1.52, 2.35], yaw: 0, pitch: 0.0 },
  { id: 'living', label: 'Living Room', floor: 'Ground', pos: [-2.1, 1.52, 2.35], yaw: 0.78, pitch: -0.04 },
  { id: 'dining', label: 'Dining', floor: 'Ground', pos: [2.2, 1.52, 2.35], yaw: -0.68, pitch: -0.04 },
  { id: 'kitchen', label: 'Kitchen', floor: 'Ground', pos: [2.1, 1.52, -0.55], yaw: -0.85, pitch: -0.06 },
  { id: 'study', label: 'Study / Guest', floor: 'Ground', pos: [-2.1, 1.52, -0.7], yaw: 0.85, pitch: -0.05 },
  { id: 'landing', label: 'Upper Hall', floor: 'Upper', pos: [0.0, 4.25, 2.2], yaw: Math.PI, pitch: -0.04 },
  { id: 'master', label: 'Master Bed', floor: 'Upper', pos: [-2.1, 4.25, 2.2], yaw: 0.65, pitch: -0.05 },
  { id: 'bedroom2', label: 'Bedroom 2', floor: 'Upper', pos: [2.1, 4.25, 2.25], yaw: -0.65, pitch: -0.05 },
  { id: 'bathroom', label: 'Bathroom', floor: 'Upper', pos: [2.1, 4.25, -0.6], yaw: -0.8, pitch: -0.08 },
  { id: 'balcony', label: 'Balcony', floor: 'Upper', pos: [-2.2, 4.25, 3.95], yaw: -0.25, pitch: -0.08 },
  { id: 'rooftop', label: 'Rooftop', floor: 'Roof', pos: [2.4, 6.98, 2.1], yaw: 0.75, pitch: -0.08 },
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
  let z = THREE.MathUtils.clamp(nextZ, -13, 14);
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
  const skyGeo = new THREE.SphereGeometry(52, 20, 14);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#070b24') },
      midColor: { value: new THREE.Color('#182866') },
      bottomColor: { value: new THREE.Color('#32195e') },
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
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

function buildWalkableHouse(isLowPower) {
  const root = new THREE.Group();
  const roofGroup = new THREE.Group();
  const upperGroup = new THREE.Group();
  const colliders = [];

  // Use lightweight MeshLambertMaterial for matte architectural surfaces (huge interior FPS boost!)
  const mat = {
    stucco: new THREE.MeshLambertMaterial({ color: 0xfbfcfd }),
    stuccoWarm: new THREE.MeshLambertMaterial({ color: 0xf1f3f6 }),
    interiorWall: new THREE.MeshLambertMaterial({ color: 0xf8f9fb }),
    violet: new THREE.MeshLambertMaterial({ color: 0x1e3550 }),
    violetSoft: new THREE.MeshLambertMaterial({ color: 0x4b6e91 }),
    charcoal: new THREE.MeshLambertMaterial({ color: 0x1c2430 }),
    oak: new THREE.MeshLambertMaterial({ color: 0xc9925c }),
    cedar: new THREE.MeshLambertMaterial({ color: 0xb66a38 }),
    marble: new THREE.MeshLambertMaterial({ color: 0xf2f5f8 }),
    tileDark: new THREE.MeshLambertMaterial({ color: 0x334155 }),
    grass: new THREE.MeshLambertMaterial({ color: 0x6f9e79 }),
    meadow: new THREE.MeshLambertMaterial({ color: 0x92bc99 }),
    foliageDark: new THREE.MeshLambertMaterial({ color: 0x3b7052 }),
    foliageLight: new THREE.MeshLambertMaterial({ color: 0x6ea67c }),
    deck: new THREE.MeshLambertMaterial({ color: 0xe6ecf2 }),
    linen: new THREE.MeshLambertMaterial({ color: 0xffffff }),
    orange: new THREE.MeshLambertMaterial({ color: 0xea6a2a }),
    glowOrange: new THREE.MeshBasicMaterial({ color: 0xffa657 }),
    glowWarm: new THREE.MeshBasicMaterial({ color: 0xfff3d6 }),
    tvGlow: new THREE.MeshBasicMaterial({ color: 0x2c4b6e }),
    glass: new THREE.MeshBasicMaterial({
      color: 0xdbeeff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    poolWater: new THREE.MeshPhongMaterial({
      color: 0x38bdf8,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.18,
      shininess: 90,
      transparent: true,
      opacity: 0.84,
    }),
    steel: new THREE.MeshPhongMaterial({ color: 0xd0d7e2, shininess: 65 }),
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
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(36, isLowPower ? 24 : 40), mat.meadow);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.18;
  if (!isLowPower) meadow.receiveShadow = true;
  root.add(meadow);

  addBox(root, 15.6, 0.22, 12.6, mat.deck, 0.8, -0.11, 0.7);
  addBox(root, 14.8, 0.16, 11.8, mat.grass, 0.8, -0.06, 0.7);
  // Concrete patio around house + pool
  addBox(root, 12.0, 0.1, 7.6, mat.deck, 0.6, -0.03, 0.1);
  // Pool deck extension
  addBox(root, 4.4, 0.12, 5.4, mat.oak, 6.2, -0.02, 2.0);
  // Back patio
  addBox(root, 6.8, 0.1, 3.4, mat.deck, 0, -0.03, -4.9);

  // Stepping stones leading to front entrance
  for (let i = 0; i < 6; i++) {
    addBox(root, 1.35, 0.08, 0.56, mat.stucco, 0, 0.02, 3.9 + i * 0.92);
  }

  // --- Swimming Pool & Patio Furniture ---
  addBox(root, 3.1, 0.14, 4.1, mat.charcoal, 6.2, 0.0, 1.5);
  const poolWater = addBox(root, 2.8, 0.15, 3.8, mat.poolWater, 6.2, 0.02, 1.5);
  // Lounge chairs by pool
  for (const lz of [0.5, 2.3]) {
    addBox(root, 0.75, 0.22, 1.55, mat.stucco, 8.05, 0.16, lz, { cast: true });
    addBox(root, 0.72, 0.12, 0.55, mat.orange, 8.05, 0.34, lz - 0.45);
  }
  // Pool umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), mat.charcoal);
  pole.position.set(8.05, 1.1, 1.4);
  root.add(pole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 8), mat.orange);
  canopy.position.set(8.05, 2.18, 1.4);
  root.add(canopy);

  // Ground floor interior flooring zones
  addBox(root, 6.2, 0.08, 6.4, mat.oak, -1.7, 0.0, 0.0); // living + study + foyer
  addBox(root, 3.4, 0.08, 3.4, mat.marble, 3.1, 0.0, 1.5); // dining
  addBox(root, 3.4, 0.08, 3.0, mat.tileDark, 3.1, 0.0, -1.7); // kitchen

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
  // Front porch canopy & glow strip
  addBox(root, 2.8, 0.16, 1.35, mat.charcoal, 0, 2.48, 3.85, { cast: true });
  addBox(root, 1.6, 0.05, 0.14, mat.glowOrange, 0, 2.38, 3.55);
  // Cedar accent slats beside front entrance
  for (let i = 0; i < (isLowPower ? 3 : 5); i++) {
    addBox(root, 0.08, GH, 0.1, mat.cedar, 1.05 + i * 0.22, GY, 3.33);
    addBox(root, 0.08, GH, 0.1, mat.cedar, -1.05 - i * 0.22, GY, 3.33);
  }
  // Glass front window inserts (visual transparency, solid wall underneath)
  addBox(root, 2.4, 1.6, 0.06, mat.glass, -2.9, 1.25, 3.22);
  addBox(root, 2.2, 1.6, 0.06, mat.glass, 3.0, 1.25, 3.22);

  // Left wall (X = -4.8)
  addBox(root, T, GH, 2.0, mat.violet, -4.8, GY, -2.2, { cast: true, collide: true });
  addBox(root, T, 0.5, 2.6, mat.stucco, -4.8, GH - 0.25, 0.1);
  addBox(root, T, 0.65, 2.6, mat.stucco, -4.8, 0.32, 0.1, { collide: true });
  addBox(root, 0.06, 1.55, 2.6, mat.glass, -4.8, 1.42, 0.1);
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

  // Architectural doorway headers & oak trims for realistic enclosed ground rooms
  addBox(root, 0.16, 0.56, 1.7, mat.interiorWall, -1.4, 2.47, 1.75); // Living doorway lintel
  addBox(root, 0.16, 0.56, 1.7, mat.interiorWall, -1.4, 2.47, -1.35); // Study doorway lintel
  addBox(root, 1.32, 0.56, 0.16, mat.interiorWall, -2.95, 2.47, -0.2); // Study/Living divider lintel
  addBox(root, 0.16, 0.56, 1.7, mat.interiorWall, 1.4, 2.47, 1.75); // Dining doorway lintel
  addBox(root, 0.16, 0.56, 1.7, mat.interiorWall, 1.4, 2.47, -1.15); // Kitchen doorway lintel
  // Warm exterior porch beam + sconce lights beside entrance & pool patio
  addBox(root, 2.4, 0.14, 0.95, mat.cedar, 0, 2.48, 3.65, { cast: true });
  addBox(root, 0.32, 0.06, 0.32, mat.glowWarm, 0, 2.38, 3.65);
  addBox(root, 0.14, 0.34, 0.08, mat.glowOrange, -1.35, 1.75, 3.28);
  addBox(root, 0.14, 0.34, 0.08, mat.glowOrange, 1.35, 1.75, 3.28);

  // --- GROUND FLOOR FURNITURE ---
  // Living Room: sofa, rug, coffee table, TV console, floor lamp
  addBox(root, 2.2, 0.04, 1.7, mat.stuccoWarm, -3.2, 0.05, 1.5);
  addBox(root, 2.1, 0.42, 0.85, mat.violet, -3.25, 0.28, 0.6, { cast: true });
  addBox(root, 2.1, 0.55, 0.22, mat.violet, -3.25, 0.62, 0.28, { cast: true });
  addBox(root, 0.72, 0.42, 1.2, mat.violet, -4.02, 0.28, 1.45, { cast: true });
  addBox(root, 0.35, 0.3, 0.35, mat.orange, -2.55, 0.62, 0.65);
  addBox(root, 0.35, 0.3, 0.35, mat.orange, -3.85, 0.62, 0.65);
  addBox(root, 1.1, 0.28, 0.62, mat.oak, -3.15, 0.22, 1.55, { cast: true });
  // TV wall unit
  addBox(root, 1.65, 0.38, 0.38, mat.charcoal, -3.2, 0.22, 2.86, { cast: true });
  addBox(root, 1.42, 0.82, 0.07, mat.tvGlow, -3.2, 1.35, 3.04);
  // Living lamp
  const lStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), mat.charcoal);
  lStand.position.set(-4.35, 0.8, 2.65);
  root.add(lStand);
  const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 10), mat.glowWarm);
  lShade.position.set(-4.35, 1.62, 2.65);
  root.add(lShade);

  // Foyer console & pendant light
  addBox(root, 1.1, 0.78, 0.34, mat.oak, -0.82, 0.42, 1.85);
  addBox(root, 0.42, 0.42, 0.05, mat.orange, -0.82, 1.55, 1.32);
  addBox(root, 0.34, 0.09, 0.34, mat.glowWarm, 0, 2.32, 2.25);

  // Dining Room: oak table, 4 chairs, orange pendant
  addBox(root, 1.75, 0.09, 1.0, mat.oak, 3.15, 0.76, 1.75, { cast: true });
  addBox(root, 0.14, 0.74, 0.7, mat.charcoal, 2.55, 0.38, 1.75);
  addBox(root, 0.14, 0.74, 0.7, mat.charcoal, 3.75, 0.38, 1.75);
  for (const cx of [2.75, 3.55]) {
    for (const cz of [1.05, 2.45]) {
      addBox(root, 0.44, 0.08, 0.44, mat.violetSoft, cx, 0.46, cz);
      addBox(root, 0.44, 0.42, 0.08, mat.violetSoft, cx, 0.68, cz + (cz > 1.75 ? 0.18 : -0.18));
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
  // 2 Bar stools
  for (const sx of [2.8, 3.65]) {
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.66, 8), mat.charcoal);
    sLeg.position.set(sx, 0.34, -0.62);
    root.add(sLeg);
    const sTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), mat.orange);
    sTop.position.set(sx, 0.68, -0.62);
    root.add(sTop);
  }

  // Study / Guest Bedroom (Ground left-back)
  addBox(root, 1.3, 0.4, 1.95, mat.linen, -4.02, 0.22, -2.05, { cast: true });
  addBox(root, 1.32, 0.18, 1.0, mat.orange, -4.02, 0.44, -1.6);
  addBox(root, 1.32, 0.75, 0.14, mat.violet, -4.02, 0.62, -3.02);
  addBox(root, 1.1, 0.08, 0.56, mat.oak, -2.35, 0.74, -2.75);
  addBox(root, 0.46, 0.44, 0.46, mat.violetSoft, -2.35, 0.46, -2.25);
  addBox(root, 0.22, 0.24, 0.22, mat.glowWarm, -2.65, 0.9, -2.75);

  // --- WALKABLE FLOATING STAIRCASE (Ground -> Upper) ---
  const stepCount = 12;
  for (let i = 0; i < stepCount; i++) {
    const t = i / (stepCount - 1);
    const sz = THREE.MathUtils.lerp(STAIR_START_Z, STAIR_END_Z, t);
    const sy = THREE.MathUtils.lerp(0.18, UPPER_Y - 0.1, t);
    addBox(root, 1.65, 0.1, 0.28, mat.oak, 0, sy, sz, { cast: true });
  }
  // Angled glass panels & oak handrails following staircase slope
  const stairLen = Math.hypot(STAIR_END_Z - STAIR_START_Z, UPPER_Y - 0.28);
  const stairSlope = Math.atan2(UPPER_Y - 0.28, STAIR_END_Z - STAIR_START_Z);
  for (const hx of [-0.9, 0.9]) {
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, stairLen), mat.oak);
    handrail.position.set(hx, 1.05 + UPPER_Y * 0.48, (STAIR_START_Z + STAIR_END_Z) / 2);
    handrail.rotation.x = -stairSlope;
    root.add(handrail);

    const glassSide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, stairLen), mat.glass);
    glassSide.position.set(hx, 0.62 + UPPER_Y * 0.48, (STAIR_START_Z + STAIR_END_Z) / 2);
    glassSide.rotation.x = -stairSlope;
    root.add(glassSide);
  }

  // =========================================================================
  // UPPER FLOOR (y = 2.75 -> 5.45) — put in upperGroup for Dollhouse Cutaway!
  // =========================================================================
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
  // Balcony chairs
  addBox(upperGroup, 0.65, 0.42, 0.65, mat.violet, -3.5, UPPER_Y + 0.25, 3.98);
  addBox(upperGroup, 0.65, 0.42, 0.65, mat.violet, -2.0, UPPER_Y + 0.25, 3.98);
  addBox(upperGroup, 0.48, 0.34, 0.48, mat.orange, -2.75, UPPER_Y + 0.21, 3.98);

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
  addBox(upperGroup, 1.4, 1.45, 0.06, mat.glass, 0.0, UPPER_Y + 1.4, 3.22);

  // Upper interior partitions with wide doorways
  addBox(upperGroup, 0.14, UH, 1.1, mat.interiorWall, -1.4, UY, 2.65, { collide: true });
  addBox(upperGroup, 0.14, UH, 3.7, mat.interiorWall, -1.4, UY, -1.35, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.0, mat.interiorWall, 1.4, UY, 2.7, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.2, mat.interiorWall, 1.4, UY, 0.3, { collide: true });
  addBox(upperGroup, 0.14, UH, 1.0, mat.interiorWall, 1.4, UY, -2.7, { collide: true });
  // Bedroom 2 / Bathroom divider with doorway gap X: 1.5..2.65
  addBox(upperGroup, 2.1, UH, 0.14, mat.interiorWall, 3.75, UY, 0.2, { collide: true });

  // Upper doorway lintel headers + warm cove glow
  addBox(upperGroup, 0.16, 0.52, 1.65, mat.interiorWall, -1.4, UPPER_Y + UH - 0.26, 1.3);
  addBox(upperGroup, 0.16, 0.52, 1.35, mat.interiorWall, 1.4, UPPER_Y + UH - 0.26, 1.55);
  addBox(upperGroup, 0.16, 0.52, 1.9, mat.interiorWall, 1.4, UPPER_Y + UH - 0.26, -1.25);
  addBox(upperGroup, 1.32, 0.52, 0.16, mat.interiorWall, 2.05, UPPER_Y + UH - 0.26, 0.2);

  // Stairwell glass safety railing at rear & sides of stair opening (front opens straight onto Upper Hall!)
  addBox(upperGroup, 2.2, 0.85, 0.05, mat.glass, 0, UPPER_Y + 0.45, -2.25);
  addBox(upperGroup, 2.24, 0.05, 0.08, mat.charcoal, 0, UPPER_Y + 0.9, -2.25);
  addBox(upperGroup, 0.05, 0.85, 3.1, mat.glass, -1.12, UPPER_Y + 0.45, -0.7, { collide: true });
  addBox(upperGroup, 0.08, 0.05, 3.14, mat.charcoal, -1.12, UPPER_Y + 0.9, -0.7);
  addBox(upperGroup, 0.05, 0.85, 3.1, mat.glass, 1.12, UPPER_Y + 0.45, -0.7, { collide: true });
  addBox(upperGroup, 0.08, 0.05, 3.14, mat.charcoal, 1.12, UPPER_Y + 0.9, -0.7);

  // --- UPPER FLOOR FURNITURE ---
  // Master Bedroom (left wing)
  addBox(upperGroup, 2.1, 0.42, 2.2, mat.linen, -3.55, UPPER_Y + 0.25, -1.35, { cast: true });
  addBox(upperGroup, 2.12, 0.18, 0.95, mat.violetSoft, -3.55, UPPER_Y + 0.48, -0.78);
  addBox(upperGroup, 2.14, 0.88, 0.16, mat.violet, -3.55, UPPER_Y + 0.65, -2.52);
  addBox(upperGroup, 0.65, 0.24, 0.34, mat.orange, -4.02, UPPER_Y + 0.56, -2.18);
  addBox(upperGroup, 0.65, 0.24, 0.34, mat.orange, -3.08, UPPER_Y + 0.56, -2.18);
  // Nightstands & lamps
  for (const nx of [-4.4, -2.7]) {
    addBox(upperGroup, 0.42, 0.42, 0.42, mat.oak, nx, UPPER_Y + 0.22, -2.25);
    addBox(upperGroup, 0.18, 0.24, 0.18, mat.glowWarm, nx, UPPER_Y + 0.56, -2.25);
  }
  // Wardrobe
  addBox(upperGroup, 0.58, 2.05, 1.85, mat.stuccoWarm, -4.45, UPPER_Y + 1.04, 1.25);

  // Bedroom 2 (right front)
  addBox(upperGroup, 1.45, 0.4, 2.0, mat.linen, 3.85, UPPER_Y + 0.24, 1.45, { cast: true });
  addBox(upperGroup, 1.47, 0.16, 1.0, mat.orange, 3.85, UPPER_Y + 0.46, 1.88);
  addBox(upperGroup, 1.1, 0.08, 0.55, mat.oak, 2.55, UPPER_Y + 0.74, 2.75);
  addBox(upperGroup, 0.45, 0.44, 0.45, mat.violetSoft, 2.55, UPPER_Y + 0.46, 2.25);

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
  // ROOF & ROOFTOP GARDEN TERRACE (toggled in Dollhouse Cutaway!)
  // =========================================================================
  addBox(roofGroup, 10.6, 0.24, 7.2, mat.charcoal, 0, ROOF_Y - 0.1, 0.0, { cast: true });
  addBox(roofGroup, 9.8, 0.08, 6.4, mat.deck, 0, ROOF_Y + 0.04, 0.0);
  // Skylight frame & glowing glass over upper hall
  addBox(roofGroup, 2.4, 0.22, 1.85, mat.charcoal, 0, ROOF_Y + 0.18, -0.4);
  addBox(roofGroup, 2.12, 0.12, 1.58, mat.glowWarm, 0, ROOF_Y + 0.28, -0.4);
  // Roof parapet & pergola beams
  addBox(roofGroup, 9.8, 0.42, 0.14, mat.stucco, 0, ROOF_Y + 0.26, 3.16);
  addBox(roofGroup, 9.8, 0.42, 0.14, mat.stucco, 0, ROOF_Y + 0.26, -3.16);
  addBox(roofGroup, 0.14, 0.42, 6.4, mat.stucco, -4.84, ROOF_Y + 0.26, 0.0);
  addBox(roofGroup, 0.14, 0.42, 6.4, mat.stucco, 4.84, ROOF_Y + 0.26, 0.0);
  // Pergola timber beams over rooftop lounge
  for (const px of [1.5, 4.2]) {
    for (const pz of [-2.0, 2.0]) {
      addBox(roofGroup, 0.16, 2.25, 0.16, mat.charcoal, px, ROOF_Y + 1.15, pz);
    }
  }
  for (let i = 0; i < 6; i++) {
    addBox(roofGroup, 0.12, 0.12, 4.4, mat.cedar, 1.55 + i * 0.52, ROOF_Y + 2.32, 0);
  }
  // Rooftop lounge sofa & coffee table
  addBox(roofGroup, 2.0, 0.42, 0.85, mat.violet, 2.85, ROOF_Y + 0.26, -1.05);
  addBox(roofGroup, 1.1, 0.3, 0.65, mat.orange, 2.85, ROOF_Y + 0.2, 0.1);
  // Rooftop planter bed & shrub
  addBox(roofGroup, 2.4, 0.32, 1.6, mat.stuccoWarm, -3.1, ROOF_Y + 0.2, 1.6);
  addBox(roofGroup, 2.15, 0.16, 1.35, mat.grass, -3.1, ROOF_Y + 0.34, 1.6);
  const rShrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), mat.foliageLight);
  rShrub.position.set(-3.1, ROOF_Y + 0.82, 1.6);
  roofGroup.add(rShrub);
  root.add(roofGroup);

  // --- Exterior Trees, Hedges & Bollard Lights ---
  const addTree = (x, z, scale = 1) => {
    const g = new THREE.Group();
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

  // Soft floating architectural light orbs in the sky (animated 3D background ambiance)
  const orbGroup = new THREE.Group();
  const orbDefs = isLowPower
    ? [
        [-8.5, 6.2, -5.5, 0.32, mat.glowOrange],
        [9.2, 7.4, -4.2, 0.42, mat.violetSoft],
      ]
    : [
        [-9.2, 6.8, -5.5, 0.36, mat.glowOrange],
        [10.2, 7.8, -4.8, 0.48, mat.violetSoft],
        [7.8, 5.4, 6.8, 0.26, mat.glowOrange],
        [-7.5, 4.8, 5.6, 0.28, mat.stucco],
        [1.5, 9.6, -7.2, 0.32, mat.glowOrange],
      ];
  orbDefs.forEach(([x, y, z, r, m]) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), m);
    o.position.set(x, y, z);
    orbGroup.add(o);
  });
  root.add(orbGroup);

  return { root, roofGroup, upperGroup, orbGroup, poolWater, colliders };
}

const HouseScene3D = forwardRef(function HouseScene3D(
  {
    expanded = false,
    viewMode = 'human', // 'human' | 'orbit'
    cutaway = false,
    activeSpot = 'foyer',
    scrollProgress = 0,
    onRequestExpand,
    onSpotArrive,
  },
  ref
) {
  const containerRef = useRef(null);
  const stateRef = useRef({
    expanded,
    viewMode,
    cutaway,
    scrollProgress,
    onRequestExpand,
    onSpotArrive,
  });

  // Live control refs updated imperatively from React buttons / mobile pad
  const moveKeysRef = useRef({ forward: false, back: false, left: false, right: false, fast: false });
  const teleportRef = useRef(null);
  const [fallback, setFallback] = useState(() => !detectWebGL());

  useEffect(() => {
    stateRef.current = { expanded, viewMode, cutaway, scrollProgress, onRequestExpand, onSpotArrive };
  }, [expanded, viewMode, cutaway, scrollProgress, onRequestExpand, onSpotArrive]);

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
        powerPreference: isLowPower ? 'low-power' : 'high-performance',
      });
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
    scene.fog = new THREE.FogExp2(0x131d4c, 0.011);
    scene.add(createSkyDome());

    const camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );

    // Balanced twilight skylight + crisp sunlight key + vibrant moving interior lamp
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x3b486b, 1.4));

    const sun = new THREE.DirectionalLight(0xfff5e0, 1.55);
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

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fill.position.set(-14, 8, -12);
    scene.add(fill);

    // Single dynamic warm light that follows the user smoothly in Human View
    const activeRoomLight = new THREE.PointLight(0xffe0b2, 3.4, 14, 1.3);
    activeRoomLight.position.set(0, 2.3, 2.0);
    scene.add(activeRoomLight);

    const { root, roofGroup, orbGroup, poolWater, colliders } = buildWalkableHouse(isLowPower);
    scene.add(root);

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
      velX: 0,
      velZ: 0,
      stride: 0,
      lastSpotCheck: 0,
      lastSpotId: 'garden',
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

      const { expanded: exp, viewMode: mode, cutaway: cut, scrollProgress: scroll } = stateRef.current;

      // Toggle roof cutaway cleanly when exploring
      const nextRoofVisible = !(exp && cut);
      if (roofGroup.visible !== nextRoofVisible) {
        roofGroup.visible = nextRoofVisible;
        if (!isLowPower) renderer.shadowMap.needsUpdate = true;
      }

      // Skip sky orb animation indoors for zero wasted work
      if (!isReducedMotion && (!exp || mode === 'orbit')) {
        orbGroup.children.forEach((orb, idx) => {
          orb.position.y += Math.sin(elapsed * 0.85 + idx * 1.6) * 0.0035;
        });
        poolWater.position.y = 0.02 + Math.sin(elapsed * 1.8) * 0.006;
      }

      if (!exp) {
        // HERO BACKGROUND MODE: house framed gracefully to the right on desktop
        const isDesktop = container.clientWidth >= 1024;
        const sway = isReducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.2;
        const heroTheta = 0.58 + sway + heroOffset.pointerX * 0.14;
        const heroPhi = THREE.MathUtils.clamp(1.14 - heroOffset.pointerY * 0.07 + scroll * 0.15, 0.72, 1.38);
        const heroDist = isDesktop ? 17.5 : 21.5;

        if (isDesktop) heroLookTarget.set(-2.35, 2.2, 0.2);
        else heroLookTarget.set(0, 2.4, 0.2);

        heroDesiredPos.set(
          heroLookTarget.x + Math.sin(heroPhi) * Math.sin(heroTheta) * heroDist,
          heroLookTarget.y + Math.cos(heroPhi) * heroDist + 1.1,
          heroLookTarget.z + Math.sin(heroPhi) * Math.cos(heroTheta) * heroDist
        );

        camera.position.lerp(heroDesiredPos, 0.06);
        camera.lookAt(heroLookTarget);
        activeRoomLight.position.set(0, 2.3, 2.0);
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

        const maxSpeed = keys.fast ? 5.6 : 3.7;
        forwardVec.set(-Math.sin(human.yaw), 0, -Math.cos(human.yaw));
        rightVec.set(Math.cos(human.yaw), 0, -Math.sin(human.yaw));

        let wishX = forwardVec.x * moveZ + rightVec.x * moveX;
        let wishZ = forwardVec.z * moveZ + rightVec.z * moveX;
        const wishLen = Math.hypot(wishX, wishZ);
        if (wishLen > 0.001) {
          wishX = (wishX / wishLen) * maxSpeed;
          wishZ = (wishZ / wishLen) * maxSpeed;
          teleportRef.current = null;
        }

        // Smooth velocity damping for fluid human walking (no jerky starts/stops)
        const damp = 1 - Math.exp(-11 * dt);
        human.velX += (wishX - human.velX) * damp;
        human.velZ += (wishZ - human.velZ) * damp;

        const speedMag = Math.hypot(human.velX, human.velZ);
        if (speedMag > 0.03) {
          const resolved = resolveCollisions(
            human.pos.x + human.velX * dt,
            human.pos.z + human.velZ * dt,
            human.pos.y,
            colliders
          );
          human.pos.x = resolved.x;
          human.pos.z = resolved.z;

          const targetFloor = getTargetFloorY(human.pos.x, human.pos.z, human.floorY);
          human.floorY += (targetFloor - human.floorY) * 0.22;
          if (!isReducedMotion) human.stride += dt * 7.5 * Math.min(1, speedMag / 3.5);

          // Auto-sync room selector label as user walks into a room
          if (elapsed - human.lastSpotCheck > 0.35 && !teleportRef.current) {
            human.lastSpotCheck = elapsed;
            let bestId = null;
            let bestDist = 2.65;
            for (const s of HOUSE_SPOTS) {
              if (Math.abs(s.pos[1] - human.pos.y) > 1.25) continue;
              const d = Math.hypot(s.pos[0] - human.pos.x, s.pos[2] - human.pos.z);
              if (d < bestDist) {
                bestDist = d;
                bestId = s.id;
              }
            }
            if (bestId && bestId !== human.lastSpotId) {
              human.lastSpotId = bestId;
              stateRef.current.onSpotArrive?.(bestId);
            }
          }
        }

        const bobOffset = !isReducedMotion && speedMag > 0.35 ? Math.sin(human.stride) * 0.016 : 0;
        human.pos.y += (human.floorY + EYE_OFFSET + bobOffset - human.pos.y) * 0.22;

        // Move the single lightweight interior lamp gently overhead with the player
        activeRoomLight.position.set(human.pos.x, human.pos.y + 0.85, human.pos.z);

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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [fallback]);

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

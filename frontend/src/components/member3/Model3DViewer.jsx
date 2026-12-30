import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Footprints,
  Home,
  Loader2,
  Maximize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sofa,
  Sun,
  Sunset,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveM3Url } from './member3Api.js';
import LuxuryHouseWalkthrough from './LuxuryHouseWalkthrough.jsx';

function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(60,35,18,0.22)' : 'rgba(255,235,205,0.08)';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = 'rgba(40,22,10,0.35)';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efe7da';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,168,152,0.16)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyTexture(mode = 'day') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (mode === 'night') {
    grad.addColorStop(0, '#070b18');
    grad.addColorStop(0.55, '#131d38');
    grad.addColorStop(1, '#1e2742');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Subtle starry sky & soft moon glow
    for (let i = 0; i < 70; i++) {
      const sx = (i * 73) % 256;
      const sy = (i * 37) % 140;
      const r = i % 5 === 0 ? 1.4 : 0.8;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,248,220,0.85)' : 'rgba(205,225,255,0.65)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const moonGrad = ctx.createRadialGradient(204, 48, 4, 204, 48, 28);
    moonGrad.addColorStop(0, 'rgba(255, 250, 232, 0.95)');
    moonGrad.addColorStop(0.35, 'rgba(210, 226, 255, 0.35)');
    moonGrad.addColorStop(1, 'rgba(210, 226, 255, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(204, 48, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'sunset') {
    grad.addColorStop(0, '#3a4b73');
    grad.addColorStop(0.45, '#c97b63');
    grad.addColorStop(0.78, '#f0b27a');
    grad.addColorStop(1, '#f7d8b5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    grad.addColorStop(0, '#89b9db');
    grad.addColorStop(0.55, '#e8dfd1');
    grad.addColorStop(1, '#f4ede2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addPottedPlant(group, x, y, z, teakMat, leafMat) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 12), teakMat);
  pot.position.set(x, y + 0.17, z);
  group.add(pot);
  const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), leafMat);
  foliage.position.set(x, y + 0.54, z);
  group.add(foliage);
}

function addLushTree(group, x, z, trunkMat, leafMat, leafDarkMat, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 1.7 * scale, 10),
    trunkMat
  );
  trunk.position.set(x, 0.85 * scale, z);
  trunk.castShadow = true;
  group.add(trunk);

  const offsets = [
    [0, 2.0, 0, 0.95],
    [-0.45, 1.7, 0.35, 0.68],
    [0.45, 1.75, -0.3, 0.72],
  ];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const c = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      i % 2 === 0 ? leafMat : leafDarkMat
    );
    c.position.set(x + ox * scale, oy * scale, z + oz * scale);
    c.castShadow = true;
    group.add(c);
  });
}

function createListingBoardTexture(property) {
  const isRent = property?.listingType === 'rent';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Cream/dark luxury signboard background
  ctx.fillStyle = isRent ? '#1f4d3a' : '#241d17';
  ctx.fillRect(0, 0, 512, 256);

  // Inner gold/bronze border
  ctx.strokeStyle = isRent ? '#d9c39e' : '#d4a66a';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);

  // Main title: TO-LET or FOR SALE
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isRent ? 'TO-LET' : 'FOR SALE', 256, 108);

  // Subtitle + Price Label
  ctx.fillStyle = isRent ? '#b8e8cf' : '#f2cda0';
  ctx.font = '600 32px sans-serif';
  const sub = isRent ? 'FOR RENT' : 'LUXURY HOME';
  const price = property?.priceLabel ? ` · ${property.priceLabel}` : '';
  ctx.fillText(`${sub}${price}`, 256, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addNeighborHouse(group, x, z, rotY, wallHex, roofHex, twoStory = false) {
  const house = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.58 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffebc2,
    emissive: 0xffc970,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.85 });

  const plot = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 7.6), trimMat);
  plot.position.y = 0.08;
  plot.receiveShadow = true;
  house.add(plot);

  const h = twoStory ? 4.8 : 2.9;
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, h, 5.0), wallMat);
  body.position.y = h / 2 + 0.16;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.32, 5.6), roofMat);
  roof.position.y = h + 0.3;
  roof.castShadow = true;
  house.add(roof);

  // Front windows
  [-1.7, 0, 1.7].forEach((wx) => {
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.12), winMat);
    win1.position.set(wx, 1.65, 2.52);
    house.add(win1);
    if (twoStory) {
      const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.12), winMat);
      win2.position.set(wx, 3.65, 2.52);
      house.add(win2);
    }
  });

  house.position.set(x, 0, z);
  house.rotation.y = rotY;
  group.add(house);
}

function createRoadVehicle(bodyHex, variant = 'sedan') {
  const veh = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: 0.34,
    metalness: 0.42,
  });
  const cabinMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d2633,
    roughness: 0.12,
    metalness: 0.25,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.85 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d1 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

  if (variant === 'bus') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.55, 1.5), bodyMat);
    body.position.y = 1.08;
    body.castShadow = true;
    veh.add(body);
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.52, 1.54), cabinMat);
    winStrip.position.y = 1.35;
    veh.add(winStrip);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 1.4), new THREE.MeshStandardMaterial({ color: 0xf5efe6 }));
    roof.position.y = 1.9;
    veh.add(roof);
    [-1.6, 1.6].forEach((wx) =>
      [-0.72, 0.72].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12), wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        veh.add(w);
      })
    );
    [-0.45, 0.45].forEach((lz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.24), headMat);
      hl.position.set(2.41, 0.65, lz);
      veh.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.24), tailMat);
      tl.position.set(-2.41, 0.65, lz);
      veh.add(tl);
    });
    return veh;
  }

  if (variant === 'lorry') {
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.5, 1.52),
      new THREE.MeshStandardMaterial({ color: 0xe6ded1, roughness: 0.7 })
    );
    cargo.position.set(-0.65, 1.15, 0);
    cargo.castShadow = true;
    veh.add(cargo);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.42), bodyMat);
    cab.position.set(1.65, 0.95, 0);
    cab.castShadow = true;
    veh.add(cab);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 1.25), cabinMat);
    windshield.position.set(2.26, 1.2, 0);
    veh.add(windshield);
    [-1.6, -0.3, 1.6].forEach((wx) =>
      [-0.72, 0.72].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12), wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        veh.add(w);
      })
    );
    [-0.42, 0.42].forEach((lz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.22), headMat);
      hl.position.set(2.29, 0.58, lz);
      veh.add(hl);
    });
    return veh;
  }

  if (variant === 'bike') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.24), bodyMat);
    frame.position.y = 0.46;
    veh.add(frame);
    [-0.46, 0.46].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12), wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.24, 0);
      veh.add(w);
    });
    const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), cabinMat);
    riderBody.position.set(-0.08, 0.88, 0);
    veh.add(riderBody);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), bodyMat);
    helmet.position.set(-0.02, 1.28, 0);
    veh.add(helmet);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.14), headMat);
    hl.position.set(0.6, 0.62, 0);
    veh.add(hl);
    return veh;
  }

  const isSuv = variant === 'suv';
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, isSuv ? 0.62 : 0.5, 1.18),
    bodyMat
  );
  chassis.position.y = 0.42;
  chassis.castShadow = true;
  veh.add(chassis);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(isSuv ? 1.55 : 1.25, isSuv ? 0.52 : 0.44, 1.02),
    cabinMat
  );
  cabin.position.set(-0.1, isSuv ? 0.94 : 0.84, 0);
  veh.add(cabin);

  [
    [-0.78, 0.22, 0.58],
    [-0.78, 0.22, -0.58],
    [0.78, 0.22, 0.58],
    [0.78, 0.22, -0.58],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, wy, wz);
    veh.add(w);
  });

  [-0.38, 0.38].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), headMat);
    hl.position.set(1.26, 0.44, lz);
    veh.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), tailMat);
    tl.position.set(-1.26, 0.44, lz);
    veh.add(tl);
  });

  return veh;
}

function createPedestrian(shirtHex, pantsHex) {
  const person = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a882, roughness: 0.7 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), pantsMat);
  leftLeg.position.set(0, 0.26, -0.09);
  person.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), pantsMat);
  rightLeg.position.set(0, 0.26, 0.09);
  person.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.32), shirtMat);
  torso.position.y = 0.76;
  torso.castShadow = true;
  person.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
  head.position.y = 1.15;
  person.add(head);

  person.userData = { leftLeg, rightLeg, phase: Math.random() * Math.PI * 2 };
  return person;
}

const EXTERIOR_PALETTES = [
  { wall: 0xf4ede2, trim: 0x221e1c, stone: 0xc8bca9, sofa: 0xf5efe6, roof: 0x8b4c39 },
  { wall: 0xefe3d0, trim: 0x2f3b36, stone: 0xbda892, sofa: 0xebe6dd, roof: 0x3b4856 },
  { wall: 0xe6ece6, trim: 0x26292e, stone: 0xb6bec4, sofa: 0xf7f5f0, roof: 0x5c4738 },
  { wall: 0xf6efe6, trim: 0x3a2c22, stone: 0xd1c2ad, sofa: 0xede3d5, roof: 0x6f6448 },
  { wall: 0xeae5dc, trim: 0x1e2838, stone: 0xb5bec9, sofa: 0xf2f4f7, roof: 0x7c533e },
];

function buildWalkableLuxuryVilla(property) {
  const style = property?.architectureStyle || 'courtyard-villa';
  const themeHex = property?.themeColor || '#9c7a54';
  const idStr = String(property?.id || property?.name || 'villa');
  let propSeed = 0;
  for (let i = 0; i < idStr.length; i++) {
    propSeed = (propSeed * 31 + idStr.charCodeAt(i)) >>> 0;
  }
  const pal = EXTERIOR_PALETTES[propSeed % EXTERIOR_PALETTES.length];

  const villa = new THREE.Group();
  const furnitureGroup = new THREE.Group();
  villa.add(furnitureGroup);
  villa.userData.furnitureGroup = furnitureGroup;
  const woodTex = createWoodTexture();
  const stoneTex = createStoneTexture();

  const plasterMat = new THREE.MeshStandardMaterial({ color: pal.wall, map: stoneTex, roughness: 0.72 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: pal.stone, roughness: 0.88 });
  const teakMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.4, metalness: 0.35 });
  const roofTileMat = new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc49a6c, roughness: 0.3, metalness: 0.7 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(themeHex),
    roughness: 0.5,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaed4e6,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  });
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x359ec4,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x7ea062, roughness: 0.94 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4f753e, roughness: 0.9 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x678f4f, roughness: 0.85 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f6132, roughness: 0.88 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xe6886c, roughness: 0.75 });
  const pavingMat = new THREE.MeshStandardMaterial({ color: 0xd4cab9, roughness: 0.85 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: pal.sofa, roughness: 0.82 });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(themeHex),
    roughness: 0.78,
  });
  const rugMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(themeHex).lerp(new THREE.Color('#ffffff'), 0.65),
    roughness: 0.95,
  });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.8 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.25 });
  const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });

  // Lush Estate Lawn + Stepping Stone Pathway + Garden Bollard Lights
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(20, 0.25, 16), lawnMat);
  lawn.position.y = -0.125;
  lawn.receiveShadow = true;
  villa.add(lawn);

  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.68), pavingMat);
    step.position.set(-3.4, 0.025, 2.5 + s * 0.92);
    step.receiveShadow = true;
    villa.add(step);

    if (s % 2 === 0) {
      const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), charcoalMat);
      bollard.position.set(-2.65, 0.22, 2.5 + s * 0.92);
      villa.add(bollard);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), warmLampMat);
      glow.position.set(-2.65, 0.4, 2.5 + s * 0.92);
      villa.add(glow);
    }
  }

  // Garden Hedges & Flower Beds
  const hedgeBack = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.9, 0.55), hedgeMat);
  hedgeBack.position.set(0, 0.45, -6.8);
  hedgeBack.castShadow = true;
  villa.add(hedgeBack);

  const hedgeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 13.6), hedgeMat);
  hedgeLeft.position.set(-8.6, 0.45, 0);
  hedgeLeft.castShadow = true;
  villa.add(hedgeLeft);

  const hedgeRight = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 13.6), hedgeMat);
  hedgeRight.position.set(8.6, 0.45, 0);
  hedgeRight.castShadow = true;
  villa.add(hedgeRight);

  [-2.0, -1.1, -0.2, 0.7].forEach((fx) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), hedgeMat);
    bush.position.set(fx, 0.22, 2.25);
    villa.add(bush);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), flowerMat);
    bloom.position.set(fx + 0.08, 0.42, 2.28);
    villa.add(bloom);
  });

  // Main Ground Floor Plinth & Hardwood Interior Floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 7.2), stoneMat);
  plinth.position.set(-1.1, 0.14, -1.4);
  plinth.receiveShadow = true;
  villa.add(plinth);

  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.06, 6.8), teakMat);
  innerFloor.position.set(-1.1, 0.3, -1.4);
  innerFloor.receiveShadow = true;
  villa.add(innerFloor);

  // Ground Floor Walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 2.8, 0.24), plasterMat);
  backWall.position.set(-1.1, 1.7, -4.8);
  backWall.castShadow = true;
  villa.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 6.8), plasterMat);
  leftWall.position.set(-6.2, 1.7, -1.4);
  leftWall.castShadow = true;
  villa.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 6.8), accentMat);
  rightWall.position.set(4.0, 1.7, -1.4);
  rightWall.castShadow = true;
  villa.add(rightWall);

  const divWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 2.8), innerWallMat);
  divWallBack.position.set(0.6, 1.7, -3.4);
  villa.add(divWallBack);

  const divWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 2.0), innerWallMat);
  divWallFront.position.set(0.6, 1.7, 0.9);
  villa.add(divWallFront);

  const gfGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.5, 0.06), glassMat);
  gfGlass.position.set(0.5, 1.55, 1.92);
  villa.add(gfGlass);

  // Bright Warm-White Interior Ceiling & Teak Baseboard Skirting (eliminates dark slab ceiling)
  const gfCeiling = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.05, 6.7), innerWallMat);
  gfCeiling.position.set(-1.1, 3.03, -1.4);
  villa.add(gfCeiling);

  const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.12, 0.05), teakMat);
  backSkirt.position.set(-1.1, 0.39, -4.66);
  villa.add(backSkirt);
  const leftSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 6.7), teakMat);
  leftSkirt.position.set(-6.06, 0.39, -1.4);
  villa.add(leftSkirt);
  const rightSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 6.7), teakMat);
  rightSkirt.position.set(3.86, 0.39, -1.4);
  villa.add(rightSkirt);

  // Architectural Window Mullions along Front Glass
  [-2.5, -0.8, 0.9, 2.6].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.55, 0.09), charcoalMat);
    mullion.position.set(mx, 1.55, 1.92);
    villa.add(mullion);
  });

  // Soft Draped Curtains (movable furnishing)
  [-5.7, -2.1, 1.1, 3.7].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.45, 0.12), cushionMat);
    curtain.position.set(cx, 1.6, 1.82);
    furnitureGroup.add(curtain);
  });

  // =====================================
  // ROOM 1: LIVING ROOM (x: -5.8 to -2.2)
  // =====================================
  // Designer Ceiling Recessed Spotlights (always visible — New Home finish)
  [
    [-4.8, -3.2],
    [-3.2, -3.2],
    [-4.8, -0.8],
    [-3.2, -0.8],
    [-1.4, -3.2],
    [-0.4, -3.2],
    [1.8, -3.2],
    [3.0, -3.2],
    [1.8, -0.8],
    [3.0, -0.8],
  ].forEach(([lx, lz]) => {
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 12), brassMat);
    trim.position.set(lx, 3.02, lz);
    villa.add(trim);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), warmLampMat);
    lens.position.set(lx, 3.01, lz);
    villa.add(lens);
  });

  const livingRug = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.02, 2.3), rugMat);
  livingRug.position.set(-4.0, 0.34, -1.4);
  furnitureGroup.add(livingRug);

  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.95), sofaMat);
  sofaBase.position.set(-4.0, 0.54, -2.3);
  furnitureGroup.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.46, 0.2), sofaMat);
  sofaBack.position.set(-4.0, 0.88, -2.68);
  furnitureGroup.add(sofaBack);
  [-5.12, -2.88].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.95), sofaMat);
    arm.position.set(ax, 0.62, -2.3);
    furnitureGroup.add(arm);
  });

  // Living Room Ceiling Fan & Wall Split AC Unit (permanent fixtures)
  const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), brassMat);
  fanRod.position.set(-4.0, 2.84, -1.6);
  villa.add(fanRod);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), brassMat);
  fanHub.position.set(-4.0, 2.66, -1.6);
  villa.add(fanHub);
  [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 0.14), teakMat);
    blade.position.set(-4.0 + Math.cos(ang) * 0.45, 2.66, -1.6 + Math.sin(ang) * 0.45);
    blade.rotation.y = -ang;
    villa.add(blade);
  });
  const livingAc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.22), innerWallMat);
  livingAc.position.set(-4.0, 2.55, -4.58);
  villa.add(livingAc);

  // Accent Throw Pillows
  [-4.75, -3.25].forEach((px) => {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.14), cushionMat);
    pillow.position.set(px, 0.88, -2.48);
    pillow.rotation.x = -0.2;
    furnitureGroup.add(pillow);
  });

  const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.65), teakMat);
  coffeeTbl.position.set(-4.0, 0.47, -1.25);
  furnitureGroup.add(coffeeTbl);

  const tvConsole = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.4), teakMat);
  tvConsole.position.set(-4.0, 0.54, -4.45);
  furnitureGroup.add(tvConsole);
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.82, 0.05), charcoalMat);
  tvScreen.position.set(-4.0, 1.38, -4.62);
  furnitureGroup.add(tvScreen);
  const tvDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.74, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x2c4257 })
  );
  tvDisplay.position.set(-4.0, 1.38, -4.59);
  furnitureGroup.add(tvDisplay);

  // Framed Wall Art above Sofa / Side Wall
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 1.4), brassMat);
  artFrame.position.set(-6.05, 1.75, -2.2);
  furnitureGroup.add(artFrame);
  const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 1.26), cushionMat);
  artCanvas.position.set(-6.04, 1.75, -2.2);
  furnitureGroup.add(artCanvas);

  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.5, 8), brassMat);
  lampPole.position.set(-5.5, 1.08, -2.6);
  furnitureGroup.add(lampPole);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.28, 16), warmLampMat);
  lampShade.position.set(-5.5, 1.9, -2.6);
  furnitureGroup.add(lampShade);

  addPottedPlant(furnitureGroup, -5.6, 0.33, -4.2, teakMat, leafLightMat);
  addPottedPlant(furnitureGroup, -2.4, 0.33, -4.2, teakMat, leafDarkMat);

  // =====================================
  // ROOM 2: KITCHEN & DINING
  // =====================================
  const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 0.85), marbleMat);
  kitchenIsland.position.set(-0.9, 0.78, -3.5);
  villa.add(kitchenIsland);

  // Bar Stools
  [-1.35, -0.45].forEach((sx) => {
    const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), teakMat);
    stoolTop.position.set(sx, 0.88, -2.85);
    furnitureGroup.add(stoolTop);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.56, 8), charcoalMat);
    stoolLeg.position.set(sx, 0.6, -2.85);
    furnitureGroup.add(stoolLeg);
  });

  const backCounter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.6), teakMat);
  backCounter.position.set(-0.9, 0.78, -4.45);
  villa.add(backCounter);

  // Upper Wall Kitchen Cabinets + Modern Refrigerator + Sink Basin
  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 0.36), innerWallMat);
  upperCab.position.set(-0.9, 2.35, -4.52);
  villa.add(upperCab);
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.85, 0.66), stoneMat);
  fridge.position.set(-2.35, 1.25, -4.38);
  villa.add(fridge);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.42), charcoalMat);
  sinkBasin.position.set(-0.9, 1.24, -3.5);
  villa.add(sinkBasin);

  const diningTbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.95), teakMat);
  diningTbl.position.set(-0.9, 1.08, -1.3);
  furnitureGroup.add(diningTbl);
  const diningLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.72, 12), charcoalMat);
  diningLeg.position.set(-0.9, 0.7, -1.3);
  furnitureGroup.add(diningLeg);

  // 4 Dining Chairs around Dining Table
  [
    [-1.4, -0.7, 0],
    [-0.4, -0.7, 0],
    [-1.4, -1.9, Math.PI],
    [-0.4, -1.9, Math.PI],
  ].forEach(([cx, cz, ry]) => {
    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), sofaMat);
    cSeat.position.set(cx, 0.74, cz);
    furnitureGroup.add(cSeat);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.06), teakMat);
    cBack.position.set(cx, 0.98, cz + (ry === 0 ? 0.18 : -0.18));
    furnitureGroup.add(cBack);
  });

  // Pendant Lamps over Dining
  [-1.25, -0.55].forEach((px) => {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), charcoalMat);
    wire.position.set(px, 2.65, -1.3);
    villa.add(wire);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), warmLampMat);
    bulb.position.set(px, 2.2, -1.3);
    villa.add(bulb);
  });

  // =====================================
  // ROOM 3: MASTER BEDROOM
  // =====================================
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.35, 2.2), teakMat);
  bedFrame.position.set(2.4, 0.5, -3.2);
  furnitureGroup.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 2.05), bedMat);
  mattress.position.set(2.4, 0.78, -3.2);
  furnitureGroup.add(mattress);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.14), accentMat);
  headboard.position.set(2.4, 1.1, -4.3);
  furnitureGroup.add(headboard);

  // Plush Pillows, Throw Blanket & Bedroom Split AC
  [1.95, 2.85].forEach((px) => {
    const bedPillow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.38), innerWallMat);
    bedPillow.position.set(px, 0.96, -3.95);
    furnitureGroup.add(bedPillow);
  });
  const throwBlanket = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.9), cushionMat);
  throwBlanket.position.set(2.4, 0.92, -2.65);
  furnitureGroup.add(throwBlanket);
  const bedAc = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.26, 0.22), innerWallMat);
  bedAc.position.set(2.4, 2.55, -4.58);
  villa.add(bedAc);

  // Bedside Nightstands + Lamps
  [1.15, 3.65].forEach((nx) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.42), teakMat);
    stand.position.set(nx, 0.58, -4.0);
    furnitureGroup.add(stand);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 12), warmLampMat);
    lamp.position.set(nx, 0.96, -4.0);
    furnitureGroup.add(lamp);
  });

  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 1.8), teakMat);
  wardrobe.position.set(3.6, 1.4, -1.2);
  furnitureGroup.add(wardrobe);
  const wardrobeMirror = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.65, 0.55), glassMat);
  wardrobeMirror.position.set(3.31, 1.42, -1.2);
  furnitureGroup.add(wardrobeMirror);
  addPottedPlant(furnitureGroup, 1.15, 0.33, -2.1, teakMat, leafLightMat);

  // Warm Interior Point Lights
  const lightLiving = new THREE.PointLight(0xffd79b, 3.8, 10);
  lightLiving.position.set(-4.0, 2.4, -1.8);
  villa.add(lightLiving);
  const lightKitchen = new THREE.PointLight(0xffe6bd, 3.4, 9);
  lightKitchen.position.set(-0.9, 2.4, -2.2);
  villa.add(lightKitchen);
  const lightBed = new THREE.PointLight(0xffd49e, 3.4, 9);
  lightBed.position.set(2.4, 2.4, -2.4);
  villa.add(lightBed);

  // Sleek Floating Interior Staircase (Ground Floor -> 1st Floor)
  const stairSteps = 12;
  for (let i = 0; i < stairSteps; i++) {
    const sy = 0.48 + i * 0.235;
    const sz = 0.95 - i * 0.28;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.075, 0.28), teakMat);
    tread.position.set(0.12, sy, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    villa.add(tread);

    // Subtle brass riser/support bracket
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), charcoalMat);
    bracket.position.set(0.42, sy - 0.08, sz);
    villa.add(bracket);
  }
  // Glass & Brass Staircase Balustrade
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.88, 3.6), glassMat);
  stairGlass.position.set(-0.29, 2.25, -0.6);
  stairGlass.rotation.x = 0.68;
  villa.add(stairGlass);
  const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.85), brassMat);
  stairRail.position.set(-0.29, 2.7, -0.6);
  stairRail.rotation.x = 0.68;
  villa.add(stairRail);

  // Distinct Exterior Silhouette
  const ufSlab = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 7.4), charcoalMat);
  ufSlab.position.set(-1.1, 3.15, -1.4);
  ufSlab.castShadow = true;
  villa.add(ufSlab);

  if (style === 'modern-apartment') {
    // Open walkable 1st-floor apartment level + 2nd-floor crown
    const f1Floor = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.06, 5.6), teakMat);
    f1Floor.position.set(-1.1, 3.29, -1.6);
    villa.add(f1Floor);

    const f1Back = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.2, 0.22), plasterMat);
    f1Back.position.set(-1.1, 4.38, -4.4);
    f1Back.castShadow = true;
    villa.add(f1Back);

    const f1Left = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 5.6), plasterMat);
    f1Left.position.set(-5.8, 4.38, -1.6);
    f1Left.castShadow = true;
    villa.add(f1Left);

    const f1Right = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 5.6), accentMat);
    f1Right.position.set(3.6, 4.38, -1.6);
    f1Right.castShadow = true;
    villa.add(f1Right);

    const f1Balc = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.85, 0.08), glassMat);
    f1Balc.position.set(-1.1, 3.7, 1.35);
    villa.add(f1Balc);

    const f1Roof = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.24, 6.2), accentMat);
    f1Roof.position.set(-1.1, 5.6, -1.5);
    f1Roof.castShadow = true;
    villa.add(f1Roof);

    // 2nd Floor upper architectural crown + vertical timber facade fins + rooftop pergola
    const body2 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.0, 5.2), plasterMat);
    body2.position.set(-1.1, 6.72, -1.8);
    body2.castShadow = true;
    villa.add(body2);
    const crownBand = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 6.0), charcoalMat);
    crownBand.position.set(-1.1, 7.82, -1.8);
    villa.add(crownBand);

    // Vertical architectural facade fins
    [-5.5, -5.0, 3.2, 3.7].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.4, 0.45), teakMat);
      fin.position.set(fx, 4.0, 1.4);
      fin.castShadow = true;
      villa.add(fin);
    });

    // Rooftop Sky Lounge Pergola
    for (let px = -4.2; px <= 2.2; px += 0.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 4.2), teakMat);
      beam.position.set(px, 8.65, -1.8);
      villa.add(beam);
    }
    [
      [-4.2, -3.6],
      [2.2, -3.6],
      [-4.2, 0.0],
      [2.2, 0.0],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), charcoalMat);
      col.position.set(cx, 8.2, cz);
      villa.add(col);
    });
  } else if (style === 'duplex-garden') {
    const f1Floor = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.06, 4.6), teakMat);
    f1Floor.position.set(-1.6, 3.29, -2.0);
    villa.add(f1Floor);

    const f1Back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 0.22), plasterMat);
    f1Back.position.set(-1.6, 4.38, -4.3);
    f1Back.castShadow = true;
    villa.add(f1Back);

    const f1Left = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 4.6), plasterMat);
    f1Left.position.set(-5.1, 4.38, -2.0);
    f1Left.castShadow = true;
    villa.add(f1Left);

    const f1Right = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 4.6), accentMat);
    f1Right.position.set(1.9, 4.38, -2.0);
    f1Right.castShadow = true;
    villa.add(f1Right);

    const ufGlass = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.0, 0.08), glassMat);
    ufGlass.position.set(-1.6, 3.8, 0.42);
    villa.add(ufGlass);

    // Pitched Heritage Gable Roof (Front + Back slopes)
    const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 3.4), roofTileMat);
    frontSlope.position.set(-1.6, 6.05, -0.45);
    frontSlope.rotation.x = 0.42;
    frontSlope.castShadow = true;
    villa.add(frontSlope);

    const backSlope = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 3.4), roofTileMat);
    backSlope.position.set(-1.6, 6.05, -3.45);
    backSlope.rotation.x = -0.42;
    backSlope.castShadow = true;
    villa.add(backSlope);

    // Front Porch Columns
    [-4.8, -1.6, 1.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.0, 12), stoneMat);
      col.position.set(px, 1.65, 2.05);
      col.castShadow = true;
      villa.add(col);
    });

    const stoneTower = new THREE.Mesh(new THREE.BoxGeometry(1.7, 6.8, 2.2), stoneMat);
    stoneTower.position.set(3.2, 3.4, -3.5);
    stoneTower.castShadow = true;
    villa.add(stoneTower);

    // Side Garden Gazebo
    const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), roofTileMat);
    gazeboRoof.position.set(6.2, 2.8, 1.2);
    gazeboRoof.rotation.y = Math.PI / 4;
    villa.add(gazeboRoof);
    [
      [5.1, 0.1],
      [7.3, 0.1],
      [5.1, 2.3],
      [7.3, 2.3],
    ].forEach(([gx, gz]) => {
      const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), teakMat);
      gp.position.set(gx, 1.2, gz);
      villa.add(gp);
    });
  } else {
    // Open walkable 1st-floor Courtyard Villa Upper Suite + Balcony
    const f1Floor = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.06, 4.6), teakMat);
    f1Floor.position.set(-2.2, 3.29, -2.2);
    villa.add(f1Floor);

    const f1Back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 0.22), plasterMat);
    f1Back.position.set(-2.2, 4.38, -4.5);
    f1Back.castShadow = true;
    villa.add(f1Back);

    const f1Left = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 4.6), plasterMat);
    f1Left.position.set(-5.7, 4.38, -2.2);
    f1Left.castShadow = true;
    villa.add(f1Left);

    const f1Right = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 4.6), accentMat);
    f1Right.position.set(1.3, 4.38, -2.2);
    f1Right.castShadow = true;
    villa.add(f1Right);

    const ufGlass = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.0, 0.08), glassMat);
    ufGlass.position.set(-2.2, 3.8, 0.12);
    villa.add(ufGlass);

    const topRoof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, 5.4), charcoalMat);
    topRoof.position.set(-2.2, 5.55, -2.0);
    topRoof.castShadow = true;
    villa.add(topRoof);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 5.4), teakMat);
    deck.position.set(6.0, 0.08, -1.0);
    deck.receiveShadow = true;
    villa.add(deck);

    // Poolside Sun Loungers
    [5.2, 6.6].forEach((lx) => {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 1.85), sofaMat);
      lounger.position.set(lx, 0.25, -0.5);
      villa.add(lounger);
    });

    const poolBorder = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 3.2), stoneMat);
    poolBorder.position.set(5.9, 0.1, 3.5);
    villa.add(poolBorder);

    const poolWater = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.21, 2.8), poolMat);
    poolWater.position.set(5.9, 0.11, 3.5);
    villa.add(poolWater);

    for (let i = 0; i < 8; i++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.15), teakMat);
      louver.position.set(6.0, 2.85, -2.8 + i * 0.45);
      villa.add(louver);
    }
  }

  // 1st Floor Ceiling Spotlights & Optional Lounge Furniture (all styles)
  [
    [-3.2, -3.0],
    [-1.2, -3.0],
    [-3.2, -1.0],
    [-1.2, -1.0],
  ].forEach(([lx, lz]) => {
    const f1Trim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12), brassMat);
    f1Trim.position.set(lx, 5.38, lz);
    villa.add(f1Trim);
    const f1Lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), warmLampMat);
    f1Lens.position.set(lx, 5.37, lz);
    villa.add(f1Lens);
  });

  const f1Rug = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 1.9), rugMat);
  f1Rug.position.set(-2.0, 3.33, -2.0);
  furnitureGroup.add(f1Rug);
  const f1Sofa = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 0.85), sofaMat);
  f1Sofa.position.set(-2.0, 3.53, -3.2);
  furnitureGroup.add(f1Sofa);
  const f1Tbl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.26, 0.55), teakMat);
  f1Tbl.position.set(-2.0, 3.45, -2.0);
  furnitureGroup.add(f1Tbl);
  const f1Light = new THREE.PointLight(0xffd89e, 3.2, 10);
  f1Light.position.set(-2.0, 5.1, -2.0);
  villa.add(f1Light);

  // Lush Courtyard & Perimeter Trees
  addLushTree(villa, -7.2, 4.2, teakMat, leafLightMat, leafDarkMat, 1.15);
  addLushTree(villa, -7.0, -4.6, teakMat, leafLightMat, leafDarkMat, 1.0);
  addLushTree(villa, 7.1, -4.8, teakMat, leafLightMat, leafDarkMat, 1.2);
  addLushTree(villa, 7.2, 5.0, teakMat, leafLightMat, leafDarkMat, 0.95);
  addLushTree(villa, 0.8, 5.2, teakMat, leafLightMat, leafDarkMat, 0.9);

  // Extended Neighborhood Ground, Front Asphalt Road, Curbs & Streetlamps
  const outerGround = new THREE.Mesh(new THREE.BoxGeometry(72, 0.2, 56), lawnMat);
  outerGround.position.set(0, -0.22, 6);
  outerGround.receiveShadow = true;
  villa.add(outerGround);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x34363a, roughness: 0.9 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(70, 0.08, 4.6), roadMat);
  road.position.set(0, -0.04, 10.6);
  road.receiveShadow = true;
  villa.add(road);

  // Sidewalk curbs
  [8.1, 13.1].forEach((cz) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, 0.7), pavingMat);
    curb.position.set(0, 0.02, cz);
    curb.receiveShadow = true;
    villa.add(curb);
  });

  // Dashed road lane markings
  const laneMat = new THREE.MeshBasicMaterial({ color: 0xf5efe6 });
  for (let lx = -30; lx <= 30; lx += 3.2) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.14), laneMat);
    dash.position.set(lx, 0.01, 10.6);
    villa.add(dash);
  }

  // Streetlamps along sidewalk
  [-15, -5, 5, 15].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), charcoalMat);
    pole.position.set(sx, 1.6, 8.05);
    villa.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), charcoalMat);
    arm.position.set(sx, 3.15, 8.35);
    villa.add(arm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.24), warmLampMat);
    bulb.position.set(sx, 3.09, 8.6);
    villa.add(bulb);
  });

  // Neighboring Houses (Left, Right, and Across the Street)
  addNeighborHouse(villa, -15.5, -1.2, 0, 0xefe3d0, 0x8b4c39, false);
  addNeighborHouse(villa, 16.0, -1.0, 0, 0xe8e4dc, 0x3b4856, true);
  addNeighborHouse(villa, -13.5, 18.2, Math.PI, 0xf3eadb, 0x7c533e, true);
  addNeighborHouse(villa, -0.5, 18.5, Math.PI, 0xe5dfd5, 0x4f6457, false);
  addNeighborHouse(villa, 12.5, 18.0, Math.PI, 0xf1e6d2, 0x6b4f3b, true);

  // Front Compound Wall & Luxury Entrance Gate
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 0.26), plasterMat);
  wallLeft.position.set(-6.5, 0.58, 7.25);
  wallLeft.castShadow = true;
  villa.add(wallLeft);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.15, 0.26), plasterMat);
  wallRight.position.set(3.4, 0.58, 7.25);
  wallRight.castShadow = true;
  villa.add(wallRight);

  // Gate Pillars + Pillar Lights
  [-4.2, -1.9].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.42), stoneMat);
    pillar.position.set(gx, 0.82, 7.25);
    pillar.castShadow = true;
    villa.add(pillar);
    const capLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), warmLampMat);
    capLight.position.set(gx, 1.72, 7.25);
    villa.add(capLight);
  });

  // Open Modern Teak & Charcoal Double Gate Leaves
  const leftGate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.08), teakMat);
  leftGate.position.set(-4.0, 0.68, 6.75);
  leftGate.rotation.y = Math.PI / 2 - 0.22;
  villa.add(leftGate);

  const rightGate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.08), teakMat);
  rightGate.position.set(-2.1, 0.68, 6.75);
  rightGate.rotation.y = -Math.PI / 2 + 0.22;
  villa.add(rightGate);

  // Moving Road Traffic: Cars, Bus, Lorry & Motorbikes in Both Lanes
  const car1 = createRoadVehicle(0xb84a39, 'sedan');
  car1.position.set(-20, 0, 9.5);
  villa.add(car1);

  const bus1 = createRoadVehicle(0xd49b2a, 'bus');
  bus1.position.set(16, 0, 11.7);
  bus1.rotation.y = Math.PI;
  villa.add(bus1);

  const lorry1 = createRoadVehicle(0x3a6485, 'lorry');
  lorry1.position.set(-4, 0, 9.5);
  villa.add(lorry1);

  const bike1 = createRoadVehicle(0x2b2d30, 'bike');
  bike1.position.set(8, 0, 9.1);
  villa.add(bike1);

  const bike2 = createRoadVehicle(0xc44536, 'bike');
  bike2.position.set(-10, 0, 12.1);
  bike2.rotation.y = Math.PI;
  villa.add(bike2);

  const suv1 = createRoadVehicle(0x2f5d80, 'suv');
  suv1.position.set(-24, 0, 11.7);
  suv1.rotation.y = Math.PI;
  villa.add(suv1);

  villa.userData.vehicles = [
    { mesh: car1, dir: 1, speed: 0.068 },
    { mesh: bus1, dir: -1, speed: 0.048 },
    { mesh: lorry1, dir: 1, speed: 0.044 },
    { mesh: bike1, dir: 1, speed: 0.092 },
    { mesh: bike2, dir: -1, speed: 0.088 },
    { mesh: suv1, dir: -1, speed: 0.062 },
  ];

  // Pedestrians Walking Along the Sidewalk
  const ped1 = createPedestrian(0xd96b43, 0x2c3645);
  ped1.position.set(-12, 0.08, 8.1);
  villa.add(ped1);

  const ped2 = createPedestrian(0x4b7f62, 0x252525);
  ped2.position.set(6, 0.08, 8.15);
  ped2.rotation.y = Math.PI;
  villa.add(ped2);

  const ped3 = createPedestrian(0x526b94, 0x3b322c);
  ped3.position.set(14, 0.08, 13.05);
  ped3.rotation.y = Math.PI;
  villa.add(ped3);

  villa.userData.pedestrians = [
    { mesh: ped1, dir: 1, speed: 0.022 },
    { mesh: ped2, dir: -1, speed: 0.019 },
    { mesh: ped3, dir: -1, speed: 0.024 },
  ];

  // Outer Garden "FOR SALE" / "TO-LET" Signboard
  const signGroup = new THREE.Group();
  [-0.52, 0.52].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), charcoalMat);
    post.position.set(px, 0.625, 0);
    post.castShadow = true;
    signGroup.add(post);
  });
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.74, 0.07), charcoalMat);
  boardFrame.position.set(0, 1.05, 0);
  boardFrame.castShadow = true;
  signGroup.add(boardFrame);

  const boardTex = createListingBoardTexture(property);
  const boardFaceMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.66), boardFaceMat);
  frontFace.position.set(0, 1.05, 0.04);
  signGroup.add(frontFace);
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.66), boardFaceMat);
  backFace.position.set(0, 1.05, -0.04);
  backFace.rotation.y = Math.PI;
  signGroup.add(backFace);

  signGroup.position.set(-0.55, 0, 7.75);
  signGroup.rotation.y = 0.12;
  villa.add(signGroup);

  return villa;
}

const INTERIOR_STATIONS = [
  { id: 'exterior', roomName: '', label: 'Exterior Orbit', pos: [11.2, 6.4, 12.2], target: [0, 1.6, 0], walk: false },
  { id: 'living', roomName: 'Living Room', label: 'Living Room', pos: [-4.0, 1.65, 0.8], yaw: 0, pitch: -0.05, walk: true },
  { id: 'kitchen', roomName: 'Kitchen & Dining', label: 'Kitchen & Dining', pos: [-0.9, 1.65, 0.6], yaw: 0, pitch: -0.05, walk: true },
  { id: 'bedroom', roomName: 'Master Bedroom', label: 'Master Bedroom', pos: [2.4, 1.65, 0.6], yaw: 0, pitch: -0.05, walk: true },
  { id: 'firstfloor', roomName: '', label: '1st Floor Suite', pos: [-2.0, 4.9, -0.6], yaw: Math.PI, pitch: -0.06, walk: true },
  { id: 'pool', roomName: 'Full 360° Sphere Sample', label: 'Pool & Garden', pos: [6.0, 1.75, 0.8], yaw: Math.PI, pitch: -0.1, walk: true },
];

export default function Model3DViewer({
  property,
  activeRoomName,
  onRoomChange,
  onUpload3dModel,
  onDeleteMedia,
  uploading = false,
}) {
  const models3d = property?.models3d || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [stationId, setStationId] = useState('exterior');
  const [viewerEngine, setViewerEngine] = useState('luxury14');
  const [walkMode, setWalkMode] = useState(false);
  const [interiorMode, setInteriorMode] = useState('empty');
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [autoTour, setAutoTour] = useState(false);
  const [showFloorPlan, setShowFloorPlan] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [modelError, setModelError] = useState('');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const fileRef = useRef(null);
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const sceneEnvRef = useRef(null);
  const playerDotRef = useRef(null);
  const walkRef = useRef({
    active: false,
    keys: new Set(),
    yaw: 0,
    pitch: 0,
    dragging: false,
    sx: 0,
    sy: 0,
    bobPhase: 0,
    baseY: 1.65,
  });

  useEffect(() => {
    setActiveIdx(0);
    setStationId('exterior');
    setWalkMode(false);
    walkRef.current.active = false;
  }, [property?.id]);

  const activeModel = models3d[activeIdx] || null;
  const modelUrl = activeModel ? resolveM3Url(activeModel.modelUrl) : '';

  useEffect(() => {
    if (!modelUrl) return undefined;
    const container = containerRef.current;
    if (!container) return undefined;

    let animId = 0;
    setModelError('');

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = createSkyTexture();
    scene.fog = new THREE.Fog('#e6ded0', 22, 50);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 1000);
    camera.position.set(11.2, 6.4, 12.2);
    camera.rotation.order = 'YXZ';
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfff7e6, 0x7c8a6c, 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sun.position.set(12, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    // Warm Architectural Interior & Garden Lights (glow during Sunset & Nighttime)
    const livingLight = new THREE.PointLight(0xffcf87, 0.35, 11, 1.6);
    livingLight.position.set(-4.0, 2.35, -1.6);
    scene.add(livingLight);

    const kitchenLight = new THREE.PointLight(0xffe0a8, 0.3, 10, 1.6);
    kitchenLight.position.set(-0.9, 2.35, -2.0);
    scene.add(kitchenLight);

    const bedroomLight = new THREE.PointLight(0xffc978, 0.3, 10, 1.6);
    bedroomLight.position.set(2.4, 2.3, -1.6);
    scene.add(bedroomLight);

    const poolGlowLight = new THREE.PointLight(0x45d1f5, 0.2, 9, 1.5);
    poolGlowLight.position.set(5.8, 0.85, -1.2);
    scene.add(poolGlowLight);

    const gardenPathLight = new THREE.PointLight(0xffd28a, 0.2, 10, 1.5);
    gardenPathLight.position.set(-2.65, 1.2, 3.8);
    scene.add(gardenPathLight);

    sceneEnvRef.current = {
      scene,
      renderer,
      hemi,
      sun,
      warmLights: [livingLight, kitchenLight, bedroomLight, gardenPathLight],
      poolGlowLight,
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 1.6, 0);
    controls.autoRotate = !modelUrl;
    controls.autoRotateSpeed = 0.55;
    controlsRef.current = controls;

    let villaGroup = null;
    if (modelUrl) {
      setLoadingModel(true);
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 6.2 / maxDim;
          root.scale.setScalar(scale);
          root.position.sub(center.multiplyScalar(scale));
          scene.add(root);
          setLoadingModel(false);
        },
        undefined,
        () => {
          setLoadingModel(false);
          setModelError('Could not load uploaded 3D file. Showing interactive villa.');
          villaGroup = buildWalkableLuxuryVilla(property);
          if (villaGroup.userData?.furnitureGroup) {
            villaGroup.userData.furnitureGroup.visible = interiorMode === 'furnished';
            sceneEnvRef.current.furnitureGroup = villaGroup.userData.furnitureGroup;
          }
          scene.add(villaGroup);
        }
      );
    } else {
      villaGroup = buildWalkableLuxuryVilla(property);
      if (villaGroup.userData?.furnitureGroup) {
        villaGroup.userData.furnitureGroup.visible = interiorMode === 'furnished';
        sceneEnvRef.current.furnitureGroup = villaGroup.userData.furnitureGroup;
      }
      scene.add(villaGroup);
    }

    // True First-Person Mouse Look when Walk Mode is active
    const dom = renderer.domElement;
    const onPointerDown = (e) => {
      if (!walkRef.current.active) return;
      walkRef.current.dragging = true;
      walkRef.current.sx = e.clientX;
      walkRef.current.sy = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!walkRef.current.active || !walkRef.current.dragging) return;
      const dx = e.clientX - walkRef.current.sx;
      const dy = e.clientY - walkRef.current.sy;
      walkRef.current.sx = e.clientX;
      walkRef.current.sy = e.clientY;
      walkRef.current.yaw += dx * 0.0042;
      walkRef.current.pitch = Math.max(
        -0.75,
        Math.min(0.75, walkRef.current.pitch + dy * 0.0035)
      );
    };
    const onPointerUp = () => {
      walkRef.current.dragging = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onKeyDown = (e) => {
      if (walkRef.current.active) {
        const key = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
          e.preventDefault();
        }
        walkRef.current.keys.add(key);
      }
    };
    const onKeyUp = (e) => {
      walkRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 760;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(onResize, 60);
    };
    document.addEventListener('fullscreenchange', onFsChange);

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (walkRef.current.active) {
        // Apply pure first-person head rotation (yaw + pitch)
        camera.rotation.y = walkRef.current.yaw;
        camera.rotation.x = walkRef.current.pitch;

        if (walkRef.current.keys.size > 0) {
          const speed = 0.085;
          camera.getWorldDirection(forward);
          forward.y = 0;
          forward.normalize();
          right.crossVectors(forward, camera.up).normalize();

          const move = new THREE.Vector3();
          const k = walkRef.current.keys;
          if (k.has('w') || k.has('arrowup')) move.addScaledVector(forward, speed);
          if (k.has('s') || k.has('arrowdown')) move.addScaledVector(forward, -speed);
          if (k.has('d') || k.has('arrowright')) move.addScaledVector(right, speed);
          if (k.has('a') || k.has('arrowleft')) move.addScaledVector(right, -speed);

          // Boundary clamp so user walks naturally inside estate & rooms
          const nextX = Math.max(-5.8, Math.min(8.0, camera.position.x + move.x));
          const nextZ = Math.max(-4.3, Math.min(5.5, camera.position.z + move.z));
          camera.position.x = nextX;
          camera.position.z = nextZ;

          walkRef.current.bobPhase += 0.18;
          camera.position.y = (walkRef.current.baseY || 1.65) + Math.sin(walkRef.current.bobPhase) * 0.025;
        }
      } else {
        controls.update();
      }

      if (villaGroup?.userData?.vehicles) {
        for (const v of villaGroup.userData.vehicles) {
          v.mesh.position.x += v.dir * v.speed;
          if (v.dir > 0 && v.mesh.position.x > 30) v.mesh.position.x = -30;
          if (v.dir < 0 && v.mesh.position.x < -30) v.mesh.position.x = 30;
        }
      }

      if (villaGroup?.userData?.pedestrians) {
        for (const p of villaGroup.userData.pedestrians) {
          p.mesh.position.x += p.dir * p.speed;
          if (p.dir > 0 && p.mesh.position.x > 26) p.mesh.position.x = -26;
          if (p.dir < 0 && p.mesh.position.x < -26) p.mesh.position.x = 26;
          p.mesh.userData.phase += 0.14;
          const swing = Math.sin(p.mesh.userData.phase) * 0.38;
          p.mesh.userData.leftLeg.rotation.z = swing;
          p.mesh.userData.rightLeg.rotation.z = -swing;
        }
      }

      if (walkRef.current.active && playerDotRef.current) {
        const px = Math.max(4, Math.min(96, ((camera.position.x + 6.2) / 14.4) * 100));
        const pz = Math.max(6, Math.min(94, ((camera.position.z + 4.8) / 10.4) * 100));
        const deg = -THREE.MathUtils.radToDeg(walkRef.current.yaw);
        playerDotRef.current.style.left = `${px}%`;
        playerDotRef.current.style.top = `${pz}%`;
        playerDotRef.current.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      sceneEnvRef.current = null;
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelUrl, viewerEngine, property?.id, property?.architectureStyle, property?.themeColor]);

  const goToStation = (station, notifyParent = true) => {
    setStationId(station.id);
    setWalkMode(station.walk);
    walkRef.current.active = station.walk;
    if (notifyParent && station.roomName && onRoomChange) {
      onRoomChange(station.roomName);
    }
    if (!cameraRef.current || !controlsRef.current) return;

    const cam = cameraRef.current;
    const ctrls = controlsRef.current;

    if (station.walk) {
      ctrls.enabled = false;
      ctrls.autoRotate = false;
      cam.position.set(...station.pos);
      walkRef.current.baseY = station.pos[1] || 1.65;
      walkRef.current.yaw = station.yaw ?? 0;
      walkRef.current.pitch = station.pitch ?? 0;
      cam.rotation.set(walkRef.current.pitch, walkRef.current.yaw, 0, 'YXZ');
    } else {
      ctrls.enabled = true;
      ctrls.autoRotate = !modelUrl;
      cam.position.set(...station.pos);
      ctrls.target.set(...station.target);
      ctrls.update();
    }
  };

  // Switch Day / Golden Sunset / Nighttime atmosphere instantly without resetting camera
  useEffect(() => {
    const env = sceneEnvRef.current;
    if (!env) return;
    const { scene, renderer, hemi, sun, warmLights, poolGlowLight } = env;

    if (timeOfDay === 'night') {
      scene.background = createSkyTexture('night');
      scene.fog = new THREE.Fog('#121a30', 20, 48);
      hemi.color.setHex(0x6b85c4);
      hemi.groundColor.setHex(0x1e2436);
      hemi.intensity = 0.48;
      sun.color.setHex(0x9ab8f5);
      sun.intensity = 0.55;
      sun.position.set(-10, 16, -8);
      warmLights.forEach((lt) => {
        lt.intensity = 3.2;
      });
      poolGlowLight.intensity = 2.6;
      renderer.toneMappingExposure = 1.18;
    } else if (timeOfDay === 'sunset') {
      scene.background = createSkyTexture('sunset');
      scene.fog = new THREE.Fog('#dfb18e', 22, 50);
      hemi.color.setHex(0xffc99e);
      hemi.groundColor.setHex(0x6b5d4f);
      hemi.intensity = 0.92;
      sun.color.setHex(0xff9b54);
      sun.intensity = 1.65;
      sun.position.set(-14, 7, 10);
      warmLights.forEach((lt) => {
        lt.intensity = 1.8;
      });
      poolGlowLight.intensity = 1.2;
      renderer.toneMappingExposure = 1.12;
    } else {
      scene.background = createSkyTexture('day');
      scene.fog = new THREE.Fog('#e6ded0', 22, 50);
      hemi.color.setHex(0xfff7e6);
      hemi.groundColor.setHex(0x7c8a6c);
      hemi.intensity = 1.15;
      sun.color.setHex(0xfff1d6);
      sun.intensity = 1.85;
      sun.position.set(12, 18, 12);
      warmLights.forEach((lt) => {
        lt.intensity = 0.3;
      });
      poolGlowLight.intensity = 0.2;
      renderer.toneMappingExposure = 1.08;
    }
  }, [timeOfDay, property?.id, modelUrl]);

  // Toggle Empty (New Home) vs Furnished Interior instantly
  useEffect(() => {
    const fg = sceneEnvRef.current?.furnitureGroup;
    if (fg) {
      fg.visible = interiorMode === 'furnished';
    }
  }, [interiorMode, property?.id, modelUrl]);

  // Smooth Guided Walkthrough across Exterior & All Rooms
  useEffect(() => {
    if (!autoTour) return;
    const timer = window.setInterval(() => {
      const idx = INTERIOR_STATIONS.findIndex((s) => s.id === stationId);
      const next = INTERIOR_STATIONS[(idx + 1) % INTERIOR_STATIONS.length];
      goToStation(next, false);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoTour, stationId]);

  useEffect(() => {
    if (!activeRoomName) return;
    const match = INTERIOR_STATIONS.find(
      (s) => s.roomName && s.roomName.toLowerCase() === activeRoomName.toLowerCase()
    );
    if (match && match.id !== stationId) {
      goToStation(match, false);
    }
  }, [activeRoomName]);

  const stepWalk = (dx, dz) => {
    if (!cameraRef.current || !walkRef.current.active) return;
    const cam = cameraRef.current;
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    cam.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, cam.up).normalize();
    const delta = new THREE.Vector3()
      .addScaledVector(forward, dz * 0.75)
      .addScaledVector(right, dx * 0.75);
    cam.position.x = Math.max(-5.8, Math.min(8.0, cam.position.x + delta.x));
    cam.position.z = Math.max(-4.3, Math.min(5.5, cam.position.z + delta.z));
  };

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile || !onUpload3dModel) return;
    await onUpload3dModel(selectedFile, title.trim() || 'Property 3D Model');
    setSelectedFile(null);
    setTitle('');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section className="m3-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <div>
          <div className="step-label">Interactive 3D Walk-Through</div>
          <h2 className="step-title">Explore 3D Villa &amp; Walk Inside Rooms</h2>
          <p className="step-desc">
            Click any room below to walk inside at eye level — drag to look around in place and use WASD / Arrow keys or the D-pad to walk.
          </p>
        </div>
        <span className="m3-badge">
          <Box size={13} />
          {models3d.length > 0
            ? 'Custom 3D model loaded'
            : '15-View Luxury 3D · Street, Gate & Live Weather'}
        </span>
      </div>

      {models3d.length === 0 ? (
        <LuxuryHouseWalkthrough property={property} />
      ) : (
      <>
      {/* Organized 3D Controls Dock */}
      <div
        className="m3-3d-dock"
        style={{
          background: '#f4f8fc',
          border: '1px solid #cbd5e1',
          borderRadius: 16,
          padding: '12px 14px',
          marginBottom: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Row 1: Rooms & Viewpoints (single clean horizontal row) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#1d5b8c',
              minWidth: 68,
              flexShrink: 0,
            }}
          >
            Walk Room
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
            {INTERIOR_STATIONS.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`m3-cat-pill ${stationId === st.id ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: '0.76rem', whiteSpace: 'nowrap' }}
                onClick={() => {
                  setAutoTour(false);
                  goToStation(st);
                }}
              >
                {st.walk && <Footprints size={11} />}
                <span>{st.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Interior Mode, Lighting & Auto Tour */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border-soft, #e2e8f0)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#1d5b8c',
                minWidth: 68,
              }}
            >
              Interior
            </span>
            <div className="mode-switch" role="group" aria-label="Interior furnishing mode">
              <button
                type="button"
                className={interiorMode === 'empty' ? 'active' : ''}
                style={{ padding: '5px 12px', fontSize: '0.79rem' }}
                onClick={() => setInteriorMode('empty')}
              >
                <Home size={12} style={{ verticalAlign: -1, marginRight: 5 }} />
                Empty (New Home)
              </button>
              <button
                type="button"
                className={interiorMode === 'furnished' ? 'active' : ''}
                style={{ padding: '5px 12px', fontSize: '0.79rem' }}
                onClick={() => setInteriorMode('furnished')}
              >
                <Sofa size={12} style={{ verticalAlign: -1, marginRight: 5 }} />
                Furnished
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div className="mode-switch" role="group" aria-label="Time of day lighting">
              {[
                { id: 'day', label: 'Day', Icon: Sun },
                { id: 'sunset', label: 'Sunset', Icon: Sunset },
                { id: 'night', label: 'Night', Icon: Moon },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={timeOfDay === id ? 'active' : ''}
                  style={{ padding: '5px 11px', fontSize: '0.79rem' }}
                  onClick={() => setTimeOfDay(id)}
                >
                  <Icon size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`btn btn-sm ${autoTour ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 13px', fontSize: '0.79rem' }}
              onClick={() => setAutoTour((prev) => !prev)}
            >
              {autoTour ? <Pause size={13} /> : <Play size={13} />}
              {autoTour ? 'Pause Tour' : 'Auto Tour'}
            </button>
          </div>
        </div>
      </div>

      <div ref={wrapperRef} style={{ position: 'relative' }}>
        <div ref={containerRef} className="m3-viewer-canvas" style={{ background: '#e6ded0' }} />

        <div className="m3-viewer-hud">
          <span className="m3-viewer-chip">
            {walkMode
              ? 'First-Person Walk: Drag to look around · WASD / Arrows to walk'
              : 'Exterior Orbit: Drag to rotate · Scroll to zoom'}
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="m3-viewer-chip"
              onClick={() => goToStation(INTERIOR_STATIONS[0])}
            >
              <RotateCcw size={13} />
              Reset
            </button>
            <button
              type="button"
              className="m3-viewer-chip"
              onClick={toggleFullscreen}
            >
              <Maximize2 size={13} />
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>

        {/* 2D Interactive Mini Floor Plan (bottom-left corner) */}
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: 14,
            zIndex: 6,
          }}
        >
          {!showFloorPlan ? (
            <button
              type="button"
              className="m3-viewer-chip"
              onClick={() => setShowFloorPlan(true)}
            >
              <Box size={13} />
              Floor Plan
            </button>
          ) : (
            <div
              style={{
                width: 214,
                background: 'rgba(28, 24, 20, 0.86)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: 14,
                padding: '9px 10px 10px',
                color: '#fff',
                boxShadow: '0 10px 28px rgba(0,0,0,0.3)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#e5d5be',
                }}
              >
                <span>{stationId === 'firstfloor' ? '1st Floor Plan' : 'Ground Floor Plan'}</span>
                <button
                  type="button"
                  onClick={() => setShowFloorPlan(false)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#d4c8b6',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Hide
                </button>
              </div>

              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 112,
                  borderRadius: 9,
                  background: '#2c2620',
                  border: '1px solid rgba(255,255,255,0.14)',
                  overflow: 'hidden',
                }}
              >
                {[
                  { id: 'living', label: 'Living', left: '2%', top: '4%', width: '27%', height: '62%' },
                  { id: 'kitchen', label: 'Kitchen', left: '30%', top: '4%', width: '21%', height: '62%' },
                  { id: 'bedroom', label: 'Bedroom', left: '52%', top: '4%', width: '22%', height: '62%' },
                  { id: 'pool', label: 'Pool', left: '75%', top: '4%', width: '23%', height: '92%' },
                  { id: 'firstfloor', label: '1st Floor ↑', left: '2%', top: '69%', width: '72%', height: '27%' },
                ].map((rm) => {
                  const st = INTERIOR_STATIONS.find((s) => s.id === rm.id);
                  const active = stationId === rm.id;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        setAutoTour(false);
                        if (st) goToStation(st);
                      }}
                      style={{
                        position: 'absolute',
                        left: rm.left,
                        top: rm.top,
                        width: rm.width,
                        height: rm.height,
                        border: active ? '1.5px solid #f0c98d' : '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 5,
                        background: active
                          ? 'rgba(156, 122, 84, 0.55)'
                          : rm.id === 'pool'
                          ? 'rgba(53, 158, 196, 0.25)'
                          : 'rgba(255,255,255,0.06)',
                        color: '#fff',
                        fontSize: '0.62rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                        padding: 2,
                      }}
                      title={`Jump to ${st?.label || rm.label}`}
                    >
                      {rm.label}
                    </button>
                  );
                })}

                {walkMode && (
                  <div
                    ref={playerDotRef}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: '#ffd580',
                      border: '2px solid #1c1917',
                      boxShadow: '0 0 8px rgba(255,213,128,0.9)',
                      pointerEvents: 'none',
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: -5,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: 0,
                        height: 0,
                        borderLeft: '4px solid transparent',
                        borderRight: '4px solid transparent',
                        borderBottom: '6px solid #ffd580',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* On-Screen Walk D-Pad when inside Walk Mode */}
        {walkMode && (
          <div
            style={{
              position: 'absolute',
              bottom: 16,
              right: 16,
              zIndex: 6,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 38px)',
              gap: 5,
            }}
          >
            <span />
            <button
              type="button"
              className="m3-viewer-chip"
              style={{ justifyContent: 'center', padding: 8 }}
              title="Walk Forward"
              onClick={() => stepWalk(0, 1)}
            >
              <ArrowUp size={15} />
            </button>
            <span />
            <button
              type="button"
              className="m3-viewer-chip"
              style={{ justifyContent: 'center', padding: 8 }}
              title="Step Left"
              onClick={() => stepWalk(-1, 0)}
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              className="m3-viewer-chip"
              style={{ justifyContent: 'center', padding: 8 }}
              title="Walk Backward"
              onClick={() => stepWalk(0, -1)}
            >
              <ArrowDown size={15} />
            </button>
            <button
              type="button"
              className="m3-viewer-chip"
              style={{ justifyContent: 'center', padding: 8 }}
              title="Step Right"
              onClick={() => stepWalk(1, 0)}
            >
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {loadingModel && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              background: 'rgba(250,247,242,0.75)',
            }}
          >
            <Loader2 size={26} className="spin" />
          </div>
        )}
      </div>

      {modelError && (
        <div className="alert alert-error" style={{ marginTop: 12 }}>
          {modelError}
        </div>
      )}

      {models3d.length > 0 && (
        <div className="m3-room-tabs">
          {models3d.map((m, idx) => (
            <div key={m._id || idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className={`m3-cat-pill ${activeIdx === idx ? 'active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                {m.title}
              </button>
              {onDeleteMedia && m._id && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ padding: '5px 8px' }}
                  title="Remove uploaded 3D model"
                  onClick={() => onDeleteMedia(m._id)}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      </>
      )}

      {onUpload3dModel && (
        <form className="m3-upload-row" onSubmit={handleUpload}>
          <input
            type="text"
            className="input"
            style={{ maxWidth: 220 }}
            placeholder="Model title (e.g., Floorplan 3D)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            ref={fileRef}
            type="file"
            accept=".glb,.gltf"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            style={{ fontSize: '0.84rem' }}
          />
          <button
            type="submit"
            className="btn btn-secondary btn-sm"
            disabled={!selectedFile || uploading}
          >
            {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
            Upload 3D Model (.glb/.gltf)
          </button>
        </form>
      )}
    </section>
  );
}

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
  Loader2,
  Maximize2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveM3Url } from './member3Api.js';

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

function createSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#9ec3dc');
  grad.addColorStop(0.55, '#e8dfd1');
  grad.addColorStop(1, '#f4ede2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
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

function buildWalkableLuxuryVilla(property) {
  const style = property?.architectureStyle || 'courtyard-villa';
  const themeHex = property?.themeColor || '#9c7a54';
  const villa = new THREE.Group();
  const woodTex = createWoodTexture();
  const stoneTex = createStoneTexture();

  const plasterMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.72 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc8bca9, roughness: 0.88 });
  const teakMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x221e1c, roughness: 0.4, metalness: 0.35 });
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
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.82 });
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

  // =====================================
  // ROOM 1: LIVING ROOM (x: -5.8 to -2.2)
  // =====================================
  const livingRug = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.02, 2.3), rugMat);
  livingRug.position.set(-4.0, 0.34, -1.4);
  villa.add(livingRug);

  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.95), sofaMat);
  sofaBase.position.set(-4.0, 0.54, -2.3);
  villa.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.46, 0.2), sofaMat);
  sofaBack.position.set(-4.0, 0.88, -2.68);
  villa.add(sofaBack);

  // Accent Throw Pillows
  [-4.75, -3.25].forEach((px) => {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.14), cushionMat);
    pillow.position.set(px, 0.88, -2.48);
    pillow.rotation.x = -0.2;
    villa.add(pillow);
  });

  const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.65), teakMat);
  coffeeTbl.position.set(-4.0, 0.47, -1.25);
  villa.add(coffeeTbl);

  const tvConsole = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.4), teakMat);
  tvConsole.position.set(-4.0, 0.54, -4.45);
  villa.add(tvConsole);
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.82, 0.05), charcoalMat);
  tvScreen.position.set(-4.0, 1.38, -4.62);
  villa.add(tvScreen);

  // Framed Wall Art above Sofa / Side Wall
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 1.4), brassMat);
  artFrame.position.set(-6.05, 1.75, -2.2);
  villa.add(artFrame);
  const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 1.26), cushionMat);
  artCanvas.position.set(-6.04, 1.75, -2.2);
  villa.add(artCanvas);

  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.5, 8), brassMat);
  lampPole.position.set(-5.5, 1.08, -2.6);
  villa.add(lampPole);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.28, 16), warmLampMat);
  lampShade.position.set(-5.5, 1.9, -2.6);
  villa.add(lampShade);

  addPottedPlant(villa, -5.6, 0.33, -4.2, teakMat, leafLightMat);
  addPottedPlant(villa, -2.4, 0.33, -4.2, teakMat, leafDarkMat);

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
    villa.add(stoolTop);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.56, 8), charcoalMat);
    stoolLeg.position.set(sx, 0.6, -2.85);
    villa.add(stoolLeg);
  });

  const backCounter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.6), teakMat);
  backCounter.position.set(-0.9, 0.78, -4.45);
  villa.add(backCounter);

  const diningTbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.95), teakMat);
  diningTbl.position.set(-0.9, 1.08, -1.3);
  villa.add(diningTbl);
  const diningLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.72, 12), charcoalMat);
  diningLeg.position.set(-0.9, 0.7, -1.3);
  villa.add(diningLeg);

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
  villa.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 2.05), bedMat);
  mattress.position.set(2.4, 0.78, -3.2);
  villa.add(mattress);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.14), accentMat);
  headboard.position.set(2.4, 1.1, -4.3);
  villa.add(headboard);

  // Bedside Nightstands + Lamps
  [1.15, 3.65].forEach((nx) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.42), teakMat);
    stand.position.set(nx, 0.58, -4.0);
    villa.add(stand);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 12), warmLampMat);
    lamp.position.set(nx, 0.96, -4.0);
    villa.add(lamp);
  });

  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 1.8), teakMat);
  wardrobe.position.set(3.6, 1.4, -1.2);
  villa.add(wardrobe);
  addPottedPlant(villa, 1.15, 0.33, -2.1, teakMat, leafLightMat);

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

  // Distinct Exterior Silhouette
  const ufSlab = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 7.4), charcoalMat);
  ufSlab.position.set(-1.1, 3.15, -1.4);
  ufSlab.castShadow = true;
  villa.add(ufSlab);

  if (style === 'modern-apartment') {
    for (let fl = 0; fl < 2; fl++) {
      const yBase = 3.26 + fl * 2.35;
      const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.15, 5.8), plasterMat);
      body.position.set(-1.1, yBase + 1.08, -1.6);
      body.castShadow = true;
      villa.add(body);

      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.22, 5.9), accentMat);
      accentBand.position.set(-1.1, yBase + 2.22, -1.6);
      villa.add(accentBand);

      const balc = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.65, 0.08), glassMat);
      balc.position.set(-1.1, yBase + 0.35, 1.55);
      villa.add(balc);
    }
  } else if (style === 'duplex-garden') {
    const ufSuite = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, 4.8), plasterMat);
    ufSuite.position.set(-1.6, 4.3, -2.0);
    ufSuite.castShadow = true;
    villa.add(ufSuite);

    const ufGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 0.08), glassMat);
    ufGlass.position.set(-1.6, 4.3, 0.42);
    villa.add(ufGlass);

    const slopedRoof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.24, 5.8), accentMat);
    slopedRoof.position.set(-1.6, 5.7, -1.9);
    slopedRoof.rotation.x = 0.18;
    slopedRoof.castShadow = true;
    villa.add(slopedRoof);

    const stoneTower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.2, 2.2), stoneMat);
    stoneTower.position.set(3.2, 3.1, -3.5);
    stoneTower.castShadow = true;
    villa.add(stoneTower);
  } else {
    const ufSuite = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.1, 4.4), plasterMat);
    ufSuite.position.set(-2.2, 4.3, -2.2);
    ufSuite.castShadow = true;
    villa.add(ufSuite);

    const ufGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.6, 0.08), glassMat);
    ufGlass.position.set(-2.2, 4.3, 0.02);
    villa.add(ufGlass);

    const topRoof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, 5.4), charcoalMat);
    topRoof.position.set(-2.2, 5.45, -2.0);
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

  // Lush Courtyard & Perimeter Trees
  addLushTree(villa, -7.2, 4.2, teakMat, leafLightMat, leafDarkMat, 1.15);
  addLushTree(villa, -7.0, -4.6, teakMat, leafLightMat, leafDarkMat, 1.0);
  addLushTree(villa, 7.1, -4.8, teakMat, leafLightMat, leafDarkMat, 1.2);
  addLushTree(villa, 7.2, 5.0, teakMat, leafLightMat, leafDarkMat, 0.95);
  addLushTree(villa, 0.8, 5.2, teakMat, leafLightMat, leafDarkMat, 0.9);

  return villa;
}

const INTERIOR_STATIONS = [
  { id: 'exterior', roomName: '', label: 'Exterior Orbit', pos: [11.2, 6.4, 12.2], target: [0, 1.6, 0], walk: false },
  { id: 'living', roomName: 'Living Room', label: 'Walk: Living Room', pos: [-4.0, 1.65, 0.8], yaw: 0, pitch: -0.05, walk: true },
  { id: 'kitchen', roomName: 'Kitchen & Dining', label: 'Walk: Kitchen & Dining', pos: [-0.9, 1.65, 0.6], yaw: 0, pitch: -0.05, walk: true },
  { id: 'bedroom', roomName: 'Master Bedroom', label: 'Walk: Master Bedroom', pos: [2.4, 1.65, 0.6], yaw: 0, pitch: -0.05, walk: true },
  { id: 'pool', roomName: 'Full 360° Sphere Sample', label: 'Pool & Garden Deck', pos: [6.0, 1.75, 0.8], yaw: Math.PI, pitch: -0.1, walk: true },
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
  const [walkMode, setWalkMode] = useState(false);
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
  const walkRef = useRef({
    active: false,
    keys: new Set(),
    yaw: 0,
    pitch: 0,
    dragging: false,
    sx: 0,
    sy: 0,
    bobPhase: 0,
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
    const container = containerRef.current;
    if (!container) return;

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

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 1.6, 0);
    controls.autoRotate = !modelUrl;
    controls.autoRotateSpeed = 0.55;
    controlsRef.current = controls;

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
          scene.add(buildWalkableLuxuryVilla(property));
        }
      );
    } else {
      scene.add(buildWalkableLuxuryVilla(property));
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
          camera.position.y = 1.65 + Math.sin(walkRef.current.bobPhase) * 0.025;
        }
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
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
  }, [modelUrl, property?.id, property?.architectureStyle, property?.themeColor]);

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
          {models3d.length > 0 ? 'Custom 3D model loaded' : 'Walkable 3D Villa + Lush Garden'}
        </span>
      </div>

      {/* Room & Camera Station Bar */}
      <div className="m3-cat-pills" style={{ marginBottom: 14 }}>
        {INTERIOR_STATIONS.map((st) => (
          <button
            key={st.id}
            type="button"
            className={`m3-cat-pill ${stationId === st.id ? 'active' : ''}`}
            onClick={() => goToStation(st)}
          >
            {st.walk && <Footprints size={13} />}
            <span>{st.label}</span>
          </button>
        ))}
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

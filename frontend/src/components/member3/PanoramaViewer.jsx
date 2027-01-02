import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  Eye,
  HelpCircle,
  Loader2,
  Maximize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { resolveM3Url } from './member3Api.js';

function toSameOriginPanoUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return `/api/media/panorama-image?url=${encodeURIComponent(url)}`;
  }
  return resolveM3Url(url);
}

// Rich pool of distinct architectural & interior photography across all 15 3D Walkthrough spaces
// Each house picks a unique per-room image using a salted hash of (property.id + roomName).
const WALKTHROUGH_360_ROOMS = [
  {
    roomName: 'Street & Gate',
    group: 'Outside',
    urls: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Front Garden',
    group: 'Outside',
    urls: [
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1598228723793-52759bba239c?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Pool Deck',
    group: 'Outside',
    urls: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Back Garden',
    group: 'Outside',
    urls: [
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600047509358-9dc75507daeb?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1558036117-15d82a90b9b1?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Foyer',
    group: 'Ground',
    urls: [
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Living Room',
    group: 'Ground',
    urls: [
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Dining',
    group: 'Ground',
    urls: [
      'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1615875605825-5eb9bb5d52ac?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1595526051245-4506e0005bd0?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585152915-d208bec867a1?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Kitchen',
    group: 'Ground',
    urls: [
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566752229-250ed79470f8?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600489000022-c2086d79f9d4?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Study / Guest',
    group: 'Ground',
    urls: [
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1585412727339-54e4bae3bbf9?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1598928636135-d146006ff4be?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Upper Hall',
    group: 'Upper',
    urls: [
      'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566753051-f0b89df2dd90?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Master Bed',
    group: 'Upper',
    urls: [
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Bedroom 2',
    group: 'Upper',
    urls: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Bathroom',
    group: 'Upper',
    urls: [
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1604709177225-055f99402ea3?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Balcony',
    group: 'Upper',
    urls: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=1400&q=80',
    ],
  },
  {
    roomName: 'Rooftop',
    group: 'Roof',
    urls: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1599427303058-f04cbcf4756f?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=80',
    ],
  },
];

function hashKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ROOM_GROUPS = ['All', 'Outside', 'Ground', 'Upper', 'Roof'];

function buildCompletePanoramas(property) {
  const existing = Array.isArray(property?.panoramas) ? property.panoramas : [];
  const seedStr = String(property?.id || property?.name || 'nestview');
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const taggedExisting = existing.map((p) => {
    const rn = String(p?.roomName || '').toLowerCase();
    let group = 'Ground';
    if (/street|gate|garden|pool|backyard|outside|exterior/.test(rn)) group = 'Outside';
    else if (/master|bed|bath|balcony|upper|hall/.test(rn)) group = 'Upper';
    else if (/roof|terrace/.test(rn)) group = 'Roof';
    return { ...p, group };
  });

  const existingNames = new Set(
    taggedExisting.map((p) => String(p?.roomName || '').toLowerCase().trim())
  );

  const additions = WALKTHROUGH_360_ROOMS.filter((room) => {
    const key = room.roomName.toLowerCase();
    if (existingNames.has(key)) return false;
    if (key === 'master bed' && existingNames.has('master bedroom')) return false;
    if (key === 'kitchen' && existingNames.has('kitchen & dining')) return false;
    return true;
  }).map((room) => {
    const housePhotos = Array.isArray(property?.photos) ? property.photos : [];
    let chosenUrl = room.urls[hashKey(`${seedStr}::${room.roomName}`) % room.urls.length];
    if (room.roomName === 'Street & Gate' && housePhotos[0]) chosenUrl = housePhotos[0];
    else if (room.roomName === 'Living Room' && housePhotos[1]) chosenUrl = housePhotos[1];
    else if (room.roomName === 'Master Bed' && housePhotos[2]) chosenUrl = housePhotos[2];
    else if (room.roomName === 'Kitchen' && housePhotos[3]) chosenUrl = housePhotos[3];

    return {
      _id: `auto-3d-${property?.id || 'home'}-${room.roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      roomName: room.roomName,
      group: room.group,
      imageUrl: chosenUrl,
      isAutoRoom: true,
    };
  });

  return [...taggedExisting, ...additions];
}

export default function PanoramaViewer({
  property,
  activeRoomName,
  onRoomChange,
  onUploadPanorama,
  uploading = false,
}) {
  const panoramas = useMemo(() => buildCompletePanoramas(property), [property]);
  const photos = property?.photos || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeGroup, setActiveGroup] = useState('All');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [loadingTex, setLoadingTex] = useState(false);
  const [texError, setTexError] = useState('');
  const [fovDisplay, setFovDisplay] = useState(65);

  const [roomName, setRoomName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const fileRef = useRef(null);
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const stateRef = useRef({
    lon: 0,
    lat: 0,
    fov: 65,
    isEquirect: false,
    isDragging: false,
    startX: 0,
    startY: 0,
    startLon: 0,
    startLat: 0,
    autoRotate: true,
    dir: 1,
  });

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    setActiveIdx(0);
  }, [property?.id]);

  // Sync with 3D room selection when activeRoomName changes
  useEffect(() => {
    if (!activeRoomName || panoramas.length === 0) return;
    const matchIdx = panoramas.findIndex(
      (p) => p.roomName.toLowerCase() === activeRoomName.toLowerCase()
    );
    if (matchIdx !== -1 && matchIdx !== activeIdx) {
      setActiveIdx(matchIdx);
    }
  }, [activeRoomName, panoramas]);

  const currentPano = panoramas[activeIdx] || null;
  const currentUrl = currentPano ? toSameOriginPanoUrl(currentPano.imageUrl) : '';

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !currentUrl) return;

    let animId = 0;
    let mesh = null;
    let geometry = null;
    let material = null;
    setTexError('');

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#231e1a');

    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 1100);
    camera.target = new THREE.Vector3(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    stateRef.current.lon = 0;
    stateRef.current.lat = 0;
    stateRef.current.fov = 52;
    setFovDisplay(52);

    let capTop = null;
    let capBottom = null;
    setLoadingTex(true);
    const loader = new THREE.TextureLoader();
    const texture = loader.load(
      currentUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const imgW = tex.image?.width || 1600;
        const imgH = tex.image?.height || 1000;
        const ratio = imgW / imgH;

        const isEquirect = ratio >= 1.85;
        stateRef.current.isEquirect = isEquirect;

        if (isEquirect) {
          stateRef.current.fov = 68;
          setFovDisplay(68);
          geometry = new THREE.SphereGeometry(500, 64, 48);
          geometry.scale(-1, 1, 1);
          material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
          mesh = new THREE.Mesh(geometry, material);
          scene.add(mesh);
        } else {
          // Single-copy full 360° sphere (no repeated side copies!)
          stateRef.current.fov = 65;
          setFovDisplay(65);
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.repeat.set(1, 1);
          tex.needsUpdate = true;

          geometry = new THREE.SphereGeometry(500, 64, 48);
          geometry.scale(-1, 1, 1);
          material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
          mesh = new THREE.Mesh(geometry, material);
          scene.add(mesh);
        }

        setLoadingTex(false);
      },
      undefined,
      () => {
        setLoadingTex(false);
        setTexError('Unable to load 360° room texture.');
      }
    );

    const onPointerDown = (e) => {
      stateRef.current.isDragging = true;
      stateRef.current.startX = e.clientX;
      stateRef.current.startY = e.clientY;
      stateRef.current.startLon = stateRef.current.lon;
      stateRef.current.startLat = stateRef.current.lat;
    };

    const onPointerMove = (e) => {
      if (!stateRef.current.isDragging) return;
      const nextLon =
        (stateRef.current.startX - e.clientX) * 0.18 + stateRef.current.startLon;
      stateRef.current.lon = nextLon;

      const maxLat = stateRef.current.isEquirect ? 78 : 52;
      stateRef.current.lat = Math.max(
        -maxLat,
        Math.min(
          maxLat,
          (e.clientY - stateRef.current.startY) * 0.14 + stateRef.current.startLat
        )
      );
    };

    const onPointerUp = () => {
      stateRef.current.isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      const maxFov = stateRef.current.isEquirect ? 82 : 70;
      stateRef.current.fov = Math.max(
        38,
        Math.min(maxFov, stateRef.current.fov + e.deltaY * 0.04)
      );
      camera.fov = stateRef.current.fov;
      camera.updateProjectionMatrix();
      setFovDisplay(Math.round(stateRef.current.fov));
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(onResize, 60);
    };
    document.addEventListener('fullscreenchange', onFsChange);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (stateRef.current.autoRotate && !stateRef.current.isDragging) {
        stateRef.current.lon += stateRef.current.isEquirect ? 0.09 : 0.07;
      }
      const phi = THREE.MathUtils.degToRad(90 - stateRef.current.lat);
      const theta = THREE.MathUtils.degToRad(stateRef.current.lon);

      camera.target.x = 500 * Math.sin(phi) * Math.cos(theta);
      camera.target.y = 500 * Math.cos(phi);
      camera.target.z = 500 * Math.sin(phi) * Math.sin(theta);
      camera.lookAt(camera.target);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (capTop) {
        capTop.geometry.dispose();
        capTop.material.dispose();
      }
      if (capBottom) {
        capBottom.geometry.dispose();
        capBottom.material.dispose();
      }
      texture.dispose();
      renderer.dispose();
    };
  }, [currentUrl]);

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || !onUploadPanorama) return;
    await onUploadPanorama(selectedFile, roomName.trim() || 'Room 360°');
    setSelectedFile(null);
    setRoomName('');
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
          <div className="step-label">Virtual Tour</div>
          <h2 className="step-title">360° Interior Panorama Tour</h2>
          <p className="step-desc">
            Drag to pan across each room, scroll to zoom, and click any room thumbnail below.
          </p>
        </div>
        <span className={`m3-badge ${panoramas.length > 0 ? '' : 'muted'}`}>
          <Eye size={13} />
          {panoramas.length > 0
            ? `${panoramas.length} Rooms · 360° View Available`
            : 'No 360° panorama — showing standard photos'}
        </span>
      </div>

      {panoramas.length > 0 ? (
        <>
          <div ref={wrapperRef} style={{ position: 'relative' }}>
            <div ref={containerRef} className="m3-viewer-canvas" />

            <div className="m3-viewer-hud">
              <span className="m3-viewer-chip">
                <Move size={13} />
                {currentPano?.roomName} · Zoom {Math.round((82 - fovDisplay + 38) / 0.44)}%
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="m3-viewer-chip"
                  onClick={() => setAutoRotate((p) => !p)}
                >
                  {autoRotate ? <Pause size={13} /> : <Play size={13} />}
                  {autoRotate ? 'Pause' : 'Auto-Pan'}
                </button>
                <button
                  type="button"
                  className="m3-viewer-chip"
                  onClick={() => {
                    stateRef.current.lon = 0;
                    stateRef.current.lat = 0;
                    stateRef.current.fov = 65;
                    setFovDisplay(65);
                  }}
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

            {loadingTex && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'rgba(20,18,16,0.45)',
                  color: '#fff',
                  borderRadius: 18,
                }}
              >
                <Loader2 size={26} className="spin" />
              </div>
            )}
          </div>

          {texError && (
            <div className="alert alert-error" style={{ marginTop: 12 }}>
              {texError}
            </div>
          )}

          <div className="m3-cat-pills" style={{ marginTop: 14, marginBottom: 10 }}>
            {ROOM_GROUPS.map((grp) => {
              const count =
                grp === 'All'
                  ? panoramas.length
                  : panoramas.filter((p) => p.group === grp).length;
              return (
                <button
                  key={grp}
                  type="button"
                  className={`m3-cat-pill ${activeGroup === grp ? 'active' : ''}`}
                  onClick={() => setActiveGroup(grp)}
                >
                  {grp} ({count})
                </button>
              );
            })}
          </div>

          <div className="m3-pano-strip m3-pano-strip--pills">
            {panoramas
              .map((p, idx) => ({ p, idx }))
              .filter(({ p }) => activeGroup === 'All' || p.group === activeGroup)
              .map(({ p, idx }) => (
                <button
                  key={p._id || idx}
                  type="button"
                  className={`m3-pano-thumb m3-pano-pill ${activeIdx === idx ? 'active' : ''}`}
                  onClick={() => {
                    setActiveIdx(idx);
                    if (onRoomChange) onRoomChange(p.roomName);
                  }}
                >
                  <Camera size={12} className="shrink-0 opacity-75" />
                  <span className="m3-pano-thumb-name">{p.roomName}</span>
                </button>
              ))}
          </div>
        </>
      ) : (
        <div className="m3-fallback-photos">
          {photos.map((url, idx) => (
            <img key={idx} src={url} alt={`${property?.name} photo ${idx + 1}`} />
          ))}
        </div>
      )}

      {onUploadPanorama && (
        <div className="m3-pano-upload-box">
          <div className="m3-pano-upload-head">
            <strong className="m3-pano-upload-title">
              Add Your Own 360° Room Panorama
            </strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="m3-pano-upload-types">
                JPG · JPEG · PNG · WEBP
              </span>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                style={{ padding: '4px 11px', fontSize: '0.76rem' }}
                onClick={() => setShowInstructions((prev) => !prev)}
                aria-expanded={showInstructions}
              >
                <HelpCircle size={13} />
                {showInstructions ? 'Hide Guide' : 'How to Add?'}
              </button>
            </div>
          </div>
          {showInstructions && (
            <ul className="m3-pano-upload-guide">
              <li>
                <strong>Full 360° Sphere:</strong> Upload a <strong>2:1 equirectangular panorama</strong> (e.g., 4096×2048 from a 360° camera or mobile panorama app) for a complete look-around sphere.
              </li>
              <li>
                <strong>Standard Room Photo:</strong> Regular wide-angle room photos are also supported and automatically wrap into a smooth 360° room view.
              </li>
              <li>
                <strong>Steps:</strong> Type the room name (e.g., <em>Living Room</em>, <em>Balcony</em>), choose your photo, and click <strong>Upload 360° Panorama</strong>.
              </li>
            </ul>
          )}
          <form className="m3-pano-upload-form" onSubmit={handleUploadSubmit}>
            <input
              type="text"
              className="input m3-pano-room-input"
              placeholder="Room label (e.g., Balcony)"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
            <label className="m3-pano-file-label">
              <Upload size={14} />
              <span>{selectedFile ? selectedFile.name : 'Choose 360° Photo'}</span>
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                hidden
              />
            </label>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={!selectedFile || uploading}
            >
              {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
              Upload 360° Panorama
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

import React, { useEffect, useRef, useState } from 'react';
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

export default function PanoramaViewer({
  property,
  activeRoomName,
  onRoomChange,
  onUploadPanorama,
  uploading = false,
}) {
  const panoramas = property?.panoramas || [];
  const photos = property?.photos || [];
  const [activeIdx, setActiveIdx] = useState(0);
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
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    stateRef.current.lon = 0;
    stateRef.current.lat = 0;
    stateRef.current.fov = 65;
    setFovDisplay(65);

    setLoadingTex(true);
    const loader = new THREE.TextureLoader();
    const texture = loader.load(
      currentUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const imgW = tex.image?.width || 1600;
        const imgH = tex.image?.height || 1000;
        const ratio = imgW / imgH;

        const isEquirect = ratio >= 1.85;
        stateRef.current.isEquirect = isEquirect;

        if (isEquirect) {
          geometry = new THREE.SphereGeometry(500, 64, 48);
          geometry.scale(-1, 1, 1);
        } else {
          // Wrap room photo seamlessly around a full 360° cylinder so there is zero black void anywhere
          tex.wrapS = THREE.MirroredRepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.repeat.set(2, 1);
          tex.needsUpdate = true;

          const radius = 320;
          const arcPerCopy = Math.PI;
          const cylHeight = (radius * arcPerCopy) / Math.max(1.1, ratio);
          geometry = new THREE.CylinderGeometry(
            radius,
            radius,
            cylHeight,
            64,
            1,
            true
          );
          geometry.scale(-1, 1, 1);
          // Orient cylinder so the center of the primary room photo faces +X (lon = 0)
          geometry.rotateY(-Math.PI / 2);
        }

        material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
        mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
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
        (stateRef.current.startX - e.clientX) * 0.16 + stateRef.current.startLon;
      stateRef.current.lon = nextLon;

      const maxLat = stateRef.current.isEquirect ? 78 : 10;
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
        stateRef.current.lon += stateRef.current.isEquirect ? 0.08 : 0.06;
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

          <div className="m3-pano-strip">
            {panoramas.map((p, idx) => (
              <button
                key={p._id || idx}
                type="button"
                className={`m3-pano-thumb ${activeIdx === idx ? 'active' : ''}`}
                onClick={() => {
                  setActiveIdx(idx);
                  if (onRoomChange) onRoomChange(p.roomName);
                }}
              >
                <img src={toSameOriginPanoUrl(p.imageUrl)} alt={p.roomName} />
                <span>
                  <Camera size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                  {p.roomName}
                </span>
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
        <div
          style={{
            marginTop: 18,
            padding: '14px 16px',
            borderRadius: 14,
            background: '#faf6ef',
            border: '1px solid #e6ded1',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: showInstructions ? 10 : 12,
            }}
          >
            <strong style={{ fontSize: '0.9rem', color: '#2b241d' }}>
              Add Your Own 360° Room Panorama
            </strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.78rem', color: '#7a6c5d', fontWeight: 600 }}>
                JPG · JPEG · PNG · WEBP
              </span>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                onClick={() => setShowInstructions((prev) => !prev)}
                aria-expanded={showInstructions}
              >
                <HelpCircle size={13} />
                {showInstructions ? 'Hide Guide' : 'How to Add?'}
              </button>
            </div>
          </div>
          {showInstructions && (
            <ul
              style={{
                margin: '0 0 12px 18px',
                padding: 0,
                fontSize: '0.82rem',
                lineHeight: 1.55,
                color: '#5c5044',
              }}
            >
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
          <form className="m3-upload-row" style={{ marginTop: 0 }} onSubmit={handleUploadSubmit}>
            <input
              type="text"
              className="input"
              style={{ maxWidth: 220 }}
              placeholder="Room label (e.g., Balcony)"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              style={{ fontSize: '0.84rem' }}
            />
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

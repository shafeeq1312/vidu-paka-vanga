import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  Download,
  ImagePlus,
  Info,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  FALLBACK_INTERIOR_IMAGE,
  FURNITURE_BY_ROOM,
  INTERIOR_STYLES,
  LIGHTING_OPTIONS,
  ROOM_TYPES,
  WALL_COLORS,
} from './studioOptions.js';
import { api, resolveAssetUrl } from './api.js';
import ImageCompareSlider from './ImageCompareSlider.jsx';
import FullscreenModal from './FullscreenModal.jsx';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const PROGRESS_STAGES = [
  'Uploading your room photo securely...',
  'Analyzing room geometry, walls, and daylight...',
  'Applying your selected interior style and furniture...',
  'Finalizing lighting, textures, and high-resolution preview...',
];

export async function triggerImageDownload(url, filename = 'estate360-design.png') {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

const STUDIO_HERO_SLIDES = [
  {
    src: '/images/studio-hero-lux-1.jpg',
    alt: 'Twilight luxury living room with fluted walnut walls and brass chandelier',
    tag: 'Living Room',
  },
  {
    src: '/images/studio-hero-lux-2.jpg',
    alt: 'Ultra-modern dark marble and warm oak luxury kitchen and dining room',
    tag: 'Kitchen & Dining',
  },
  {
    src: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=85',
    alt: 'Serene contemporary master bedroom interior',
    tag: 'Master Bedroom',
  },
];

export default function DesignStudioPage({
  activeUser,
  aiStatus,
  showToast,
  selectedProperty = null,
  onDesignSaved,
}) {
  const fileInputRef = useRef(null);
  const uploadRef = useRef(null);
  const roomRef = useRef(null);
  const styleSectionRef = useRef(null);
  const furnitureRef = useRef(null);
  const personalizeRef = useRef(null);
  const generateRef = useRef(null);
  const topRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageSize, setImageSize] = useState({ width: 1024, height: 768 });
  const [dragging, setDragging] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % STUDIO_HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  const [roomType, setRoomType] = useState('');
  const [designStyle, setDesignStyle] = useState('');
  const [selectedFurniture, setSelectedFurniture] = useState([]);
  const [wallColor, setWallColor] = useState('');
  const [customWallColor, setCustomWallColor] = useState('');
  const [customWallHex, setCustomWallHex] = useState('#D8C3A5');
  const [lighting, setLighting] = useState('');
  const [occupancyMode, setOccupancyMode] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');

  // Defaults cleanly to Demo Mode if backend has no live AI key configured
  const [useDemoMode, setUseDemoMode] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const [result, setResult] = useState(null);
  const [savedToCollection, setSavedToCollection] = useState(false);
  const [savingDesign, setSavingDesign] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');
  const [fullscreen, setFullscreen] = useState(null);

  useEffect(() => {
    if (aiStatus?.liveAiConfigured) {
      setUseDemoMode(false);
    } else {
      setUseDemoMode(true);
    }
  }, [aiStatus?.liveAiConfigured]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleRoomChange = (nextRoom) => {
    setRoomType(nextRoom);
    setSelectedFurniture([]);
  };

  const toggleFurniture = (item) => {
    setSelectedFurniture((prev) =>
      prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
    );
  };

  const validateAndAttachFile = (selectedFile) => {
    if (!selectedFile) return;
    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      const msg = 'Please upload a valid JPG, JPEG, PNG, or WEBP room photo.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      const msg = 'Please select an image smaller than 10 MB.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(selectedFile);
    setFile(selectedFile);
    setPreviewUrl(objectUrl);
    setErrorMessage('');

    // Measure natural aspect ratio so the AI output matches the uploaded photo's proportions
    const probe = new Image();
    probe.onload = () => {
      const nw = probe.naturalWidth || 1024;
      const nh = probe.naturalHeight || 768;
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(nw, nh));
      const w = Math.max(512, Math.round((nw * scale) / 16) * 16);
      const h = Math.max(512, Math.round((nh * scale) / 16) * 16);
      setImageSize({ width: Math.min(1024, w), height: Math.min(1024, h) });
    };
    probe.src = objectUrl;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndAttachFile(droppedFile);
  };

  const removePhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async () => {
    if (!file) {
      const msg = 'Please upload a room photo in Step 1 before generating your design.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!roomType) {
      const msg = 'Please choose your room type in Step 2.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      roomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!designStyle) {
      const msg = 'Please choose an interior style in Step 3.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      styleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!occupancyMode || (occupancyMode === 'buy' && !wallColor) || !lighting) {
      const msg =
        occupancyMode === 'rent'
          ? 'Please choose your Lighting atmosphere in Step 5.'
          : 'Please choose your Home Mode, Wall Colour, and Lighting in Step 5.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      personalizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setErrorMessage('');
    setGenerating(true);
    setProgress(12);
    setStageIndex(0);
    topRef.current?.scrollIntoView({ behavior: 'smooth' });

    const interval = window.setInterval(() => {
      setProgress((prev) => Math.min(prev + 14, 88));
      setStageIndex((prev) => Math.min(prev + 1, PROGRESS_STAGES.length - 1));
    }, 650);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('roomType', roomType);
      formData.append('designStyle', designStyle);
      formData.append('furniture', JSON.stringify(selectedFurniture));
      const resolvedWallColor =
        occupancyMode === 'rent'
          ? ''
          : wallColor === 'Custom'
          ? customWallColor.trim()
            ? `${customWallColor.trim()} (${customWallHex})`
            : customWallHex
          : wallColor;
      formData.append('wallColor', resolvedWallColor);
      formData.append('lighting', lighting);
      formData.append('occupancyMode', occupancyMode);
      formData.append('customPrompt', customPrompt.trim());
      if (selectedProperty?.id) {
        formData.append('propertyId', selectedProperty.id);
      }
      formData.append('imageWidth', String(imageSize.width));
      formData.append('imageHeight', String(imageSize.height));
      formData.append('useDemoMode', String(useDemoMode));

      const response = await api.generateInteriorPreview(formData, activeUser);
      window.clearInterval(interval);
      setProgress(100);

      setResult(response.data);
      setSavedToCollection(false);
      setDemoNotice(response.demoNotice || '');
      showToast(
        response.data.isDemo
          ? 'Demo interior preview ready.'
          : 'Your AI room design is ready! Click Save to My Designs if you want to keep it.',
        'success'
      );
    } catch (error) {
      window.clearInterval(interval);
      setErrorMessage(error.message || 'Unable to generate your design right now.');
      showToast(error.message || 'Generation failed.', 'error');
    } finally {
      window.setTimeout(() => {
        setGenerating(false);
        setProgress(0);
      }, 280);
    }
  };

  const handleSaveToCollection = async () => {
    if (!result || savedToCollection || savingDesign) return;
    setSavingDesign(true);
    try {
      const res = await api.saveDesign(result, activeUser);
      setResult(res.data);
      setSavedToCollection(true);
      showToast('Saved to My Designs!', 'success');
      if (onDesignSaved) onDesignSaved();
    } catch (err) {
      showToast(err.message || 'Could not save design.', 'error');
    } finally {
      setSavingDesign(false);
    }
  };

  const handleChangeStyle = () => {
    setResult(null);
    setDemoNotice('');
    window.setTimeout(() => {
      styleSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleTryAnother = () => {
    setResult(null);
    setDemoNotice('');
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleStartAgain = () => {
    setResult(null);
    setDemoNotice('');
    removePhoto();
    setRoomType('');
    setDesignStyle('');
    setSelectedFurniture([]);
    setWallColor('');
    setCustomWallColor('');
    setCustomWallHex('#D8C3A5');
    setLighting('');
    setOccupancyMode('');
    setCustomPrompt('');
    setErrorMessage('');
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const usePropertyPhoto = async (photoUrl, idx) => {
    try {
      const proxyUrl = photoUrl.startsWith('http')
        ? `/api/media/panorama-image?url=${encodeURIComponent(photoUrl)}`
        : photoUrl;
      const resp = await fetch(proxyUrl);
      const blob = await resp.blob();
      const loadedFile = new File([blob], `property-room-${idx + 1}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      validateAndAttachFile(loadedFile);
      showToast('Property room photo loaded into Design Studio!', 'success');
    } catch {
      showToast('Could not load property photo. Please upload from your device.', 'error');
    }
  };

  const furnitureOptions = FURNITURE_BY_ROOM[roomType] || [];

  if (generating) {
    return (
      <div className="generating-panel fade-up" ref={topRef}>
        <div
          className="upload-icon-wrap"
          style={{ width: 72, height: 72, marginBottom: 22 }}
        >
          <Loader2 size={30} className="spin" />
        </div>
        <h2 className="step-title" style={{ fontSize: '2.1rem' }}>
          Designing Your Dream {roomType}
        </h2>
        <p className="step-desc" style={{ marginTop: 10 }}>
          {PROGRESS_STAGES[stageIndex]}
        </p>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', margin: 0 }}>
          {useDemoMode
            ? 'Preparing curated Demo Mode preview...'
            : 'Connecting to live AI image-editing service...'}
        </p>
      </div>
    );
  }

  if (result) {
    const beforeUrl = resolveAssetUrl(result.originalImageUrl);
    const afterUrl = resolveAssetUrl(result.generatedImageUrl);
    const safeFilename = `estate360-${result.roomType}-${result.designStyle}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') + '.jpg';

    return (
      <div className="fade-up" ref={topRef}>
        <div className="page-hero" style={{ marginBottom: 26 }}>
          <div className="eyebrow">
            <Sparkles size={13} />
            {result.isDemo ? 'Demo Preview Ready' : 'AI Design Complete'}
          </div>
          <h1 className="display-title">
            Your {result.designStyle} {result.roomType}
          </h1>
          <p className="display-subtitle">
            Drag the center slider left and right to compare your original room with the new design concept.
          </p>
        </div>

        <div className="result-disclaimer">
          <Info size={16} />
          <span>
            AI-generated interior concept. This is a visualization and not the actual property interior.
          </span>
        </div>

        {result.occupancyMode === 'rent' && (
          <div className="alert alert-info" style={{ maxWidth: 880, margin: '0 auto 20px' }}>
            <Check size={19} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-olive)' }} />
            <div>
              <strong>Rental-Friendly Design Mode:</strong> Designed without wall drilling or permanent paint—focusing on removable peel-and-stick wall finishes, no-drill curtains, area rugs, plug-in lamps, and movable furniture you can take when you move.
            </div>
          </div>
        )}

        {result.isDemo && (
          <div className="alert alert-warning" style={{ maxWidth: 880, margin: '0 auto 24px' }}>
            <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Demo Mode Preview:</strong>{' '}
              {demoNotice ||
                'This is a curated sample visualization because no live AI image API key is configured on the server.'}
            </div>
          </div>
        )}

        <ImageCompareSlider
          beforeSrc={beforeUrl}
          afterSrc={afterUrl}
          beforeLabel="Original Room"
          afterLabel={result.isDemo ? 'Demo Concept' : 'AI Designed Room'}
        />

        <div className="side-by-side-grid">
          <div className="result-image-card">
            <img src={beforeUrl} alt="Original room" />
            <div className="result-image-card-label">
              <span>Original Room</span>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  setFullscreen({
                    url: beforeUrl,
                    title: 'Original Room',
                    subtitle: result.roomType,
                  })
                }
              >
                <Maximize2 size={14} />
                Full Screen
              </button>
            </div>
          </div>

          <div className="result-image-card">
            <img src={afterUrl} alt="AI designed room" />
            <div className="result-image-card-label">
              <span>
                {result.isDemo ? 'Sample Designed Room' : 'AI Designed Room'}
              </span>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  setFullscreen({
                    url: afterUrl,
                    title: `${result.designStyle} ${result.roomType}`,
                    subtitle: result.isDemo ? 'Demo Visualization' : 'AI Concept',
                  })
                }
              >
                <Maximize2 size={14} />
                Full Screen
              </button>
            </div>
          </div>
        </div>

        <div className="result-actions-bar">
          <button
            type="button"
            className={`btn ${savedToCollection ? 'btn-soft' : 'btn-primary'}`}
            onClick={handleSaveToCollection}
            disabled={savedToCollection || savingDesign}
          >
            {savingDesign ? (
              <Loader2 size={17} className="spin" />
            ) : savedToCollection ? (
              <Check size={17} />
            ) : (
              <Bookmark size={17} />
            )}
            {savedToCollection ? 'Saved to My Designs' : savingDesign ? 'Saving...' : 'Save to My Designs'}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => triggerImageDownload(afterUrl, safeFilename)}
          >
            <Download size={17} />
            Download Design
          </button>

          <button type="button" className="btn btn-secondary" onClick={handleTryAnother}>
            <Wand2 size={17} />
            Try Another Design
          </button>

          <button type="button" className="btn btn-secondary" onClick={handleChangeStyle}>
            <RefreshCw size={16} />
            Change Style
          </button>

          <button type="button" className="btn btn-soft" onClick={handleStartAgain}>
            <RotateCcw size={16} />
            Start Again
          </button>
        </div>

        <FullscreenModal
          imageUrl={fullscreen?.url}
          title={fullscreen?.title}
          subtitle={fullscreen?.subtitle}
          onClose={() => setFullscreen(null)}
          onDownload={() =>
            triggerImageDownload(fullscreen.url, safeFilename)
          }
        />
      </div>
    );
  }

  return (
    <div className="fade-up" ref={topRef}>
      {/* Animated Interior Hero Showcase */}
      <section className="hero-banner-card">
        <div className="hero-banner-bg-wrap">
          {STUDIO_HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              className={`hero-banner-slide ${idx === heroSlide ? 'active' : ''}`}
            />
          ))}
        </div>
        <div className="m3-hero-dots" aria-hidden="true">
          {STUDIO_HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setHeroSlide(idx)}
              className={`m3-hero-dot ${idx === heroSlide ? 'active' : ''}`}
            />
          ))}
        </div>
        <div className="hero-banner-overlay">
          <div>
            <span className="hero-kicker m3-hero-kicker">
              <Sparkles size={13} />
              AI Interior Design Studio · {STUDIO_HERO_SLIDES[heroSlide].tag}
            </span>
            <h1 className="m3-hero-title">
              Design Your{' '}
              <span className="m3-hero-title-accent">Dream Room</span>
            </h1>
            <p className="m3-hero-subtitle">
              Upload your room photo, choose your favourite style, and see how your room could look before you move in.
            </p>
          </div>
        </div>
      </section>

      {/* Sticky Step Progress Bar */}
      <nav className="studio-stepper" aria-label="Studio steps">
        {[
          { id: 'upload', num: '01', label: 'Upload Photo', ref: uploadRef, done: Boolean(previewUrl) },
          { id: 'room', num: '02', label: 'Room', ref: roomRef, done: Boolean(roomType) },
          { id: 'style', num: '03', label: 'Style', ref: styleSectionRef, done: Boolean(designStyle) },
          { id: 'furniture', num: '04', label: 'Furniture', ref: furnitureRef, done: selectedFurniture.length > 0 },
          { id: 'personalize', num: '05', label: 'Personalize', ref: personalizeRef, done: Boolean(occupancyMode && lighting && (occupancyMode === 'rent' || wallColor)) },
          { id: 'generate', num: '06', label: 'Generate', ref: generateRef, done: false },
        ].map((step) => (
          <button
            key={step.id}
            type="button"
            className={`studio-step-pill ${step.done ? 'done' : ''}`}
            onClick={() => step.ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            <span className="studio-step-num">
              {step.done ? <Check size={11} /> : step.num}
            </span>
            <span>{step.label}</span>
          </button>
        ))}
      </nav>

      {errorMessage && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{errorMessage}</div>
        </div>
      )}

      <div className="studio-workspace">
        <div className="studio-stack">
          {/* STEP 1 — Upload Room Photo */}
          <section className="step-card" ref={uploadRef}>
          <div className="step-header">
            <span className="step-number">01</span>
            <div>
              <div className="step-label">Step 1</div>
              <h2 className="step-title">Upload Room Photo</h2>
              <p className="step-desc">
                Choose a clear, well-lit photograph taken from eye level for the best result.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => validateAndAttachFile(e.target.files?.[0])}
          />

          {selectedProperty?.photos?.length > 0 && (
            <div
              className="alert alert-info"
              style={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 10,
                marginBottom: 18,
              }}
            >
              <div>
                <strong>Designing for {selectedProperty.name}</strong> ({selectedProperty.location}) — pick a photo from this property or upload your own below:
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {selectedProperty.photos.slice(0, 4).map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => usePropertyPhoto(url, idx)}
                    style={{
                      padding: 0,
                      border: '2px solid var(--border-strong)',
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: '#fff',
                      width: 112,
                      height: 72,
                    }}
                    title="Use this property photo"
                  >
                    <img
                      src={url}
                      alt={`Property room ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {!previewUrl ? (
            <div
              className={`upload-zone ${dragging ? 'dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
            >
              <div className="upload-icon-wrap">
                <Upload size={26} />
              </div>
              <h3>Drag &amp; drop your room photo here</h3>
              <p>or click to browse from your phone, tablet, or computer</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <ImagePlus size={16} />
                Choose Photo
              </button>
              <div className="upload-meta">
                <span>JPG, JPEG, PNG, WEBP</span>
                <span>Up to 10 MB</span>
                <span>Wide view works best</span>
              </div>
            </div>
          ) : (
            <div className="upload-preview">
              <div className="upload-preview-frame">
                <img src={previewUrl} alt="Uploaded room preview" />
              </div>
              <div className="upload-preview-details">
                <div className="eyebrow" style={{ marginBottom: 10 }}>
                  <Check size={13} />
                  Photo Ready
                </div>
                <h4>{file?.name}</h4>
                <p>
                  {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''} · Ready for interior styling
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <RefreshCw size={15} />
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={removePhoto}
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* STEP 2 — Choose Your Room */}
        <section className="step-card" ref={roomRef}>
          <div className="step-header">
            <span className="step-number">02</span>
            <div>
              <div className="step-label">Step 2</div>
              <h2 className="step-title">Choose Your Room</h2>
              <p className="step-desc">
                Select the room type so furniture suggestions match your space.
              </p>
            </div>
          </div>

          <div className="room-grid">
            {ROOM_TYPES.map((room) => {
              const active = roomType === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  className={`visual-card ${active ? 'selected' : ''}`}
                  onClick={() => handleRoomChange(room.id)}
                >
                  <div className="visual-card-img">
                    <img src={room.image} alt={room.label} loading="lazy" />
                    {active && (
                      <span className="check-badge" aria-hidden="true">
                        <Check size={15} />
                      </span>
                    )}
                  </div>
                  <div className="visual-card-body">
                    <p className="visual-card-title">{room.label}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 3 — Choose Interior Style */}
        <section className="step-card" ref={styleSectionRef}>
          <div className="step-header">
            <span className="step-number">03</span>
            <div>
              <div className="step-label">Step 3</div>
              <h2 className="step-title">Choose Interior Style</h2>
              <p className="step-desc">
                {roomType
                  ? `Pick the aesthetic mood you want to bring into your ${roomType.toLowerCase()}.`
                  : 'Pick the aesthetic mood you want to bring into your room.'}
              </p>
            </div>
          </div>

          <div className="style-grid">
            {INTERIOR_STYLES.map((style) => {
              const active = designStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  className={`visual-card ${active ? 'selected' : ''}`}
                  onClick={() => setDesignStyle(style.id)}
                >
                  <div className="visual-card-img">
                    <img src={style.image} alt={style.name} loading="lazy" />
                    {active && (
                      <span className="check-badge" aria-hidden="true">
                        <Check size={15} />
                      </span>
                    )}
                  </div>
                  <div className="visual-card-body">
                    <p className="visual-card-title">{style.name}</p>
                    <p className="visual-card-desc">{style.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 4 — Choose Furniture */}
        <section className="step-card" ref={furnitureRef}>
          <div className="step-header">
            <span className="step-number">04</span>
            <div>
              <div className="step-label">Step 4</div>
              <h2 className="step-title">Choose Furniture</h2>
              <p className="step-desc">
                {roomType
                  ? `Select one or more pieces to include in your ${roomType.toLowerCase()}.`
                  : 'Select a room type in Step 2 first to see matching furniture options.'}
              </p>
            </div>
          </div>

          {roomType ? (
            <div className="furniture-grid">
              {furnitureOptions.map((item) => {
                const active = selectedFurniture.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    className={`furniture-chip ${active ? 'selected' : ''}`}
                    onClick={() => toggleFurniture(item)}
                  >
                    <span>{item}</span>
                    {active && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="sub-panel" style={{ marginBottom: 0, textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              Choose your room in Step 2 above to unlock room-specific furniture choices.
            </div>
          )}
        </section>

        {/* STEP 5 — Personalize Design */}
        <section className="step-card" ref={personalizeRef}>
          <div className="step-header">
            <span className="step-number">05</span>
            <div>
              <div className="step-label">Step 5</div>
              <h2 className="step-title">Personalize Design</h2>
              <p className="step-desc">
                Fine-tune wall colour, lighting atmosphere, and any special touches you love.
              </p>
            </div>
          </div>

          <div className="sub-panel">
            <span className="field-label">Home Mode: Renting or Owned?</span>
            <div className="lighting-grid">
              <button
                type="button"
                className={`lighting-btn ${occupancyMode === 'rent' ? 'selected' : ''}`}
                onClick={() => {
                  setOccupancyMode('rent');
                  setWallColor('');
                }}
              >
                <strong>Rented Home (Rental-Friendly)</strong>
                <span>
                  Original walls kept untouched — style only with curtains, rugs, indoor plants, plug-in lamps &amp; movable furniture.
                </span>
              </button>
              <button
                type="button"
                className={`lighting-btn ${occupancyMode === 'buy' ? 'selected' : ''}`}
                onClick={() => setOccupancyMode('buy')}
              >
                <strong>Owned / Buying (Full Makeover)</strong>
                <span>
                  Full freedom with custom wall paint, built-in cabinetry &amp; permanent lighting fixtures.
                </span>
              </button>
            </div>
          </div>

          <div className="sub-panel">
            <div className="personalize-grid" style={{ marginBottom: 0 }}>
              {occupancyMode === 'rent' ? (
                <div>
                  <span className="field-label">Wall Finish (Rented Home)</span>
                  <div
                    style={{
                      padding: '14px 16px',
                      borderRadius: 12,
                      background: '#eef6f0',
                      border: '1px solid #c6e0cc',
                      color: '#265933',
                      fontSize: '0.84rem',
                      lineHeight: 1.5,
                    }}
                  >
                    <strong>Original Walls Kept Untouched</strong>
                    <div style={{ marginTop: 4 }}>
                      In a rented home, we never change the wall paint. Your design will focus on movable furniture, curtains, rugs, plants, and plug-in lamps.
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="field-label">Wall Colour</span>
                  <div className="swatch-grid">
                    {WALL_COLORS.map((color) => (
                      <button
                        key={color.id}
                        type="button"
                        className={`swatch-btn ${wallColor === color.id ? 'selected' : ''}`}
                        onClick={() => setWallColor(color.id)}
                      >
                        <span
                          className="swatch-dot"
                          style={{
                            background:
                              color.id === 'Custom' && wallColor === 'Custom'
                                ? customWallHex
                                : color.hex,
                          }}
                          aria-hidden="true"
                        />
                        <span>{color.label}</span>
                      </button>
                    ))}
                  </div>
                  {wallColor === 'Custom' && (
                    <div
                      style={{
                        marginTop: 12,
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 10,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(customWallHex) ? customWallHex : '#D8C3A5'}
                        onChange={(e) => setCustomWallHex(e.target.value.toUpperCase())}
                        aria-label="Pick custom wall colour"
                        style={{
                          width: 46,
                          height: 42,
                          padding: 3,
                          borderRadius: 10,
                          border: '1.5px solid var(--border-soft)',
                          background: 'var(--bg-surface)',
                          cursor: 'pointer',
                        }}
                      />
                      <input
                        type="text"
                        className="input"
                        style={{ width: 120, fontFamily: 'monospace' }}
                        maxLength={7}
                        placeholder="#D8C3A5"
                        value={customWallHex}
                        onChange={(e) => setCustomWallHex(e.target.value.toUpperCase())}
                        aria-label="Hex colour code"
                      />
                      <input
                        type="text"
                        className="input"
                        style={{ flex: 1, minWidth: 180 }}
                        placeholder="Shade name (optional, e.g., Warm sand)"
                        value={customWallColor}
                        onChange={(e) => setCustomWallColor(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

            <div>
              <span className="field-label">Lighting</span>
              <div className="lighting-grid">
                {LIGHTING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`lighting-btn ${lighting === opt.id ? 'selected' : ''}`}
                    onClick={() => setLighting(opt.id)}
                  >
                    <strong>{opt.label}</strong>
                    <span>{opt.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            </div>
          </div>

          <div className="sub-panel" style={{ marginBottom: 0 }}>
            <label htmlFor="custom-prompt" className="field-label">
              Custom Instructions <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>(optional)</span>
            </label>
            <textarea
              id="custom-prompt"
              className="textarea"
              maxLength={600}
              placeholder="Add a beautiful modern sofa and wooden furniture with warm lighting."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
            />
            <div className="field-hint">
              Write naturally about textures, colours, or focal pieces you would like to see.
            </div>
          </div>
        </section>
      </div>

      {/* Right Sticky Blueprint & Generate Sidebar */}
      <aside className="studio-sidebar" ref={generateRef}>
        <div className="step-label" style={{ marginBottom: 4 }}>Step 6 · Blueprint</div>
        <h3 className="step-title" style={{ fontSize: '1.55rem', marginBottom: 14 }}>
          Your Design Summary
        </h3>

        <div className="blueprint-thumb">
          {previewUrl ? (
            <img src={previewUrl} alt="Selected room preview" />
          ) : (
            <div style={{ padding: 16 }}>
              <ImagePlus size={24} style={{ margin: '0 auto 6px', opacity: 0.65 }} />
              Upload a room photo in Step 1
            </div>
          )}
        </div>

        <div className="blueprint-rows">
          <div className="blueprint-row">
            <span>Room Type</span>
            <strong>{roomType || 'Not selected'}</strong>
          </div>
          <div className="blueprint-row">
            <span>Interior Style</span>
            <strong>{designStyle || 'Not selected'}</strong>
          </div>
          <div className="blueprint-row">
            <span>Furniture</span>
            <strong>
              {selectedFurniture.length > 0
                ? `${selectedFurniture.length} selected`
                : 'Optional'}
            </strong>
          </div>
          <div className="blueprint-row">
            <span>Home Mode</span>
            <strong>
              {occupancyMode === 'rent'
                ? 'Rental-Friendly'
                : occupancyMode === 'buy'
                ? 'Owned Makeover'
                : 'Not selected'}
            </strong>
          </div>
          <div className="blueprint-row">
            <span>Wall Colour</span>
            <strong>
              {occupancyMode === 'rent'
                ? 'Original Walls (No Paint)'
                : !wallColor
                ? 'Not selected'
                : wallColor === 'Custom'
                ? customWallColor.trim()
                  ? `${customWallColor.trim()} (${customWallHex})`
                  : customWallHex
                : wallColor}
            </strong>
          </div>
          <div className="blueprint-row">
            <span>Lighting</span>
            <strong>{lighting || 'Not selected'}</strong>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <div className="mode-switch" role="group" aria-label="Generation mode" style={{ width: '100%' }}>
            <button
              type="button"
              style={{ flex: 1 }}
              className={useDemoMode ? 'active' : ''}
              onClick={() => setUseDemoMode(true)}
            >
              Demo Preview
            </button>
            <button
              type="button"
              style={{ flex: 1 }}
              className={!useDemoMode ? 'active' : ''}
              onClick={() => setUseDemoMode(false)}
            >
              Live AI ({aiStatus?.provider || 'API'})
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-generate"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={handleGenerate}
          disabled={generating}
        >
          <Sparkles size={19} />
          Generate My Dream Room
        </button>

        <p className="field-hint" style={{ marginTop: 12, textAlign: 'center' }}>
          {aiStatus?.liveAiConfigured
            ? 'Live AI image-editing connected. Save your favourite results to My Designs.'
            : 'Demo Mode active. Save your favourite results to My Designs.'}
        </p>
      </aside>
      </div>
    </div>
  );
}

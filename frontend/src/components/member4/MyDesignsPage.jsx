import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Columns2,
  Download,
  Loader2,
  Maximize2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api, resolveAssetUrl } from './api.js';
import FullscreenModal from './FullscreenModal.jsx';
import ImageCompareSlider from './ImageCompareSlider.jsx';
import { triggerImageDownload } from './DesignStudioPage.jsx';

export default function MyDesignsPage({ activeUser, showToast, onOpenStudio }) {
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [fullscreen, setFullscreen] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [showComparePanel, setShowComparePanel] = useState(false);
  const [compareMode, setCompareMode] = useState('slider');

  const loadDesigns = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDesigns(activeUser);
      setDesigns(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load your designs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDesigns();
  }, [activeUser?.id]);

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Delete this saved design from your collection?');
    if (!confirmed) return;

    setDeletingId(id);
    try {
      await api.deleteDesign(id, activeUser);
      setDesigns((prev) => prev.filter((item) => item._id !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
      showToast('Design removed from your collection.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not delete design.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const toggleCompareDesign = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((cid) => cid !== id);
      }
      const next = prev.length >= 2 ? [prev[1], id] : [...prev, id];
      if (next.length === 2) {
        setShowComparePanel(true);
      }
      return next;
    });
  };

  const designA = designs.find((d) => d._id === compareIds[0]) || designs[0] || null;
  const designB =
    designs.find((d) => d._id === compareIds[1]) ||
    designs.find((d) => d._id !== designA?._id) ||
    null;

  return (
    <div className="fade-up">
      <div className="page-hero">
        <div className="eyebrow">
          <Bookmark size={13} />
          Saved Collection
        </div>
        <h1 className="display-title">My Designs</h1>
        <p className="display-subtitle">
          Revisit your generated room concepts, compare before and after photos, and download your favourites.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="generating-panel">
          <Loader2 size={28} className="spin" style={{ color: 'var(--accent-bronze)' }} />
          <p className="step-desc" style={{ marginTop: 12 }}>Loading your saved designs...</p>
        </div>
      ) : designs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Sparkles size={26} />
          </div>
          <h3>No Designs Saved Yet</h3>
          <p>
            Upload a room photograph in the Design Studio to generate and save your first interior concept.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenStudio}>
            <Sparkles size={16} />
            Design Your Dream Room
          </button>
        </div>
      ) : (
        <>
          {designs.length >= 2 && (
            <section className="step-card" style={{ marginBottom: 24, padding: '20px 24px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <div className="step-label">Compare Styles</div>
                  <h2 className="step-title" style={{ fontSize: '1.45rem', marginBottom: 2 }}>
                    Compare Various Designs
                  </h2>
                  <p className="step-desc" style={{ margin: 0 }}>
                    Pick any two saved designs below (or from the dropdowns) to compare them side-by-side or with an interactive slider.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  {compareIds.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => {
                        setCompareIds([]);
                        setShowComparePanel(false);
                      }}
                    >
                      <X size={14} />
                      Clear ({compareIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn btn-sm ${showComparePanel ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => {
                      if (!showComparePanel && compareIds.length < 2 && designs.length >= 2) {
                        setCompareIds([designs[0]._id, designs[1]._id]);
                      }
                      setShowComparePanel((prev) => !prev);
                    }}
                  >
                    <Columns2 size={15} />
                    {showComparePanel ? 'Hide Comparison' : 'Compare 2 Designs'}
                  </button>
                </div>
              </div>

              {showComparePanel && designA && designB && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border-soft)' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 12,
                      marginBottom: 16,
                      alignItems: 'end',
                    }}
                  >
                    <div>
                      <span className="field-label">Design A</span>
                      <select
                        className="select"
                        value={designA._id}
                        onChange={(e) => setCompareIds([e.target.value, designB._id])}
                      >
                        {designs.map((d) => (
                          <option key={d._id} value={d._id} disabled={d._id === designB._id}>
                            {d.designStyle} · {d.roomType} ({new Date(d.createdAt).toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="field-label">Design B</span>
                      <select
                        className="select"
                        value={designB._id}
                        onChange={(e) => setCompareIds([designA._id, e.target.value])}
                      >
                        {designs.map((d) => (
                          <option key={d._id} value={d._id} disabled={d._id === designA._id}>
                            {d.designStyle} · {d.roomType} ({new Date(d.createdAt).toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mode-switch" role="group" aria-label="Comparison view mode">
                      <button
                        type="button"
                        className={compareMode === 'slider' ? 'active' : ''}
                        onClick={() => setCompareMode('slider')}
                      >
                        <SlidersHorizontal size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                        Slider
                      </button>
                      <button
                        type="button"
                        className={compareMode === 'side-by-side' ? 'active' : ''}
                        onClick={() => setCompareMode('side-by-side')}
                      >
                        <Columns2 size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                        Side-by-Side
                      </button>
                    </div>
                  </div>

                  {compareMode === 'slider' ? (
                    <ImageCompareSlider
                      beforeSrc={resolveAssetUrl(designA.generatedImageUrl)}
                      afterSrc={resolveAssetUrl(designB.generatedImageUrl)}
                      beforeLabel={`A: ${designA.designStyle}`}
                      afterLabel={`B: ${designB.designStyle}`}
                    />
                  ) : (
                    <div className="side-by-side-grid">
                      {[
                        { tag: 'Design A', item: designA },
                        { tag: 'Design B', item: designB },
                      ].map(({ tag, item }) => (
                        <div key={item._id} className="compare-pane-card" style={{ padding: 14 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
                            <strong>{tag}: {item.designStyle}</strong>
                            <span className="tag-pill">{item.roomType}</span>
                          </div>
                          <img
                            src={resolveAssetUrl(item.generatedImageUrl)}
                            alt={`${item.designStyle} ${item.roomType}`}
                            style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 12, marginBottom: 10 }}
                          />
                          <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                            Mode: <strong>{item.occupancyMode === 'rent' ? 'Rental-Friendly' : 'Owned Makeover'}</strong>
                            {item.wallColor ? ` · Walls: ${item.wallColor}` : ''}
                            {item.lighting ? ` · Lighting: ${item.lighting}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <div className="designs-grid">
            {designs.map((design) => {
              const origUrl = resolveAssetUrl(design.originalImageUrl);
              const genUrl = resolveAssetUrl(design.generatedImageUrl);
              const filename = `estate360-${design.roomType}-${design.designStyle}`
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-') + '.jpg';
              const compareSlot = compareIds.indexOf(design._id);

            const toggleCompareDesign = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((cid) => cid !== id);
      }
      const next = prev.length >= 2 ? [prev[1], id] : [...prev, id];
      if (next.length === 2) {
        setShowComparePanel(true);
      }
      return next;
    });
  };

  const designA = designs.find((d) => d._id === compareIds[0]) || designs[0] || null;
  const designB =
    designs.find((d) => d._id === compareIds[1]) ||
    designs.find((d) => d._id !== designA?._id) ||
    null;

  return (
              <article key={design._id} className="design-card">
                <div className="design-card-split">
                  <div className="design-card-pane">
                    <img src={origUrl} alt={`Original ${design.roomType}`} loading="lazy" />
                    <span>Original</span>
                  </div>
                  <div className="design-card-pane">
                    <img src={genUrl} alt={`${design.designStyle} ${design.roomType}`} loading="lazy" />
                    <span>{design.isDemo ? 'Demo' : 'AI Design'}</span>
                  </div>
                </div>

                <div className="design-card-body">
                  <div className="design-card-top">
                    <h3 className="design-card-title">{design.designStyle}</h3>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {design.occupancyMode === 'rent' && (
                        <span className="demo-pill" style={{ background: '#eef6f0', borderColor: '#c6e0cc', color: '#265933' }}>
                          Rental-Friendly
                        </span>
                      )}
                      {design.isDemo && <span className="demo-pill">Demo</span>}
                    </div>
                  </div>
                  <p className="design-card-meta">
                    {design.roomType} ·{' '}
                    {new Date(design.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>

                  {design.furniture && design.furniture.length > 0 && (
                    <div className="tag-row">
                      {design.furniture.slice(0, 4).map((item) => (
                        <span key={item} className="tag-pill">
                          {item}
                        </span>
                      ))}
                      {design.furniture.length > 4 && (
                        <span className="tag-pill">+{design.furniture.length - 4}</span>
                      )}
                    </div>
                  )}

                  <div className="btn-row" style={{ marginTop: 'auto' }}>
                    {designs.length >= 2 && (
                      <button
                        type="button"
                        className={`btn btn-sm ${compareSlot !== -1 ? 'btn-primary' : 'btn-soft'}`}
                        onClick={() => toggleCompareDesign(design._id)}
                      >
                        <Columns2 size={14} />
                        {compareSlot === 0 ? 'Selected A' : compareSlot === 1 ? 'Selected B' : 'Compare'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() =>
                        setFullscreen({
                          url: genUrl,
                          title: `${design.designStyle} ${design.roomType}`,
                          subtitle: design.isDemo ? 'Demo visualization' : 'AI concept',
                          filename,
                        })
                      }
                    >
                      <Maximize2 size={14} />
                      View
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => triggerImageDownload(genUrl, filename)}
                    >
                      <Download size={14} />
                      Download
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(design._id)}
                      disabled={deletingId === design._id}
                      style={{ marginLeft: 'auto' }}
                      aria-label="Delete design"
                    >
                      {deletingId === design._id ? (
                        <Loader2 size={14} className="spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          </div>
        </>
      )}

      <FullscreenModal
        imageUrl={fullscreen?.url}
        title={fullscreen?.title}
        subtitle={fullscreen?.subtitle}
        onClose={() => setFullscreen(null)}
        onDownload={() =>
          triggerImageDownload(fullscreen.url, fullscreen.filename)
        }
      />
    </div>
  );
}

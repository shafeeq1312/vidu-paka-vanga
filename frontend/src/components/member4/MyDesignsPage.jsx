import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Download,
  Loader2,
  Maximize2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, resolveAssetUrl } from './api.js';
import FullscreenModal from './FullscreenModal.jsx';
import { triggerImageDownload } from './DesignStudioPage.jsx';

export default function MyDesignsPage({ activeUser, showToast, onOpenStudio }) {
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [fullscreen, setFullscreen] = useState(null);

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
      showToast('Design removed from your collection.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not delete design.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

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
        <div className="designs-grid">
          {designs.map((design) => {
            const origUrl = resolveAssetUrl(design.originalImageUrl);
            const genUrl = resolveAssetUrl(design.generatedImageUrl);
            const filename = `estate360-${design.roomType}-${design.designStyle}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-') + '.jpg';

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

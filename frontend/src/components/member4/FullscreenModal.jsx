import React, { useEffect } from 'react';
import { Download, X } from 'lucide-react';

export default function FullscreenModal({ imageUrl, title, subtitle, onClose, onDownload }) {
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!imageUrl) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close full-screen preview"
        >
          <X size={20} />
        </button>
        <img src={imageUrl} alt={title || 'Design preview'} className="modal-img" />
        <div className="modal-caption">
          <div>
            <strong style={{ color: '#1c1917' }}>{title}</strong>
            {subtitle ? ` — ${subtitle}` : ''}
          </div>
          {onDownload && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onDownload}>
              <Download size={15} />
              Download
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../shared/api';
import { Notice } from '../shared/ui';
import { REPORT_REASONS } from './constants';

export default function ReportModal({ propertyId, propertyTitle, onClose, onReported }) {
  const [reason, setReason] = useState('misleading_info');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSubmitting(true);
      const data = await apiRequest(`/api/properties/${propertyId}/report`, {
        method: 'POST',
        body: { reason, details },
      });
      onReported?.(data.message);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-espresso/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md space-y-5 bg-paper-soft p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-semibold text-espresso">Report listing</h3>
            <p className="mt-1 text-[14px] text-tobacco">{propertyTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center bg-paper-deep text-espresso cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        <Notice message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[15px] font-medium text-espresso">Reason</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-paper px-4 py-3 text-[15px] text-espresso outline-none"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[15px] font-medium text-espresso">Details (optional)</span>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain what should be reviewed..."
              className="w-full bg-paper px-4 py-3 text-[15px] text-espresso outline-none"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="bg-paper-deep px-4 py-2.5 text-[14px] font-medium text-espresso cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="bg-rust px-4 py-2.5 text-[14px] font-medium text-paper disabled:opacity-60 cursor-pointer">
              {submitting ? 'Sending...' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

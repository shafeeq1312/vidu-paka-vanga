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
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-white/90 bg-white/95 p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-extrabold text-slate-900">Report listing</h3>
            <p className="mt-1 text-[14px] text-slate-500">{propertyTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          >
            <X size={17} />
          </button>
        </div>

        <Notice message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-bold text-slate-700">Reason</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none focus:border-sky-mid focus:bg-white focus:ring-4 focus:ring-sky-mid/10"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-bold text-slate-700">Details (optional)</span>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain what should be reviewed..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none focus:border-sky-mid focus:bg-white focus:ring-4 focus:ring-sky-mid/10"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cursor-pointer rounded-full bg-red-600 px-5 py-2.5 text-[14px] font-bold text-white hover:bg-red-700 disabled:opacity-60">
              {submitting ? 'Sending...' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

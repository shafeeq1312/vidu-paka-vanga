import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Send, Trash2 } from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { Loading, Notice, StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';

export default function MyListingsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest('/api/users/me/listings');
        if (!cancelled) {
          setItems(data.items || []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateStatus = async (id, status) => {
    try {
      setError('');
      setNotice('');
      await apiRequest(`/api/properties/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setItems((prev) => prev.map((p) => (p._id === id ? { ...p, status } : p)));
      setNotice(`Listing updated to ${status}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      setError('');
      setNotice('');
      await apiRequest(`/api/properties/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((p) => p._id !== id));
      setNotice('Listing deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-6 px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full bg-sky-soft px-3 py-1 text-[12px] font-bold text-sky-mid">
            Owner Workspace
          </span>
          <h1 className="mt-2.5 text-[clamp(1.85rem,3vw,2.5rem)] font-extrabold tracking-tight text-slate-900">
            My houses
          </h1>
          <p className="mt-1 text-[15px] text-slate-500">
            Manage approval status, media uploads, and property availability.
          </p>
        </div>
        <Link to="/properties/new" className="inline-flex items-center gap-1.5 rounded-full bg-sky-deep px-5 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(15,41,66,0.2)] transition hover:bg-sky-mid">
          <Plus size={16} /> Upload House
        </Link>
      </div>

      <Notice message={error} />
      <Notice message={notice} variant="success" />

      {loading ? (
        <Loading label="Loading listings" />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-14 text-center shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
          <h3 className="text-2xl font-bold text-slate-900">No properties yet</h3>
          <p className="mt-2 text-[15px] text-slate-500">Publish your first Rent or Sale listing to get started.</p>
          <Link to="/properties/new" className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-sky-deep px-6 py-3 text-[14px] font-bold text-white transition hover:bg-sky-mid">
            <Plus size={15} /> Upload House
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item._id} className="flex flex-wrap items-start justify-between gap-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)]">
              <div className="flex flex-1 flex-wrap items-start gap-5">
                <img
                  src={item.images?.[0] ? getMediaUrl(item.images[0]) : PLACEHOLDER_SVG}
                  alt={item.title}
                  onError={(e) => {
                    e.currentTarget.src = PLACEHOLDER_SVG;
                  }}
                  className="h-24 w-36 shrink-0 rounded-2xl bg-slate-100 object-cover"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    <StatusLabel status={item.status} />
                    <StatusLabel status={item.listingType} label={item.listingType === 'rent' ? 'Rent' : 'Sale'} />
                    {item.virtualTour?.captureMode && item.virtualTour.captureMode !== 'none' && (
                      <span className="bg-ochre px-2.5 py-1 text-[12px] font-semibold leading-none text-espresso">
                        {item.virtualTour.rooms?.length || 0} rooms mapped
                      </span>
                    )}
                  </div>
                  <Link to={`/properties/${item._id}`} className="block text-xl font-semibold text-espresso hover:text-olive">
                    {item.title}
                  </Link>
                  <p className="text-[15px] text-tobacco">
                    {item.area}, {item.city} · <strong className="tabular-nums text-espresso">{formatPrice(item.price, item.listingType)}</strong>
                  </p>
                  {item.moderationNote && (
                    <p className="text-[14px] text-rust">Admin note: {item.moderationNote}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/properties/${item._id}/edit`} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[13px] font-semibold text-slate-800 transition hover:bg-slate-100">
                  <Edit3 size={13} /> Edit
                </Link>
                {item.status === 'draft' && (
                  <button type="button" onClick={() => updateStatus(item._id, 'pending')} className="inline-flex items-center gap-1.5 rounded-full bg-sky-mid px-4 py-2 text-[13px] font-bold text-white transition hover:bg-sky-deep cursor-pointer">
                    <Send size={13} /> Submit
                  </button>
                )}
                {item.status === 'approved' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(item._id, item.listingType === 'rent' ? 'rented' : 'sold')}
                      className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[13px] font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
                    >
                      Mark {item.listingType === 'rent' ? 'rented' : 'sold'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(item._id, 'unavailable')}
                      className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[13px] font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
                    >
                      Hide
                    </button>
                  </>
                )}
                {['sold', 'rented', 'unavailable'].includes(item.status) && (
                  <button type="button" onClick={() => updateStatus(item._id, 'pending')} className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[13px] font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer">
                    Re-list
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  className="rounded-full bg-red-50 px-3 py-2 text-red-600 transition hover:bg-red-600 hover:text-white cursor-pointer"
                  aria-label="Delete listing"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

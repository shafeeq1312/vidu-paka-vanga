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
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold tracking-tight text-espresso">
            My listings
          </h1>
          <p className="mt-1 text-[17px] text-walnut">
            Manage review status, room capture specs, and availability.
          </p>
        </div>
        <Link to="/properties/new" className="inline-flex items-center gap-1.5 bg-olive px-5 py-3 text-[15px] font-semibold text-paper hover:bg-olive-dark">
          <Plus size={16} /> Post property
        </Link>
      </div>

      <Notice message={error} />
      <Notice message={notice} variant="success" />

      {loading ? (
        <Loading label="Loading listings" />
      ) : items.length === 0 ? (
        <div className="bg-paper-soft p-14 text-center">
          <h3 className="text-2xl font-semibold text-espresso">No properties yet</h3>
          <p className="mt-2 text-[16px] text-walnut">Post your first listing to get started.</p>
          <Link to="/properties/new" className="mt-6 inline-flex items-center gap-1.5 bg-olive px-5 py-2.5 text-[15px] font-medium text-paper">
            <Plus size={15} /> Post property
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item._id} className="flex flex-wrap items-start justify-between gap-5 bg-paper-soft p-5">
              <div className="flex flex-1 flex-wrap items-start gap-5">
                <img
                  src={item.images?.[0] ? getMediaUrl(item.images[0]) : PLACEHOLDER_SVG}
                  alt={item.title}
                  onError={(e) => {
                    e.currentTarget.src = PLACEHOLDER_SVG;
                  }}
                  className="h-24 w-36 shrink-0 object-cover bg-paper-deep"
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
                <Link to={`/properties/${item._id}/edit`} className="inline-flex items-center gap-1.5 bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
                  <Edit3 size={14} /> Edit
                </Link>
                {item.status === 'draft' && (
                  <button type="button" onClick={() => updateStatus(item._id, 'pending')} className="inline-flex items-center gap-1.5 bg-olive px-3.5 py-2 text-[14px] font-medium text-paper cursor-pointer">
                    <Send size={13} /> Submit
                  </button>
                )}
                {item.status === 'approved' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(item._id, item.listingType === 'rent' ? 'rented' : 'sold')}
                      className="bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light cursor-pointer"
                    >
                      Mark {item.listingType === 'rent' ? 'rented' : 'sold'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(item._id, 'unavailable')}
                      className="bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light cursor-pointer"
                    >
                      Hide
                    </button>
                  </>
                )}
                {['sold', 'rented', 'unavailable'].includes(item.status) && (
                  <button type="button" onClick={() => updateStatus(item._id, 'pending')} className="bg-paper-deep px-3.5 py-2 text-[14px] font-medium text-espresso cursor-pointer">
                    Re-list
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  className="bg-rust-soft px-3 py-2 text-rust hover:bg-rust hover:text-paper cursor-pointer"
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

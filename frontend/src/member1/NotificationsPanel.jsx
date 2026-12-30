import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../shared/api';
import { useAuth } from '../shared/AuthContext';
import { Loading, Notice } from '../shared/ui';

export default function NotificationsPanel() {
  const { setUnreadNotifications } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest('/api/notifications');
        if (!cancelled) {
          setItems(data.items || []);
          setUnreadNotifications(data.unreadCount || 0);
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
  }, [setUnreadNotifications]);

  const markRead = async (id) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadNotifications((c) => Math.max(0, c - 1));
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch (err) {
      setError(err.message);
    }
  };

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <div className="glass-card p-6 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-soft text-sky-mid">
            <Bell size={18} />
          </span>
          <h3 className="text-xl font-bold text-slate-900">Notifications</h3>
          {unread > 0 && (
            <span className="rounded-full bg-ember px-2.5 py-0.5 text-[12px] font-bold text-white">
              {unread} new
            </span>
          )}
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <Notice message={error} />

      {loading ? (
        <Loading label="Loading notifications" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-8 text-center text-[14.5px] text-slate-500">
          No updates yet. Listing reviews and account messages appear here.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((note) => (
            <div
              key={note._id}
              className={`rounded-2xl border p-4 transition ${
                note.isRead
                  ? 'border-slate-100 bg-slate-50/70'
                  : 'border-sky-200 bg-sky-soft/65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <strong className="text-[15px] font-bold text-slate-900">{note.title}</strong>
                {!note.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(note._id)}
                    className="shrink-0 cursor-pointer text-[12.5px] font-bold text-sky-mid hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </div>
              <p className="mt-1 text-[14px] text-slate-600">{note.message}</p>
              <p className="mt-1.5 text-[12px] text-slate-400">
                {new Date(note.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
    <div className="bg-paper-soft p-6 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Bell size={18} className="text-olive" />
          <h3 className="text-xl font-semibold text-espresso">Notifications</h3>
          {unread > 0 && (
            <span className="bg-rust px-2 py-0.5 text-[13px] font-semibold text-paper">
              {unread} new
            </span>
          )}
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 bg-paper-deep px-3 py-1.5 text-[14px] font-medium text-espresso transition hover:bg-sand-light cursor-pointer"
          >
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <Notice message={error} />

      {loading ? (
        <Loading label="Loading notifications" />
      ) : items.length === 0 ? (
        <p className="text-[16px] text-tobacco">
          No updates yet. Listing reviews and account messages appear here.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((note) => (
            <div
              key={note._id}
              className={`p-4 ${note.isRead ? 'bg-paper' : 'bg-moss-soft'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <strong className="text-[16px] font-semibold text-espresso">{note.title}</strong>
                {!note.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(note._id)}
                    className="shrink-0 text-[13px] font-medium text-olive underline underline-offset-4 cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
              <p className="mt-1 text-[15px] text-walnut">{note.message}</p>
              <p className="mt-1.5 text-[13px] text-sand">
                {new Date(note.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

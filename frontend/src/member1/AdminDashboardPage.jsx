import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, EyeOff, Trash2, X } from 'lucide-react';
import { apiRequest } from '../shared/api';
import { Loading, Notice, StatusLabel } from '../shared/ui';
import { formatPrice } from '../member2/constants';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('listings');
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [listingFilter, setListingFilter] = useState('all');
  const [reportFilter, setReportFilter] = useState('open');
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [statsRes, listingsRes, usersRes, reportsRes] = await Promise.all([
          apiRequest('/api/admin/stats'),
          apiRequest(`/api/admin/listings?status=${listingFilter}`),
          apiRequest(`/api/admin/users?q=${encodeURIComponent(userSearch)}`),
          apiRequest(`/api/admin/reports?status=${reportFilter}`),
        ]);
        if (!cancelled) {
          setStats(statsRes);
          setListings(listingsRes.items || []);
          setUsers(usersRes.items || []);
          setReports(reportsRes.items || []);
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
  }, [listingFilter, reportFilter, userSearch, refreshTick]);

  const handleListingStatus = async (id, status) => {
    const moderationNote =
      status === 'rejected' || status === 'hidden'
        ? window.prompt(`Optional note for marking as ${status}:`, '') ?? null
        : '';
    if (moderationNote === null) return;
    try {
      setError('');
      setMessage('');
      await apiRequest(`/api/admin/listings/${id}/status`, {
        method: 'PATCH',
        body: { status, moderationNote },
      });
      setMessage(`Listing updated to ${status}.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      setError('');
      setMessage('');
      await apiRequest(`/api/admin/listings/${id}`, { method: 'DELETE' });
      setMessage('Listing deleted.');
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUserStatus = async (id, status) => {
    try {
      setError('');
      setMessage('');
      await apiRequest(`/api/admin/users/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setMessage(`Account marked as ${status}.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReport = async (id, status, listingAction) => {
    try {
      setError('');
      setMessage('');
      await apiRequest(`/api/admin/reports/${id}`, {
        method: 'PATCH',
        body: { status, listingAction },
      });
      setMessage(`Report marked as ${status}.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-8 px-5 py-10 md:px-8">
      <div>
        <span className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-[12px] font-bold text-ember">
          Admin Console
        </span>
        <h1 className="mt-2.5 text-[clamp(1.85rem,3vw,2.5rem)] font-extrabold tracking-tight text-slate-900">
          Moderation Desk
        </h1>
        <p className="mt-1 text-[15px] text-slate-500">
          Review submitted homes, resolve reports, and manage member accounts.
        </p>
      </div>

      <Notice message={error} />
      <Notice message={message} variant="success" />

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <div className="text-[13px] font-semibold text-slate-500">Total users</div>
            <div className="mt-1.5 text-4xl font-extrabold tabular-nums text-slate-900">{stats.totalUsers}</div>
            <div className="mt-1 text-[12px] font-medium text-slate-400">{stats.suspendedUsers} suspended</div>
          </div>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <div className="text-[13px] font-semibold text-slate-500">Total listings</div>
            <div className="mt-1.5 text-4xl font-extrabold tabular-nums text-slate-900">{stats.totalListings}</div>
            <div className="mt-1 text-[12px] font-medium text-slate-400">{stats.approvedListings} live</div>
          </div>
          <div className="rounded-3xl bg-ember p-6 text-white shadow-[0_12px_28px_rgba(234,88,12,0.22)]">
            <div className="text-[13px] font-semibold text-orange-100">Awaiting review</div>
            <div className="mt-1.5 text-4xl font-extrabold tabular-nums">{stats.pendingListings}</div>
            <div className="mt-1 text-[12px] text-orange-100/85">Needs approval</div>
          </div>
          <div className="rounded-3xl bg-sky-deep p-6 text-white shadow-[0_12px_28px_rgba(15,41,66,0.22)]">
            <div className="text-[13px] font-semibold text-sky-200">Open reports</div>
            <div className="mt-1.5 text-4xl font-extrabold tabular-nums">{stats.openReports}</div>
            <div className="mt-1 text-[12px] text-sky-200/80">Flagged listings</div>
          </div>
        </div>
      )}

      <div className="glass-card p-6 md:p-8">
        <div className="mb-6 inline-flex flex-wrap gap-1.5 rounded-full border border-slate-200/80 bg-slate-100/80 p-1.5">
          {[
            { id: 'listings', label: `Listings (${stats?.totalListings ?? 0})` },
            { id: 'reports', label: `Reports (${stats?.openReports ?? 0})` },
            { id: 'users', label: `Users (${stats?.totalUsers ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`cursor-pointer rounded-full px-5 py-2 text-[14px] font-bold transition ${
                tab === item.id ? 'bg-sky-deep text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <Loading label="Loading records" />
        ) : tab === 'listings' ? (
          <div className="space-y-4">
            <select
              value={listingFilter}
              onChange={(e) => setListingFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-[14px] font-semibold text-slate-800 outline-none focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10"
              aria-label="Filter listings by status"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="hidden">Hidden</option>
              <option value="draft">Draft</option>
            </select>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/85">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-slate-50/90 text-[12px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Property</th>
                    <th className="px-4 py-3.5">Owner</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">3D / 360</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listings.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-6 text-sand">No listings found.</td></tr>
                  ) : (
                    listings.map((item) => (
                      <tr key={item._id}>
                        <td className="px-4 py-3">
                          <Link to={`/properties/${item._id}`} className="font-semibold text-espresso hover:text-olive hover:underline">
                            {item.title}
                          </Link>
                          <div className="text-[13px] text-sand">{item.area}, {item.city}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div>{item.ownerId?.name || 'Unknown'}</div>
                          <div className="text-[13px] text-sand">{item.ownerId?.email}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {formatPrice(item.price, item.listingType)}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-tobacco">
                          {item.virtualTour?.captureMode && item.virtualTour.captureMode !== 'none'
                            ? `${item.virtualTour.captureMode.replace(/_/g, ' ')} (${item.virtualTour.rooms?.length || 0} rooms)`
                            : 'None'}
                        </td>
                        <td className="px-4 py-3"><StatusLabel status={item.status} /></td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {item.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleListingStatus(item._id, 'approved')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-sky-mid px-3 py-1.5 text-[12.5px] font-bold text-white transition hover:bg-sky-deep"
                              >
                                <Check size={13} /> Approve
                              </button>
                            )}
                            {item.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => handleListingStatus(item._id, 'rejected')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                              >
                                <X size={13} /> Reject
                              </button>
                            )}
                            {item.status !== 'hidden' && (
                              <button
                                type="button"
                                onClick={() => handleListingStatus(item._id, 'hidden')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                              >
                                <EyeOff size={13} /> Hide
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(item._id)}
                              className="inline-flex cursor-pointer items-center rounded-full bg-red-50 px-3 py-1.5 text-[12.5px] text-red-600 transition hover:bg-red-600 hover:text-white"
                              aria-label="Delete listing"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'reports' ? (
          <div className="space-y-4">
            <select
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value)}
              className="bg-paper px-4 py-2.5 text-[15px] text-espresso outline-none"
              aria-label="Filter reports"
            >
              <option value="open">Open reports</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>

            <div className="overflow-x-auto bg-paper">
              <table className="w-full text-left text-[15px]">
                <thead className="bg-slate-50/90 text-[12px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Reporter</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-deep">
                  {reports.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-6 text-sand">No reports found.</td></tr>
                  ) : (
                    reports.map((rep) => (
                      <tr key={rep._id}>
                        <td className="px-4 py-3">
                          {rep.propertyId ? (
                            <Link to={`/properties/${rep.propertyId._id}`} className="font-semibold text-espresso hover:text-olive hover:underline">
                              {rep.propertyId.title}
                            </Link>
                          ) : (
                            <span className="text-sand">Deleted listing</span>
                          )}
                          <div className="text-[13px] text-sand">{rep.details || 'No details'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div>{rep.reporterId?.name || 'Unknown'}</div>
                          <div className="text-[13px] text-sand">{rep.reporterId?.email}</div>
                        </td>
                        <td className="px-4 py-3 capitalize">{rep.reason.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3"><StatusLabel status={rep.status} /></td>
                        <td className="px-4 py-3">
                          {rep.status === 'open' ? (
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleReport(rep._id, 'resolved', 'hidden')}
                                className="bg-rust px-2.5 py-1.5 text-[13px] font-medium text-paper cursor-pointer"
                              >
                                Hide &amp; Resolve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReport(rep._id, 'dismissed')}
                                className="bg-paper-deep px-2.5 py-1.5 text-[13px] font-medium text-espresso cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          ) : (
                            <span className="text-[13px] text-sand">Done</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              type="search"
              placeholder="Search name, email, or phone..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="w-full max-w-sm bg-paper px-4 py-2.5 text-[15px] text-espresso outline-none focus:ring-2 focus:ring-olive"
            />

            <div className="overflow-x-auto bg-paper">
              <table className="w-full text-left text-[15px]">
                <thead className="bg-slate-50/90 text-[12px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-deep">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3 font-semibold">{u.name}</td>
                      <td className="px-4 py-3">
                        <div>{u.email}</div>
                        <div className="text-[13px] text-sand">{u.phone}</div>
                      </td>
                      <td className="px-4 py-3"><StatusLabel status={u.role === 'admin' ? 'sale' : 'rent'} label={u.role} /></td>
                      <td className="px-4 py-3"><StatusLabel status={u.status} /></td>
                      <td className="px-4 py-3">
                        {u.role !== 'admin' ? (
                          u.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => handleUserStatus(u._id, 'suspended')}
                              className="cursor-pointer rounded-full bg-red-600 px-3.5 py-1.5 text-[12.5px] font-bold text-white hover:bg-red-700"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUserStatus(u._id, 'active')}
                              className="cursor-pointer rounded-full bg-sky-mid px-3.5 py-1.5 text-[12.5px] font-bold text-white hover:bg-sky-deep"
                            >
                              Restore
                            </button>
                          )
                        ) : (
                          <span className="text-[13px] text-sand">Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

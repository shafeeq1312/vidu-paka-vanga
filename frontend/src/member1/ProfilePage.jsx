import { useState } from 'react';
import { Camera, Check, Lock, Mail, Pencil, Phone, User, X } from 'lucide-react';
import { useAuth } from '../shared/AuthContext';
import { apiRequest, getMediaUrl } from '../shared/api';
import { Notice } from '../shared/ui';
import NotificationsPanel from './NotificationsPanel';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const hasChanges =
    Boolean(avatarFile) ||
    form.name.trim() !== (user?.name || '').trim() ||
    form.phone.trim() !== (user?.phone || '').trim() ||
    form.bio.trim() !== (user?.bio || '').trim();

  const startEditing = () => {
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
    });
    setError('');
    setSuccess('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
    });
    setAvatarFile(null);
    setAvatarPreview('');
    setError('');
    setEditing(false);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setEditing(true);
    setSuccess('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;
    setError('');
    setSuccess('');

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('phone', form.phone.trim());
      fd.append('bio', form.bio.trim());
      if (avatarFile) fd.append('avatar', avatarFile);

      const data = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: fd,
        isFormData: true,
      });
      setUser(data.user);
      setAvatarFile(null);
      setAvatarPreview('');
      setEditing(false);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const displayAvatar = avatarPreview || getMediaUrl(user?.avatarUrl);
  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleLabel =
    user?.role === 'admin'
      ? 'Admin'
      : user?.role === 'owner'
      ? 'Property Owner'
      : 'Customer';

  const roleBadgeCls =
    user?.role === 'admin'
      ? 'bg-orange-50 text-ember border-orange-200'
      : user?.role === 'owner'
      ? 'bg-sky-soft text-sky-mid border-sky-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="mx-auto max-w-[1160px] space-y-6 px-5 py-10 md:px-8">
      {/* Compact Profile Identity Card */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-6 p-6 md:p-8">
        <div className="flex items-center gap-5">
          <div className="relative">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={user?.name}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-white shadow-md"
              />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-[#0f2942] to-[#1d5b8c] text-2xl font-extrabold text-white ring-4 ring-white shadow-md">
                {initials}
              </div>
            )}
            <label
              title="Change photo"
              className="absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-2 border-white bg-sky-mid text-white shadow-md transition hover:bg-sky-deep"
            >
              <Camera size={14} />
              <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            </label>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {user?.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-[12px] font-bold ${roleBadgeCls}`}
              >
                <Lock size={11} />
                {roleLabel}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[14px] text-slate-500">
              <Mail size={14} className="text-slate-400" />
              {user?.email}
            </p>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13.5px] font-bold text-slate-800 shadow-sm transition hover:bg-slate-50"
          >
            <Pencil size={14} />
            Edit Profile
          </button>
        )}
      </div>

      {/* Main Clean 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="glass-card space-y-5 p-6 md:p-8">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Account Details</h2>
            <p className="mt-0.5 text-[13.5px] text-slate-500">
              {editing
                ? 'Update your details below and save your changes.'
                : 'Your saved contact information.'}
            </p>
          </div>

          <Notice message={error} />
          <Notice message={success} variant="success" />

          {!editing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-4">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-400">
                  <User size={13} /> Full name
                </div>
                <div className="mt-1 text-[15px] font-bold text-slate-900">
                  {user?.name || '—'}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-4">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-400">
                  <Phone size={13} /> Phone number
                </div>
                <div className="mt-1 text-[15px] font-bold text-slate-900">
                  {user?.phone || '—'}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-4 sm:col-span-2">
                <div className="text-[12px] font-semibold text-slate-400">Short note</div>
                <div className="mt-1 text-[14.5px] text-slate-700">
                  {user?.bio || 'No note added.'}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Full name</span>
                  <div className="relative">
                    <User
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-[14.5px] text-slate-900 outline-none transition focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10"
                      required
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Phone number</span>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-[14.5px] text-slate-900 outline-none transition focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10"
                      required
                    />
                  </div>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-bold text-slate-700">
                  Short note <span className="font-medium text-slate-400">(optional)</span>
                </span>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="e.g., Available for calls between 9 AM and 7 PM."
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14.5px] text-slate-900 outline-none transition focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {hasChanges && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-sky-deep px-6 py-2.5 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(15,41,66,0.22)] transition hover:bg-sky-mid disabled:opacity-60"
                  >
                    <Check size={15} />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <X size={15} />
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <NotificationsPanel />
      </div>
    </div>
  );
}

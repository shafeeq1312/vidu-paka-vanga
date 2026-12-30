import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { useAuth } from '../shared/AuthContext';
import { apiRequest, getMediaUrl } from '../shared/api';
import { Notice, StatusLabel } from '../shared/ui';
import NotificationsPanel from './NotificationsPanel';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    role: user?.role || 'seeker',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('phone', form.phone.trim());
      fd.append('bio', form.bio.trim());
      if (user.role !== 'admin') fd.append('role', form.role);
      if (avatarFile) fd.append('avatar', avatarFile);

      const data = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: fd,
        isFormData: true,
      });
      setUser(data.user);
      setAvatarFile(null);
      setAvatarPreview('');
      setSuccess('Profile updated.');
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

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold tracking-tight text-espresso">
            Your account
          </h1>
          <p className="mt-1 text-[17px] text-walnut">
            Manage contact details, profile photo, role, and notifications.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/properties/new" className="glass-btn-accent px-4 py-2 text-[14px] font-semibold">
            Upload House
          </Link>
          <Link to="/my-listings" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            My Houses
          </Link>
          <Link to="/saved" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            Saved Homes
          </Link>
          <Link to="/enquiries" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            Enquiries
          </Link>
          <Link to="/explore" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            360° &amp; Maps
          </Link>
          <Link to="/studio" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            AI Studio
          </Link>
          <Link to="/designs" className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-espresso hover:bg-sand-light">
            AI Designs
          </Link>
          {user?.role === 'admin' && (
            <Link to="/admin" className="rounded-xl bg-ochre px-4 py-2 text-[14px] font-medium text-white hover:brightness-110">
              Admin Panel
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6 rounded-2xl bg-paper-soft p-6 ring-1 ring-white/10 md:p-8">
          <div className="flex items-center gap-5">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={user?.name}
                className="h-20 w-20 rounded-2xl object-cover"
              />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-2xl bg-ochre text-2xl font-semibold text-white">
                {initials}
              </div>
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-semibold text-espresso">{user?.name}</h2>
                <StatusLabel status={user?.role === 'admin' ? 'sale' : 'rent'} label={user?.role} />
              </div>
              <p className="text-[15px] text-tobacco">{user?.email}</p>
              <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 bg-paper-deep px-3 py-1.5 text-[14px] font-medium text-espresso hover:bg-sand-light">
                <Upload size={14} /> Upload photo
                <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
              </label>
            </div>
          </div>

          <Notice message={error} />
          <Notice message={success} variant="success" />

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Full name</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Phone number</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                  required
                />
              </label>
            </div>

            {user?.role !== 'admin' && (
              <label className="block space-y-1.5">
                <span className="text-[15px] font-medium text-espresso">Account role</span>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
                >
                  <option value="seeker">Standard User (search, save &amp; upload)</option>
                  <option value="owner">Property Owner / Agent (search, save &amp; upload)</option>
                </select>
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-[15px] font-medium text-espresso">Contact note</span>
              <textarea
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Example: Best reached between 9 AM and 7 PM."
                className="w-full bg-paper px-4 py-3 text-[16px] text-espresso outline-none focus:ring-2 focus:ring-olive"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="bg-olive px-6 py-3 text-[15px] font-semibold text-paper transition hover:bg-olive-dark disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>

        <NotificationsPanel />
      </div>
    </div>
  );
}

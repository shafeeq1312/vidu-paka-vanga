import { useState } from 'react';
import {
  Briefcase,
  Calendar,
  Camera,
  Check,
  Globe,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../shared/AuthContext';
import { apiRequest, getMediaUrl } from '../shared/api';
import { Notice } from '../shared/ui';
import NotificationsPanel from './NotificationsPanel';

const LANGUAGE_OPTIONS = ['English', 'தமிழ் (Tamil)', 'हिन्दी (Hindi)'];

function buildInitialForm(user) {
  return {
    name: user?.name || '',
    phone: user?.phone || '',
    alternatePhone: user?.alternatePhone || '',
    city: user?.city || '',
    address: user?.address || '',
    occupation: user?.occupation || '',
    dateOfBirth: user?.dateOfBirth || '',
    preferredLanguage: user?.preferredLanguage || 'English',
    preferredBudget: user?.preferredBudget || '',
    bio: user?.bio || '',
  };
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const hasChanges =
    Boolean(avatarFile) ||
    removeAvatar ||
    form.name.trim() !== (user?.name || '').trim() ||
    form.phone.trim() !== (user?.phone || '').trim() ||
    form.alternatePhone.trim() !== (user?.alternatePhone || '').trim() ||
    form.city.trim() !== (user?.city || '').trim() ||
    form.address.trim() !== (user?.address || '').trim() ||
    form.occupation.trim() !== (user?.occupation || '').trim() ||
    form.dateOfBirth.trim() !== (user?.dateOfBirth || '').trim() ||
    form.preferredLanguage !== (user?.preferredLanguage || 'English') ||
    form.preferredBudget.trim() !== (user?.preferredBudget || '').trim() ||
    form.bio.trim() !== (user?.bio || '').trim();

  const startEditing = () => {
    setForm(buildInitialForm(user));
    setRemoveAvatar(false);
    setError('');
    setSuccess('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setForm(buildInitialForm(user));
    setAvatarFile(null);
    setAvatarPreview('');
    setRemoveAvatar(false);
    setError('');
    setEditing(false);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setRemoveAvatar(false);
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
      fd.append('alternatePhone', form.alternatePhone.trim());
      fd.append('city', form.city.trim());
      fd.append('address', form.address.trim());
      fd.append('occupation', form.occupation.trim());
      fd.append('dateOfBirth', form.dateOfBirth.trim());
      fd.append('preferredLanguage', form.preferredLanguage);
      fd.append('preferredBudget', form.preferredBudget.trim());
      fd.append('bio', form.bio.trim());
      if (avatarFile) {
        fd.append('avatar', avatarFile);
      } else if (removeAvatar) {
        fd.append('removeAvatar', 'true');
      }

      const data = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: fd,
        isFormData: true,
      });
      setUser(data.user);
      setAvatarFile(null);
      setAvatarPreview('');
      setRemoveAvatar(false);
      setEditing(false);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const displayAvatar = removeAvatar
    ? ''
    : avatarPreview || getMediaUrl(user?.avatarUrl);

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

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-[14.5px] text-slate-900 outline-none transition focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10';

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
              <div className="prof-avatar grid h-20 w-20 place-items-center rounded-full text-2xl font-extrabold shadow-lg">
                {initials}
              </div>
            )}
            <label
              title="Change photo"
              className="prof-camera-btn absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full shadow-md transition hover:scale-110"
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
            {(user?.city || user?.occupation) && (
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                {user?.occupation && (
                  <span className="inline-flex items-center gap-1">
                    <Briefcase size={12} /> {user.occupation}
                  </span>
                )}
                {user?.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {user.city}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editing && (user?.avatarUrl || avatarPreview) && !removeAvatar && (
            <button
              type="button"
              onClick={() => {
                setAvatarFile(null);
                setAvatarPreview('');
                setRemoveAvatar(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-[12.5px] font-bold text-rose-600 transition hover:bg-rose-100"
            >
              <Trash2 size={13} />
              Remove photo
            </button>
          )}
          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="prof-edit-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-bold transition"
            >
              <Pencil size={14} />
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Main Clean 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <div className="glass-card space-y-5 p-6 md:p-8">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Personal &amp; Account Details</h2>
            <p className="mt-0.5 text-[13.5px] text-slate-500">
              {editing
                ? 'Update your personal information below and save your changes.'
                : 'Your saved contact details and preferences.'}
            </p>
          </div>

          <Notice message={error} />
          <Notice message={success} variant="success" />

          {!editing ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <User size={13} /> Full name
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.name || '—'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Phone size={13} /> Phone number
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.phone || '—'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Phone size={13} /> Alternate / WhatsApp
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.alternatePhone || 'Not added'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <MapPin size={13} /> City / District
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.city || 'Not added'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Briefcase size={13} /> Occupation
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.occupation || 'Not added'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Calendar size={13} /> Date of Birth
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.dateOfBirth || 'Not added'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Globe size={13} /> Preferred Language
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.preferredLanguage || 'English'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <Wallet size={13} /> Budget Preference
                </div>
                <div className="prof-field-value mt-1 text-[15px] font-bold">
                  {user?.preferredBudget || 'Not added'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4 sm:col-span-2">
                <div className="prof-field-label flex items-center gap-1.5 text-[12px] font-semibold">
                  <MapPin size={13} /> Full Address
                </div>
                <div className="prof-field-note mt-1 text-[14.5px]">
                  {user?.address || 'No address added.'}
                </div>
              </div>

              <div className="prof-field-box rounded-2xl p-4 sm:col-span-2">
                <div className="prof-field-label text-[12px] font-semibold">Short note / Bio</div>
                <div className="prof-field-note mt-1 text-[14.5px]">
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
                      className={inputCls}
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
                      className={inputCls}
                      required
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">
                    Alternate / WhatsApp <span className="font-medium text-slate-400">(optional)</span>
                  </span>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.alternatePhone}
                      onChange={(e) => setForm({ ...form, alternatePhone: e.target.value })}
                      placeholder="e.g., +91 98400 12345"
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">City / District</span>
                  <div className="relative">
                    <MapPin
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="e.g., Dindigul, Chennai, Salem"
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Occupation</span>
                  <div className="relative">
                    <Briefcase
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      placeholder="e.g., Software Engineer, Business"
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Date of Birth</span>
                  <div className="relative">
                    <Calendar
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Preferred Language</span>
                  <div className="relative">
                    <Globe
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <select
                      value={form.preferredLanguage}
                      onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                      className={inputCls}
                    >
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[13px] font-bold text-slate-700">Budget Preference</span>
                  <div className="relative">
                    <Wallet
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={form.preferredBudget}
                      onChange={(e) => setForm({ ...form, preferredBudget: e.target.value })}
                      placeholder="e.g., ₹50L – ₹90L or ₹15k/mo"
                      className={inputCls}
                    />
                  </div>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-bold text-slate-700">
                  Full Address <span className="font-medium text-slate-400">(optional)</span>
                </span>
                <div className="relative">
                  <MapPin
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-3.5 text-slate-400"
                  />
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Street, area, landmark, pincode"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-[14.5px] text-slate-900 outline-none transition focus:border-sky-mid focus:ring-4 focus:ring-sky-mid/10"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-bold text-slate-700">
                  Short note / Bio <span className="font-medium text-slate-400">(optional)</span>
                </span>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="e.g., Looking for a 3 BHK East-facing home near schools. Available 9 AM – 7 PM."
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

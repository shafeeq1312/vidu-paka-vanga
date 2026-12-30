import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, getMediaUrl } from '../shared/api';
import { Loading, Notice } from '../shared/ui';
import {
  AMENITIES_LIST,
  CAPTURE_DEVICES,
  CAPTURE_MODES,
  CAPTURE_READINESS,
  FURNISHING_OPTIONS,
  IMAGE_FORMATS,
  LIGHTING_CONDITIONS,
  OUTPUT_FORMATS,
  PROPERTY_TYPES,
  ROOM_TYPES,
} from './constants';

const INITIAL_FORM = {
  title: '',
  description: '',
  listingType: 'rent',
  propertyType: 'apartment',
  price: '',
  bedrooms: '2',
  bathrooms: '2',
  builtUpArea: '',
  areaUnit: 'sqft',
  furnishing: 'semi-furnished',
  amenities: [],
  address: '',
  city: '',
  area: '',
  lat: '',
  lng: '',
};

const INITIAL_TOUR = {
  captureMode: 'both',
  captureReadiness: 'needs_capture',
  floorCount: 1,
  ceilingHeightFt: 10,
  compassHeadingDeg: '',
  captureDevice: '',
  lightingCondition: '',
  imageFormat: '',
  focalLengthMm: '',
  overlapPercent: 70,
  referenceScaleMeters: '',
  preferredOutputFormat: '',
  floorPlanUrl: '',
  captureNotes: '',
  rooms: [],
};

const EMPTY_ROOM = {
  name: '',
  roomType: 'living_room',
  floorLevel: 0,
  lengthFt: '',
  widthFt: '',
  heightFt: 10,
  entryAngleDeg: 0,
  connectedRooms: '',
  captureNotes: '',
};

export default function AddEditPropertyPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [tour, setTour] = useState(INITIAL_TOUR);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [floorPlanFile, setFloorPlanFile] = useState(null);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest(`/api/properties/${id}`);
        const p = data.property;
        if (!cancelled) {
          setForm({
            title: p.title || '',
            description: p.description || '',
            listingType: p.listingType || 'rent',
            propertyType: p.propertyType || 'apartment',
            price: p.price ?? '',
            bedrooms: p.bedrooms ?? 1,
            bathrooms: p.bathrooms ?? 1,
            builtUpArea: p.builtUpArea ?? '',
            areaUnit: p.areaUnit || 'sqft',
            furnishing: p.furnishing || 'unfurnished',
            amenities: p.amenities || [],
            address: p.address || '',
            city: p.city || '',
            area: p.area || '',
            lat: p.location?.lat ?? '',
            lng: p.location?.lng ?? '',
          });
          const vt = p.virtualTour || {};
          setTour({
            ...INITIAL_TOUR,
            ...vt,
            compassHeadingDeg: vt.compassHeadingDeg ?? '',
            focalLengthMm: vt.focalLengthMm ?? '',
            referenceScaleMeters: vt.referenceScaleMeters ?? '',
            rooms: (vt.rooms || []).map((r) => ({
              ...EMPTY_ROOM,
              ...r,
              connectedRooms: Array.isArray(r.connectedRooms) ? r.connectedRooms.join(', ') : '',
            })),
          });
          setExistingImages(p.images || []);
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
  }, [id, isEditing]);

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleFilePick = (e) => {
    const picked = Array.from(e.target.files || []);
    const remaining = Math.max(0, 8 - existingImages.length - newFiles.length);
    setNewFiles((prev) => [...prev, ...picked.slice(0, remaining)]);
    e.target.value = '';
  };

  const addRoom = () => setTour((prev) => ({ ...prev, rooms: [...prev.rooms, { ...EMPTY_ROOM }] }));
  const updateRoom = (idx, field, value) => {
    setTour((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r, i) => (i === idx ? { ...r, [field]: value } : r)),
    }));
  };
  const removeRoom = (idx) => {
    setTour((prev) => ({ ...prev, rooms: prev.rooms.filter((_, i) => i !== idx) }));
  };

  const submit = async (targetStatus) => {
    setError('');
    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.price ||
      !form.builtUpArea ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.area.trim()
    ) {
      setError('Complete all required fields marked with *.');
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        fd.append(k, k === 'amenities' ? JSON.stringify(v) : v);
      });
      fd.append('virtualTour', JSON.stringify(tour));
      if (targetStatus) fd.append('status', targetStatus);
      if (isEditing) fd.append('existingImages', JSON.stringify(existingImages));
      newFiles.forEach((f) => fd.append('images', f));
      if (floorPlanFile) fd.append('floorPlan', floorPlanFile);

      const data = await apiRequest(isEditing ? `/api/properties/${id}` : '/api/properties', {
        method: isEditing ? 'PUT' : 'POST',
        body: fd,
        isFormData: true,
      });

      navigate(`/properties/${data.property._id}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading label="Loading listing" />;

  const inputCls = 'w-full bg-paper px-3.5 py-2.5 text-[15px] text-espresso outline-none focus:ring-2 focus:ring-olive';

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 py-10 md:px-8">
      <div>
        <Link to="/my-listings" className="inline-flex items-center gap-1.5 text-[15px] text-tobacco hover:text-espresso">
          <ArrowLeft size={15} /> Back to My Listings
        </Link>
        <h1 className="mt-3 text-[clamp(2rem,3.4vw,2.8rem)] font-semibold tracking-tight text-espresso">
          {isEditing ? 'Edit property' : 'Post a property'}
        </h1>
        <p className="mt-1 text-[17px] text-walnut">
          Add the listing details plus optional spatial properties so a 3D or 360-degree converter can read this house directly.
        </p>
      </div>

      <Notice message={error} />

      <form
        className="space-y-8"
        onSubmit={(e) => {
          e.preventDefault();
          submit('pending');
        }}
      >
        {/* Property Basics */}
        <section className="space-y-5 bg-paper-soft p-6 md:p-8">
          <h2 className="text-2xl font-semibold text-espresso">Property details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-[14px] font-medium text-espresso">Title *</span>
              <input className={inputCls} placeholder="Sunlit 2 BHK Apartment near Metro" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Listing type *</span>
              <select className={inputCls} value={form.listingType} onChange={(e) => setForm({ ...form, listingType: e.target.value })}>
                <option value="rent">For Rent</option>
                <option value="sale">For Sale</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Property type *</span>
              <select className={inputCls} value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}>
                {PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">{form.listingType === 'rent' ? 'Monthly rent (₹) *' : 'Sale price (₹) *'}</span>
              <input type="number" min="0" className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Furnishing</span>
              <select className={inputCls} value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value })}>
                {FURNISHING_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Bedrooms *</span>
              <input type="number" min="0" className={inputCls} value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Bathrooms *</span>
              <input type="number" min="0" className={inputCls} value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Built-up area *</span>
              <input type="number" min="1" className={inputCls} value={form.builtUpArea} onChange={(e) => setForm({ ...form, builtUpArea: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Unit</span>
              <select className={inputCls} value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value })}>
                <option value="sqft">sq ft</option>
                <option value="sqm">sq m</option>
              </select>
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-[14px] font-medium text-espresso">Description *</span>
              <textarea rows={4} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </label>
          </div>
        </section>

        {/* Location */}
        <section className="space-y-5 bg-paper-soft p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold text-espresso">Location</h2>
            <button
              type="button"
              onClick={() => {
                if (!navigator.geolocation) {
                  setError('Geolocation is not supported in this browser.');
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    setForm((prev) => ({
                      ...prev,
                      lat: pos.coords.latitude.toFixed(6),
                      lng: pos.coords.longitude.toFixed(6),
                    }));
                  },
                  () => setError('Could not fetch GPS coordinates. Enter latitude/longitude manually.')
                );
              }}
              className="bg-paper-deep px-3.5 py-2 text-[13px] font-semibold text-espresso hover:bg-sand-light cursor-pointer"
            >
              Use my current GPS location
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-[14px] font-medium text-espresso">Street address *</span>
              <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">City *</span>
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Locality / Area *</span>
              <input className={inputCls} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Latitude (optional)</span>
              <input type="number" step="any" placeholder="12.9784" className={inputCls} value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} />
            </label>
            <label className="block space-y-1">
              <span className="text-[14px] font-medium text-espresso">Longitude (optional)</span>
              <input type="number" step="any" placeholder="77.6408" className={inputCls} value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} />
            </label>
          </div>
        </section>

        {/* Amenities & Photos */}
        <section className="space-y-6 bg-paper-soft p-6 md:p-8">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold text-espresso">Amenities</h2>
            <div className="flex flex-wrap gap-2">
              {AMENITIES_LIST.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`rounded-full px-3 py-1.5 text-[14px] font-medium transition cursor-pointer ${
                    form.amenities.includes(amenity) ? 'bg-ochre text-white' : 'bg-paper text-espresso hover:bg-paper-deep'
                  }`}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-semibold text-espresso">Photos</h2>
            <p className="text-[14px] text-tobacco">Up to 8 images (JPEG, PNG, WebP, max 5 MB each).</p>
            <label className="inline-flex cursor-pointer items-center gap-2 bg-paper-deep px-4 py-2.5 text-[14px] font-medium text-espresso hover:bg-sand-light">
              <Upload size={15} /> Choose photos
              <input type="file" accept="image/*" multiple hidden onChange={handleFilePick} />
            </label>

            {(existingImages.length > 0 || newFiles.length > 0) && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {existingImages.map((img) => (
                  <div key={img} className="relative aspect-[4/3] overflow-hidden bg-paper-deep">
                    <img src={getMediaUrl(img)} alt="Property" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setExistingImages((prev) => prev.filter((i) => i !== img))}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center bg-espresso/80 text-paper cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
                {newFiles.map((file, idx) => (
                  <div key={`${file.name}-${idx}`} className="relative aspect-[4/3] overflow-hidden bg-paper-deep">
                    <img src={URL.createObjectURL(file)} alt={file.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center bg-espresso/80 text-paper cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3D & 360° Capture Specification Inputs (No conversion performed here) */}
        <section className="space-y-6 rounded-2xl bg-indigo-950/90 p-6 text-white ring-1 ring-white/15 md:p-8">
          <div>
            <h2 className="text-2xl font-semibold text-white">3D &amp; 360° Capture Inputs</h2>
            <p className="mt-1 text-[15px] text-slate-200">
              Record the physical and camera properties needed to convert this house into a 3D model or 360-degree panorama later. No conversion runs inside this form.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Target tour mode</span>
              <select
                className={inputCls}
                value={tour.captureMode}
                onChange={(e) => setTour({ ...tour, captureMode: e.target.value })}
              >
                {CAPTURE_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Capture readiness</span>
              <select
                className={inputCls}
                value={tour.captureReadiness}
                onChange={(e) => setTour({ ...tour, captureReadiness: e.target.value })}
              >
                {CAPTURE_READINESS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Preferred output format</span>
              <select
                className={inputCls}
                value={tour.preferredOutputFormat}
                onChange={(e) => setTour({ ...tour, preferredOutputFormat: e.target.value })}
              >
                {OUTPUT_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Floor count</span>
              <input type="number" min="1" max="50" className={inputCls} value={tour.floorCount} onChange={(e) => setTour({ ...tour, floorCount: e.target.value })} />
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Ceiling height (ft)</span>
              <input type="number" step="0.5" min="6" max="40" className={inputCls} value={tour.ceilingHeightFt} onChange={(e) => setTour({ ...tour, ceilingHeightFt: e.target.value })} />
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Compass north heading (0–359°)</span>
              <input type="number" min="0" max="359" placeholder="e.g. 90" className={inputCls} value={tour.compassHeadingDeg} onChange={(e) => setTour({ ...tour, compassHeadingDeg: e.target.value })} />
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Capture device</span>
              <select className={inputCls} value={tour.captureDevice} onChange={(e) => setTour({ ...tour, captureDevice: e.target.value })}>
                {CAPTURE_DEVICES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Lighting condition</span>
              <select className={inputCls} value={tour.lightingCondition} onChange={(e) => setTour({ ...tour, lightingCondition: e.target.value })}>
                {LIGHTING_CONDITIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Source image format</span>
              <select className={inputCls} value={tour.imageFormat} onChange={(e) => setTour({ ...tour, imageFormat: e.target.value })}>
                {IMAGE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Focal length (mm)</span>
              <input type="number" min="1" max="200" placeholder="e.g. 14 or 24" className={inputCls} value={tour.focalLengthMm} onChange={(e) => setTour({ ...tour, focalLengthMm: e.target.value })} />
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Photo overlap (%)</span>
              <input type="number" min="0" max="95" placeholder="70" className={inputCls} value={tour.overlapPercent} onChange={(e) => setTour({ ...tour, overlapPercent: e.target.value })} />
            </label>

            <label className="block space-y-1">
              <span className="text-[14px] text-slate-200">Reference wall/door length (m)</span>
              <input type="number" step="0.1" min="0.1" placeholder="e.g. 2.1" className={inputCls} value={tour.referenceScaleMeters} onChange={(e) => setTour({ ...tour, referenceScaleMeters: e.target.value })} />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-[14px] text-slate-200">2D floor plan image (optional — helps anchor room nodes)</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-ochre px-4 py-2 text-[14px] font-semibold text-white">
                <Upload size={14} /> {floorPlanFile ? 'Change floor plan' : 'Upload floor plan'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => setFloorPlanFile(e.target.files?.[0] || null)}
                />
              </label>
              <span className="text-[14px] text-slate-300">
                {floorPlanFile ? floorPlanFile.name : tour.floorPlanUrl ? 'Existing floor plan attached' : 'No file selected'}
              </span>
            </div>
          </div>

          {/* Room-by-room spatial map */}
          <div className="space-y-4 rounded-xl bg-paper-deep p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-white">Room-by-room geometry</h3>
                <p className="text-[13px] text-slate-300">
                  Describe each room&apos;s size and which rooms connect through doorways.
                </p>
              </div>
              <button
                type="button"
                onClick={addRoom}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ochre px-3.5 py-2 text-[14px] font-semibold text-white cursor-pointer"
              >
                <Plus size={14} /> Add room
              </button>
            </div>

            {tour.rooms.length === 0 ? (
              <p className="text-[14px] text-slate-300">No rooms added yet. Click “Add room” to define measurements.</p>
            ) : (
              <div className="space-y-4">
                {tour.rooms.map((room, idx) => (
                  <div key={idx} className="space-y-3 rounded-xl bg-indigo-950 p-4 ring-1 ring-white/10">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-semibold text-ochre">Room {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeRoom(idx)}
                        className="inline-flex items-center gap-1 text-[13px] text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <input
                        className={inputCls}
                        placeholder="Room name (e.g. Living Room)"
                        value={room.name}
                        onChange={(e) => updateRoom(idx, 'name', e.target.value)}
                      />
                      <select
                        className={inputCls}
                        value={room.roomType}
                        onChange={(e) => updateRoom(idx, 'roomType', e.target.value)}
                      >
                        {ROOM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      <input
                        type="number"
                        className={inputCls}
                        placeholder="Floor level (0 = ground)"
                        value={room.floorLevel}
                        onChange={(e) => updateRoom(idx, 'floorLevel', e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        className={inputCls}
                        placeholder="Length (ft)"
                        value={room.lengthFt}
                        onChange={(e) => updateRoom(idx, 'lengthFt', e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        className={inputCls}
                        placeholder="Width (ft)"
                        value={room.widthFt}
                        onChange={(e) => updateRoom(idx, 'widthFt', e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        className={inputCls}
                        placeholder="Height (ft)"
                        value={room.heightFt}
                        onChange={(e) => updateRoom(idx, 'heightFt', e.target.value)}
                      />
                      <input
                        type="number"
                        min="0"
                        max="359"
                        className={inputCls}
                        placeholder="Entry camera angle (0–359°)"
                        value={room.entryAngleDeg}
                        onChange={(e) => updateRoom(idx, 'entryAngleDeg', e.target.value)}
                      />
                      <input
                        className={`${inputCls} sm:col-span-2`}
                        placeholder="Connected rooms (comma separated, e.g. Kitchen, Balcony)"
                        value={room.connectedRooms}
                        onChange={(e) => updateRoom(idx, 'connectedRooms', e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="block space-y-1">
            <span className="text-[14px] text-slate-200">Special capture notes (mirrors, stairs, glass doors, lighting tips)</span>
            <textarea
              rows={3}
              className={inputCls}
              value={tour.captureNotes}
              onChange={(e) => setTour({ ...tour, captureNotes: e.target.value })}
              placeholder="Example: Shoot east balcony in morning light; cover full-length mirror in master bedroom."
            />
          </label>
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submit('draft')}
            className="bg-paper-deep px-5 py-3 text-[15px] font-medium text-espresso hover:bg-sand-light disabled:opacity-60 cursor-pointer"
          >
            Save as draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="bg-olive px-7 py-3 text-[15px] font-semibold text-paper hover:bg-olive-dark disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save & submit' : 'Submit for review'}
          </button>
        </div>
      </form>
    </div>
  );
}

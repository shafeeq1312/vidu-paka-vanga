import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { getMediaUrl } from '../shared/api';
import { StatusLabel } from '../shared/ui';

export default function TourSpecPanel({ property }) {
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const vt = property.virtualTour || {};
  const rooms = vt.rooms || [];

  const specPayload = {
    propertyId: property._id,
    title: property.title,
    builtUpArea: property.builtUpArea,
    areaUnit: property.areaUnit,
    location: property.location,
    sourcePhotos: property.images,
    virtualTour: vt,
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(specPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const hasData =
    (vt.captureMode && vt.captureMode !== 'none') ||
    rooms.length > 0 ||
    Boolean(vt.floorPlanUrl);

  return (
    <section className="space-y-6 rounded-2xl bg-indigo-950/90 p-7 text-white ring-1 ring-white/15 md:p-9">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[28px] font-semibold leading-tight text-white">
              3D &amp; 360° Capture Specification
            </h2>
            <StatusLabel status={vt.captureReadiness || 'not_started'} />
          </div>
          <p className="max-w-xl text-[16px] text-slate-200">
            Structured spatial measurements and capture settings prepared for conversion into a 3D walkthrough or 360-degree panorama tour.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="rounded-xl bg-paper-deep px-4 py-2 text-[14px] font-medium text-white transition hover:bg-indigo-800 cursor-pointer"
          >
            {showJson ? 'Hide JSON' : 'View API JSON'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ochre px-4 py-2 text-[14px] font-semibold text-white transition hover:brightness-110 cursor-pointer"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy JSON'}
          </button>
        </div>
      </div>

      {!hasData ? (
        <p className="rounded-xl bg-paper-deep p-5 text-[15px] text-slate-200">
          No 3D or 360-degree capture properties have been recorded for this house yet. Owners can add room dimensions, compass heading, lighting, overlap %, and a floor plan in Edit Listing.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[
              { label: 'Target mode', value: (vt.captureMode || 'none').replace(/_/g, ' ') },
              { label: 'Floors', value: vt.floorCount ?? 1 },
              { label: 'Ceiling height', value: vt.ceilingHeightFt ? `${vt.ceilingHeightFt} ft` : '—' },
              { label: 'Compass north', value: vt.compassHeadingDeg !== null && vt.compassHeadingDeg !== undefined ? `${vt.compassHeadingDeg}°` : '—' },
              { label: 'Capture device', value: (vt.captureDevice || '—').replace(/_/g, ' ') },
              { label: 'Lighting', value: (vt.lightingCondition || '—').replace(/_/g, ' ') },
              { label: 'Source format', value: (vt.imageFormat || '—').replace(/_/g, ' ') },
              { label: 'Target output', value: (vt.preferredOutputFormat || '—').replace(/_/g, ' ').toUpperCase() },
              { label: 'Focal length', value: vt.focalLengthMm ? `${vt.focalLengthMm} mm` : '—' },
              { label: 'Photo overlap', value: vt.overlapPercent ? `${vt.overlapPercent}%` : '—' },
              { label: 'Scale reference', value: vt.referenceScaleMeters ? `${vt.referenceScaleMeters} m` : '—' },
              { label: 'Rooms mapped', value: rooms.length },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-paper-deep px-4 py-3.5">
                <div className="text-[13px] text-slate-300">{item.label}</div>
                <div className="mt-1 text-[16px] font-semibold capitalize text-white tabular-nums">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {vt.floorPlanUrl && (
            <div className="space-y-2 rounded-xl bg-paper-deep p-5">
              <div className="text-[14px] font-medium text-slate-200">Uploaded 2D Floor Plan</div>
              <img
                src={getMediaUrl(vt.floorPlanUrl)}
                alt="Property floor plan"
                className="max-h-80 w-full rounded-lg bg-paper object-contain"
              />
            </div>
          )}

          {rooms.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xl font-semibold text-white">Room-by-room geometry</h3>
              <div className="overflow-x-auto rounded-xl bg-paper-deep">
                <table className="w-full text-left text-[15px]">
                  <thead className="bg-[#070b1e] text-[13px] font-medium text-slate-300">
                    <tr>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Floor</th>
                      <th className="px-4 py-3">L × W × H (ft)</th>
                      <th className="px-4 py-3">Entry angle</th>
                      <th className="px-4 py-3">Connects to</th>
                      <th className="px-4 py-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {rooms.map((room, i) => (
                      <tr key={`${room.name}-${i}`}>
                        <td className="px-4 py-3 font-semibold text-white">
                          {room.name}
                          <div className="text-[13px] font-normal capitalize text-slate-300">
                            {String(room.roomType || '').replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">Level {room.floorLevel ?? 0}</td>
                        <td className="px-4 py-3 tabular-nums">
                          {room.lengthFt || '—'} × {room.widthFt || '—'} × {room.heightFt || '—'}
                        </td>
                        <td className="px-4 py-3 tabular-nums">{room.entryAngleDeg ?? 0}°</td>
                        <td className="px-4 py-3 text-slate-200">
                          {room.connectedRooms?.length ? room.connectedRooms.join(', ') : '—'}
                        </td>
                        <td className="px-4 py-3 text-[14px] text-slate-300">
                          {room.captureNotes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {vt.captureNotes && (
            <div className="rounded-xl bg-paper-deep px-5 py-4 text-[15px] text-slate-100">
              <strong className="font-semibold text-ochre">Capture notes: </strong>
              {vt.captureNotes}
            </div>
          )}
        </>
      )}

      {showJson && (
        <pre className="max-h-80 overflow-auto rounded-xl bg-[#070b1e] p-5 text-[13px] text-slate-200">
          {JSON.stringify(specPayload, null, 2)}
        </pre>
      )}
    </section>
  );
}

import { Link } from 'react-router-dom';
import { Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react';
import { getMediaUrl } from '../shared/api';
import { StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';

export default function PropertyCard({ property, onToggleFavourite, showStatus = false }) {
  const cover = property.images?.[0] ? getMediaUrl(property.images[0]) : PLACEHOLDER_SVG;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/88 shadow-[0_12px_30px_rgba(15,41,66,0.07)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(15,41,66,0.13)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <Link to={`/properties/${property._id}`}>
          <img
            src={cover}
            alt={property.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER_SVG;
            }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-3 py-1 text-[12px] font-bold text-white shadow-sm ${
              property.listingType === 'rent' ? 'bg-slate-900/80' : 'bg-ember/90'
            }`}
          >
            {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
          </span>
          {showStatus && <StatusLabel status={property.status} />}
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
            360° · 3D · Map
          </span>
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={() => onToggleFavourite(property._id)}
            aria-label={property.isFavourite ? 'Remove from saved' : 'Save home'}
            title={property.isFavourite ? 'Remove from saved' : 'Save home'}
            className={`absolute right-3.5 top-3.5 grid h-9 w-9 cursor-pointer place-items-center transition ${
              property.isFavourite ? 'glass-btn-accent !bg-ember/90' : 'glass-btn'
            }`}
          >
            <Heart size={15} fill={property.isFavourite ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[22px] font-extrabold tabular-nums text-slate-900">
            {formatPrice(property.price, property.listingType)}
          </span>
          <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-[12px] font-semibold capitalize text-sky-mid">
            {property.propertyType}
          </span>
        </div>

        <Link
          to={`/properties/${property._id}`}
          className="line-clamp-2 text-[17px] font-bold leading-snug text-slate-900 transition group-hover:text-sky-mid"
        >
          {property.title}
        </Link>

        <div className="flex items-center gap-1.5 text-[14px] text-slate-600">
          <MapPin size={14} className="shrink-0 text-ember" />
          <span className="truncate">{property.area}, {property.city}</span>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3.5 text-[13px] font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <BedDouble size={14} className="text-sky-mid" /> {property.bedrooms} Bed
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <Bath size={14} className="text-sky-mid" /> {property.bathrooms} Bath
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <Maximize2 size={13} className="text-sky-mid" /> {property.builtUpArea} {property.areaUnit || 'sqft'}
          </span>
        </div>
      </div>
    </article>
  );
}

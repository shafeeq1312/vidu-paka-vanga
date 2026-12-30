import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import { getMediaUrl } from '../shared/api';
import { StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';

export default function PropertyCard({ property, onToggleFavourite, showStatus = false }) {
  const cover = property.images?.[0] ? getMediaUrl(property.images[0]) : PLACEHOLDER_SVG;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-paper-soft ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-white/25">
      <div className="relative aspect-[16/10] overflow-hidden bg-paper-deep">
        <Link to={`/properties/${property._id}`}>
          <img
            src={cover}
            alt={property.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER_SVG;
            }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusLabel
            status={property.listingType}
            label={property.listingType === 'rent' ? 'Rent' : 'Sale'}
          />
          {showStatus && <StatusLabel status={property.status} />}
          <span className="inline-flex items-center rounded-full bg-indigo-950/85 px-2.5 py-1 text-[11px] font-semibold leading-none text-sky-200 ring-1 ring-white/20 backdrop-blur-sm">
            3D View
          </span>
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={() => onToggleFavourite(property._id)}
            aria-label={property.isFavourite ? 'Remove from saved' : 'Save home'}
            title={property.isFavourite ? 'Remove from saved' : 'Save home'}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full transition cursor-pointer ${
              property.isFavourite
                ? 'bg-rust text-white shadow-md'
                : 'bg-indigo-950/75 text-white ring-1 ring-white/25 hover:bg-olive'
            }`}
          >
            <Heart size={15} fill={property.isFavourite ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="text-[21px] font-bold tabular-nums text-white [font-family:var(--font-display)]">
          {formatPrice(property.price, property.listingType)}
        </div>

        <Link
          to={`/properties/${property._id}`}
          className="line-clamp-1 text-[17px] font-semibold leading-snug text-white transition hover:text-olive"
        >
          {property.title}
        </Link>

        <div className="flex items-center gap-1.5 text-[14px] text-slate-300">
          <MapPin size={14} className="shrink-0 text-olive" />
          <span className="truncate">{property.area}, {property.city}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-[13px] font-medium text-slate-300 tabular-nums">
          <span>{property.bedrooms} Bed</span>
          <span className="text-slate-600">•</span>
          <span>{property.bathrooms} Bath</span>
          <span className="text-slate-600">•</span>
          <span>{property.builtUpArea} {property.areaUnit || 'sqft'}</span>
        </div>
      </div>
    </article>
  );
}

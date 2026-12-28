import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import { getMediaUrl } from '../shared/api';
import { StatusLabel } from '../shared/ui';
import { formatPrice, PLACEHOLDER_SVG } from './constants';

export default function PropertyCard({ property, onToggleFavourite, showStatus = false }) {
  const cover = property.images?.[0] ? getMediaUrl(property.images[0]) : PLACEHOLDER_SVG;
  const tourMode = property.virtualTour?.captureMode;
  const hasTourSpec = tourMode && tourMode !== 'none';

  return (
    <article className="group flex flex-col bg-paper-soft transition hover:bg-paper-deep">
      <div className="relative aspect-[4/3] overflow-hidden bg-paper-deep">
        <Link to={`/properties/${property._id}`}>
          <img
            src={cover}
            alt={property.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER_SVG;
            }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusLabel
            status={property.listingType}
            label={property.listingType === 'rent' ? 'Rent' : 'Sale'}
          />
          {showStatus && <StatusLabel status={property.status} />}
          {hasTourSpec && (
            <span className="inline-flex items-center bg-ochre px-2.5 py-1 text-[12px] font-semibold leading-none text-espresso">
              {tourMode === 'both' ? '3D & 360° ready' : tourMode === 'model_3d' ? '3D ready' : '360° ready'}
            </span>
          )}
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={() => onToggleFavourite(property._id)}
            aria-label={property.isFavourite ? 'Remove from saved' : 'Save home'}
            title={property.isFavourite ? 'Remove from saved' : 'Save home'}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center transition cursor-pointer ${
              property.isFavourite ? 'bg-rust text-paper' : 'bg-paper text-espresso hover:bg-ochre'
            }`}
          >
            <Heart size={15} fill={property.isFavourite ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[21px] font-semibold tabular-nums text-espresso">
            {formatPrice(property.price, property.listingType)}
          </div>
          <span className="text-[13px] capitalize text-sand">{property.propertyType}</span>
        </div>

        <Link
          to={`/properties/${property._id}`}
          className="line-clamp-2 text-[17px] font-semibold leading-snug text-espresso hover:text-olive"
        >
          {property.title}
        </Link>

        <div className="flex items-center gap-1.5 text-[14px] text-tobacco">
          <MapPin size={14} className="shrink-0" />
          <span className="truncate">{property.area}, {property.city}</span>
        </div>

        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-[14px] text-walnut tabular-nums">
          <span>{property.bedrooms} bed</span>
          <span>{property.bathrooms} bath</span>
          <span>{property.builtUpArea} {property.areaUnit || 'sqft'}</span>
        </div>
      </div>
    </article>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../shared/api';
import { Loading, Notice } from '../shared/ui';
import PropertyCard from './PropertyCard';

export default function SavedPropertiesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await apiRequest('/api/users/me/favourites');
        if (!cancelled) {
          setItems((data.items || []).map((p) => ({ ...p, isFavourite: true })));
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
  }, []);

  const handleUnsave = async (propertyId) => {
    try {
      await apiRequest(`/api/properties/${propertyId}/favourite`, { method: 'POST' });
      setItems((prev) => prev.filter((p) => p._id !== propertyId));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 py-10 md:px-8">
      <div>
        <h1 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold tracking-tight text-espresso">
          Saved homes
        </h1>
        <p className="mt-1 text-[17px] text-walnut">Properties you bookmarked to review later.</p>
      </div>

      <Notice message={error} />

      {loading ? (
        <Loading label="Loading saved homes" />
      ) : items.length === 0 ? (
        <div className="bg-paper-soft p-14 text-center">
          <h3 className="text-2xl font-semibold text-espresso">No saved homes yet</h3>
          <p className="mt-2 text-[16px] text-walnut">
            Tap the heart icon on any listing to keep it in your shortlist.
          </p>
          <Link to="/properties" className="mt-6 inline-flex bg-olive px-5 py-2.5 text-[15px] font-medium text-paper">
            Browse homes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((property) => (
            <PropertyCard
              key={property._id}
              property={property}
              onToggleFavourite={handleUnsave}
            />
          ))}
        </div>
      )}
    </div>
  );
}

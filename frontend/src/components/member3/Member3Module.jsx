import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, Compass, Loader2, LocateFixed, Map as MapIcon, MapPin, Search, TrendingUp } from 'lucide-react';
import './member3.css';
import { member3Api } from './member3Api.js';
import DistanceFilter from './DistanceFilter.jsx';
import MarketCostAnalyzer from './MarketCostAnalyzer.jsx';
import PropertyMap from './PropertyMap.jsx';
import PropertyLocationDetails from './PropertyLocationDetails.jsx';

const QUICK_DISTRICTS = [
  'Dindigul',
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Nilgiris',
  'Kanyakumari',
];

export default function Member3Module({
  onNotify,
  onEnquireProperty,
  onDesignProperty,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);

  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [listingType, setListingType] = useState('all');
  const [bhk, setBhk] = useState('');
  const [areaRange, setAreaRange] = useState('');
  const [budget, setBudget] = useState('');
  const [districts, setDistricts] = useState([]);
  const [filterCategory, setFilterCategory] = useState('railway_station');
  const [maxDistanceKm, setMaxDistanceKm] = useState(10);
  const [properties, setProperties] = useState([]);
  const [loadingProps, setLoadingProps] = useState(false);
  const [showOverviewMap, setShowOverviewMap] = useState(false);
  const [activeSection, setActiveSection] = useState('listings');

  // When null => Listing & Search page; when set => PropertyLocationDetails page
  const [selectedProperty, setSelectedProperty] = useState(null);

  const [nearbyCategory, setNearbyCategory] = useState('bus_stop');
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState(5);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbySource, setNearbySource] = useState('openstreetmap');
  const [loadingNearby, setLoadingNearby] = useState(false);

  const [uploadingPano, setUploadingPano] = useState(false);
  const [uploading3d, setUploading3d] = useState(false);
  const [locatingMe, setLocatingMe] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const searchBoxRef = useRef(null);
  const resultsRef = useRef(null);
  const skipNextDistrictLoadRef = useRef(false);

  const scrollToResults = () => {
    window.setTimeout(() => {
      const el = resultsRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }, 150);
  };

  const notify = (msg, type = 'info') => {
    setStatusMsg(msg);
    if (onNotify) onNotify(msg, type);
  };

  useEffect(() => {
    function handleOutside(e) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await member3Api.searchLocations(q, listingType);
        setSuggestions(res.places || []);
        setShowSuggestions(true);
      } catch {
        // ignore autocomplete errors
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchQuery, listingType]);

  const loadDistrictProperties = useCallback(async () => {
    if (!selectedDistrict) {
      setProperties([]);
      try {
        const res = await member3Api.getDistricts();
        if (res.data) setDistricts(res.data.map((d) => d.name));
      } catch {
        // ignore
      }
      return;
    }
    setLoadingProps(true);
    try {
      const res = await member3Api.getPropertiesWithDistance({
        district: selectedDistrict,
        area: selectedArea,
        listingType,
        bhk,
        areaRange,
        budget,
        category: filterCategory,
        maxDistanceKm,
      });
      if (res.districts) setDistricts(res.districts);
      setProperties(res.data || []);
    } catch (err) {
      notify(err.message || 'Unable to load Tamil Nadu properties.', 'error');
    } finally {
      setLoadingProps(false);
    }
  }, [selectedDistrict, selectedArea, listingType, bhk, areaRange, budget, filterCategory, maxDistanceKm]);

  useEffect(() => {
    if (skipNextDistrictLoadRef.current) {
      skipNextDistrictLoadRef.current = false;
      return;
    }
    loadDistrictProperties();
  }, [loadDistrictProperties]);

  const applyDetectedLocation = async (detectedDistrict, detectedLocality, sourceLabel, auto) => {
    setSearchQuery(
      detectedLocality && detectedLocality.toLowerCase() !== detectedDistrict.toLowerCase()
        ? `${detectedLocality}, ${detectedDistrict}`
        : detectedDistrict
    );
    setListingType('all');
    setSelectedDistrict(detectedDistrict);

    if (detectedLocality) {
      const check = await member3Api.getPropertiesWithDistance({
        district: detectedDistrict,
        area: detectedLocality,
        listingType: 'all',
      });
      setSelectedArea((check.data || []).length > 0 ? detectedLocality : '');
    } else {
      setSelectedArea('');
    }

    setActiveSection('listings');
    if (!auto) {
      notify(
        `Showing Rent & Sale homes near ${detectedLocality ? `${detectedLocality}, ` : ''}${detectedDistrict} (${sourceLabel}).`,
        'success'
      );
      scrollToResults();
    }
  };

  const detectCurrentLocation = useCallback(
    async ({ auto = false } = {}) => {
      const fallbackToIp = async (reason) => {
        try {
          const ipRes = await member3Api.ipLocate();
          await applyDetectedLocation(
            ipRes.district || 'Chennai',
            ipRes.locality || '',
            reason === 'denied'
              ? 'approximate network location — allow Location in browser bar for exact GPS'
              : 'network location',
            auto
          );
        } catch {
          if (!auto) {
            notify('Location permission is blocked in your browser. Please search any Tamil Nadu place above.', 'info');
          }
        } finally {
          setLocatingMe(false);
        }
      };

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (!auto) {
          setLocatingMe(true);
          await fallbackToIp('unsupported');
        }
        return;
      }

      if (!auto) setLocatingMe(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const [res, nearRes] = await Promise.all([
              member3Api.reverseGeocode(latitude, longitude),
              member3Api.searchNearbyPropertiesByCoords(latitude, longitude, 35, 'all').catch(() => null),
            ]);
            const detectedDistrict = res?.district || nearRes?.data?.[0]?.district || 'Dindigul';
            const detectedLocality = res?.locality || '';

            setSearchQuery(
              detectedLocality && detectedLocality.toLowerCase() !== detectedDistrict.toLowerCase()
                ? `${detectedLocality}, ${detectedDistrict}`
                : detectedDistrict
            );
            setListingType('all');
            if (nearRes?.data?.length > 0) {
              skipNextDistrictLoadRef.current = true;
              setProperties(nearRes.data);
            }
            setSelectedDistrict(detectedDistrict);
            setSelectedArea('');
            setActiveSection('listings');
            if (!auto) {
              notify(
                `Showing nearest Rent & Sale homes to your laptop's live location (${detectedLocality ? `${detectedLocality}, ` : ''}${detectedDistrict}).`,
                'success'
              );
              scrollToResults();
            }
          } catch {
            await fallbackToIp('error');
          } finally {
            setLocatingMe(false);
          }
        },
        async (err) => {
          if (auto) {
            setLocatingMe(false);
            return;
          }
          await fallbackToIp(err?.code === 1 ? 'denied' : 'unavailable');
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
      );
    },
    []
  );

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (status.state === 'granted') {
            detectCurrentLocation({ auto: true });
          }
        })
        .catch(() => {});
    }
  }, [detectCurrentLocation]);

  const loadNearby = useCallback(async (place, cat, radKm) => {
    if (!place) return;
    setLoadingNearby(true);
    try {
      const res = await member3Api.getNearbyByCoords(
        place.latitude,
        place.longitude,
        cat,
        radKm,
        place.district || place.location || place.name
      );
      setNearbyPlaces(res.places || []);
      setNearbySource(res.source || 'openstreetmap');
    } catch (err) {
      notify(err.message || 'Unable to load nearby places.', 'error');
    } finally {
      setLoadingNearby(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProperty) {
      loadNearby(selectedProperty, nearbyCategory, nearbyRadiusKm);
    }
  }, [selectedProperty, nearbyCategory, nearbyRadiusKm, loadNearby]);

  const openPropertyDetails = (prop) => {
    setSelectedProperty(prop);
    setStatusMsg('');
  };

  const backToListings = () => {
    setSelectedProperty(null);
    setNearbyPlaces([]);
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
    });
  };

  const runSearchQuery = async (queryText) => {
    const q = String(queryText || '').trim();
    if (q.length < 2) {
      notify(
        'Please type a district, city, or area in Tamil Nadu (e.g., Dindigul, Palani, Anna Nagar).',
        'error'
      );
      return;
    }
    setSearching(true);
    setStatusMsg('');
    setShowSuggestions(false);
    try {
      const res = await member3Api.searchLocations(q, listingType);
      const foundProps = res.properties || [];
      setProperties(foundProps);
      if (foundProps.length > 0) {
        if (foundProps[0].district) {
          setSelectedDistrict(foundProps[0].district);
        }
        scrollToResults();
      } else {
        notify(
          `No matching properties found for "${q}". Try another Tamil Nadu area or district.`,
          'info'
        );
      }
    } catch (err) {
      notify(err.message || 'Search failed.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = async (item) => {
    setSearchQuery(item.name);
    setShowSuggestions(false);
    if (item.district) {
      setSelectedDistrict(item.district);
      setSelectedArea(item.area || (item.id?.startsWith('area-') ? item.name : ''));
      setActiveSection('listings');
      scrollToResults();
    } else {
      setSelectedArea('');
      await runSearchQuery(item.name);
    }
  };

  const handleUploadPanorama = async (file, roomName) => {
    if (!selectedProperty?.id) return;
    setUploadingPano(true);
    try {
      const fd = new FormData();
      fd.append('panorama', file);
      fd.append('roomName', roomName);
      const res = await member3Api.uploadPanorama(selectedProperty.id, fd);
      setSelectedProperty(res.data);
      notify(res.message || '360° panorama uploaded.', 'success');
    } catch (err) {
      notify(err.message || 'Panorama upload failed.', 'error');
    } finally {
      setUploadingPano(false);
    }
  };

  const handleUpload3dModel = async (file, title) => {
    if (!selectedProperty?.id) return;
    setUploading3d(true);
    try {
      const fd = new FormData();
      fd.append('model', file);
      fd.append('title', title);
      const res = await member3Api.upload3dModel(selectedProperty.id, fd);
      setSelectedProperty(res.data);
      notify(res.message || '3D model uploaded.', 'success');
    } catch (err) {
      notify(err.message || '3D model upload failed.', 'error');
    } finally {
      setUploading3d(false);
    }
  };

  const handleDeleteMedia = async (mediaId) => {
    if (!selectedProperty?.id || !mediaId) return;
    try {
      const res = await member3Api.deleteMedia(selectedProperty.id, mediaId);
      setSelectedProperty(res.data);
      notify(res.message || 'Media deleted.', 'success');
    } catch (err) {
      notify(err.message || 'Could not delete media.', 'error');
    }
  };

  if (selectedProperty) {
    return (
      <PropertyLocationDetails
        property={selectedProperty}
        selectedDistrict={selectedDistrict}
        onBack={backToListings}
        nearbyCategory={nearbyCategory}
        onNearbyCategoryChange={setNearbyCategory}
        radiusKm={nearbyRadiusKm}
        onRadiusChange={setNearbyRadiusKm}
        nearbyPlaces={nearbyPlaces}
        nearbySource={nearbySource}
        loadingNearby={loadingNearby}
        onUploadPanorama={handleUploadPanorama}
        onUpload3dModel={handleUpload3dModel}
        onDeleteMedia={handleDeleteMedia}
        uploadingPano={uploadingPano}
        uploading3d={uploading3d}
        onEnquireProperty={onEnquireProperty}
        onDesignProperty={onDesignProperty}
        statusMsg={statusMsg}
      />
    );
  }

  return (
    <div className="m3-wrap fade-up">
      {/* Editorial Hero Banner + Integrated Glassmorphic Search Dock */}
      <section className="m3-hero" ref={searchBoxRef} style={{ zIndex: 30 }}>
        <img
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80"
          alt="Luxury Tamil Nadu Villa"
          className="m3-hero-bg"
        />
        <div className="m3-hero-overlay">
          <span className="hero-kicker">
            <Compass size={13} />
            Tamil Nadu · All 38 Districts
          </span>
          <h1>Discover Homes, Maps &amp; 360° Tours</h1>
          <p>
            Search any district or neighborhood across Tamil Nadu for Rent &amp; Sale properties with interactive maps, nearby facilities, 360° room tours, and 3D views.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearchQuery(searchQuery);
            }}
            className="m3-search-dock"
          >
            <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
              <input
                type="text"
                className="input"
                style={{ border: 'none', background: '#faf7f2' }}
                placeholder="Search Dindigul, Palani, Anna Nagar, RS Puram, Ooty..."
                value={searchQuery}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              {showSuggestions && suggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    left: 0,
                    right: 0,
                    zIndex: 60,
                    background: '#ffffff',
                    border: '1px solid var(--border-strong, #d4c8b6)',
                    borderRadius: 16,
                    boxShadow: '0 18px 40px rgba(28, 25, 23, 0.2)',
                    maxHeight: 310,
                    overflowY: 'auto',
                    overscrollBehavior: 'contain',
                  }}
                >
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      style={{
                        width: '100%',
                        padding: '11px 15px',
                        border: 'none',
                        borderBottom: '1px solid #f2ece2',
                        background: 'transparent',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      <MapPin size={15} style={{ color: '#9c7a54', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '0.89rem', fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#6b6257' }}>{item.displayName}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={searching}>
              {searching ? <Loader2 size={16} className="spin" /> : <Search size={16} />}
              Search
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => detectCurrentLocation({ auto: false })}
              disabled={locatingMe}
              title="Use my current GPS location to find nearby Rent & Sale homes"
            >
              {locatingMe ? <Loader2 size={16} className="spin" /> : <LocateFixed size={16} />}
              Near Me
            </button>

            <button
              type="button"
              className="btn btn-soft"
              onClick={() => setShowOverviewMap((p) => !p)}
            >
              <MapIcon size={16} />
              {showOverviewMap ? 'Hide Map' : 'Map View'}
            </button>
          </form>

          <div className="m3-district-strip">
            {QUICK_DISTRICTS.map((d) => (
              <button
                key={d}
                type="button"
                className={`m3-cat-pill ${selectedDistrict === d ? 'active' : ''}`}
                style={{
                  flexShrink: 0,
                  background: selectedDistrict === d ? '#9c7a54' : 'rgba(255,255,255,0.16)',
                  borderColor: selectedDistrict === d ? '#9c7a54' : 'rgba(255,255,255,0.28)',
                  color: '#fff',
                }}
                onClick={() => {
                  setSelectedDistrict(d);
                  setSelectedArea('');
                  setSearchQuery(d);
                  setShowSuggestions(false);
                  scrollToResults();
                }}
              >
                <MapPin size={12} />
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {showOverviewMap && properties.length > 0 && (
        <section className="m3-card">
          <div className="step-label" style={{ marginBottom: 6 }}>
            Multi-Property Map
          </div>
          <h2 className="step-title" style={{ marginBottom: 14 }}>
            Properties on Map ({selectedDistrict === 'All' ? 'Tamil Nadu' : selectedDistrict})
          </h2>
          <PropertyMap
            multipleProperties={properties}
            onSelectMarkerProperty={openPropertyDetails}
          />
        </section>
      )}

      {statusMsg && <div className="alert alert-info">{statusMsg}</div>}

      {/* Clean Section Switcher Bar */}
      <div className="m3-section-bar">
        <div className="m3-section-tabs" role="tablist" aria-label="Member 3 views">
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'listings'}
            className={`m3-section-tab ${activeSection === 'listings' ? 'active' : ''}`}
            onClick={() => setActiveSection('listings')}
          >
            <Building2 size={16} />
            Browse Homes ({properties.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'analyzer'}
            className={`m3-section-tab ${activeSection === 'analyzer' ? 'active' : ''}`}
            onClick={() => setActiveSection('analyzer')}
          >
            <TrendingUp size={16} />
            Locality Cost Analyzer (AI)
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.82rem', color: '#6b6257', fontWeight: 500 }}>
          <span>
            Location:{' '}
            <strong style={{ color: '#1c1917' }}>
              {!selectedDistrict
                ? 'Not selected yet'
                : selectedDistrict === 'All'
                ? 'All Tamil Nadu'
                : selectedDistrict}
            </strong>
          </span>
          {selectedArea && (
            <button
              type="button"
              className="m3-badge"
              style={{ cursor: 'pointer', border: '1px solid #d4c8b6' }}
              onClick={() => setSelectedArea('')}
              title="Clear area filter to show all properties in this district"
            >
              Area: {selectedArea} ×
            </button>
          )}
        </div>
      </div>

      {activeSection === 'analyzer' ? (
        <MarketCostAnalyzer district={selectedDistrict || 'Dindigul'} />
      ) : !selectedDistrict && properties.length === 0 ? (
        <section className="m3-card" style={{ textAlign: 'center', padding: '42px 24px' }} ref={resultsRef}>
          <div className="upload-icon-wrap" style={{ margin: '0 auto 14px' }}>
            <MapPin size={26} />
          </div>
          <h2 className="step-title" style={{ marginBottom: 8 }}>
            Choose a Location to Explore Homes
          </h2>
          <p className="step-desc" style={{ maxWidth: 540, margin: '0 auto 22px' }}>
            Search any Tamil Nadu city or locality above, click <strong>Near Me</strong> in the search bar, or pick a district below to view Rent &amp; Sale homes.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setSelectedDistrict('All')}
            >
              Browse All 38 Districts
            </button>
          </div>
          {districts.length > 0 && (
            <div style={{ maxWidth: 320, margin: '0 auto' }}>
              <select
                className="select"
                value={selectedDistrict}
                onChange={(e) => {
                  setSelectedDistrict(e.target.value);
                  setSelectedArea('');
                }}
              >
                <option value="">-- Select Any Tamil Nadu District --</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>
      ) : (
        <div ref={resultsRef}>
          <DistanceFilter
            districts={districts}
            selectedDistrict={selectedDistrict}
            onDistrictChange={(nextDist) => {
              setSelectedDistrict(nextDist);
              setSelectedArea('');
            }}
            listingType={listingType}
            onListingTypeChange={setListingType}
            bhk={bhk}
            onBhkChange={setBhk}
            areaRange={areaRange}
            onAreaRangeChange={setAreaRange}
            budget={budget}
            onBudgetChange={setBudget}
            filterCategory={filterCategory}
            onFilterCategoryChange={setFilterCategory}
            maxDistanceKm={maxDistanceKm}
            onMaxDistanceChange={setMaxDistanceKm}
            onResetFilters={() => {
              setListingType('all');
              setBhk('');
              setAreaRange('');
              setBudget('');
              setMaxDistanceKm(10);
            }}
            properties={properties}
            selectedPropertyId={null}
            onSelectProperty={openPropertyDetails}
            loading={loadingProps}
          />
        </div>
      )}
    </div>
  );
}

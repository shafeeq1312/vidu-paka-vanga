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

const HERO_SLIDES = [
  { src: '/images/explore-hero-lux-1.jpg', alt: 'Twilight glass infinity-pool luxury villa with glowing interior' },
  { src: '/images/explore-hero-lux-2.jpg', alt: 'Mediterranean hillside stone and glass villa at blue hour' },
  { src: '/images/nestview-3d-backdrop.jpg', alt: 'Sunlit 3D isometric courtyard villa' },
];

export default function Member3Module({
  initialQuery = '',
  initialListingType = 'all',
  initialPropertyId = '',
  canManageMedia = false,
  onNotify,
  onEnquireProperty,
  onDesignProperty,
}) {
  const normalizedInitialType =
    initialListingType === 'rent' || initialListingType === 'sale'
      ? initialListingType
      : 'all';
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const userTypingRef = useRef(false);
  const [searching, setSearching] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const [selectedDistrict, setSelectedDistrict] = useState(
    !initialQuery && normalizedInitialType !== 'all' ? 'All' : ''
  );
  const [selectedArea, setSelectedArea] = useState('');
  const [listingType, setListingType] = useState(normalizedInitialType);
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
        userTypingRef.current = false;
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!userTypingRef.current || q.length < 2) {
      if (q.length < 2) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await member3Api.searchLocations(q, listingType);
        if (userTypingRef.current) {
          setSuggestions(res.places || []);
          setShowSuggestions((res.places || []).length > 0);
        }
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
    const label =
      detectedLocality && detectedLocality.toLowerCase() !== detectedDistrict.toLowerCase()
        ? `${detectedLocality}, ${detectedDistrict}`
        : detectedDistrict;
    setSearchQuery(label);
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
        `Showing Rent & Sale homes near ${label} (${sourceLabel}).`,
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
              ? 'network location — allow Location in browser & Windows Settings for exact GPS'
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
              member3Api.searchNearbyPropertiesByCoords(latitude, longitude, 5, 'all').catch(() => null),
            ]);
            const nearbyList = (nearRes?.data || [])
              .filter(
                (p) =>
                  Number.isFinite(Number(p.distanceFromSearchKm)) &&
                  Number(p.distanceFromSearchKm) <= 5
              )
              .sort((a, b) => Number(a.distanceFromSearchKm) - Number(b.distanceFromSearchKm));

            const detectedDistrict = res?.district || nearbyList[0]?.district || 'Dindigul';
            const detectedLocality = res?.locality || '';
            const label =
              detectedLocality && detectedLocality.toLowerCase() !== detectedDistrict.toLowerCase()
                ? `${detectedLocality}, ${detectedDistrict}`
                : detectedDistrict;

            userTypingRef.current = false;
            setShowSuggestions(false);
            setSearchQuery(label);
            setListingType('all');
            setMaxDistanceKm(5);
            skipNextDistrictLoadRef.current = true;
            setProperties(nearbyList);
            setSelectedDistrict(detectedDistrict);
            setSelectedArea('');
            setActiveSection('listings');

            if (!auto) {
              if (nearbyList.length > 0) {
                notify(
                  `Found ${nearbyList.length} live propert${nearbyList.length === 1 ? 'y' : 'ies'} within 5 km of your location (${label}).`,
                  'success'
                );
              } else {
                notify(
                  `No properties found within 5 km of your live location (${label}). Try increasing Max Distance in Filters or searching a nearby town.`,
                  'info'
                );
              }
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
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    },
    []
  );

  useEffect(() => {
    const nextType =
      initialListingType === 'rent' || initialListingType === 'sale'
        ? initialListingType
        : 'all';
    setListingType(nextType);
    if (initialQuery) {
      setSearchQuery(initialQuery);
      setActiveSection('listings');
      runSearchQuery(initialQuery, nextType);
    } else if (nextType !== 'all') {
      setSearchQuery('');
      setSelectedArea('');
      setSelectedDistrict('All');
      setActiveSection('listings');
    }
  }, [initialQuery, initialListingType]);

  // Note: Do NOT auto-select user location on refresh; users click "Near Me" or pick a district explicitly.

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

  // Auto-open a specific explored property when navigated from /enquiries? or /explore?property=<id>
  useEffect(() => {
    if (!initialPropertyId) return;
    let cancelled = false;
    member3Api
      .getPropertiesWithDistance({ district: 'All', listingType: 'all' })
      .then((res) => {
        if (cancelled) return;
        const found = (res.data || []).find(
          (p) => String(p.id) === String(initialPropertyId) || String(p._id) === String(initialPropertyId)
        );
        if (found) {
          setSelectedDistrict(found.district || 'All');
          setSelectedProperty(found);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialPropertyId]);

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

  const runSearchQuery = async (queryText, listingTypeOverride) => {
    const q = String(queryText || '').trim();
    const activeType = listingTypeOverride ?? listingType;
    if (q.length < 2) {
      notify(
        'Please type a district, city, or area in Tamil Nadu (e.g., Dindigul, Palani, Anna Nagar).',
        'error'
      );
      return;
    }
    setSearching(true);
    setStatusMsg('');
    userTypingRef.current = false;
    setShowSuggestions(false);
    try {
      const res = await member3Api.searchLocations(q, activeType);
      const foundProps = res.properties || [];
      setProperties(foundProps);
      setActiveSection('listings');
      if (foundProps.length > 0) {
        const uniqueDistricts = [...new Set(foundProps.map((p) => p.district).filter(Boolean))];
        const uniqueAreas = [...new Set(foundProps.map((p) => p.area).filter(Boolean))];
        const nextDistrict = uniqueDistricts.length === 1 ? uniqueDistricts[0] : 'All';
        const nextArea = uniqueAreas.length === 1 ? uniqueAreas[0] : '';
        // Preserve exact search results instead of overwriting them on this state sync
        if (nextDistrict !== selectedDistrict || nextArea !== selectedArea) {
          skipNextDistrictLoadRef.current = true;
        }
        setSelectedDistrict(nextDistrict);
        setSelectedArea(nextArea);
        scrollToResults();
      } else {
        setSelectedDistrict('');
        setSelectedArea('');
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
    userTypingRef.current = false;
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
        onUploadPanorama={canManageMedia ? handleUploadPanorama : null}
        onUpload3dModel={canManageMedia ? handleUpload3dModel : null}
        onDeleteMedia={canManageMedia ? handleDeleteMedia : null}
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
      {/* Editorial Hero Banner + Animated 3-Villa Slideshow + Liquid-Glass Search Dock */}
      <section className="m3-hero" ref={searchBoxRef} style={{ zIndex: 40 }}>
        <div className="m3-hero-bg-wrap">
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              className={`m3-hero-bg ${idx === heroSlide ? 'active' : ''}`}
            />
          ))}
        </div>
        <div className="m3-hero-dots" aria-hidden="true">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setHeroSlide(idx)}
              className={`m3-hero-dot ${idx === heroSlide ? 'active' : ''}`}
            />
          ))}
        </div>
        <div className="m3-hero-overlay">
          <span className="hero-kicker m3-hero-kicker">
            <Compass size={13} />
            Tamil Nadu · All 38 Districts
          </span>
          <h1 className="m3-hero-title">
            Discover Homes,{' '}
            <span className="m3-hero-title-accent">Maps &amp; 360° Tours</span>
          </h1>
          <p className="m3-hero-subtitle">
            Search any district or neighborhood across Tamil Nadu for Rent &amp; Sale properties with interactive maps, nearby facilities, 360° room tours, and 3D views.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearchQuery(searchQuery);
            }}
            className="m3-search-dock"
            style={{ position: 'relative', zIndex: 60 }}
          >
            <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
              <input
                type="text"
                className="input"
                style={{
                  border: '1px solid rgba(255,255,255,0.45)',
                  background: 'rgba(255,255,255,0.92)',
                  color: '#0f172a',
                  borderRadius: 999,
                  paddingLeft: 18,
                  fontWeight: 600,
                }}
                placeholder="Search Dindigul, Chennai..."
                value={searchQuery}
                onFocus={() => {
                  if (userTypingRef.current && suggestions.length > 0) {
                    setShowSuggestions(true);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    userTypingRef.current = false;
                    setShowSuggestions(false);
                  }
                }}
                onChange={(e) => {
                  userTypingRef.current = true;
                  setSearchQuery(e.target.value);
                }}
              />

              {showSuggestions && suggestions.length > 0 && (
                <div
                  className="m3-suggestions-dropdown"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    left: 0,
                    right: 0,
                    zIndex: 250,
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: 18,
                    boxShadow: '0 22px 48px rgba(15, 41, 66, 0.28)',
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
                        borderBottom: '1px solid #f1f5f9',
                        background: 'transparent',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      <MapPin size={15} style={{ color: '#ea580c', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '0.89rem', fontWeight: 700, color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{item.displayName}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="glass-btn-accent inline-flex items-center gap-2 px-6 py-2.5 text-[14px] font-bold" disabled={searching}>
              {searching ? <Loader2 size={16} className="spin" /> : <Search size={16} />}
              Search
            </button>

            <button
              type="button"
              className="m3-nearme-btn inline-flex cursor-pointer items-center gap-2 rounded-full border border-sky-300/45 bg-slate-900/80 px-5 py-2.5 text-[14px] font-bold text-white shadow-lg backdrop-blur-xl transition hover:bg-slate-900"
              onClick={() => detectCurrentLocation({ auto: false })}
              disabled={locatingMe}
              title="Use my current GPS location to find nearby Rent & Sale homes"
            >
              {locatingMe ? <Loader2 size={16} className="spin" /> : <LocateFixed size={16} className="text-sky-300" />}
              Near Me
            </button>

            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/45 bg-white/20 px-5 py-2.5 text-[14px] font-bold text-white backdrop-blur-xl transition hover:bg-white/30"
              onClick={() => setShowOverviewMap((p) => !p)}
            >
              <MapIcon size={16} />
              {showOverviewMap ? 'Hide Map' : 'Map View'}
            </button>
          </form>

          <div className="m3-district-strip" style={{ position: 'relative', zIndex: 1 }}>
            {QUICK_DISTRICTS.map((d) => (
              <button
                key={d}
                type="button"
                className={`m3-cat-pill m3-hero-chip ${selectedDistrict === d ? 'active' : ''}`}
                style={{
                  flexShrink: 0,
                  background: selectedDistrict === d ? 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' : 'rgba(10, 22, 40, 0.56)',
                  borderColor: selectedDistrict === d ? 'rgba(186, 230, 253, 0.85)' : 'rgba(255, 255, 255, 0.26)',
                  color: '#fff',
                  backdropFilter: 'blur(14px)',
                  boxShadow: selectedDistrict === d ? '0 10px 24px rgba(14, 165, 233, 0.42)' : '0 4px 12px rgba(0,0,0,0.18)',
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.84rem', color: '#475569', fontWeight: 500 }}>
          <span>
            Location:{' '}
            <strong style={{ color: '#0f172a' }}>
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
              style={{ cursor: 'pointer', border: '1px solid #cbd5e1', background: '#e6f1fa', color: '#0f2942' }}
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
        <section className="m3-card space-y-8" ref={resultsRef}>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-soft px-3.5 py-1 text-[12px] font-bold text-sky-mid">
              <Compass size={13} /> 38 Districts · Rent &amp; Sale
            </span>
            <h2 className="mt-3 text-[clamp(1.6rem,2.6vw,2.2rem)] font-extrabold tracking-tight text-slate-900">
              Choose a Destination to Explore Homes
            </h2>
            <p className="mt-2 text-[15px] text-slate-500">
              Pick a popular district below, search any locality above, or tap <strong>Near Me</strong> for live GPS homes around you.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: 'Chennai', tag: 'Metro & Coastal', img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=700&q=75' },
              { name: 'Dindigul', tag: 'Foothills & Villas', img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=700&q=75' },
              { name: 'Coimbatore', tag: 'IT & Garden Homes', img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=700&q=75' },
              { name: 'Madurai', tag: 'Heritage & Duplexes', img: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=700&q=75' },
            ].map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  setSelectedDistrict(city.name);
                  setSelectedArea('');
                  setSearchQuery(city.name);
                  scrollToResults();
                }}
                className="group relative h-44 cursor-pointer overflow-hidden rounded-3xl border border-white/80 text-left shadow-[0_12px_28px_rgba(15,41,66,0.12)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_42px_rgba(15,41,66,0.2)]"
              >
                <img
                  src={city.img}
                  alt={city.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f2942]/90 via-[#0f2942]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                    {city.tag}
                  </div>
                  <div className="text-xl font-extrabold">{city.name}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setSelectedDistrict('All')}
            >
              Browse All 38 Districts
            </button>
            {districts.length > 0 && (
              <div style={{ minWidth: 260 }}>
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
          </div>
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

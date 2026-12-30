import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Camera,
  CloudRain,
  CloudSun,
  Compass,
  DoorClosed,
  DoorOpen,
  Eye,
  Home,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  Pause,
  Plane,
  Play,
  Sofa,
  Sun,
  Sunset,
} from 'lucide-react';
import HouseScene3D from '../../member2/HouseScene3D.jsx';
import { EXPLORE_STYLE_LIST, HOUSE_STYLES, resolveHouseStyle } from '../../member2/houseStyles3D.js';

const ROOM_SPOTS = [
  { id: 'street', label: 'Street & Gate', group: 'Outside', tip: 'Living avenue with cars, bike, neighbors, bus stop & FOR SALE/TO LET board' },
  { id: 'garden', label: 'Front Garden', group: 'Outside', tip: 'Tiered water fountain, flowering hedges & glowing pathway bollards' },
  { id: 'pool', label: 'Pool Deck', group: 'Outside', tip: 'Shimmering caustic pool water, loungers & style-matched shade feature' },
  { id: 'backyard', label: 'Back Garden', group: 'Outside', tip: 'Private rear garden terrace with seating bench & shade trees' },
  { id: 'foyer', label: 'Foyer', group: 'Ground', tip: 'Bright welcoming entrance hall connecting stairs & open living wings' },
  { id: 'living', label: 'Living Room', group: 'Ground', tip: 'Sunlit lounge with framed wall art, spinning fan, plant & smart TV' },
  { id: 'dining', label: 'Dining', group: 'Ground', tip: 'Veined marble flooring, oak dining table & sculptural pendant light' },
  { id: 'kitchen', label: 'Kitchen', group: 'Ground', tip: 'Designer island, bar stools, range hood & glowing under-cabinet LED strip' },
  { id: 'study', label: 'Study / Guest', group: 'Ground', tip: 'Flexible ground-floor guest suite & dedicated work-from-home desk' },
  { id: 'landing', label: 'Upper Hall', group: 'Upper', tip: 'Floating oak staircase landing overlooking both floors with glass guard' },
  { id: 'master', label: 'Master Bed', group: 'Upper', tip: 'Spacious suite with plush rug, ceiling fan, headboard art & wardrobe' },
  { id: 'bedroom2', label: 'Bedroom 2', group: 'Upper', tip: 'Bright secondary bedroom with study desk & panoramic front window' },
  { id: 'bathroom', label: 'Bathroom', group: 'Upper', tip: 'Marble spa bath, glass walk-in shower & warm illuminated vanity mirror' },
  { id: 'balcony', label: 'Balcony', group: 'Upper', tip: 'Cantilevered upper terrace lounge overlooking the front garden & street' },
  { id: 'rooftop', label: 'Rooftop', group: 'Roof', tip: 'Custom architectural roof with Edison string lights & terrace seating' },
];

const GROUPS = ['Outside', 'Ground', 'Upper', 'Roof'];
const AUTO_TOUR_ORDER = ['street', 'garden', 'living', 'dining', 'kitchen', 'master', 'balcony', 'rooftop', 'pool'];

const LIGHTING_OPTIONS = [
  { id: 'live', label: 'Live', title: 'Sync with live weather', Icon: CloudSun },
  { id: 'sunny', label: 'Day', title: 'Bright sunny day', Icon: Sun },
  { id: 'sunset', label: 'Sunset', title: 'Golden sunset hour', Icon: Sunset },
  { id: 'rain', label: 'Rain', title: 'Rainy storm preview', Icon: CloudRain },
  { id: 'night', label: 'Night', title: 'Night lights & stars', Icon: Moon },
];

export default function LuxuryHouseWalkthrough({ property }) {
  const sceneRef = useRef(null);
  const wrapperRef = useRef(null);
  const defaultStyle = resolveHouseStyle(property);

  const [styleId, setStyleId] = useState(defaultStyle.id);
  const [viewMode, setViewMode] = useState('orbit');
  const [activeGroup, setActiveGroup] = useState('Outside');
  const [cutaway, setCutaway] = useState(false);
  const [furnished, setFurnished] = useState(true);
  const [gateOpen, setGateOpen] = useState(true);
  const [autoTour, setAutoTour] = useState(false);
  const [lightingMode, setLightingMode] = useState('live');
  const [activeSpot, setActiveSpot] = useState('street');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setStyleId(resolveHouseStyle(property).id);
    setViewMode('orbit');
    setActiveGroup('Outside');
    setActiveSpot('street');
    setCutaway(false);
    setAutoTour(false);
    setGateOpen(true);
  }, [property?.id]);

  // Guided Cinematic Auto Tour across 9 showcase spots
  useEffect(() => {
    if (!autoTour) return undefined;
    let idx = Math.max(0, AUTO_TOUR_ORDER.indexOf(activeSpot));
    const step = () => {
      const nextId = AUTO_TOUR_ORDER[idx % AUTO_TOUR_ORDER.length];
      const nextSpot = ROOM_SPOTS.find((r) => r.id === nextId);
      setViewMode('human');
      setActiveSpot(nextId);
      if (nextSpot) setActiveGroup(nextSpot.group);
      sceneRef.current?.teleportTo(nextId);
      idx += 1;
    };
    step();
    const timer = window.setInterval(step, 4200);
    return () => window.clearInterval(timer);
  }, [autoTour]);

  const activeStyle = HOUSE_STYLES[styleId] || defaultStyle;
  const listingType = String(property?.listingType || 'sale').toLowerCase() === 'rent' ? 'rent' : 'sale';
  const rawPrice = property?.priceLabel || property?.price;
  const signPriceText = rawPrice
    ? typeof rawPrice === 'number'
      ? listingType === 'rent'
        ? `Rs. ${rawPrice.toLocaleString('en-IN')} / mo`
        : rawPrice >= 10000000
          ? `Rs. ${(rawPrice / 10000000).toFixed(2)} Cr`
          : rawPrice >= 100000
            ? `Rs. ${(rawPrice / 100000).toFixed(1)} L`
            : `Rs. ${rawPrice.toLocaleString('en-IN')}`
      : String(rawPrice).replace(/₹/g, 'Rs. ')
    : listingType === 'rent'
      ? 'CALL FOR RENT'
      : 'CALL FOR PRICE';

  const signBadge = property?.bhk
    ? `${property.bhk} BHK · ${property.district || 'TAMIL NADU'}`
    : property?.bedrooms
      ? `${property.bedrooms} BHK · ${property.district || 'TAMIL NADU'}`
      : property?.district || 'NESTVIEW VERIFIED';

  const signInfo = {
    listingType,
    priceText: signPriceText,
    badge: signBadge,
  };

  const teleport = (id) => {
    const spot = ROOM_SPOTS.find((r) => r.id === id);
    setAutoTour(false);
    setViewMode('human');
    setActiveSpot(id);
    if (spot) setActiveGroup(spot.group);
    sceneRef.current?.teleportTo(id);
  };

  const handleGroupClick = (grp) => {
    setActiveGroup(grp);
    const firstInGroup = ROOM_SPOTS.find((r) => r.group === grp);
    if (firstInGroup) teleport(firstInGroup.id);
  };

  const handleSavePhoto = () => {
    const dataUrl = sceneRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const slug = (property?.name || 'nestview-3d').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const link = document.createElement('a');
    link.download = `${slug}-${styleId}-${lightingMode}.png`;
    link.href = dataUrl;
    link.click();
  };

  const holdMove = (dir, active) => {
    sceneRef.current?.setVirtualMove(dir, active);
  };

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement === wrapperRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const currentRoom = ROOM_SPOTS.find((r) => r.id === activeSpot) || ROOM_SPOTS[0];
  const groupRooms = ROOM_SPOTS.filter((r) => r.group === activeGroup);

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen
          ? 'relative h-screen w-screen overflow-hidden bg-[#07111e]'
          : 'space-y-3'
      }
    >
      {/* Ultra-Clean 2-Row Liquid Glass Control Dock (floats cleanly on top in Fullscreen!) */}
      <div
        className={`luxury-3d-dock space-y-2.5 rounded-2xl border p-3 backdrop-blur-xl transition-all ${
          isFullscreen
            ? 'absolute inset-x-4 top-4 z-30 border-white/25 bg-slate-950/70 shadow-2xl'
            : 'border-slate-200/80 bg-white/85'
        }`}
      >
        {/* ROW 1: Camera View Switch | House Style Dropdown | Lighting Icons | Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Segmented View Mode */}
          <div className="luxury-time-switch inline-flex items-center gap-1 rounded-full bg-slate-100/90 p-1">
            {[
              { id: 'orbit', label: 'Orbit', Icon: Compass },
              { id: 'drone', label: 'Drone', Icon: Plane },
              { id: 'human', label: 'Walk', Icon: Eye },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setAutoTour(false);
                  setViewMode(id);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition ${
                  viewMode === id
                    ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                    : 'luxury-pill-idle text-slate-700 hover:bg-white'
                }`}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          {/* Right Controls: Style Select + Lighting + Quick Icon Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Compact House Style Dropdown */}
            <label className="luxury-select-wrap inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-100/80 pl-3 pr-2 py-1 text-[12px] font-bold">
              <Palette size={13} className="shrink-0 text-sky-500" />
              <select
                aria-label="Choose 3D house style"
                value={styleId}
                onChange={(e) => setStyleId(e.target.value)}
                className="luxury-style-select cursor-pointer bg-transparent pr-1 text-[12px] font-bold outline-none"
              >
                {EXPLORE_STYLE_LIST.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}{st.id === defaultStyle.id ? ' (Match)' : ''}
                  </option>
                ))}
              </select>
            </label>

            {/* Compact Lighting Icon Switch */}
            <div className="luxury-time-switch inline-flex items-center gap-0.5 rounded-full bg-slate-100/90 p-1">
              {LIGHTING_OPTIONS.map(({ id, label, title, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={title}
                  aria-label={label}
                  onClick={() => setLightingMode(id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold transition ${
                    lightingMode === id
                      ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                      : 'luxury-pill-idle text-slate-700 hover:bg-white'
                  }`}
                >
                  <Icon size={12.5} />
                  <span className="hidden xl:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Compact Quick Action Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFurnished((v) => !v)}
                title={furnished ? 'Switch to Empty unfurnished rooms' : 'Switch to Furnished staged rooms'}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                  furnished
                    ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                    : 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {furnished ? <Sofa size={13} /> : <Home size={13} />}
                <span className="hidden sm:inline">{furnished ? 'Furnished' : 'Empty'}</span>
              </button>

              <button
                type="button"
                onClick={() => setGateOpen((v) => !v)}
                title={gateOpen ? 'Close front compound gate' : 'Open front compound gate'}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                  gateOpen
                    ? 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'luxury-pill-ember bg-ember text-white shadow-sm'
                }`}
              >
                {gateOpen ? <DoorOpen size={13} /> : <DoorClosed size={13} />}
                <span className="hidden sm:inline">{gateOpen ? 'Gate' : 'Closed'}</span>
              </button>

              <button
                type="button"
                onClick={() => setCutaway((v) => !v)}
                title="Hide or show roof cutaway"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                  cutaway
                    ? 'luxury-pill-ember bg-ember text-white shadow-sm'
                    : 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Layers size={13} />
                <span className="hidden sm:inline">Roof</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoTour((v) => !v)}
                title={autoTour ? 'Pause guided tour' : 'Start automatic guided tour'}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                  autoTour
                    ? 'luxury-pill-ember bg-ember text-white shadow-sm'
                    : 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {autoTour ? <Pause size={13} /> : <Play size={13} />}
                <span className="hidden sm:inline">{autoTour ? 'Pause' : 'Tour'}</span>
              </button>

              <button
                type="button"
                onClick={handleSavePhoto}
                title="Save HD PNG screenshot"
                aria-label="Save photo"
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full bg-slate-100 p-2 text-slate-700 transition hover:bg-slate-200"
              >
                <Camera size={13.5} />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D view'}
                aria-label="Toggle fullscreen"
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full bg-slate-100 p-2 text-slate-700 transition hover:bg-slate-200"
              >
                {isFullscreen ? <Minimize2 size={13.5} /> : <Maximize2 size={13.5} />}
              </button>
            </div>
          </div>
        </div>

        {/* ROW 2: Single-Line Floor Tabs -> Rooms of Selected Floor ONLY */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
          {/* Floor Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {GROUPS.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => handleGroupClick(grp)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-extrabold uppercase tracking-wide transition ${
                  activeGroup === grp
                    ? 'luxury-pill-active bg-sky-deep text-white shadow-sm'
                    : 'luxury-pill-idle bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>

          {/* Only Rooms Belonging to Active Floor */}
          <div className="flex flex-wrap items-center gap-1.5">
            {groupRooms.map((rm) => (
              <button
                key={rm.id}
                type="button"
                onClick={() => teleport(rm.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-bold transition ${
                  viewMode === 'human' && activeSpot === rm.id
                    ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                    : 'luxury-pill-idle bg-slate-100/90 text-slate-700 hover:bg-sky-soft hover:text-sky-deep'
                }`}
              >
                {rm.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive 3D Viewport (front and center, edge-to-edge in Fullscreen!) */}
      <div
        className={
          isFullscreen
            ? 'relative h-full w-full overflow-hidden bg-[#07111e]'
            : 'relative h-[540px] w-full overflow-hidden rounded-3xl border border-white/80 bg-[#cfe6f9] shadow-[0_22px_56px_rgba(15,41,66,0.18)]'
        }
      >
        <HouseScene3D
          ref={sceneRef}
          expanded={true}
          viewMode={viewMode}
          cutaway={cutaway}
          activeSpot={activeSpot}
          stylePreset={activeStyle.id}
          showStreetGate={true}
          signInfo={signInfo}
          lightingOverride={lightingMode === 'live' ? null : lightingMode}
          gateOpen={gateOpen}
          furnished={furnished}
          scrollProgress={0}
          onSpotArrive={(id) => {
            const spot = ROOM_SPOTS.find((r) => r.id === id);
            setActiveSpot(id);
            if (spot) setActiveGroup(spot.group);
          }}
        />

        {/* Top-left live room + property + style badge */}
        <div
          className={`glass-hud pointer-events-none absolute left-4 flex flex-wrap items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-bold text-white ${
            isFullscreen ? 'top-[116px] z-20' : 'top-4'
          }`}
        >
          <Box size={14} className="text-sky-300" />
          <span>{property?.name || 'Interactive 3D Home'}</span>
          <span className="text-sky-200/80">·</span>
          <span className="text-amber-300">{activeStyle.label}</span>
          <span className="text-sky-200/80">·</span>
          <span className="text-sky-200">
            {viewMode === 'drone'
              ? 'Drone View'
              : viewMode === 'orbit'
                ? 'Orbit View'
                : `${currentRoom.label}`}
          </span>
        </div>

        {/* Bottom-left live room highlight card */}
        <div className="glass-hud pointer-events-none absolute bottom-4 left-4 hidden max-w-[330px] rounded-2xl px-4 py-2.5 text-white sm:block">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
            <span>
              {viewMode === 'drone'
                ? 'Aerial Drone Orbit'
                : viewMode === 'orbit'
                  ? '360° Dollhouse Orbit'
                  : `${currentRoom.label} · ${currentRoom.group}`}
            </span>
            {autoTour && (
              <span className="rounded-full bg-amber-400/90 px-2 py-0.5 text-[10px] text-slate-900">
                Auto Tour
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] font-medium leading-snug text-white/90">
            {viewMode === 'drone'
              ? 'Overhead view of all 5 houses, traffic, bus stop, fountain & hills'
              : viewMode === 'orbit'
                ? `${activeStyle.tagline} · Drag to orbit, scroll to zoom`
                : currentRoom.tip}
          </p>
        </div>

        {/* Bottom-right on-screen walk D-pad */}
        {viewMode === 'human' && (
          <div className="glass-hud absolute bottom-4 right-4 flex items-center gap-1 rounded-full p-1.5 text-white">
            {[
              { dir: 'left', Icon: ArrowLeft, label: 'Walk left' },
              { dir: 'forward', Icon: ArrowUp, label: 'Walk forward' },
              { dir: 'back', Icon: ArrowDown, label: 'Walk back' },
              { dir: 'right', Icon: ArrowRight, label: 'Walk right' },
            ].map(({ dir, Icon, label }) => (
              <button
                key={dir}
                type="button"
                aria-label={label}
                onPointerDown={() => holdMove(dir, true)}
                onPointerUp={() => holdMove(dir, false)}
                onPointerLeave={() => holdMove(dir, false)}
                onPointerCancel={() => holdMove(dir, false)}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/20 transition hover:bg-white/35 active:bg-sky-500"
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

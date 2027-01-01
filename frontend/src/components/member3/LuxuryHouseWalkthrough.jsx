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
  Move,
  Palette,
  Pause,
  Plane,
  Play,
  RotateCcw,
  RotateCw,
  Sofa,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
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

const VOICE_LANGUAGES = [
  { id: 'en', label: 'EN', full: 'English', langCode: 'en-IN' },
  { id: 'ta', label: 'தமிழ்', full: 'தமிழ் (Tamil)', langCode: 'ta-IN' },
  { id: 'hi', label: 'हिन्दी', full: 'हिन्दी (Hindi)', langCode: 'hi-IN' },
];

const ROOM_NARRATIONS_BY_LANG = {
  en: {
    street: 'Welcome to the neighborhood avenue, featuring the front compound gate, living street traffic, and entrance signboard.',
    garden: 'Stepping inside the front garden with flowering hedges, glowing bollards, and a peaceful water fountain.',
    pool: 'Here is the private pool deck with shimmering caustic water and comfortable poolside loungers.',
    backyard: 'Exploring the quiet rear garden terrace with outdoor seating and shade trees.',
    foyer: 'Entering the bright main foyer connecting the staircase and open ground-floor living wings.',
    living: 'Now entering the sunlit living room with lounge seating, a smart TV wall, spinning fan, and open dining flow.',
    dining: 'Moving into the dining area featuring veined marble floors, an oak dining table, and a sculptural pendant light.',
    kitchen: 'Here is the modern designer kitchen with a central marble island, bar stools, and warm under-cabinet lighting.',
    study: 'This flexible ground-floor room works beautifully as a quiet home office or guest bedroom.',
    landing: 'Arriving at the upper hall overlooking the floating oak staircase with a glass safety railing.',
    master: 'Welcome to the spacious master bedroom suite with a king bed, nightstands, plush rug, and wardrobe.',
    bedroom2: 'This bright second bedroom features a dedicated study desk and panoramic front window.',
    bathroom: 'Entering the marble spa bathroom with a walk-in glass shower and illuminated vanity mirror.',
    balcony: 'Stepping out onto the cantilevered upper balcony, framed by lush railing plants overlooking the street.',
    rooftop: 'Now on the rooftop terrace under warm Edison string lights with open panoramic sky views.',
  },
  ta: {
    street: 'வணக்கம்! இது வீட்டின் முன்புற தெரு மற்றும் நுழைவு வாயில் பகுதி. இங்கே வாகன போக்குவரத்து, மின்விளக்குகள் மற்றும் அறிவிப்பு பலகையை காணலாம்.',
    garden: 'இப்போது முன்புற தோட்டத்திற்குள் நுழைகிறோம். அழகிய பூச்செடிகள், நடைபாதை விளக்குகள் மற்றும் அமைதியான நீரூற்று இங்கே உள்ளது.',
    pool: 'இது தனிப்பட்ட நீச்சல் குளம் பகுதி. தெளிவான நீல நிற தண்ணீர் மற்றும் ஓய்வெடுக்க சாய்வு நாற்காலிகள் அமைக்கப்பட்டுள்ளன.',
    backyard: 'வீட்டின் பின்புற தோட்ட பகுதி இது. நிழல் தரும் மரங்கள் மற்றும் குடும்பத்துடன் அமர்ந்து பேசும் வசதி உள்ளது.',
    foyer: 'இது வெளிச்சமான நுழைவு வரவேற்பு அறை. இங்கிருந்து மாடிப் படிக்கட்டு மற்றும் தரைத்தள அறைகளுக்கு எளிதாக செல்லலாம்.',
    living: 'இப்போது சூரிய ஒளி நிறைந்த வரவேற்பு அறைக்குள் நுழைகிறோம். நவீன சோபா, ஸ்மார்ட் டிவி சுவர், மின்விசிறி மற்றும் திறந்த உணவு அறை இணைப்பு உள்ளது.',
    dining: 'இது உணவு அருந்தும் அறை. பளிங்கு தரை, மர உணவு மேசை மற்றும் அழகான தொங்கும் விளக்கு அமைக்கப்பட்டுள்ளது.',
    kitchen: 'இது நவீன சமையலறை. நடுவில் மார்பிள் தீவு மேடை, பார் நாற்காலிகள் மற்றும் கீழ்-அலமாரி விளக்குகள் உள்ளன.',
    study: 'இந்த தரைத்தள அறையை அமைதியான அலுவலகமாகவோ அல்லது விருந்தினர் படுக்கையறையாகவோ பயன்படுத்தலாம்.',
    landing: 'இது மேல் தளத்தின் நடைபாதை பகுதி. கண்ணாடி தடுப்புடன் கூடிய மர படிக்கட்டை இங்கிருந்து பார்க்கலாம்.',
    master: 'பெரிய பிரதான படுக்கையறைக்கு வரவேற்கிறோம். கிங் சைஸ் படுக்கை, மென்மையான கம்பளம் மற்றும் அலமாரி வசதி உள்ளது.',
    bedroom2: 'இந்த வெளிச்சமான இரண்டாவது படுக்கையறையில் படிப்பு மேசை மற்றும் பெரிய முன்புற ஜன்னல் உள்ளது.',
    bathroom: 'இது மார்பிள் குளியலறை. கண்ணாடி ஷவர் பகுதி மற்றும் ஒளிரும் கண்ணாடி வசதி உள்ளது.',
    balcony: 'தெருவைப் பார்க்கும் வகையில் பசுமையான செடிகளுடன் அலங்கரிக்கப்பட்ட மேல் தள பால்கனி இது.',
    rooftop: 'சூடான எடிசன் விளக்குகளின் கீழ் திறந்த வானத்தை ரசிக்கக்கூடிய மாடித் தோட்ட மொட்டை மாடி இது.',
  },
  hi: {
    street: 'नमस्ते! यह घर के बाहर की मुख्य सड़क और प्रवेश द्वार है, जहाँ जीवंत ट्रैफ़िक, स्ट्रीट लाइट और साइनबोर्ड दिखाई देता है।',
    garden: 'अब हम सामने के बगीचे में प्रवेश कर रहे हैं, जहाँ फूलों की क्यारियाँ, पाथवे लाइट्स और शांत फव्वारा है।',
    pool: 'यह निजी स्विमिंग पूल डेक है, जिसमें चमकदार नीला पानी और आरामदायक लाउंजर कुर्सियाँ हैं।',
    backyard: 'यह घर का शांत पिछला बगीचा है, जहाँ बैठने की व्यवस्था और छायादार पेड़ हैं।',
    foyer: 'हम मुख्य फ़ोयर में प्रवेश कर रहे हैं, जो सीढ़ियों और ग्राउंड फ़्लोर के सभी कमरों को जोड़ता है।',
    living: 'अब हम धूप से रोशन लिविंग रूम में हैं, जिसमें आधुनिक सोफ़ा, स्मार्ट टीवी वॉल, छत का पंखा और डाइनिंग एरिया का खुला रास्ता है।',
    dining: 'यह डाइनिंग रूम है, जिसमें मार्बल फ़्लोरिंग, ओक डाइनिंग टेबल और आकर्षक पेंडेंट लाइट लगी है।',
    kitchen: 'यह मॉडर्न डिज़ाइनर किचन है, जिसमें मार्बल आइलैंड, बार स्टूल और वार्म अंडर-कैबिनेट लाइटिंग है।',
    study: 'इस ग्राउंड फ़्लोर कमरे का उपयोग शांत होम ऑफ़िस या गेस्ट बेडरूम के रूप में किया जा सकता है।',
    landing: 'यह ऊपरी मंज़िल का हॉल है, जहाँ से ग्लास रेलिंग वाली फ़्लोटिंग सीढ़ियाँ दिखती हैं।',
    master: 'विशाल मास्टर बेडरूम में आपका स्वागत है, जिसमें किंग बेड, नाइटस्टैंड, रग और वार्डरोब हैं।',
    bedroom2: 'इस उज्ज्वल दूसरे बेडरूम में स्टडी डेस्क और बड़ी सामने की खिड़की है।',
    bathroom: 'यह मार्बल स्पा बाथरूम है, जिसमें ग्लास वॉक-इन शॉवर और रोशनी वाला वैनिटी मिरर है।',
    balcony: 'यह ऊपरी मंज़िल की बालकनी है, जो हरे पौधों से सजी है और सामने की सड़क का सुंदर नज़ारा देती है।',
    rooftop: 'यह रूफ़टॉप टेरेस है, जहाँ गर्म एडिसन लाइट्स के नीचे खुले आसमान का शानदार दृश्य है।',
  },
};

const GROUPS = ['Outside', 'Ground', 'Upper', 'Roof'];
const AUTO_TOUR_ORDER = ['street', 'garden', 'living', 'dining', 'kitchen', 'master', 'balcony', 'rooftop', 'pool'];

const WALL_PAINT_SWATCHES = [
  { id: 'default', label: 'Original', hex: null, preview: '#f3f1eb' },
  { id: 'ivory', label: 'Ivory', hex: '#fff8e7', preview: '#fff5dc' },
  { id: 'sand', label: 'Sand', hex: '#e8d5b7', preview: '#dfc49c' },
  { id: 'sage', label: 'Sage', hex: '#cfe0cf', preview: '#b4ceb4' },
  { id: 'terracotta', label: 'Terracotta', hex: '#e5b39b', preview: '#d99679' },
  { id: 'sky', label: 'Sky', hex: '#c8ddef', preview: '#a9c8e5' },
  { id: 'slate', label: 'Slate', hex: '#8e9aa8', preview: '#6f7c8c' },
  { id: 'blush', label: 'Blush', hex: '#f2d4d7', preview: '#e6b8be' },
];

const ARRANGE_PIECES = [
  { id: 'sofa', label: 'Living Sofa', spot: 'living' },
  { id: 'table', label: 'Coffee Table', spot: 'living' },
  { id: 'dining', label: 'Dining Set', spot: 'dining' },
  { id: 'studyBed', label: 'Study Bed', spot: 'study' },
  { id: 'masterBed', label: 'Master Bed', spot: 'master' },
];

const FABRIC_SWATCHES = [
  { id: 'default', label: 'Original', hex: null, preview: '#64748b' },
  { id: 'navy', label: 'Royal Navy', hex: '#1e3a8a', preview: '#1e3a8a' },
  { id: 'emerald', label: 'Emerald', hex: '#047857', preview: '#059669' },
  { id: 'terracotta', label: 'Terracotta', hex: '#c2410c', preview: '#ea580c' },
  { id: 'charcoal', label: 'Charcoal', hex: '#27272a', preview: '#3f3f46' },
  { id: 'cream', label: 'Warm Cream', hex: '#d6c7b2', preview: '#e5d8c5' },
];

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
  const activeUtterRef = useRef(null);
  const tourTimeoutRef = useRef(null);
  const defaultStyle = resolveHouseStyle(property);

  const [styleId, setStyleId] = useState(defaultStyle.id);
  const [viewMode, setViewMode] = useState('orbit');
  const [activeGroup, setActiveGroup] = useState('Outside');
  const [cutaway, setCutaway] = useState(false);
  const [furnished, setFurnished] = useState(true);
  const [gateOpen, setGateOpen] = useState(true);
  const [autoTour, setAutoTour] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceLang, setVoiceLang] = useState('en');
  const [voiceCaption, setVoiceCaption] = useState('');
  const [wallPaint, setWallPaint] = useState(null);
  const [paintOpen, setPaintOpen] = useState(false);
  const [arrangeOpen, setArrangeOpen] = useState(false);
  const [selectedPiece, setSelectedPiece] = useState('sofa');
  const [fabricColor, setFabricColor] = useState(null);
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

  const clearTourTimer = () => {
    if (tourTimeoutRef.current) {
      window.clearTimeout(tourTimeoutRef.current);
      tourTimeoutRef.current = null;
    }
  };

  const speakRoom = (roomId, force = false, langOverride = null, onComplete = null) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onComplete) onComplete(false);
      return;
    }
    if (!force && !voiceEnabled) {
      if (onComplete) onComplete(false);
      return;
    }
    const langKey = langOverride || voiceLang;
    const dict = ROOM_NARRATIONS_BY_LANG[langKey] || ROOM_NARRATIONS_BY_LANG.en;
    const text = dict[roomId];
    if (!text) {
      if (onComplete) onComplete(false);
      return;
    }
    const langMeta = VOICE_LANGUAGES.find((l) => l.id === langKey) || VOICE_LANGUAGES[0];
    try {
      window.speechSynthesis.cancel();
      // Short reset gap prevents Chrome/Edge from clipping Tamil/Hindi utterances
      const utter = new SpeechSynthesisUtterance(text);
      activeUtterRef.current = utter; // prevents garbage-collection mid-sentence!
      utter.lang = langMeta.langCode;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const exactPrefix = langMeta.langCode.split('-')[0].toLowerCase();
      const matched =
        voices.find((v) => v.lang?.toLowerCase() === langMeta.langCode.toLowerCase()) ||
        voices.find((v) => v.lang?.toLowerCase().startsWith(exactPrefix));
      if (matched) utter.voice = matched;
      utter.rate = langKey === 'en' ? 0.96 : 0.9;
      utter.pitch = 1.0;

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        activeUtterRef.current = null;
        setVoiceCaption('');
        if (onComplete) onComplete(true);
      };

      utter.onstart = () => setVoiceCaption(text);
      utter.onend = finish;
      utter.onerror = finish;
      setVoiceCaption(text);
      window.speechSynthesis.speak(utter);
    } catch {
      activeUtterRef.current = null;
      setVoiceCaption('');
      if (onComplete) onComplete(false);
    }
  };

  useEffect(() => {
    return () => {
      clearTourTimer();
      activeUtterRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Guided Cinematic Auto Tour — waits for FULL Tamil/Hindi/English narration before advancing!
  useEffect(() => {
    if (!autoTour) {
      clearTourTimer();
      return undefined;
    }
    let cancelled = false;
    let idx = Math.max(0, AUTO_TOUR_ORDER.indexOf(activeSpot));

    const runStep = () => {
      if (cancelled) return;
      const nextId = AUTO_TOUR_ORDER[idx % AUTO_TOUR_ORDER.length];
      const nextSpot = ROOM_SPOTS.find((r) => r.id === nextId);
      setViewMode('human');
      setActiveSpot(nextId);
      if (nextSpot) setActiveGroup(nextSpot.group);
      sceneRef.current?.teleportTo(nextId);
      idx += 1;

      if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        speakRoom(nextId, true, voiceLang, () => {
          if (cancelled) return;
          clearTourTimer();
          tourTimeoutRef.current = window.setTimeout(runStep, 1400);
        });
      } else {
        clearTourTimer();
        tourTimeoutRef.current = window.setTimeout(runStep, 4200);
      }
    };

    runStep();
    return () => {
      cancelled = true;
      clearTourTimer();
    };
  }, [autoTour, voiceEnabled, voiceLang]);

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
    if (voiceEnabled) speakRoom(id, true);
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
        {/* ROW 1: Camera View Switch | House Style Dropdown | Lighting Icons */}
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
                  <span className="hidden lg:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ROW 2: Customize Controls (left) | Guided Tour, Voice + Language & Utility Icons (right) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => {
                const next = !paintOpen;
                setPaintOpen(next);
                if (next) setArrangeOpen(false);
              }}
              title="Change live 3D wall paint colors"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                paintOpen || wallPaint
                  ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                  : 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Palette size={13} />
              <span className="hidden sm:inline">Paint</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !arrangeOpen;
                setArrangeOpen(next);
                if (next) {
                  setPaintOpen(false);
                  setFurnished(true);
                  const p = ARRANGE_PIECES.find((x) => x.id === selectedPiece);
                  if (p) teleport(p.spot);
                }
              }}
              title="Swap colors, move & rotate room furniture live"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                arrangeOpen
                  ? 'luxury-pill-ember bg-ember text-white shadow-sm'
                  : 'luxury-pill-idle bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Move size={13} />
              <span className="hidden sm:inline">Arrange</span>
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
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !autoTour;
                setAutoTour(next);
                if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                  setVoiceCaption('');
                }
              }}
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

            {/* Sleek combined Voice + Language Capsule */}
            <div className="luxury-time-switch inline-flex items-center gap-0.5 rounded-full bg-slate-100/90 p-0.5">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (next) {
                    if (!autoTour) {
                      setAutoTour(true);
                    } else {
                      speakRoom(activeSpot, true);
                    }
                  } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    setVoiceCaption('');
                  }
                }}
                title={voiceEnabled ? 'Mute voice narration' : 'Start Voice-Guided 3D Room Tour'}
                aria-label="Toggle voice-guided tour"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold transition ${
                  voiceEnabled
                    ? 'luxury-pill-active bg-sky-600 text-white shadow-sm'
                    : 'luxury-pill-idle text-slate-700 hover:bg-white'
                }`}
              >
                {voiceEnabled ? <Volume2 size={12.5} /> : <VolumeX size={12.5} />}
                <span className="hidden sm:inline">Voice</span>
              </button>

              <select
                aria-label="Voice tour language"
                title="Choose voice tour language (English / Tamil / Hindi)"
                value={voiceLang}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setVoiceLang(nextLang);
                  if (voiceEnabled) {
                    speakRoom(activeSpot, true, nextLang);
                  }
                }}
                className="luxury-style-select cursor-pointer bg-transparent px-2 py-1 text-[11px] font-extrabold outline-none"
              >
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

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

        {/* ROW 3: Single-Line Floor Tabs -> Rooms of Selected Floor ONLY */}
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

        {/* ROW 3 (Toggleable): Live Real-Time Wall Paint Swatches */}
        {paintOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                <Palette size={12.5} /> Wall Paint:
              </span>
              {WALL_PAINT_SWATCHES.map((sw) => {
                const active = wallPaint === sw.hex;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    title={`Paint walls ${sw.label}`}
                    aria-label={`Paint walls ${sw.label}`}
                    onClick={() => setWallPaint(sw.hex)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition hover:scale-105 active:scale-95 ${
                      active ? 'luxury-pill-active ring-2 ring-amber-300/70' : 'luxury-pill-idle'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/25 shadow-inner"
                      style={{ background: sw.preview }}
                    />
                    <span className="hidden md:inline">{sw.label}</span>
                  </button>
                );
              })}
            </div>
            {wallPaint && (
              <button
                type="button"
                onClick={() => setWallPaint(null)}
                className="luxury-pill-idle cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              >
                Reset
              </button>
            )}
          </div>
        )}

        {/* ROW 4 (Expandable): Live Furniture Swap & Arrange Controls */}
        {arrangeOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
            {/* Piece Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                <Sofa size={12.5} /> Piece:
              </span>
              {ARRANGE_PIECES.map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => {
                    setSelectedPiece(piece.id);
                    teleport(piece.spot);
                  }}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                    selectedPiece === piece.id ? 'luxury-pill-active' : 'luxury-pill-idle'
                  }`}
                >
                  {piece.label}
                </button>
              ))}
            </div>

            {/* Move + Rotate + Fabric Swap + Reset */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                title="Move Left"
                aria-label="Move furniture left"
                onClick={() => sceneRef.current?.moveFurniture(selectedPiece, -0.35, 0)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                title="Move Forward"
                aria-label="Move furniture forward"
                onClick={() => sceneRef.current?.moveFurniture(selectedPiece, 0, -0.35)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                title="Move Back"
                aria-label="Move furniture back"
                onClick={() => sceneRef.current?.moveFurniture(selectedPiece, 0, 0.35)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                title="Move Right"
                aria-label="Move furniture right"
                onClick={() => sceneRef.current?.moveFurniture(selectedPiece, 0.35, 0)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                title="Rotate Left 45°"
                aria-label="Rotate furniture left"
                onClick={() => sceneRef.current?.rotateFurniture(selectedPiece, -Math.PI / 4)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                title="Rotate Right 45°"
                aria-label="Rotate furniture right"
                onClick={() => sceneRef.current?.rotateFurniture(selectedPiece, Math.PI / 4)}
                className="luxury-pill-idle inline-flex cursor-pointer items-center justify-center rounded-full p-1.5"
              >
                <RotateCw size={13} />
              </button>

              <span className="mx-1 h-4 w-px bg-slate-300/40" />

              {FABRIC_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={`Fabric: ${sw.label}`}
                  aria-label={`Swap furniture fabric to ${sw.label}`}
                  onClick={() => {
                    setFabricColor(sw.hex);
                    sceneRef.current?.setFurnitureColor(sw.hex);
                  }}
                  className={`h-5 w-5 cursor-pointer rounded-full border transition hover:scale-115 ${
                    fabricColor === sw.hex
                      ? 'scale-110 border-white ring-2 ring-amber-400'
                      : 'border-white/40'
                  }`}
                  style={{ background: sw.preview }}
                />
              ))}

              <button
                type="button"
                onClick={() => {
                  setFabricColor(null);
                  sceneRef.current?.resetFurniture();
                }}
                className="luxury-pill-idle ml-1 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              >
                Reset
              </button>
            </div>
          </div>
        )}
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
          wallPaintColor={wallPaint}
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
            {voiceCaption
              ? voiceCaption
              : viewMode === 'drone'
              ? 'Overhead view of all 5 houses, traffic, bus stop, fountain & hills'
              : viewMode === 'orbit'
                ? `${activeStyle.tagline} · Drag to orbit, scroll to zoom`
                : currentRoom.tip}
          </p>
        </div>

        {/* Live Floating Voice Narration Caption Pill */}
        {voiceEnabled && voiceCaption && (
          <div className="glass-hud pointer-events-none absolute top-[62px] left-4 z-20 flex max-w-[min(560px,90%)] items-center gap-2 rounded-full border border-amber-300/45 bg-slate-950/80 px-4 py-1.5 text-[12px] font-semibold text-white shadow-2xl backdrop-blur-md">
            <Volume2 size={14} className="shrink-0 animate-pulse text-amber-300" />
            <span className="truncate">{voiceCaption}</span>
          </div>
        )}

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

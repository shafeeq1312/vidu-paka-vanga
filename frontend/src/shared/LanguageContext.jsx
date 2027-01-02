import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api';

export const LANG_OPTIONS = [
  { code: 'en', short: 'EN', label: 'English', profileLabel: 'English' },
  { code: 'ta', short: 'தமிழ்', label: 'தமிழ் (Tamil)', profileLabel: 'தமிழ் (Tamil)' },
  { code: 'hi', short: 'हिन्दी', label: 'हिन्दी (Hindi)', profileLabel: 'हिन्दी (Hindi)' },
];

export function profileLabelToLangCode(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('tamil') || s.includes('தமிழ்') || s === 'ta') return 'ta';
  if (s.includes('hindi') || s.includes('हिन्दी') || s === 'hi') return 'hi';
  return 'en';
}

const TRANSLATIONS = {
  en: {
    navHome: 'Home',
    navExplore: 'Explore',
    navStudio: 'AI Studio',
    navEnquiries: 'Enquiries',
    navSaved: 'Saved',
    navMyListings: 'My Houses',
    navAdmin: 'Admin',
    navUpload: 'Upload House',
    navLogin: 'Log in',
    navSignup: 'Sign up',
    navSignOut: 'Sign out',
    navLanguage: 'Language',
    profileTitle: 'Personal & Account Details',
    profileSubView: 'Your saved contact details and preferences.',
    profileSubEdit: 'Update your personal information below and save your changes.',
    editProfile: 'Edit Profile',
    profileUpdated: 'Profile updated successfully.',
  },
  ta: {
    navHome: 'முகப்பு',
    navExplore: 'தேடல்',
    navStudio: 'AI ஸ்டுடியோ',
    navEnquiries: 'விசாரணைகள்',
    navSaved: 'சேமித்தவை',
    navMyListings: 'என் வீடுகள்',
    navAdmin: 'நிர்வாகம்',
    navUpload: 'வீடு பதிவேற்று',
    navLogin: 'உள்நுழைக',
    navSignup: 'பதிவு செய்க',
    navSignOut: 'வெளியேறு',
    navLanguage: 'மொழி',
    profileTitle: 'தனிப்பட்ட & கணக்கு விவரங்கள்',
    profileSubView: 'உங்கள் சேமிக்கப்பட்ட தொடர்பு மற்றும் விருப்ப விவரங்கள்.',
    profileSubEdit: 'உங்கள் விவரங்களை மாற்றி சேமிக்கவும்.',
    editProfile: 'சுயவிவரம் திருத்து',
    profileUpdated: 'சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது.',
  },
  hi: {
    navHome: 'होम',
    navExplore: 'खोजें',
    navStudio: 'AI स्टूडियो',
    navEnquiries: 'पूछताछ',
    navSaved: 'सहेजे गए',
    navMyListings: 'मेरे घर',
    navAdmin: 'एडमिन',
    navUpload: 'घर जोड़ें',
    navLogin: 'लॉग इन',
    navSignup: 'साइन अप',
    navSignOut: 'लॉग आउट',
    navLanguage: 'भाषा',
    profileTitle: 'व्यक्तिगत और खाता विवरण',
    profileSubView: 'आपकी सहेजी गई संपर्क जानकारी और प्राथमिकताएं।',
    profileSubEdit: 'नीचे अपनी जानकारी अपडेट करें और सहेजें।',
    editProfile: 'प्रोफ़ाइल संपादित करें',
    profileUpdated: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हुई।',
  },
};

const STORAGE_KEY = 'nestview_lang';
const CACHE_KEY_PREFIX = 'nestview_tr_v1_';

const ORIGINAL_TEXT_NODE = new WeakMap();
const ORIGINAL_PLACEHOLDER = new WeakMap();
const IN_FLIGHT_KEYS = new Set();

function loadLangCache(lang) {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${lang}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLangCache(lang, cacheObj) {
  try {
    // Keep cache compact (~1500 latest entries)
    const keys = Object.keys(cacheObj);
    if (keys.length > 1500) {
      const trimmed = {};
      keys.slice(-1200).forEach((k) => {
        trimmed[k] = cacheObj[k];
      });
      localStorage.setItem(`${CACHE_KEY_PREFIX}${lang}`, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(`${CACHE_KEY_PREFIX}${lang}`, JSON.stringify(cacheObj));
  } catch {
    // ignore storage quota errors
  }
}

const SKIP_EXACT = new Set([
  'NestView',
  'EN',
  'தமிழ்',
  'हिन्दी',
  'English',
  'தமிழ் (Tamil)',
  'हिन्दी (Hindi)',
  '3D',
  '360°',
  'AI',
  'EMI',
  'BHK',
  'OK',
]);

function shouldSkipText(trimmed) {
  if (!trimmed || trimmed.length < 2 || trimmed.length > 380) return true;
  if (SKIP_EXACT.has(trimmed)) return true;
  if (!/[A-Za-z]/.test(trimmed)) return true;
  // Skip emails & URLs & pure time/units
  if (/^\S+@\S+\.\S+$/.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^\d[\d,.\s/₹+-]*[A-Za-z°%]*$/.test(trimmed) && trimmed.length <= 12) return true;
  return false;
}

function shouldSkipElement(el) {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'TEXTAREA' ||
    tag === 'OPTION'
  ) {
    return true;
  }
  if (el.closest?.('.nav-lang-menu') || el.closest?.('[data-no-translate]')) {
    return true;
  }
  return false;
}

function collectAndApply(root, lang, cacheObj) {
  if (!root || typeof document === 'undefined') return [];
  const missing = [];

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (shouldSkipElement(parent)) continue;

    if (!ORIGINAL_TEXT_NODE.has(node)) {
      ORIGINAL_TEXT_NODE.set(node, node.nodeValue || '');
    }
    const orig = ORIGINAL_TEXT_NODE.get(node);
    const trimmed = orig.trim();

    if (lang === 'en') {
      if (node.nodeValue !== orig) node.nodeValue = orig;
      continue;
    }

    if (shouldSkipText(trimmed)) continue;

    const cached = cacheObj[trimmed];
    if (cached) {
      const leading = orig.match(/^\s*/)?.[0] || '';
      const trailing = orig.match(/\s*$/)?.[0] || '';
      const nextVal = `${leading}${cached}${trailing}`;
      if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
    } else if (!IN_FLIGHT_KEYS.has(`${lang}::${trimmed}`)) {
      missing.push(trimmed);
    }
  }

  const inputs = root.querySelectorAll?.('input[placeholder], textarea[placeholder]') || [];
  inputs.forEach((el) => {
    if (el.closest?.('.nav-lang-menu')) return;
    if (!ORIGINAL_PLACEHOLDER.has(el)) {
      ORIGINAL_PLACEHOLDER.set(el, el.getAttribute('placeholder') || '');
    }
    const orig = ORIGINAL_PLACEHOLDER.get(el);
    const trimmed = orig.trim();

    if (lang === 'en') {
      if (el.getAttribute('placeholder') !== orig) el.setAttribute('placeholder', orig);
      return;
    }

    if (shouldSkipText(trimmed)) return;

    const cached = cacheObj[trimmed];
    if (cached) {
      if (el.getAttribute('placeholder') !== cached) el.setAttribute('placeholder', cached);
    } else if (!IN_FLIGHT_KEYS.has(`${lang}::${trimmed}`)) {
      missing.push(trimmed);
    }
  });

  return [...new Set(missing)];
}

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (k) => TRANSLATIONS.en[k] || k,
  options: LANG_OPTIONS,
  translating: false,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ta' || saved === 'hi') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });
  const [translating, setTranslating] = useState(false);

  const setLang = (next) => {
    const code = next === 'ta' || next === 'hi' ? next : 'en';
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;

    let cancelled = false;
    const cacheObj = lang === 'en' ? {} : loadLangCache(lang);

    const runTranslatePass = async () => {
      if (cancelled) return;
      const missing = collectAndApply(document.body, lang, cacheObj);
      if (lang === 'en' || missing.length === 0) return;

      // Batch requests of up to 80 unique visible strings per call
      const chunks = [];
      for (let i = 0; i < missing.length; i += 80) {
        chunks.push(missing.slice(i, i + 80));
      }

      setTranslating(true);
      try {
        for (const chunk of chunks) {
          if (cancelled) break;
          chunk.forEach((txt) => IN_FLIGHT_KEYS.add(`${lang}::${txt}`));
          try {
            const res = await apiRequest('/api/translate', {
              method: 'POST',
              body: { targetLang: lang, texts: chunk },
            });
            const map = res?.translations || {};
            Object.entries(map).forEach(([src, dst]) => {
              if (dst && typeof dst === 'string') {
                cacheObj[src] = dst;
              }
            });
            saveLangCache(lang, cacheObj);
            if (!cancelled) {
              collectAndApply(document.body, lang, cacheObj);
            }
          } catch {
            // keep existing text on network error
          } finally {
            chunk.forEach((txt) => IN_FLIGHT_KEYS.delete(`${lang}::${txt}`));
          }
        }
      } finally {
        if (!cancelled) setTranslating(false);
      }
    };

    runTranslatePass();

    if (lang === 'en') return () => { cancelled = true; };

    let timer = 0;
    const observer = new MutationObserver(() => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(runTranslatePass, 260);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      translating,
      options: LANG_OPTIONS,
      t: (key, fallback) =>
        TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key,
    }),
    [lang, translating]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

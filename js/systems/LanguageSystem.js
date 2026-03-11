/* ============================================================
   LanguageSystem.js (js/systems/) — i18n / Localisation
   Dynamic language switching between English & Hindi.
   Provides translation lookup, bilingual word pairs, and
   content helpers used by all game modules.
   ============================================================ */
"use strict";

window.LanguageSystem = (function () {
  // ── Supported languages ───────────────────────────────────────
  const LANGUAGES = {
    "en-US": { code: "en-US", name: "English", flag: "🇺🇸", dir: "ltr" },
    "hi-IN": { code: "hi-IN", name: "हिंदी", flag: "🇮🇳", dir: "ltr" },
  };

  let _current = "en-US";
  let _data = {}; // loaded language packs
  let _watchers = []; // [fn(lang, data)]

  // ── Init ─────────────────────────────────────────────────────
  function init(lang) {
    // Load language packs if available via global LANG_ vars
    if (window.LANG_EN) _data["en-US"] = window.LANG_EN;
    if (window.LANG_HI) _data["hi-IN"] = window.LANG_HI;
    setLanguage(lang || localStorage.getItem("kla_lang") || "en-US");
  }

  // ── Set language ──────────────────────────────────────────────
  function setLanguage(lang) {
    if (!LANGUAGES[lang]) {
      console.warn(
        `[LanguageSystem] Unknown language: "${lang}". Falling back to en-US.`,
      );
      lang = "en-US";
    }
    const prev = _current;
    _current = lang;
    localStorage.setItem("kla_lang", lang);

    // Notify all watchers
    _watchers.forEach((fn) => {
      try {
        fn(lang, get());
      } catch (e) {}
    });

    // Emit event
    if (window.EventBus)
      EventBus.emit && EventBus.emit("LANG_CHANGED", { lang, prev });

    // Re-render document lang attribute
    document.documentElement.lang = lang.split("-")[0];

    return lang;
  }

  // ── Get current language data ─────────────────────────────────
  function get(lang) {
    const key = lang || _current;
    // Try loaded data first
    if (_data[key]) return _data[key];
    // Fall back to global vars
    if (key === "hi-IN" && window.LANG_HI) return window.LANG_HI;
    if (window.LANG_EN) return window.LANG_EN;
    return {};
  }

  function getCurrent() {
    return _current;
  }
  function isHindi() {
    return _current === "hi-IN";
  }
  function isEnglish() {
    return _current === "en-US";
  }

  // ── Translation lookup with fallback ─────────────────────────
  /**
   * Translate a dot-path key, e.g. "ui.playNow".
   * Falls back to English if key missing in current lang.
   * @param {string} key      dot-separated path
   * @param {object} [vars]   replacement variables { name: "Dino" }
   */
  function t(key, vars) {
    const val = _resolve(get(), key) ?? _resolve(get("en-US"), key) ?? key;
    if (typeof val !== "string") return String(val ?? key);
    if (!vars) return val;
    return val.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
  }

  function _resolve(obj, path) {
    return path
      .split(".")
      .reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
  }

  // ── Bilingual word pairs ───────────────────────────────────────
  /**
   * English–Hindi vocabulary (used by bilingual mode games).
   * Returns { en, hi, emoji } for a given key.
   */
  const BILINGUAL = {
    apple: { en: "Apple", hi: "सेब", emoji: "🍎" },
    banana: { en: "Banana", hi: "केला", emoji: "🍌" },
    mango: { en: "Mango", hi: "आम", emoji: "🥭" },
    cat: { en: "Cat", hi: "बिल्ली", emoji: "🐱" },
    dog: { en: "Dog", hi: "कुत्ता", emoji: "🐶" },
    elephant: { en: "Elephant", hi: "हाथी", emoji: "🐘" },
    lion: { en: "Lion", hi: "शेर", emoji: "🦁" },
    sun: { en: "Sun", hi: "सूरज", emoji: "☀️" },
    moon: { en: "Moon", hi: "चाँद", emoji: "🌙" },
    water: { en: "Water", hi: "पानी", emoji: "💧" },
    fire: { en: "Fire", hi: "आग", emoji: "🔥" },
    tree: { en: "Tree", hi: "पेड़", emoji: "🌳" },
    flower: { en: "Flower", hi: "फूल", emoji: "🌸" },
    bird: { en: "Bird", hi: "पक्षी", emoji: "🐦" },
    fish: { en: "Fish", hi: "मछली", emoji: "🐟" },
    one: { en: "One", hi: "एक", emoji: "1️⃣" },
    two: { en: "Two", hi: "दो", emoji: "2️⃣" },
    three: { en: "Three", hi: "तीन", emoji: "3️⃣" },
    four: { en: "Four", hi: "चार", emoji: "4️⃣" },
    five: { en: "Five", hi: "पाँच", emoji: "5️⃣" },
    red: { en: "Red", hi: "लाल", emoji: "🔴" },
    blue: { en: "Blue", hi: "नीला", emoji: "🔵" },
    green: { en: "Green", hi: "हरा", emoji: "🟢" },
    yellow: { en: "Yellow", hi: "पीला", emoji: "🟡" },
    circle: { en: "Circle", hi: "गोला", emoji: "⭕" },
    square: { en: "Square", hi: "वर्ग", emoji: "🟥" },
    star: { en: "Star", hi: "तारा", emoji: "⭐" },
    heart: { en: "Heart", hi: "दिल", emoji: "❤️" },
    house: { en: "House", hi: "घर", emoji: "🏠" },
    school: { en: "School", hi: "स्कूल", emoji: "🏫" },
  };

  function getBilingualWord(key) {
    return BILINGUAL[key] || null;
  }
  function getBilingualList() {
    return { ...BILINGUAL };
  }

  /**
   * Get translated word in current language.
   * @param {string} key  e.g. "apple"
   * @returns {string}
   */
  function translate(key) {
    const pair = BILINGUAL[key.toLowerCase()];
    if (!pair) return key;
    return _current === "hi-IN" ? pair.hi : pair.en;
  }

  // ── Hindi alphabet data ───────────────────────────────────────
  const HINDI_ALPHA = [
    { letter: "अ", word: "अनार", emoji: "🍎", roman: "a" },
    { letter: "आ", word: "आम", emoji: "🥭", roman: "aa" },
    { letter: "इ", word: "इमली", emoji: "🌿", roman: "i" },
    { letter: "ई", word: "ईंट", emoji: "🧱", roman: "ee" },
    { letter: "उ", word: "उल्लू", emoji: "🦉", roman: "u" },
    { letter: "ऊ", word: "ऊँट", emoji: "🐪", roman: "oo" },
    { letter: "ए", word: "एड़ी", emoji: "👣", roman: "e" },
    { letter: "ओ", word: "ओखली", emoji: "🪨", roman: "o" },
    { letter: "क", word: "कबूतर", emoji: "🕊️", roman: "ka" },
    { letter: "ख", word: "खरगोश", emoji: "🐰", roman: "kha" },
    { letter: "ग", word: "गाय", emoji: "🐄", roman: "ga" },
    { letter: "घ", word: "घड़ी", emoji: "⏰", roman: "gha" },
    { letter: "च", word: "चाँद", emoji: "🌙", roman: "cha" },
    { letter: "छ", word: "छतरी", emoji: "☂️", roman: "chha" },
    { letter: "ज", word: "जहाज", emoji: "✈️", roman: "ja" },
    { letter: "झ", word: "झंडा", emoji: "🚩", roman: "jha" },
    { letter: "ट", word: "टमाटर", emoji: "🍅", roman: "ta" },
    { letter: "ड", word: "डमरू", emoji: "🥁", roman: "da" },
    { letter: "त", word: "तितली", emoji: "🦋", roman: "ta" },
    { letter: "द", word: "दरवाजा", emoji: "🚪", roman: "da" },
    { letter: "न", word: "नल", emoji: "🚿", roman: "na" },
    { letter: "प", word: "पतंग", emoji: "🪁", roman: "pa" },
    { letter: "फ", word: "फूल", emoji: "🌸", roman: "pha" },
    { letter: "ब", word: "बकरी", emoji: "🐐", roman: "ba" },
    { letter: "भ", word: "भालू", emoji: "🐻", roman: "bha" },
    { letter: "म", word: "मछली", emoji: "🐟", roman: "ma" },
    { letter: "य", word: "यान", emoji: "🚀", roman: "ya" },
    { letter: "र", word: "राजा", emoji: "👑", roman: "ra" },
    { letter: "ल", word: "लड्डू", emoji: "🍮", roman: "la" },
    { letter: "व", word: "वन", emoji: "🌳", roman: "va" },
    { letter: "स", word: "सेब", emoji: "🍎", roman: "sa" },
    { letter: "ह", word: "हाथी", emoji: "🐘", roman: "ha" },
  ];

  function getHindiAlphabet() {
    return [...HINDI_ALPHA];
  }

  // ── Register a language pack ──────────────────────────────────
  function register(code, data) {
    _data[code] = data;
    if (
      window[
        `LANG_${code.replace("-", "_").replace("US", "EN").replace("IN", "HI")}`
      ]
    ) {
      // Already registered via global var, merge
      _data[code] = { ..._data[code], ...data };
    }
  }

  // ── Watch language changes ────────────────────────────────────
  function onChange(fn) {
    _watchers.push(fn);
    return () => {
      _watchers = _watchers.filter((f) => f !== fn);
    };
  }

  // ── Language UI helpers ───────────────────────────────────────
  function getSupportedLanguages() {
    return { ...LANGUAGES };
  }

  function getLanguageInfo(code) {
    return LANGUAGES[code || _current] || LANGUAGES["en-US"];
  }

  /**
   * Generate language toggle HTML.
   * @param {string} [currentLang]
   * @returns {string} HTML string
   */
  function renderToggle(currentLang) {
    const cur = currentLang || _current;
    return Object.values(LANGUAGES)
      .map(
        (l) => `
      <button
        class="lang-btn ${cur === l.code ? "lang-btn-active" : ""}"
        onclick="LanguageSystem.setLanguage('${l.code}')"
        aria-pressed="${cur === l.code}"
        title="${l.name}">
        ${l.flag} ${l.name}
      </button>
    `,
      )
      .join("");
  }

  // Public API
  return {
    init,
    setLanguage,
    get,
    getCurrent,
    isHindi,
    isEnglish,
    t,
    translate,
    getBilingualWord,
    getBilingualList,
    getHindiAlphabet,
    register,
    onChange,
    getSupportedLanguages,
    getLanguageInfo,
    renderToggle,
    LANGUAGES,
    BILINGUAL,
  };
})();

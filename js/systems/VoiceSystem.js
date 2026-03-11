/* ============================================================
   VoiceSystem.js (js/systems/) — Speech Synthesis Engine
   Full Web Speech API wrapper with queue, multi-language
   support, letter & word pronunciation helpers, and audio
   tone generation via AudioContext.
   ============================================================ */
"use strict";

window.VoiceSystem = (function () {
  let _enabled = true;
  let _lang = "en-US";
  let _rate = 0.85; // slower for young learners
  let _pitch = 1.1; // slightly warmer tone
  let _voice = null;
  let _voices = [];
  let _queue = [];
  let _speaking = false;

  // ── Init ─────────────────────────────────────────────────────
  function init(lang) {
    if (lang) _lang = lang;
    if (!window.speechSynthesis) {
      console.warn(
        "[VoiceSystem] SpeechSynthesis not supported in this browser.",
      );
      return;
    }
    _loadVoices();
    window.speechSynthesis.onvoiceschanged = _loadVoices;
  }

  function _loadVoices() {
    _voices = window.speechSynthesis.getVoices();
    _pickVoice(_lang);
  }

  function _pickVoice(lang) {
    const code = lang.split("-")[0];
    _voice =
      _voices.find((v) => v.lang === lang) ||
      _voices.find((v) => v.lang.startsWith(code)) ||
      _voices[0] ||
      null;
  }

  // ── Core speak ───────────────────────────────────────────────
  /**
   * Speak a string immediately (interrupts current speech).
   * @param {string} text
   * @param {object} [opts] { lang, rate, pitch, volume, interrupt }
   */
  function speak(text, opts = {}) {
    if (!_enabled || !window.speechSynthesis || !text) return;

    const lang = opts.lang || _lang;
    const rate = opts.rate ?? _rate;
    const pitch = opts.pitch ?? _pitch;
    const vol = opts.volume ?? 1;
    const inter = opts.interrupt !== false;

    if (inter) window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = vol;

    const v =
      _voices.find((v) => v.lang === lang) ||
      _voices.find((v) => v.lang.startsWith(lang.split("-")[0])) ||
      _voice;
    if (v) utter.voice = v;

    utter.onend = () => {
      _speaking = false;
      _processQueue();
    };
    utter.onerror = () => {
      _speaking = false;
    };

    _speaking = true;
    window.speechSynthesis.speak(utter);
  }

  // ── Queue (non-interrupting sequential speech) ────────────────
  function queue(text, opts = {}) {
    _queue.push({ text, opts });
    if (!_speaking) _processQueue();
  }

  function _processQueue() {
    if (_queue.length === 0) return;
    const { text, opts } = _queue.shift();
    speak(text, { ...opts, interrupt: false });
  }

  function clearQueue() {
    _queue = [];
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    _speaking = false;
  }

  // ── Domain helpers ────────────────────────────────────────────

  /** Speak a letter with its associated word: "A… for Apple" */
  function speakLetter(letter, lang) {
    const l = lang || _lang;
    const data =
      l === "hi-IN" && window.LANG_HI ? window.LANG_HI : window.LANG_EN || {};
    const entry =
      data.alphabet && data.alphabet.words && data.alphabet.words[letter];
    if (entry) speak(`${letter}… for ${entry.word}`, { lang: l });
    else speak(letter, { lang: l });
  }

  /** Speak a number with its word name */
  function speakNumber(n, lang) {
    const l = lang || _lang;
    const data =
      l === "hi-IN" && window.LANG_HI ? window.LANG_HI : window.LANG_EN || {};
    const word = data.numbers && data.numbers.words && data.numbers.words[n];
    if (word) speak(`${n}… ${word}`, { lang: l });
    else speak(String(n), { lang: l });
  }

  /** Speak any word */
  function speakWord(word, lang) {
    speak(word, { lang: lang || _lang });
  }

  /** Speak guide / instruction text (slower, clear) */
  function speakGuide(text, lang) {
    speak(text, { lang: lang || _lang, rate: 0.78, pitch: 1.05 });
  }

  /** Random correct-answer praise message */
  function speakCorrect(lang) {
    const l = lang || _lang;
    const data =
      l === "hi-IN" && window.LANG_HI ? window.LANG_HI : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.correct) || ["Great job!"];
    speak(msgs[Math.floor(Math.random() * msgs.length)], {
      lang: l,
      pitch: 1.3,
    });
  }

  /** Random wrong-answer encouragement */
  function speakWrong(lang) {
    const l = lang || _lang;
    const data =
      l === "hi-IN" && window.LANG_HI ? window.LANG_HI : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.wrong) || ["Try again!"];
    speak(msgs[Math.floor(Math.random() * msgs.length)], { lang: l });
  }

  /** Celebration message */
  function speakCelebrate(lang) {
    const l = lang || _lang;
    const data =
      l === "hi-IN" && window.LANG_HI ? window.LANG_HI : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.celebrate) || ["You did it!"];
    speak(msgs[Math.floor(Math.random() * msgs.length)], {
      lang: l,
      pitch: 1.4,
      rate: 1,
    });
  }

  // ── AudioContext tones (no network required) ──────────────────
  function _tone(freq = 880, dur = 0.15, type = "sine", vol = 0.3) {
    if (!_enabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur);
    } catch {
      /* AudioContext may be blocked by browser */
    }
  }

  /** Happy ascending arpeggio — correct answer */
  function playCorrectSound() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => _tone(f, 0.12, "sine", 0.25), i * 80),
    );
  }

  /** Soft descending — wrong answer */
  function playWrongSound() {
    [400, 330].forEach((f, i) =>
      setTimeout(() => _tone(f, 0.18, "square", 0.15), i * 150),
    );
  }

  /** Star sparkle */
  function playStarSound() {
    [880, 1100, 1320].forEach((f, i) =>
      setTimeout(() => _tone(f, 0.1, "triangle", 0.2), i * 60),
    );
  }

  /** Level-up fanfare */
  function playLevelUpSound() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      setTimeout(() => _tone(f, 0.2, "sine", 0.3), i * 100),
    );
  }

  /** UI click tick */
  function playClickSound() {
    _tone(800, 0.05, "sine", 0.15);
  }

  /** Badge/reward collect */
  function playRewardSound() {
    _tone(1000, 0.08, "triangle", 0.25);
    setTimeout(() => _tone(1200, 0.12, "triangle", 0.3), 80);
  }

  // ── Settings ──────────────────────────────────────────────────
  function setEnabled(v) {
    _enabled = v;
    if (!v) window.speechSynthesis && window.speechSynthesis.cancel();
  }
  function setLanguage(l) {
    _lang = l;
    _pickVoice(l);
  }
  function setRate(r) {
    _rate = r;
  }
  function setPitch(p) {
    _pitch = p;
  }
  function isEnabled() {
    return _enabled;
  }
  function getLanguage() {
    return _lang;
  }

  // Public API
  return {
    init,
    speak,
    queue,
    clearQueue,
    speakLetter,
    speakNumber,
    speakWord,
    speakGuide,
    speakCorrect,
    speakWrong,
    speakCelebrate,
    playCorrectSound,
    playWrongSound,
    playStarSound,
    playLevelUpSound,
    playClickSound,
    playRewardSound,
    setEnabled,
    setLanguage,
    setRate,
    setPitch,
    isEnabled,
    getLanguage,
  };
})();

/**
 * Voice System — Web Speech Synthesis Engine
 * Handles all spoken audio: letters, words, feedback, and instructions
 */
window.VoiceSystem = (function () {
  "use strict";

  let _enabled = true;
  let _lang = "en-US";
  let _voice = null;
  let _voices = [];
  let _queue = [];
  let _speaking = false;

  // Initialize and load available voices
  function init() {
    if (!window.speechSynthesis) {
      console.warn("VoiceSystem: SpeechSynthesis not supported");
      return;
    }
    _voices = window.speechSynthesis.getVoices();
    // Chrome loads voices async
    window.speechSynthesis.onvoiceschanged = () => {
      _voices = window.speechSynthesis.getVoices();
      _selectVoice();
    };
    _selectVoice();
  }

  // Pick the best available voice for the language
  function _selectVoice(lang) {
    const target = lang || _lang;
    const matching = _voices.filter((v) =>
      v.lang.startsWith(target.split("-")[0]),
    );
    _voice = matching[0] || _voices[0] || null;
  }

  // Speak any text string
  function speak(text, options = {}) {
    if (!_enabled || !window.speechSynthesis || !text) return;

    const lang = options.lang || _lang;
    const rate = options.rate || 0.85; // slower for kids
    const pitch = options.pitch || 1.1; // slightly higher / friendlier
    const vol = options.volume !== undefined ? options.volume : 1;

    // Cancel any current speech
    if (options.interrupt !== false) {
      window.speechSynthesis.cancel();
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = vol;

    // Pick voice for language
    const v = _voices.find((v) => v.lang.startsWith(lang.split("-")[0]));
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

  // Queue speeches so they play one after another
  function queue(text, options = {}) {
    _queue.push({ text, options });
    if (!_speaking) _processQueue();
  }

  function _processQueue() {
    if (_queue.length === 0) return;
    const { text, options } = _queue.shift();
    speak(text, { ...options, interrupt: false });
  }

  // Speak a letter with its alphabet word
  function speakLetter(letter, lang) {
    const useLang = lang || _lang;
    const data = useLang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const entry = data.alphabet.words[letter];
    if (entry) {
      speak(`${letter}... for ${entry.word}`, { lang: useLang });
    } else {
      speak(letter, { lang: useLang });
    }
  }

  // Speak a number and its word
  function speakNumber(n, lang) {
    const useLang = lang || _lang;
    const data = useLang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const word = data.numbers.words[n];
    if (word) speak(`${n}... ${word}`, { lang: useLang });
    else speak(String(n), { lang: useLang });
  }

  // Speak a word
  function speakWord(word, lang) {
    speak(word, { lang: lang || _lang });
  }

  // Feedback sounds (synthesized voices as fallback when audio not available)
  function speakCorrect(lang) {
    const data = (lang || _lang) === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.correct;
    speak(msgs[Math.floor(Math.random() * msgs.length)], {
      lang: lang || _lang,
      pitch: 1.3,
    });
  }

  function speakWrong(lang) {
    const data = (lang || _lang) === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.wrong;
    speak(msgs[Math.floor(Math.random() * msgs.length)], {
      lang: lang || _lang,
    });
  }

  function speakCelebrate(lang) {
    const data = (lang || _lang) === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.celebrate;
    speak(msgs[Math.floor(Math.random() * msgs.length)], {
      lang: lang || _lang,
      pitch: 1.4,
      rate: 1,
    });
  }

  function speakGuide(text, lang) {
    speak(text, { lang: lang || _lang, rate: 0.8 });
  }

  // Generate a short beep using AudioContext
  function playTone(freq = 880, duration = 0.15, type = "sine", vol = 0.3) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      /* AudioContext may be blocked */
    }
  }

  // Happy ascending arpeggio for correct answer
  function playCorrectSound() {
    if (!_enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.12, "sine", 0.25), i * 80);
    });
  }

  // Soft descending for wrong answer
  function playWrongSound() {
    if (!_enabled) return;
    [400, 330].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, "square", 0.15), i * 150);
    });
  }

  // Star collect sparkle
  function playStarSound() {
    if (!_enabled) return;
    [880, 1100, 1320].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.1, "triangle", 0.2), i * 60);
    });
  }

  // Level up fanfare
  function playLevelUpSound() {
    if (!_enabled) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.2, "sine", 0.3), i * 100);
    });
  }

  // Coin / reward collect
  function playRewardSound() {
    if (!_enabled) return;
    playTone(1000, 0.08, "triangle", 0.25);
    setTimeout(() => playTone(1200, 0.12, "triangle", 0.3), 80);
  }

  // Button click
  function playClickSound() {
    if (!_enabled) return;
    playTone(600, 0.06, "square", 0.1);
  }

  // Setters
  function setEnabled(val) {
    _enabled = val;
  }
  function setLanguage(lang) {
    _lang = lang;
    _selectVoice(lang);
  }
  function isEnabled() {
    return _enabled;
  }
  function toggleSound() {
    _enabled = !_enabled;
    return _enabled;
  }

  return {
    init,
    speak,
    queue,
    speakLetter,
    speakNumber,
    speakWord,
    speakCorrect,
    speakWrong,
    speakCelebrate,
    speakGuide,
    playCorrectSound,
    playWrongSound,
    playStarSound,
    playLevelUpSound,
    playRewardSound,
    playClickSound,
    setEnabled,
    setLanguage,
    isEnabled,
    toggleSound,
  };
})();

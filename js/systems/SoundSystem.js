/* ============================================================
   SoundSystem.js (js/systems/) — Audio Manager
   Generates all UI sounds using the Web Audio API.
   No external files needed — all tones procedural.
   Provides: UI ticks, correct/wrong feedback, star collect,
   level-up fanfare, countdown beeps, and ambient loops.
   ============================================================ */
"use strict";

window.SoundSystem = (function () {
  let _enabled = true;
  let _volume = 0.5; // master volume 0-1
  let _ctx = null; // AudioContext (lazy init)
  let _master = null; // master gain node

  // ── Lazy AudioContext ─────────────────────────────────────────
  function _getCtx() {
    if (_ctx && _ctx.state !== "closed") return _ctx;
    try {
      _ctx = new (window.AudioContext || window.webkitAudioContext)();
      _master = _ctx.createGain();
      _master.gain.value = _volume;
      _master.connect(_ctx.destination);
      return _ctx;
    } catch {
      return null;
    }
  }

  function _resume() {
    const ctx = _getCtx();
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // ── Core tone generator ───────────────────────────────────────
  /**
   * Play a single tone.
   * @param {number} freq     Hz
   * @param {number} dur      seconds
   * @param {string} type     OscillatorType: "sine"|"square"|"triangle"|"sawtooth"
   * @param {number} vol      0-1
   * @param {number} [delay]  seconds from now
   */
  function tone(freq, dur, type = "sine", vol = 0.3, delay = 0) {
    if (!_enabled) return;
    const ctx = _resume();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(_master);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + delay + dur,
    );

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + dur + 0.05);
  }

  /**
   * Play multiple tones as an arpeggio.
   * @param {number[]} freqs   array of Hz values
   * @param {number}   dur     each note duration (s)
   * @param {number}   gap     gap between notes (s)
   * @param {string}   type
   * @param {number}   vol
   */
  function arpeggio(freqs, dur = 0.12, gap = 0.08, type = "sine", vol = 0.25) {
    freqs.forEach((f, i) => tone(f, dur, type, vol, i * gap));
  }

  // ── Preset sounds ─────────────────────────────────────────────

  /** Short UI button click */
  function playClick() {
    tone(800, 0.05, "sine", 0.18);
  }

  /** Correct answer — happy ascending arpeggio */
  function playCorrect() {
    arpeggio([523, 659, 784, 1047], 0.12, 0.08, "sine", 0.25);
  }

  /** Wrong answer — descending minor */
  function playWrong() {
    arpeggio([400, 330], 0.18, 0.15, "square", 0.15);
  }

  /** Star collected — bright sparkle */
  function playStar() {
    arpeggio([880, 1100, 1320], 0.1, 0.06, "triangle", 0.22);
  }

  /** Level-up fanfare */
  function playLevelUp() {
    arpeggio([523, 659, 784, 1047, 1319], 0.2, 0.1, "sine", 0.3);
    // Final chord
    setTimeout(() => {
      tone(523, 0.5, "sine", 0.15, 0);
      tone(659, 0.5, "sine", 0.15, 0);
      tone(784, 0.5, "sine", 0.15, 0);
    }, 600);
  }

  /** Badge earned */
  function playBadge() {
    arpeggio([659, 784, 1047, 1319, 1568], 0.15, 0.09, "sine", 0.22);
  }

  /** Reward / coin collect */
  function playReward() {
    tone(1000, 0.08, "triangle", 0.25, 0.0);
    tone(1200, 0.12, "triangle", 0.28, 0.08);
  }

  /** Countdown tick (e.g., 3-2-1) */
  function playCountdown(n) {
    const f = n === 1 ? 880 : n === 2 ? 660 : 523;
    tone(f, 0.12, "sine", 0.3);
  }

  /** Timer urgent (<= 5s left) */
  function playTimerWarning() {
    tone(880, 0.08, "sine", 0.35);
  }

  /** Game over / time's up */
  function playTimeUp() {
    arpeggio([523, 415, 330, 262], 0.22, 0.12, "sawtooth", 0.18);
  }

  /** Pop effect (correct match / balloon) */
  function playPop() {
    tone(600, 0.06, "square", 0.2, 0.0);
    tone(1200, 0.08, "triangle", 0.12, 0.04);
  }

  /** Card flip */
  function playFlip() {
    tone(440, 0.08, "triangle", 0.15);
    tone(550, 0.06, "triangle", 0.1, 0.04);
  }

  /** Match found (memory game) */
  function playMatch() {
    arpeggio([659, 784, 1047], 0.14, 0.07, "sine", 0.22);
  }

  /** Swish / whoosh */
  function playSwish() {
    const ctx = _resume();
    if (!ctx) return;
    const bufSize = ctx.sampleRate * 0.12;
    const buff = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buff.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    src.buffer = buff;
    filt.type = "bandpass";
    filt.frequency.value = 1200;
    src.connect(filt);
    filt.connect(gain);
    gain.connect(_master);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    src.start();
    src.stop(ctx.currentTime + 0.13);
  }

  // ── Sequence helpers ──────────────────────────────────────────
  /** Play 3-2-1 countdown */
  function playCountdownSequence(onDone) {
    [3, 2, 1].forEach((n, i) => {
      setTimeout(() => playCountdown(n), i * 700);
    });
    if (onDone) setTimeout(onDone, 2100);
  }

  // ── Settings ──────────────────────────────────────────────────
  function setEnabled(v) {
    _enabled = !!v;
  }
  function setVolume(v) {
    _volume = Math.max(0, Math.min(1, v));
    if (_master) _master.gain.value = _volume;
  }
  function isEnabled() {
    return _enabled && !!_getCtx();
  }
  function getVolume() {
    return _volume;
  }

  /** Resume AudioContext after user gesture (call from first click) */
  function unlock() {
    _resume();
  }

  // Public API
  return {
    tone,
    arpeggio,
    playClick,
    playCorrect,
    playWrong,
    playStar,
    playLevelUp,
    playBadge,
    playReward,
    playCountdown,
    playCountdownSequence,
    playTimerWarning,
    playTimeUp,
    playPop,
    playFlip,
    playMatch,
    playSwish,
    setEnabled,
    setVolume,
    isEnabled,
    getVolume,
    unlock,
    // Aliases matching VoiceSystem API
    playCorrectSound: playCorrect,
    playWrongSound: playWrong,
    playStarSound: playStar,
    playLevelUpSound: playLevelUp,
    playClickSound: playClick,
    playRewardSound: playReward,
  };
})();

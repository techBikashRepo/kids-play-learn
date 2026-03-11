/* ============================================================
   EventBus.js — Global Publish/Subscribe Event System
   Decouples game modules with typed events
   ============================================================ */
"use strict";

window.EventBus = (function () {
  // All registered listeners: { eventName: [cb, cb, ...] }
  const _listeners = {};

  // History of recent events (useful for debugging)
  const _history = [];
  const MAX_HISTORY = 50;

  // ── Core API ────────────────────────────────────────────────

  /**
   * Subscribe to an event.
   * @param {string}   event   - Event name (use EventBus.Events constants)
   * @param {Function} callback - Handler fn(payload)
   * @returns {Function} unsubscribe function
   */
  function on(event, callback) {
    if (typeof callback !== "function") {
      console.warn(`[EventBus] on("${event}"): callback must be a function`);
      return () => {};
    }
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(callback);
    // Return an unsubscribe function
    return () => off(event, callback);
  }

  /**
   * Subscribe once — auto-removes after first fire.
   * @param {string}   event
   * @param {Function} callback
   */
  function once(event, callback) {
    const wrapper = (payload) => {
      callback(payload);
      off(event, wrapper);
    };
    return on(event, wrapper);
  }

  /**
   * Unsubscribe a callback from an event.
   */
  function off(event, callback) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter((cb) => cb !== callback);
  }

  /**
   * Emit an event with optional payload.
   * @param {string} event
   * @param {any}    payload
   */
  function emit(event, payload) {
    // Log to history
    _history.push({ event, payload, time: Date.now() });
    if (_history.length > MAX_HISTORY) _history.shift();

    const handlers = _listeners[event];
    if (!handlers || handlers.length === 0) return;

    // Call all handlers (safe — catches individual errors)
    handlers.slice().forEach((cb) => {
      try {
        cb(payload);
      } catch (e) {
        console.error(`[EventBus] Error in handler for "${event}":`, e);
      }
    });
  }

  /**
   * Remove all listeners for an event (or all events if no arg).
   */
  function clear(event) {
    if (event) {
      delete _listeners[event];
    } else {
      Object.keys(_listeners).forEach((k) => delete _listeners[k]);
    }
  }

  /** Get recent event history (for debugging). */
  function history() {
    return [..._history];
  }

  /** List all events that have active listeners. */
  function activeEvents() {
    return Object.keys(_listeners).filter((k) => _listeners[k].length > 0);
  }

  // ── Typed Event Constants ───────────────────────────────────
  const Events = Object.freeze({
    // Lifecycle
    APP_READY: "APP_READY",
    SCREEN_CHANGED: "SCREEN_CHANGED",
    LANG_CHANGED: "LANG_CHANGED",

    // Game lifecycle
    GAME_STARTED: "GAME_STARTED",
    GAME_PAUSED: "GAME_PAUSED",
    GAME_RESUMED: "GAME_RESUMED",
    GAME_COMPLETED: "GAME_COMPLETED",
    GAME_STOPPED: "GAME_STOPPED",

    // Answers
    ANSWER_CORRECT: "ANSWER_CORRECT",
    ANSWER_WRONG: "ANSWER_WRONG",
    QUESTION_SKIPPED: "QUESTION_SKIPPED",

    // Rewards
    STAR_EARNED: "STAR_EARNED",
    STARS_CHANGED: "STARS_CHANGED",
    BADGE_EARNED: "BADGE_EARNED",
    LEVEL_UP: "LEVEL_UP",
    QUEST_COMPLETE: "QUEST_COMPLETE",
    STREAK_CHANGED: "STREAK_CHANGED",

    // Mascot
    MASCOT_SAY: "MASCOT_SAY",
    MASCOT_CELEBRATE: "MASCOT_CELEBRATE",
    MASCOT_ENCOURAGE: "MASCOT_ENCOURAGE",
    MASCOT_GUIDE: "MASCOT_GUIDE",

    // Voice
    VOICE_SPEAK: "VOICE_SPEAK",
    VOICE_TOGGLED: "VOICE_TOGGLED",

    // Settings
    SOUND_TOGGLED: "SOUND_TOGGLED",
    MASCOT_CHANGED: "MASCOT_CHANGED",

    // PWA
    PWA_INSTALL_READY: "PWA_INSTALL_READY",
    PWA_INSTALLED: "PWA_INSTALLED",
  });

  // Public API
  return { on, once, off, emit, clear, history, activeEvents, Events };
})();

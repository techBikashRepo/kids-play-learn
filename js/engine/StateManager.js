/* ============================================================
   StateManager.js — Centralised Application State
   Persists all player data via localStorage + provides
   reactive subscriptions like a mini-store.
   ============================================================ */
"use strict";

window.StateManager = (function () {
  const STORAGE_KEY = "kla_state_v2";
  const QUESTS_KEY = "kla_quests_v2";

  // ── Default State ────────────────────────────────────────────
  const DEFAULT_STATE = {
    /* player */
    playerName: "Explorer",
    mascot: "dino",
    language: "en-US",
    soundEnabled: true,
    voiceEnabled: true,
    theme: "default",

    /* progress */
    stars: 0,
    totalStars: 0,
    level: 1,
    badges: [],
    streak: 0,
    maxStreak: 0,
    lastPlayDate: "",
    dailyStars: 0,
    dailyDate: "",

    /* learning */
    lettersLearned: [],
    animalsLearned: [],
    shapesMatched: 0,
    mathSolved: 0,
    gamesPlayed: 0,
    questsCompleted: 0,
    consecutiveCorrect: 0,
    correctTotal: 0,
    wrongTotal: 0,
    accuracy: 100,

    /* world progress: { worldId: 0-100 } */
    worldProgress: {},

    /* sessions: [{ date, stars, games }] — last 30 days */
    sessions: [],

    /* install flag */
    pwaInstalled: false,
    createdAt: Date.now(),
  };

  let _state = null;
  let _quests = null;
  let _watchers = {}; // { key: [fn, fn, ...] }

  // ── Init: load or create ─────────────────────────────────────
  function init() {
    _state = _load(STORAGE_KEY, DEFAULT_STATE);
    _quests = _loadQuests();
    _checkStreakReset();
    return _state;
  }

  function _load(key, defaults) {
    try {
      const raw = localStorage.getItem(key);
      const data = raw ? JSON.parse(raw) : {};
      return { ...defaults, ...data };
    } catch {
      return { ...defaults };
    }
  }

  function _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch {
      /* storage full */
    }
  }

  // ── Watcher / reactivity ──────────────────────────────────────
  /**
   * Watch a state key for changes.
   * @param {string}   key
   * @param {Function} fn  called with (newValue, oldValue)
   * @returns {Function} unwatch
   */
  function watch(key, fn) {
    if (!_watchers[key]) _watchers[key] = [];
    _watchers[key].push(fn);
    return () => {
      _watchers[key] = (_watchers[key] || []).filter((f) => f !== fn);
    };
  }

  function _notify(key, newVal, oldVal) {
    (_watchers[key] || []).slice().forEach((fn) => {
      try {
        fn(newVal, oldVal);
      } catch (e) {
        console.error(e);
      }
    });
    // Also notify wildcard watchers
    (_watchers["*"] || []).slice().forEach((fn) => {
      try {
        fn(key, newVal, oldVal);
      } catch (e) {
        console.error(e);
      }
    });
  }

  // ── Generic get / set ─────────────────────────────────────────
  function get(key) {
    if (!_state) init();
    return key ? _state[key] : { ..._state };
  }

  function set(key, value) {
    if (!_state) init();
    const old = _state[key];
    _state[key] = value;
    _save();
    if (old !== value) _notify(key, value, old);
  }

  /** Merge a partial object into state. */
  function merge(partial) {
    if (!_state) init();
    Object.entries(partial).forEach(([k, v]) => {
      const old = _state[k];
      _state[k] = v;
      if (old !== v) _notify(k, v, old);
    });
    _save();
  }

  // ── Stars ─────────────────────────────────────────────────────
  function addStars(amount) {
    if (!_state) init();
    const old = _state.stars;
    _state.stars += amount;
    _state.totalStars += amount;
    _state.dailyStars += amount;
    // Update today's session
    const session = _currentSession();
    if (session) session.stars = (session.stars || 0) + amount;
    _save();
    _notify("stars", _state.stars, old);
    if (window.EventBus)
      EventBus.emit(EventBus.Events.STARS_CHANGED, {
        total: _state.stars,
        added: amount,
      });
  }

  function getStars() {
    return get("stars");
  }
  function getTotalStars() {
    return get("totalStars");
  }

  // ── Session tracking ──────────────────────────────────────────
  function startSession() {
    if (!_state) init();
    const today = _today();
    if (_state.lastPlayDate !== today) {
      // New day
      _state.lastPlayDate = today;
      _state.streak = (_state.streak || 0) + 1;
      _state.maxStreak = Math.max(_state.streak, _state.maxStreak || 0);
      _state.dailyStars = 0;
      _state.dailyDate = today;
      _state.sessions = (_state.sessions || []).slice(-29);
      _state.sessions.push({ date: today, stars: 0, games: 0 });
    }
    _state.gamesPlayed = (_state.gamesPlayed || 0) + 1;
    const session = _currentSession();
    if (session) session.games = (session.games || 0) + 1;
    _save();
  }

  function _currentSession() {
    if (!_state.sessions || _state.sessions.length === 0) return null;
    return _state.sessions[_state.sessions.length - 1];
  }

  // ── Answer recording ──────────────────────────────────────────
  function recordCorrect() {
    if (!_state) init();
    _state.correctTotal = (_state.correctTotal || 0) + 1;
    _state.consecutiveCorrect = (_state.consecutiveCorrect || 0) + 1;
    _updateAccuracy();
    addStars(1);
    _save();
    if (window.EventBus)
      EventBus.emit(EventBus.Events.ANSWER_CORRECT, {
        streak: _state.consecutiveCorrect,
      });
  }

  function recordWrong() {
    if (!_state) init();
    _state.wrongTotal = (_state.wrongTotal || 0) + 1;
    _state.consecutiveCorrect = 0;
    _updateAccuracy();
    _save();
    if (window.EventBus) EventBus.emit(EventBus.Events.ANSWER_WRONG, {});
  }

  function _updateAccuracy() {
    const t = (_state.correctTotal || 0) + (_state.wrongTotal || 0);
    _state.accuracy = t > 0 ? Math.round((_state.correctTotal / t) * 100) : 100;
  }

  // ── Badges ────────────────────────────────────────────────────
  function grantBadge(id) {
    if (!_state) init();
    if (hasBadge(id)) return false;
    _state.badges = [...(_state.badges || []), id];
    _save();
    if (window.EventBus) EventBus.emit(EventBus.Events.BADGE_EARNED, { id });
    return true;
  }

  function hasBadge(id) {
    return (_state.badges || []).includes(id);
  }

  // ── Domain helpers ────────────────────────────────────────────
  function recordLetterLearned(letter) {
    if (!(_state.lettersLearned || []).includes(letter)) {
      _state.lettersLearned = [...(_state.lettersLearned || []), letter];
      _save();
      if (_state.lettersLearned.length >= 26) grantBadge("b2");
    }
  }

  function recordAnimalLearned(name) {
    if (!(_state.animalsLearned || []).includes(name)) {
      _state.animalsLearned = [...(_state.animalsLearned || []), name];
      _save();
    }
  }

  function recordMathSolved() {
    _state.mathSolved = (_state.mathSolved || 0) + 1;
    _save();
  }

  function recordShapeMatched() {
    _state.shapesMatched = (_state.shapesMatched || 0) + 1;
    _save();
  }

  function updateWorldProgress(worldId, pct) {
    if (!_state.worldProgress) _state.worldProgress = {};
    _state.worldProgress[worldId] = Math.max(
      _state.worldProgress[worldId] || 0,
      pct,
    );
    _save();
  }

  // ── Level ─────────────────────────────────────────────────────
  function getLevel() {
    return _state.level || 1;
  }

  function checkLevelUp(levelsData) {
    if (!levelsData) return;
    let newLevel = 1;
    for (const l of levelsData) {
      if (_state.totalStars >= l.minStars) newLevel = l.level;
    }
    if (newLevel > getLevel()) {
      set("level", newLevel);
      const levelData = levelsData.find((l) => l.level === newLevel);
      if (window.EventBus)
        EventBus.emit(EventBus.Events.LEVEL_UP, {
          level: newLevel,
          data: levelData,
        });
    }
  }

  // ── Quests ────────────────────────────────────────────────────
  function _today() {
    return new Date().toDateString();
  }

  function _loadQuests() {
    try {
      const raw = localStorage.getItem(QUESTS_KEY);
      const data = raw ? JSON.parse(raw) : {};
      if (data.date !== _today()) return { date: _today() };
      return data;
    } catch {
      return { date: _today() };
    }
  }

  function _saveQuests() {
    try {
      localStorage.setItem(QUESTS_KEY, JSON.stringify(_quests));
    } catch {}
  }

  function getQuests() {
    return _quests;
  }

  function advanceQuest(type, amount, questDefs) {
    if (!_quests || !questDefs) return;
    questDefs.forEach((q) => {
      if (q.type !== type) return;
      const entry = _quests[q.id] || { ...q, progress: 0, completed: false };
      if (entry.completed) return;
      entry.progress = Math.min((entry.progress || 0) + amount, q.goal);
      if (entry.progress >= q.goal) {
        entry.completed = true;
        _state.questsCompleted = (_state.questsCompleted || 0) + 1;
        addStars(q.reward);
        if (window.EventBus)
          EventBus.emit(EventBus.Events.QUEST_COMPLETE, { quest: q });
      }
      _quests[q.id] = entry;
    });
    _saveQuests();
  }

  // ── streak reset if more than 1 day gap ──────────────────────
  function _checkStreakReset() {
    if (!_state.lastPlayDate) return;
    const diff = (new Date() - new Date(_state.lastPlayDate)) / 86400000;
    if (diff > 1) {
      _state.streak = 0;
      _save();
    }
  }

  // ── Full stats snapshot ───────────────────────────────────────
  function getStats() {
    if (!_state) init();
    return {
      stars: _state.stars || 0,
      totalStars: _state.totalStars || 0,
      level: _state.level || 1,
      badges: _state.badges || [],
      streak: _state.streak || 0,
      maxStreak: _state.maxStreak || 0,
      gamesPlayed: _state.gamesPlayed || 0,
      correctTotal: _state.correctTotal || 0,
      wrongTotal: _state.wrongTotal || 0,
      accuracy: _state.accuracy || 100,
      lettersLearned: _state.lettersLearned || [],
      animalsLearned: _state.animalsLearned || [],
      shapesMatched: _state.shapesMatched || 0,
      mathSolved: _state.mathSolved || 0,
      questsCompleted: _state.questsCompleted || 0,
      consecutiveCorrect: _state.consecutiveCorrect || 0,
      worldProgress: _state.worldProgress || {},
      sessions: _state.sessions || [],
      dailyStars: _state.dailyStars || 0,
    };
  }

  // ── Reset (for testing / parental reset) ─────────────────────
  function reset() {
    _state = { ...DEFAULT_STATE, createdAt: Date.now() };
    _quests = { date: _today() };
    _save();
    _saveQuests();
  }

  // ── Settings shortcuts ────────────────────────────────────────
  function setSoundEnabled(v) {
    set("soundEnabled", v);
  }
  function setLanguage(lang) {
    set("language", lang);
  }
  function setMascot(name) {
    set("mascot", name);
  }
  function isSoundEnabled() {
    return get("soundEnabled") !== false;
  }

  // Public API
  return {
    init,
    get,
    set,
    merge,
    watch,
    addStars,
    getStars,
    getTotalStars,
    startSession,
    recordCorrect,
    recordWrong,
    grantBadge,
    hasBadge,
    recordLetterLearned,
    recordAnimalLearned,
    recordMathSolved,
    recordShapeMatched,
    updateWorldProgress,
    getLevel,
    checkLevelUp,
    getQuests,
    advanceQuest,
    getStats,
    reset,
    setSoundEnabled,
    setLanguage,
    setMascot,
    isSoundEnabled,
  };
})();

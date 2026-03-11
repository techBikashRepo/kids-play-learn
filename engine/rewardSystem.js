/**
 * Reward System
 * Manages stars, badges, levels, streaks, and daily quests
 * All data persisted to localStorage
 */
window.RewardSystem = (function () {
  "use strict";

  const STORAGE_KEY = "kla_rewards";
  const QUEST_KEY = "kla_quests";
  const today = () => new Date().toDateString();

  // Default player profile
  const DEFAULT_STATE = {
    stars: 0,
    totalStars: 0,
    level: 1,
    badges: [],
    gamesPlayed: 0,
    correctTotal: 0,
    wrongTotal: 0,
    streak: 0,
    maxStreak: 0,
    lastPlayDate: "",
    worldProgress: {
      forest: 0,
      ocean: 0,
      castle: 0,
      space: 0,
      art: 0,
      city: 0,
    },
    lettersLearned: [],
    animalsLearned: [],
    shapesMatched: 0,
    mathSolved: 0,
    questsCompleted: 0,
    dailyStars: 0,
    dailyDate: "",
    sessions: [], // [{date, stars, games}]
    accuracy: 100,
    consecutiveCorrect: 0,
    language: "en-US",
    mascot: "dino",
    soundEnabled: true,
    createdAt: Date.now(),
  };

  let _state = null;
  let _questState = null;
  let _callbacks = {};

  // ── Load / Save ──────────────────────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      _state = raw
        ? { ...DEFAULT_STATE, ...JSON.parse(raw) }
        : { ...DEFAULT_STATE };
    } catch (e) {
      _state = { ...DEFAULT_STATE };
    }
    _checkStreak();
    _loadQuests();
    return _state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch (e) {
      /* storage full */
    }
  }

  function _loadQuests() {
    try {
      const raw = localStorage.getItem(QUEST_KEY);
      const saved = raw ? JSON.parse(raw) : {};
      // Reset quests daily
      if (saved.date !== today()) {
        _questState = _buildFreshQuests();
      } else {
        _questState = saved;
      }
    } catch (e) {
      _questState = _buildFreshQuests();
    }
  }

  function _buildFreshQuests() {
    const lang = _state.language === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const quests = {};
    lang.quests.forEach((q) => {
      quests[q.id] = { ...q, progress: 0, completed: false };
    });
    quests.date = today();
    return quests;
  }

  function saveQuests() {
    try {
      localStorage.setItem(QUEST_KEY, JSON.stringify(_questState));
    } catch (e) {}
  }

  // ── Streak tracking ──────────────────────────────────────────
  function _checkStreak() {
    const last = _state.lastPlayDate;
    const now = today();
    if (!last) return;
    const diff = (new Date(now) - new Date(last)) / 86400000;
    if (diff > 1) {
      _state.streak = 0; // streak broken
    }
  }

  function recordSessionPlay() {
    const now = today();
    if (_state.lastPlayDate !== now) {
      _state.lastPlayDate = now;
      _state.streak = (_state.streak || 0) + 1;
      _state.maxStreak = Math.max(_state.streak, _state.maxStreak || 0);
      _state.dailyStars = 0;
      _state.dailyDate = now;
      // Push session record
      _state.sessions = (_state.sessions || []).slice(-29); // keep 30 days
      _state.sessions.push({ date: now, stars: 0, games: 0 });
    }
    _state.gamesPlayed = (_state.gamesPlayed || 0) + 1;
    _updateSessionGames();
    _advanceQuest("gamesPlayed", 1);
    save();
  }

  function _updateSessionGames() {
    if (_state.sessions && _state.sessions.length > 0) {
      _state.sessions[_state.sessions.length - 1].games++;
    }
  }

  // ── Stars ─────────────────────────────────────────────────────
  function addStars(amount) {
    _state.stars = (_state.stars || 0) + amount;
    _state.totalStars = (_state.totalStars || 0) + amount;
    _state.dailyStars = (_state.dailyStars || 0) + amount;
    if (_state.sessions && _state.sessions.length > 0) {
      _state.sessions[_state.sessions.length - 1].stars =
        (_state.sessions[_state.sessions.length - 1].stars || 0) + amount;
    }
    _advanceQuest("starsEarned", amount);
    VoiceSystem.playStarSound();
    _checkLevelUp();
    _checkBadges();
    save();
    _emit("starsChanged", _state.stars);
    return _state.stars;
  }

  function getStars() {
    return _state.stars || 0;
  }

  // ── Level ─────────────────────────────────────────────────────
  function _checkLevelUp() {
    const lang = _state.language === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const levels = lang.levels;
    let newLevel = 1;
    for (const l of levels) {
      if (_state.totalStars >= l.minStars) newLevel = l.level;
    }
    if (newLevel > (_state.level || 1)) {
      const oldLevel = _state.level;
      _state.level = newLevel;
      const levelData = levels.find((l) => l.level === newLevel);
      save();
      _emit("levelUp", { level: newLevel, data: levelData });
      if (newLevel >= 5) _grantBadge("b14");
    }
  }

  function getLevel() {
    return _state.level || 1;
  }
  function getLevelData() {
    const lang = _state.language === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    return lang.levels.find((l) => l.level === _state.level) || lang.levels[0];
  }
  function getNextLevelData() {
    const lang = _state.language === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    return lang.levels.find((l) => l.level === _state.level + 1) || null;
  }

  // ── Answer tracking ───────────────────────────────────────────
  function recordCorrect() {
    _state.correctTotal = (_state.correctTotal || 0) + 1;
    _state.consecutiveCorrect = (_state.consecutiveCorrect || 0) + 1;
    _updateAccuracy();
    _advanceQuest("streak", 1);
    if (_state.consecutiveCorrect >= 3) _advanceQuest("streak3", 1);
    addStars(1);
    save();
  }

  function recordWrong() {
    _state.wrongTotal = (_state.wrongTotal || 0) + 1;
    _state.consecutiveCorrect = 0;
    _updateAccuracy();
    save();
  }

  function _updateAccuracy() {
    const total = (_state.correctTotal || 0) + (_state.wrongTotal || 0);
    _state.accuracy =
      total > 0 ? Math.round((_state.correctTotal / total) * 100) : 100;
  }

  // ── Badges ────────────────────────────────────────────────────
  function _grantBadge(id) {
    if (!_state.badges) _state.badges = [];
    if (_state.badges.includes(id)) return false;
    _state.badges.push(id);
    save();
    _emit("badgeEarned", id);
    VoiceSystem.playCelebrate && VoiceSystem.playLevelUpSound();
    return true;
  }

  function _checkBadges() {
    if ((_state.gamesPlayed || 0) >= 1) _grantBadge("b1");
    if ((_state.totalStars || 0) >= 50) _grantBadge("b6");
    if ((_state.totalStars || 0) >= 100) _grantBadge("b5");
    if ((_state.mathSolved || 0) >= 20) _grantBadge("b3");
    if ((_state.questsCompleted || 0) >= 5) _grantBadge("b12");
    if ((_state.streak || 0) >= 7) _grantBadge("b13");
    if ((_state.shapesMatched || 0) >= 10) _grantBadge("b9");
    // Letter/animal badges are tracked separately
  }

  function hasBadge(id) {
    return (_state.badges || []).includes(id);
  }
  function getBadges() {
    return _state.badges || [];
  }

  // ── Domain-specific tracking ──────────────────────────────────
  function recordLetterLearned(letter) {
    if (!_state.lettersLearned) _state.lettersLearned = [];
    if (!_state.lettersLearned.includes(letter)) {
      _state.lettersLearned.push(letter);
      _advanceQuest("lettersLearned", 1);
      save();
      if (_state.lettersLearned.length >= 26) _grantBadge("b2");
    }
  }

  function recordAnimalLearned(name) {
    if (!_state.animalsLearned) _state.animalsLearned = [];
    if (!_state.animalsLearned.includes(name)) {
      _state.animalsLearned.push(name);
      _advanceQuest("animalsLearned", 1);
      save();
      if (_state.animalsLearned.length >= 12) _grantBadge("b8");
    }
  }

  function recordMathSolved() {
    _state.mathSolved = (_state.mathSolved || 0) + 1;
    _advanceQuest("mathSolved", 1);
    save();
  }

  function recordShapeMatched() {
    _state.shapesMatched = (_state.shapesMatched || 0) + 1;
    save();
  }

  function recordWorldProgress(world, value) {
    if (!_state.worldProgress) _state.worldProgress = {};
    _state.worldProgress[world] = Math.max(
      _state.worldProgress[world] || 0,
      value,
    );
    save();
    if (value >= 100) {
      const worldBadgeMap = { ocean: "b11", space: "b10" };
      if (worldBadgeMap[world]) _grantBadge(worldBadgeMap[world]);
    }
  }

  function recordQuizComplete() {
    _advanceQuest("quizComplete", 1);
    _grantBadge("b7"); // first word build / quiz
    save();
  }

  function recordBilingualPlay() {
    _grantBadge("b15");
    save();
  }

  // ── Daily Quests ──────────────────────────────────────────────
  function _advanceQuest(type, amount) {
    if (!_questState) return;
    Object.values(_questState).forEach((q) => {
      if (typeof q !== "object" || !q.id) return;
      if (q.type === type && !q.completed) {
        q.progress = Math.min((q.progress || 0) + amount, q.goal);
        if (q.progress >= q.goal) {
          q.completed = true;
          addStars(q.reward);
          _state.questsCompleted = (_state.questsCompleted || 0) + 1;
          _emit("questComplete", q);
        }
      }
    });
    saveQuests();
  }

  function getQuests() {
    return Object.values(_questState || {}).filter(
      (q) => typeof q === "object" && q.id,
    );
  }

  // ── Stats ─────────────────────────────────────────────────────
  function getStats() {
    return {
      stars: _state.stars || 0,
      totalStars: _state.totalStars || 0,
      level: _state.level || 1,
      levelData: getLevelData(),
      nextLevel: getNextLevelData(),
      badges: getBadges(),
      gamesPlayed: _state.gamesPlayed || 0,
      correctTotal: _state.correctTotal || 0,
      wrongTotal: _state.wrongTotal || 0,
      accuracy: _state.accuracy || 100,
      streak: _state.streak || 0,
      maxStreak: _state.maxStreak || 0,
      worldProgress: _state.worldProgress || {},
      lettersLearned: _state.lettersLearned || [],
      mathSolved: _state.mathSolved || 0,
      sessions: _state.sessions || [],
      dailyStars: _state.dailyStars || 0,
      consecutiveCorrect: _state.consecutiveCorrect || 0,
    };
  }

  function getState() {
    return _state;
  }

  // ── Settings ──────────────────────────────────────────────────
  function setLanguage(lang) {
    _state.language = lang;
    save();
  }
  function setSoundEnabled(v) {
    _state.soundEnabled = v;
    save();
  }
  function setMascot(name) {
    _state.mascot = name;
    save();
  }
  function isSoundEnabled() {
    return _state.soundEnabled !== false;
  }

  // ── Events ────────────────────────────────────────────────────
  function on(event, cb) {
    _callbacks[event] = _callbacks[event] || [];
    _callbacks[event].push(cb);
  }
  function _emit(event, data) {
    (_callbacks[event] || []).forEach((cb) => cb(data));
  }

  // ── Reset ─────────────────────────────────────────────────────
  function reset() {
    _state = { ...DEFAULT_STATE };
    _questState = _buildFreshQuests();
    save();
    saveQuests();
  }

  return {
    load,
    save,
    addStars,
    getStars,
    getLevel,
    getLevelData,
    getNextLevelData,
    recordCorrect,
    recordWrong,
    recordLetterLearned,
    recordAnimalLearned,
    recordMathSolved,
    recordShapeMatched,
    recordWorldProgress,
    recordQuizComplete,
    recordBilingualPlay,
    recordSessionPlay,
    hasBadge,
    getBadges,
    getQuests,
    getStats,
    getState,
    setLanguage,
    setSoundEnabled,
    setMascot,
    isSoundEnabled,
    on,
    reset,
  };
})();

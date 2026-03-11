/* ============================================================
   RewardSystem.js (js/systems/) — Stars, Badges & Levels
   Complete reward engine: stars, levels, badges, streaks,
   daily quests, and event-driven notifications.
   ============================================================ */
"use strict";

window.RewardSystem = (function () {
  // ── Storage keys ─────────────────────────────────────────────
  const KEY_STATE = "kla_rewards_v2";
  const KEY_QUESTS = "kla_quests_v2";

  // ── Level definitions ─────────────────────────────────────────
  const LEVELS = [
    { level: 1, name: "Beginner Explorer", minStars: 0, emoji: "🌱" },
    { level: 2, name: "Alphabet Adventurer", minStars: 50, emoji: "📚" },
    { level: 3, name: "Math Explorer", minStars: 120, emoji: "🔢" },
    { level: 4, name: "Super Learner", minStars: 250, emoji: "⭐" },
    { level: 5, name: "Grand Champion", minStars: 500, emoji: "🏆" },
    { level: 6, name: "Knowledge Master", minStars: 800, emoji: "🎓" },
    { level: 7, name: "Legend Explorer", minStars: 1200, emoji: "👑" },
  ];

  // ── Badge definitions ─────────────────────────────────────────
  const BADGES = [
    {
      id: "b1",
      name: "First Step",
      emoji: "👣",
      desc: "Play your first game!",
    },
    {
      id: "b2",
      name: "Alphabet Hero",
      emoji: "🅰️",
      desc: "Learn all 26 letters!",
    },
    {
      id: "b3",
      name: "Math Ninja",
      emoji: "🥷",
      desc: "Solve 20 math problems!",
    },
    {
      id: "b4",
      name: "Puzzle Master",
      emoji: "🧩",
      desc: "Complete 10 puzzles!",
    },
    { id: "b5", name: "Super Learner", emoji: "🌟", desc: "Earn 100 stars!" },
    {
      id: "b6",
      name: "Star Collector",
      emoji: "⭐",
      desc: "Collect 50 stars!",
    },
    { id: "b7", name: "Word Wizard", emoji: "🪄", desc: "Build 10 words!" },
    {
      id: "b8",
      name: "Animal Expert",
      emoji: "🦁",
      desc: "Learn all animals!",
    },
    {
      id: "b9",
      name: "Shape Genius",
      emoji: "🔷",
      desc: "Identify all shapes!",
    },
    {
      id: "b10",
      name: "Space Explorer",
      emoji: "🚀",
      desc: "Complete Space World!",
    },
    {
      id: "b11",
      name: "Ocean Diver",
      emoji: "🤿",
      desc: "Complete Ocean World!",
    },
    {
      id: "b12",
      name: "Quest Hero",
      emoji: "📜",
      desc: "Complete 5 daily quests!",
    },
    {
      id: "b13",
      name: "Streak Star",
      emoji: "🔥",
      desc: "Get a 7-day streak!",
    },
    { id: "b14", name: "Champion", emoji: "🏆", desc: "Reach Level 5!" },
    {
      id: "b15",
      name: "Bilingual",
      emoji: "🌍",
      desc: "Play in both languages!",
    },
  ];

  // ── Default state ─────────────────────────────────────────────
  const DEFAULT = {
    stars: 0,
    totalStars: 0,
    level: 1,
    badges: [],
    gamesPlayed: 0,
    correctTotal: 0,
    wrongTotal: 0,
    streak: 0,
    maxStreak: 0,
    consecutiveCorrect: 0,
    lastPlayDate: "",
    dailyStars: 0,
    dailyDate: "",
    lettersLearned: [],
    animalsLearned: [],
    shapesMatched: 0,
    mathSolved: 0,
    questsCompleted: 0,
    accuracy: 100,
    worldProgress: {},
    sessions: [], // [{ date, stars, games }] last 30
    soundEnabled: true,
    language: "en-US",
    mascot: "dino",
    createdAt: Date.now(),
  };

  let _state = null;
  let _quests = null;
  let _cbs = {}; // event callbacks

  // ── Load / Save ───────────────────────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(KEY_STATE);
      _state = raw ? { ...DEFAULT, ...JSON.parse(raw) } : { ...DEFAULT };
    } catch {
      _state = { ...DEFAULT };
    }
    _checkStreakReset();
    _loadQuests();
    return _state;
  }

  function save() {
    try {
      localStorage.setItem(KEY_STATE, JSON.stringify(_state));
    } catch {}
  }

  function _checkStreakReset() {
    if (!_state.lastPlayDate) return;
    const diff = (new Date() - new Date(_state.lastPlayDate)) / 86400000;
    if (diff > 1) {
      _state.streak = 0;
      save();
    }
  }

  // ── Session ───────────────────────────────────────────────────
  function recordSessionPlay() {
    const today = new Date().toDateString();
    if (_state.lastPlayDate !== today) {
      _state.lastPlayDate = today;
      _state.streak = (_state.streak || 0) + 1;
      _state.maxStreak = Math.max(_state.streak, _state.maxStreak || 0);
      _state.dailyStars = 0;
      _state.sessions = (_state.sessions || []).slice(-29);
      _state.sessions.push({ date: today, stars: 0, games: 0 });
    }
    _state.gamesPlayed = (_state.gamesPlayed || 0) + 1;
    _curSession() && (_curSession().games = (_curSession().games || 0) + 1);
    _advanceQuest("gamesPlayed", 1);
    save();
    if (_state.gamesPlayed === 1) _grantBadge("b1");
  }

  function _curSession() {
    const s = _state.sessions;
    return s && s.length ? s[s.length - 1] : null;
  }

  // ── Stars ─────────────────────────────────────────────────────
  function addStars(amount) {
    if (!_state) return 0;
    _state.stars += amount;
    _state.totalStars += amount;
    _state.dailyStars += amount;
    const session = _curSession();
    if (session) session.stars = (session.stars || 0) + amount;
    _advanceQuest("starsEarned", amount);
    if (window.VoiceSystem)
      VoiceSystem.playStarSound && VoiceSystem.playStarSound();
    _checkLevelUp();
    _checkBadges();
    save();
    _emit("starsChanged", { total: _state.stars, added: amount });
    if (window.EventBus)
      EventBus.emit && EventBus.emit("STARS_CHANGED", { total: _state.stars });
    return _state.stars;
  }

  function getStars() {
    return _state ? _state.stars : 0;
  }
  function getTotalStars() {
    return _state ? _state.totalStars : 0;
  }

  // ── Level ─────────────────────────────────────────────────────
  function _checkLevelUp() {
    let newLevel = 1;
    for (const l of LEVELS) {
      if (_state.totalStars >= l.minStars) newLevel = l.level;
    }
    if (newLevel > (_state.level || 1)) {
      _state.level = newLevel;
      save();
      const levelData = LEVELS.find((l) => l.level === newLevel);
      _emit("levelUp", { level: newLevel, data: levelData });
      if (window.EventBus)
        EventBus.emit &&
          EventBus.emit("LEVEL_UP", { level: newLevel, data: levelData });
      if (newLevel >= 5) _grantBadge("b14");
    }
  }

  function getLevel() {
    return _state ? _state.level : 1;
  }
  function getLevelData() {
    return LEVELS.find((l) => l.level === getLevel()) || LEVELS[0];
  }
  function getNextLevelData() {
    return LEVELS.find((l) => l.level === getLevel() + 1) || null;
  }

  // ── Answers ───────────────────────────────────────────────────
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
    const t = (_state.correctTotal || 0) + (_state.wrongTotal || 0);
    _state.accuracy = t > 0 ? Math.round((_state.correctTotal / t) * 100) : 100;
  }

  // ── Badges ────────────────────────────────────────────────────
  function _grantBadge(id) {
    if ((_state.badges || []).includes(id)) return false;
    _state.badges = [...(_state.badges || []), id];
    save();
    const badge = BADGES.find((b) => b.id === id);
    _emit("badgeEarned", { badge: badge || { id }, id });
    if (window.EventBus)
      EventBus.emit && EventBus.emit("BADGE_EARNED", { id, badge });
    if (window.VoiceSystem)
      VoiceSystem.playLevelUpSound && VoiceSystem.playLevelUpSound();
    return true;
  }

  function _checkBadges() {
    if ((_state.totalStars || 0) >= 50) _grantBadge("b6");
    if ((_state.totalStars || 0) >= 100) _grantBadge("b5");
    if ((_state.mathSolved || 0) >= 20) _grantBadge("b3");
    if ((_state.questsCompleted || 0) >= 5) _grantBadge("b12");
    if ((_state.streak || 0) >= 7) _grantBadge("b13");
    if ((_state.shapesMatched || 0) >= 10) _grantBadge("b9");
  }

  function hasBadge(id) {
    return (_state.badges || []).includes(id);
  }
  function getBadges() {
    return _state.badges || [];
  }
  function getAllBadges() {
    return BADGES;
  }

  // ── Domain tracking ───────────────────────────────────────────
  function recordLetterLearned(letter) {
    if (!(_state.lettersLearned || []).includes(letter)) {
      _state.lettersLearned = [...(_state.lettersLearned || []), letter];
      _advanceQuest("lettersLearned", 1);
      save();
      if (_state.lettersLearned.length >= 26) _grantBadge("b2");
    }
  }

  function recordAnimalLearned(name) {
    if (!(_state.animalsLearned || []).includes(name)) {
      _state.animalsLearned = [...(_state.animalsLearned || []), name];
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

  function recordWorldProgress(worldId, pct) {
    if (!_state.worldProgress) _state.worldProgress = {};
    _state.worldProgress[worldId] = Math.max(
      _state.worldProgress[worldId] || 0,
      pct,
    );
    save();
    if (pct >= 100) {
      const map = { ocean: "b11", space: "b10" };
      if (map[worldId]) _grantBadge(map[worldId]);
    }
  }

  function recordBilingualPlay() {
    _grantBadge("b15");
  }

  // ── Quests ────────────────────────────────────────────────────
  const DEFAULT_QUESTS = [
    {
      id: "q1",
      text: "Play 3 games",
      goal: 3,
      type: "gamesPlayed",
      reward: 10,
    },
    {
      id: "q2",
      text: "Learn 5 new letters",
      goal: 5,
      type: "lettersLearned",
      reward: 15,
    },
    {
      id: "q3",
      text: "Solve 5 math questions",
      goal: 5,
      type: "mathSolved",
      reward: 20,
    },
    {
      id: "q4",
      text: "3 correct answers in a row",
      goal: 3,
      type: "streak",
      reward: 25,
    },
    {
      id: "q5",
      text: "Earn 20 stars today",
      goal: 20,
      type: "starsEarned",
      reward: 30,
    },
    {
      id: "q6",
      text: "Learn 3 animal names",
      goal: 3,
      type: "animalsLearned",
      reward: 15,
    },
    {
      id: "q7",
      text: "Match 5 shapes",
      goal: 5,
      type: "shapesMatched",
      reward: 20,
    },
  ];

  function _loadQuests() {
    try {
      const raw = localStorage.getItem(KEY_QUESTS);
      const data = raw ? JSON.parse(raw) : {};
      _quests = data.date === new Date().toDateString() ? data : _freshQuests();
    } catch {
      _quests = _freshQuests();
    }
  }

  function _freshQuests() {
    const obj = { date: new Date().toDateString() };
    DEFAULT_QUESTS.forEach((q) => {
      obj[q.id] = { ...q, progress: 0, completed: false };
    });
    return obj;
  }

  function _saveQuests() {
    try {
      localStorage.setItem(KEY_QUESTS, JSON.stringify(_quests));
    } catch {}
  }

  function _advanceQuest(type, amount) {
    if (!_quests) return;
    DEFAULT_QUESTS.forEach((qDef) => {
      if (qDef.type !== type) return;
      const q = _quests[qDef.id];
      if (!q || q.completed) return;
      q.progress = Math.min((q.progress || 0) + amount, qDef.goal);
      if (q.progress >= qDef.goal) {
        q.completed = true;
        _state.questsCompleted = (_state.questsCompleted || 0) + 1;
        addStars(qDef.reward);
        _emit("questComplete", { quest: q });
        if (window.EventBus)
          EventBus.emit && EventBus.emit("QUEST_COMPLETE", { quest: q });
      }
    });
    _saveQuests();
  }

  function getQuests() {
    return DEFAULT_QUESTS.map((q) => ({
      ...q,
      ...((_quests && _quests[q.id]) || {}),
    }));
  }

  // ── Stats snapshot ────────────────────────────────────────────
  function getStats() {
    if (!_state) load();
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
      bestStreak: _state.maxStreak || 0,
      consecutiveCorrect: _state.consecutiveCorrect || 0,
      lettersLearned: _state.lettersLearned || [],
      animalsLearned: _state.animalsLearned || [],
      shapesMatched: _state.shapesMatched || 0,
      mathSolved: _state.mathSolved || 0,
      questsCompleted: _state.questsCompleted || 0,
      worldProgress: _state.worldProgress || {},
      sessions: _state.sessions || [],
      dailyStars: _state.dailyStars || 0,
      sessionsPlayed: _state.gamesPlayed || 0,
    };
  }

  function getState() {
    return _state;
  }

  // ── Settings shortcuts ─────────────────────────────────────────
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

  // ── Event system ──────────────────────────────────────────────
  function on(event, cb) {
    _cbs[event] = _cbs[event] || [];
    _cbs[event].push(cb);
  }
  function _emit(event, data) {
    (_cbs[event] || []).forEach((cb) => {
      try {
        cb(data);
      } catch (e) {}
    });
  }

  // ── Reset ─────────────────────────────────────────────────────
  function reset() {
    _state = { ...DEFAULT, createdAt: Date.now() };
    _quests = _freshQuests();
    save();
    _saveQuests();
  }

  // Public API
  return {
    load,
    save,
    getStats,
    getState,
    addStars,
    getStars,
    getTotalStars,
    getLevel,
    getLevelData,
    getNextLevelData,
    recordSessionPlay,
    recordCorrect,
    recordWrong,
    recordLetterLearned,
    recordAnimalLearned,
    recordMathSolved,
    recordShapeMatched,
    recordWorldProgress,
    recordBilingualPlay,
    hasBadge,
    getBadges,
    getAllBadges,
    getQuests,
    on,
    reset,
    setLanguage,
    setSoundEnabled,
    setMascot,
    isSoundEnabled,
    LEVELS,
    BADGES,
  };
})();

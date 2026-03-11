/**
 * Adaptive Learning Engine
 * Adjusts difficulty dynamically based on child's performance
 */
window.AdaptiveLearning = (function () {
  "use strict";

  // Difficulty levels
  const LEVELS = {
    EASY: 1,
    MEDIUM: 2,
    HARD: 3,
  };

  // Per-game tracking
  let _gameSessions = {};

  // ── Session Management ────────────────────────────────────────
  function createSession(gameId) {
    _gameSessions[gameId] = {
      gameId,
      difficulty: LEVELS.EASY,
      correct: 0,
      wrong: 0,
      streak: 0,
      wrongStreak: 0,
      totalQuestions: 0,
      timePerQuestion: [],
      startTime: Date.now(),
    };
    return _gameSessions[gameId];
  }

  function getSession(gameId) {
    return _gameSessions[gameId] || createSession(gameId);
  }

  // ── Core: Record answer and adjust ───────────────────────────
  function recordAnswer(gameId, isCorrect, timeTakenMs) {
    const s = getSession(gameId);
    s.totalQuestions++;
    if (timeTakenMs) s.timePerQuestion.push(timeTakenMs);

    if (isCorrect) {
      s.correct++;
      s.streak++;
      s.wrongStreak = 0;
      // Increase difficulty after 3 consecutive correct
      if (s.streak >= 3 && s.difficulty < LEVELS.HARD) {
        s.difficulty++;
        s.streak = 0;
      }
    } else {
      s.wrong++;
      s.wrongStreak++;
      s.streak = 0;
      // Decrease difficulty after 2 consecutive wrong
      if (s.wrongStreak >= 2 && s.difficulty > LEVELS.EASY) {
        s.difficulty--;
        s.wrongStreak = 0;
      }
    }
    return s.difficulty;
  }

  // ── Question generators (difficulty-aware) ────────────────────

  // Generate a math addition question
  function getMathQuestion(gameId) {
    const s = getSession(gameId);
    const d = s.difficulty;
    let a, b, op;

    if (d === LEVELS.EASY) {
      a = _rand(1, 5);
      b = _rand(1, 5);
      op = "+";
    } else if (d === LEVELS.MEDIUM) {
      op = Math.random() > 0.5 ? "+" : "-";
      a = _rand(3, 12);
      b = op === "-" ? _rand(1, a) : _rand(3, 12);
    } else {
      op = ["+", "-", "*"][Math.floor(Math.random() * 3)];
      a = _rand(5, 20);
      b = op === "*" ? _rand(2, 5) : op === "-" ? _rand(1, a) : _rand(5, 15);
    }

    const answer = op === "+" ? a + b : op === "-" ? a - b : a * b;
    return { a, b, op, answer, difficulty: d };
  }

  // Get wrong answer options (distractors)
  function getWrongOptions(correct, count = 3, range = 5) {
    const options = new Set();
    let attempts = 0;
    while (options.size < count && attempts < 100) {
      const offset = _rand(1, range);
      const wrong =
        Math.random() > 0.5 ? correct + offset : Math.abs(correct - offset);
      if (wrong !== correct && wrong >= 0) options.add(wrong);
      attempts++;
    }
    return Array.from(options);
  }

  // Shuffle an array of choices including the correct answer
  function buildChoices(correct, count = 4) {
    const wrongs = getWrongOptions(correct, count - 1);
    const choices = [
      { value: correct, correct: true },
      ...wrongs.map((v) => ({ value: v, correct: false })),
    ];
    return _shuffle(choices);
  }

  // Pick N random items from an array, excluding some
  function pickRandom(arr, n, exclude = []) {
    const pool = arr.filter((item) => !exclude.includes(item));
    return _shuffle(pool).slice(0, n);
  }

  // Pick distractors from an array (for word/letter matching)
  function pickDistractors(correctItem, pool, count = 3) {
    const others = pool.filter((x) => x !== correctItem);
    return _shuffle(others).slice(0, count);
  }

  // Get difficulty label
  function getDifficultyLabel(gameId) {
    const d = getSession(gameId).difficulty;
    return d === LEVELS.EASY ? "⭐" : d === LEVELS.MEDIUM ? "⭐⭐" : "⭐⭐⭐";
  }

  function getDifficulty(gameId) {
    return getSession(gameId).difficulty;
  }

  // Get session accuracy
  function getAccuracy(gameId) {
    const s = getSession(gameId);
    if (!s.totalQuestions) return null;
    return Math.round((s.correct / s.totalQuestions) * 100);
  }

  // Session summary (for reward calculation)
  function endSession(gameId) {
    const s = getSession(gameId);
    const duration = Math.round((Date.now() - s.startTime) / 1000);
    const accuracy = s.totalQuestions
      ? Math.round((s.correct / s.totalQuestions) * 100)
      : 0;
    const avgTime = s.timePerQuestion.length
      ? Math.round(
          s.timePerQuestion.reduce((a, b) => a + b, 0) /
            s.timePerQuestion.length,
        )
      : 0;

    // Stars: 1 per correct, bonus for high accuracy
    let stars = s.correct;
    if (accuracy >= 90) stars += 5;
    else if (accuracy >= 70) stars += 3;
    else if (accuracy >= 50) stars += 1;

    delete _gameSessions[gameId];
    return {
      stars,
      accuracy,
      duration,
      avgTime,
      correct: s.correct,
      total: s.totalQuestions,
    };
  }

  // ── Helpers ───────────────────────────────────────────────────
  function _rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function _shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  return {
    LEVELS,
    createSession,
    getSession,
    recordAnswer,
    getMathQuestion,
    getWrongOptions,
    buildChoices,
    pickRandom,
    pickDistractors,
    getDifficulty,
    getDifficultyLabel,
    getAccuracy,
    endSession,
    shuffle: _shuffle,
    rand: _rand,
  };
})();

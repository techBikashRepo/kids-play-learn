/* ============================================================
   analytics.js (dashboard/) — Parent analytics module
   Reads localStorage data and computes learning reports.
   ============================================================ */
"use strict";

window.Analytics = (function () {
  // ── Storage helpers ────────────────────────────────────────────
  function _load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  // ── Raw data accessors ────────────────────────────────────────
  function getState() {
    return _load("kla_state_v2", {});
  }
  function getRewards() {
    return _load("kla_rewards", {});
  }
  function getRewardsV2() {
    return _load("kla_rewards_v2", {});
  }
  function getQuests() {
    return _load("kla_quests_v2", {});
  }

  function getSessions() {
    const state = getState();
    return (state.sessions || []).slice().reverse(); // newest first
  }

  // ── Overall stats ─────────────────────────────────────────────
  function getOverallStats() {
    const state = getState();
    const rewards = getRewardsV2() || getRewards() || {};
    const sessions = state.sessions || [];

    const totalAnswers = sessions.reduce(
      (s, x) => s + (x.correct || 0) + (x.wrong || 0),
      0,
    );
    const totalCorrect = sessions.reduce((s, x) => s + (x.correct || 0), 0);
    const accuracy =
      totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;
    const totalMinutes = sessions.reduce((s, x) => s + (x.duration || 0), 0);

    return {
      totalSessions: sessions.length,
      totalStars: rewards.totalStars || 0,
      currentLevel: rewards.level || 1,
      totalXP: rewards.totalXP || 0,
      accuracy,
      totalAnswers,
      totalCorrect,
      totalWrong: totalAnswers - totalCorrect,
      totalMinutes: Math.round(totalMinutes / 60),
      streakDays: rewards.streakDays || 0,
      badgesEarned: (rewards.badges || []).length,
      gamesPlayed: [...new Set(sessions.map((s) => s.gameId))].length,
    };
  }

  // ── Learning score (0–100) ────────────────────────────────────
  /**
   * Weighted composite score:
   *  40% accuracy, 30% sessions/level, 20% streaks, 10% badges
   */
  function calculateLearningScore() {
    const stats = getOverallStats();
    const MAX_SESSIONS = 50;
    const MAX_BADGES = 15;
    const MAX_STREAK = 7;

    const accuracyScore = stats.accuracy;
    const sessionScore = Math.min(
      100,
      (stats.totalSessions / MAX_SESSIONS) * 100,
    );
    const streakScore = Math.min(100, (stats.streakDays / MAX_STREAK) * 100);
    const badgeScore = Math.min(100, (stats.badgesEarned / MAX_BADGES) * 100);

    return Math.round(
      accuracyScore * 0.4 +
        sessionScore * 0.3 +
        streakScore * 0.2 +
        badgeScore * 0.1,
    );
  }

  // ── Weekly activity (7 days) ───────────────────────────────────
  function getWeeklyActivity() {
    const sessions = getSessions();
    const days = [];
    const now = Date.now();

    for (let i = 6; i >= 0; i--) {
      const dayStart = now - i * 86400000;
      const dayEnd = dayStart + 86400000;
      const label = new Date(dayStart).toLocaleDateString("en-US", {
        weekday: "short",
      });
      const daySess = sessions.filter((s) => {
        const t = s.timestamp || 0;
        return t >= dayStart && t < dayEnd;
      });
      days.push({
        label,
        sessions: daySess.length,
        stars: daySess.reduce((s, x) => s + (x.stars || 0), 0),
        correct: daySess.reduce((s, x) => s + (x.correct || 0), 0),
        wrong: daySess.reduce((s, x) => s + (x.wrong || 0), 0),
        minutes: Math.round(
          daySess.reduce((s, x) => s + (x.duration || 0), 0) / 60,
        ),
      });
    }
    return days;
  }

  // ── Weekly trend (+ve = improving) ───────────────────────────
  function getWeeklyTrend(weekData) {
    weekData = weekData || getWeeklyActivity();
    if (weekData.length < 2) return 0;
    const half = Math.floor(weekData.length / 2);
    const first = weekData.slice(0, half).reduce((s, d) => s + d.sessions, 0);
    const last = weekData.slice(half).reduce((s, d) => s + d.sessions, 0);
    if (first === 0) return last > 0 ? 100 : 0;
    return Math.round(((last - first) / first) * 100);
  }

  // ── Game breakdown ────────────────────────────────────────────
  function getGameBreakdown() {
    const sessions = getSessions();
    const map = {};
    sessions.forEach((s) => {
      const id = s.gameId || "unknown";
      if (!map[id])
        map[id] = {
          gameId: id,
          sessions: 0,
          correct: 0,
          wrong: 0,
          stars: 0,
          totalStars: 0,
        };
      map[id].sessions++;
      map[id].correct += s.correct || 0;
      map[id].wrong += s.wrong || 0;
      map[id].stars = Math.max(map[id].stars, s.stars || 0);
      map[id].totalStars += s.stars || 0;
    });
    return Object.values(map).sort((a, b) => b.sessions - a.sessions);
  }

  // ── Badges list ───────────────────────────────────────────────
  function getBadges() {
    const rewards = getRewardsV2() || getRewards() || {};
    return rewards.badges || [];
  }

  // ── World progress ────────────────────────────────────────────
  function getWorldProgress() {
    const state = getState();
    return state.worldProgress || {};
  }

  // ── Recent sessions (last N) ──────────────────────────────────
  function getRecentSessions(limit) {
    return getSessions().slice(0, limit || 10);
  }

  // ── Generate text report ──────────────────────────────────────
  function generateReport() {
    const stats = getOverallStats();
    const score = calculateLearningScore();
    const trend = getWeeklyTrend();
    const badges = getBadges();
    const date = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    return [
      `=== Kids Play & Learn — Progress Report (${date}) ===`,
      ``,
      `Learning Score : ${score} / 100`,
      `Level          : ${stats.currentLevel}`,
      `Total Stars    : ${stats.totalStars}`,
      `Sessions Played: ${stats.totalSessions}`,
      `Time Learning  : ${stats.totalMinutes} minutes`,
      `Accuracy       : ${stats.accuracy}%  (${stats.totalCorrect} correct / ${stats.totalWrong} wrong)`,
      `Streak         : ${stats.streakDays} days`,
      `Badges Earned  : ${stats.badgesEarned}`,
      `Weekly Trend   : ${trend > 0 ? "+" : ""}${trend}%`,
      ``,
      badges.length ? `Badges: ${badges.join(", ")}` : "No badges yet.",
      ``,
      `Keep learning every day! 🌟`,
    ].join("\n");
  }

  // ── Export all data (JSON string for parent to copy) ─────────
  function exportData() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        overallStats: getOverallStats(),
        learningScore: calculateLearningScore(),
        weeklyActivity: getWeeklyActivity(),
        gameBreakdown: getGameBreakdown(),
        badges: getBadges(),
        worldProgress: getWorldProgress(),
        recentSessions: getRecentSessions(20),
      },
      null,
      2,
    );
  }

  // ── Render helpers for parent.html ────────────────────────────
  function renderWeeklyChart(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const days = getWeeklyActivity();

    const W = (canvas.width = canvas.offsetWidth || 320);
    const H = (canvas.height = canvas.offsetHeight || 140);
    ctx.clearRect(0, 0, W, H);

    const maxSess = Math.max(1, ...days.map((d) => d.sessions));
    const barWidth = (W - 60) / days.length;
    const barArea = H - 50;

    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#888";

    days.forEach((day, i) => {
      const x = 30 + i * barWidth + barWidth / 2;
      const pct = day.sessions / maxSess;
      const bh = Math.max(2, pct * barArea);
      const y = H - 30 - bh;

      // Bar gradient
      const grad = ctx.createLinearGradient(0, y, 0, y + bh);
      grad.addColorStop(0, "#667eea");
      grad.addColorStop(1, "#764ba2");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(x - barWidth * 0.35, y, barWidth * 0.7, bh, 4)
        : ctx.rect(x - barWidth * 0.35, y, barWidth * 0.7, bh);
      ctx.fill();

      // Label
      ctx.fillStyle = "#555";
      ctx.fillText(day.label, x, H - 10);

      // Value
      if (day.sessions > 0) {
        ctx.fillStyle = "#333";
        ctx.fillText(day.sessions, x, y - 4);
      }
    });
  }

  return {
    getState,
    getRewards,
    getSessions,
    getOverallStats,
    calculateLearningScore,
    getWeeklyActivity,
    getWeeklyTrend,
    getGameBreakdown,
    getBadges,
    getWorldProgress,
    getRecentSessions,
    generateReport,
    exportData,
    renderWeeklyChart,
  };
})();

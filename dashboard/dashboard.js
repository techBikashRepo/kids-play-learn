/**
 * Parent Dashboard
 * Full progress tracking with charts, stats-over-time, and world breakdown
 */
window.Dashboard = (function () {
  "use strict";

  function render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const stats = RewardSystem.getStats();
    const data = window.LANG_EN; // Dashboard always English for parents
    const badges = data.badges.filter((b) => RewardSystem.hasBadge(b.id));

    el.innerHTML = `
      <div class="dashboard animate-in">
        <div class="dash-header">
          <button class="btn-back-dash" onclick="App.showScreen('home')">← Back</button>
          <h1 class="dash-title">📊 Parent Dashboard</h1>
        </div>

        <!-- Overview cards -->
        <div class="dash-overview">
          ${_overviewCard("⭐", "Stars Earned", stats.totalStars, "#FFD700")}
          ${_overviewCard("🎮", "Games Played", stats.gamesPlayed, "#4ECDC4")}
          ${_overviewCard("🎯", "Accuracy", stats.accuracy + "%", "#96CEB4")}
          ${_overviewCard("🔥", "Day Streak", stats.streak, "#FF6B6B")}
          ${_overviewCard("📚", "Letters Learned", stats.lettersLearned.length + "/26", "#DDA0DD")}
          ${_overviewCard("🏅", "Badges Earned", badges.length, "#F7DC6F")}
        </div>

        <!-- Level progress -->
        <div class="dash-section">
          <h3>🏆 Player Level</h3>
          <div class="dash-level-bar">
            <div class="dlb-info">
              <span>${stats.levelData ? stats.levelData.emoji + " " + stats.levelData.name : "Beginner"}</span>
              ${stats.nextLevel ? `<span>→ ${stats.nextLevel.emoji} ${stats.nextLevel.name} (${stats.nextLevel.minStars}⭐)</span>` : "<span>MAX LEVEL 👑</span>"}
            </div>
            ${_levelBar(stats)}
          </div>
        </div>

        <!-- World progress -->
        <div class="dash-section">
          <h3>🗺️ World Progress</h3>
          <div class="world-progress-list">
            ${Object.entries(WorldMap.WORLDS)
              .map(([, w]) => {
                const wData = data.worlds[w.id];
                const pct = stats.worldProgress[w.id] || 0;
                return `
                <div class="wpl-row">
                  <span class="wpl-emoji">${wData.emoji}</span>
                  <span class="wpl-name">${wData.name}</span>
                  <div class="wpl-bar"><div class="wpl-fill" style="width:${pct}%"></div></div>
                  <span class="wpl-pct">${pct}%</span>
                </div>
              `;
              })
              .join("")}
          </div>
        </div>

        <!-- Activity chart (last 7 days) -->
        <div class="dash-section">
          <h3>📅 7-Day Activity</h3>
          ${_renderActivityChart(stats.sessions)}
        </div>

        <!-- Correct vs Wrong pie-style -->
        <div class="dash-section">
          <h3>✅ Answer Breakdown</h3>
          ${_renderAnswerBreakdown(stats)}
        </div>

        <!-- Badges earned -->
        <div class="dash-section">
          <h3>🏅 Badges Earned (${badges.length}/${data.badges.length})</h3>
          <div class="dash-badges-list">
            ${data.badges
              .map((b) => {
                const earned = RewardSystem.hasBadge(b.id);
                return `
                <div class="dash-badge ${earned ? "dash-badge-earned" : "dash-badge-locked"}">
                  <span>${earned ? b.emoji : "🔒"}</span>
                  <span>${earned ? b.name : b.desc}</span>
                </div>
              `;
              })
              .join("")}
          </div>
        </div>

        <!-- Recent sessions -->
        <div class="dash-section">
          <h3>🕐 Recent Sessions</h3>
          ${_renderSessions(stats.sessions)}
        </div>
      </div>
    `;
  }

  function _overviewCard(icon, label, value, color) {
    return `
      <div class="dash-card" style="border-top:4px solid ${color}">
        <div class="dc-icon">${icon}</div>
        <div class="dc-value">${value}</div>
        <div class="dc-label">${label}</div>
      </div>
    `;
  }

  function _levelBar(stats) {
    const cur = stats.levelData;
    const next = stats.nextLevel;
    if (!next) return '<div class="level-max-badge">👑 MAX LEVEL!</div>';
    const pct = Math.min(
      100,
      Math.round(
        ((stats.totalStars - cur.minStars) / (next.minStars - cur.minStars)) *
          100,
      ),
    );
    return `
      <div class="dlb-bar-wrap">
        <div class="dlb-bar"><div class="dlb-fill" style="width:${pct}%"></div></div>
        <span>${stats.totalStars} / ${next.minStars} ⭐ (${pct}%)</span>
      </div>
    `;
  }

  function _renderActivityChart(sessions) {
    const last7 = _getLast7Days();
    const sessionMap = {};
    (sessions || []).forEach((s) => {
      sessionMap[s.date] = s;
    });

    const maxStars = Math.max(
      1,
      ...last7.map((d) => (sessionMap[d] || {}).stars || 0),
    );

    return `
      <div class="activity-chart">
        ${last7
          .map((day) => {
            const s = sessionMap[day] || { stars: 0, games: 0 };
            const pct = Math.round((s.stars / maxStars) * 100);
            const label = new Date(day).toLocaleDateString("en", {
              weekday: "short",
            });
            return `
            <div class="ac-col">
              <div class="ac-bar-wrap">
                <div class="ac-bar" style="height:${pct}%" title="${s.stars}⭐ ${s.games} games"></div>
              </div>
              <div class="ac-day">${label}</div>
              <div class="ac-stars">${s.stars > 0 ? s.stars + "⭐" : ""}</div>
            </div>
          `;
          })
          .join("")}
      </div>
    `;
  }

  function _getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toDateString());
    }
    return days;
  }

  function _renderAnswerBreakdown(stats) {
    const total = (stats.correctTotal || 0) + (stats.wrongTotal || 0);
    const corrPct =
      total > 0 ? Math.round(((stats.correctTotal || 0) / total) * 100) : 0;
    const wrongPct = 100 - corrPct;
    return `
      <div class="answer-breakdown">
        <div class="ab-bar-wrap">
          <div class="ab-correct" style="width:${corrPct}%">✅ ${stats.correctTotal || 0}</div>
          <div class="ab-wrong"   style="width:${wrongPct}%">❌ ${stats.wrongTotal || 0}</div>
        </div>
        <div class="ab-legend">
          <span>✅ Correct: ${stats.correctTotal || 0} (${corrPct}%)</span>
          <span>❌ Wrong: ${stats.wrongTotal || 0} (${wrongPct}%)</span>
        </div>
      </div>
    `;
  }

  function _renderSessions(sessions) {
    if (!sessions || sessions.length === 0) {
      return '<div class="no-sessions">No sessions yet. Start playing! 🎮</div>';
    }
    const recent = [...sessions].reverse().slice(0, 10);
    return `
      <div class="sessions-list">
        <div class="sessions-header">
          <span>Date</span><span>Stars</span><span>Games</span>
        </div>
        ${recent
          .map(
            (s) => `
          <div class="session-row">
            <span>${new Date(s.date).toLocaleDateString("en", { month: "short", day: "numeric" })}</span>
            <span>⭐ ${s.stars || 0}</span>
            <span>🎮 ${s.games || 0}</span>
          </div>
        `,
          )
          .join("")}
      </div>
    `;
  }

  return { render };
})();

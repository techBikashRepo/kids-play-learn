/**
 * Quest Panel Component
 * Renders daily quests, badges showcase, and level progress
 */
window.QuestPanel = (function () {
  "use strict";

  let _lang = "en-US";

  function render(containerId, lang) {
    _lang = lang || _lang;
    const el = document.getElementById(containerId);
    if (!el) return;

    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const quests = RewardSystem.getQuests();
    const stats = RewardSystem.getStats();

    el.innerHTML = `
      <div class="quest-panel animate-in">
        <div class="panel-section">
          <h3 class="panel-title">📜 ${data.ui.quest}</h3>
          <div class="quest-list">
            ${quests.map((q) => _renderQuest(q)).join("")}
          </div>
        </div>

        <div class="panel-section">
          <h3 class="panel-title">🏅 ${data.ui.badges}</h3>
          <div class="badges-grid">
            ${_renderBadges(data, stats)}
          </div>
        </div>

        <div class="panel-section">
          <h3 class="panel-title">📈 ${data.ui.progress}</h3>
          ${_renderStats(stats, data)}
        </div>
      </div>
    `;
  }

  function _renderQuest(q) {
    const pct = Math.min(100, Math.round((q.progress / q.goal) * 100));
    return `
      <div class="quest-item ${q.completed ? "quest-done" : ""}">
        <div class="quest-text">${q.completed ? "✅" : "📋"} ${q.text}</div>
        <div class="quest-meta">
          <div class="quest-bar-wrap">
            <div class="quest-bar-fill" style="width:${pct}%"></div>
          </div>
          <span class="quest-count">${q.progress}/${q.goal}</span>
          <span class="quest-reward">+${q.reward}⭐</span>
        </div>
      </div>
    `;
  }

  function _renderBadges(data, stats) {
    return data.badges
      .map((b) => {
        const earned = RewardSystem.hasBadge(b.id);
        return `
        <div class="badge-item ${earned ? "badge-earned" : "badge-locked"}" 
             title="${b.desc}" onclick="QuestPanel.showBadgeDetail('${b.id}')">
          <div class="badge-emoji">${earned ? b.emoji : "🔒"}</div>
          <div class="badge-name">${earned ? b.name : "???"}</div>
        </div>
      `;
      })
      .join("");
  }

  function _renderStats(stats, data) {
    const acc = stats.accuracy || 100;
    return `
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-icon">🎮</div>
          <div class="stat-num">${stats.gamesPlayed}</div>
          <div class="stat-lbl">Games</div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">✅</div>
          <div class="stat-num">${stats.correctTotal}</div>
          <div class="stat-lbl">Correct</div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">🎯</div>
          <div class="stat-num">${acc}%</div>
          <div class="stat-lbl">Accuracy</div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">🔥</div>
          <div class="stat-num">${stats.streak}</div>
          <div class="stat-lbl">Streak</div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">⭐</div>
          <div class="stat-num">${stats.totalStars}</div>
          <div class="stat-lbl">Total Stars</div>
        </div>
        <div class="stat-item">
          <div class="stat-icon">📚</div>
          <div class="stat-num">${stats.lettersLearned.length}</div>
          <div class="stat-lbl">Letters</div>
        </div>
      </div>
      <div class="accuracy-bar-wrap">
        <label>Accuracy</label>
        <div class="accuracy-bar"><div class="accuracy-fill" style="width:${acc}%"></div></div>
        <span>${acc}%</span>
      </div>
    `;
  }

  function showBadgeDetail(id) {
    const lang = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const badge = lang.badges.find((b) => b.id === id);
    if (!badge) return;
    const earned = RewardSystem.hasBadge(id);
    MascotSystem.say(
      earned
        ? `${badge.emoji} ${badge.name}! ${badge.desc}`
        : `🔒 ${badge.desc}`,
      3000,
    );
  }

  function setLanguage(lang) {
    _lang = lang;
  }

  return { render, showBadgeDetail, setLanguage };
})();

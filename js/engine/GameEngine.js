/* ============================================================
   GameEngine.js — Core Game Lifecycle Manager
   Registers games, launches them, handles answers,
   tracks scores, stars, levels and shows results.
   ============================================================ */
"use strict";

window.GameEngine = (function () {
  // ── Registry: gameId → game object ──────────────────────────
  const _registry = {};

  // ── Active game state ─────────────────────────────────────────
  let _active = null; // { id, game, container, session }
  let _lang = "en-US";
  let _timerInterval = null;

  // ── Per-session tracking ──────────────────────────────────────
  const _session = {
    gameId: null,
    startTime: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    maxStreak: 0,
    difficulty: 1,
  };

  // ── Register a game plugin ────────────────────────────────────
  /**
   * Register a game module.
   * @param {string} id   - unique game ID
   * @param {object} game - { name, start(container,opts), update(), end(), cleanup() }
   */
  function registerGame(id, game) {
    if (!id || typeof game !== "object") {
      console.warn(`[GameEngine] registerGame: invalid args for id="${id}"`);
      return;
    }
    _registry[id] = game;
  }

  /** Alias used by legacy game files. */
  function register(id, game) {
    return registerGame(id, game);
  }

  /** Get a game object by id. */
  function getGame(id) {
    return _registry[id] || null;
  }

  /** List all registered game IDs. */
  function listGames() {
    return Object.keys(_registry);
  }

  // ── Launch a game ─────────────────────────────────────────────
  /**
   * Launch a registered game.
   * @param {string} gameId
   * @param {string} containerId  - DOM element id to inject into
   * @param {object} [options]    - { lang, difficulty, ... }
   */
  function launch(gameId, containerId, options = {}) {
    // Stop any running game first
    if (_active) stop();

    const game = _registry[gameId];
    if (!game) {
      console.error(`[GameEngine] Game "${gameId}" not registered.`);
      return false;
    }

    const container = document.getElementById(containerId);
    if (!container) {
      console.error(`[GameEngine] Container "#${containerId}" not found.`);
      return false;
    }

    // Initialise session
    _session.gameId = gameId;
    _session.startTime = Date.now();
    _session.correct = 0;
    _session.wrong = 0;
    _session.streak = 0;
    _session.maxStreak = 0;
    _session.difficulty = options.difficulty || 1;

    _active = {
      id: gameId,
      game,
      container,
      options: { lang: _lang, ...options },
    };

    // Clear container and build HUD
    container.innerHTML = "";
    container.className = "game-active-container";
    _renderHUD(container, gameId);

    // Game area
    const area = document.createElement("div");
    area.id = "game-area";
    area.className = "game-area";
    container.appendChild(area);

    // Emit event
    if (window.EventBus)
      EventBus.emit(EventBus.Events.GAME_STARTED, { gameId, options });

    // Record session
    if (window.StateManager) StateManager.startSession();
    else if (window.RewardSystem) RewardSystem.recordSessionPlay();

    // Mascot guide
    _mascotGuide(gameId);

    // Initialise the game
    try {
      if (typeof game.start === "function") game.start(area, _active.options);
      else if (typeof game.init === "function")
        game.init(area, _active.options);
    } catch (e) {
      console.error("[GameEngine] game init error:", e);
    }

    return true;
  }

  // ── Render HUD (score bar at top of game) ─────────────────────
  function _renderHUD(container, gameId) {
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const gData = (data.games && data.games[gameId]) || {};
    const name = gData.name || gameId;
    const emoji = gData.emoji || "🎮";

    const hud = document.createElement("div");
    hud.id = "game-hud";
    hud.className = "game-hud";
    hud.innerHTML = `
      <div class="hud-left">
        <button class="btn-hud btn-back" id="btn-game-back" title="Back to Map" aria-label="Back to Map">🏠</button>
        <span class="hud-title">${emoji} ${name}</span>
      </div>
      <div class="hud-center">
        <span id="hud-score"    class="hud-score">⭐ 0</span>
        <span id="hud-streak"   class="hud-streak hidden"></span>
      </div>
      <div class="hud-right">
        <span id="hud-diff"     class="hud-diff">⭐</span>
        <span id="hud-progress" class="hud-progress"></span>
      </div>
    `;
    container.appendChild(hud);
    document
      .getElementById("btn-game-back")
      .addEventListener("click", () => stop());
  }

  // ── Answer handler ────────────────────────────────────────────
  /**
   * Call this after each answer.
   * @param {string}  gameId
   * @param {boolean} isCorrect
   * @param {number}  [timeTakenMs]
   * @returns {number} current difficulty level
   */
  function handleAnswer(gameId, isCorrect, timeTakenMs) {
    if (isCorrect) {
      _session.correct++;
      _session.streak++;
      _session.maxStreak = Math.max(_session.streak, _session.maxStreak);
      // Increase difficulty every 3 correct
      if (_session.streak >= 3 && _session.difficulty < 3) {
        _session.difficulty++;
        _session.streak = 0;
      }
      if (window.StateManager) StateManager.recordCorrect();
      else if (window.RewardSystem) RewardSystem.recordCorrect();
      if (window.MascotSystem) MascotSystem.celebrate();
    } else {
      _session.wrong++;
      const wrongStreak = _session.wrong; // simplistic
      // Decrease difficulty after 2 wrong
      if (_session.difficulty > 1 && wrongStreak % 2 === 0)
        _session.difficulty--;
      if (window.StateManager) StateManager.recordWrong();
      else if (window.RewardSystem) RewardSystem.recordWrong();
      if (window.MascotSystem) MascotSystem.encourage();
    }

    // Update HUD
    const stars = window.StateManager
      ? StateManager.getStars()
      : window.RewardSystem
        ? RewardSystem.getStars()
        : 0;
    updateScore(stars);
    updateStreak(_session.streak);
    updateDifficulty(_session.difficulty);

    return _session.difficulty;
  }

  // ── End game and show results ─────────────────────────────────
  /**
   * Call when a game finishes naturally.
   * @param {string} gameId
   * @param {object} [extra]  additional stats to display
   */
  function endGame(gameId, extra = {}) {
    const duration = Math.round((Date.now() - _session.startTime) / 1000);
    const total = _session.correct + _session.wrong;
    const accuracy =
      total > 0 ? Math.round((_session.correct / total) * 100) : 100;

    // Stars: 1 per correct + accuracy bonuses
    let starsEarned = _session.correct;
    if (accuracy >= 90) starsEarned += 5;
    else if (accuracy >= 70) starsEarned += 3;
    else if (accuracy >= 50) starsEarned += 1;

    if (window.StateManager) StateManager.addStars(starsEarned);
    else if (window.RewardSystem) RewardSystem.addStars(starsEarned);

    const totalStars = window.StateManager
      ? StateManager.getStars()
      : window.RewardSystem
        ? RewardSystem.getStars()
        : 0;

    if (window.EventBus)
      EventBus.emit(EventBus.Events.GAME_COMPLETED, {
        gameId,
        starsEarned,
        accuracy,
        duration,
        correct: _session.correct,
        total,
      });

    // Show results screen
    if (_active && _active.container) {
      _showResults(_active.container, {
        correct: _session.correct,
        total,
        accuracy,
        duration,
        starsEarned,
        totalStars,
        extra,
      });
    }

    _active = null;
    stopTimer();
  }

  function _showResults(container, r) {
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const ui = data.ui || {};
    const stars = "⭐".repeat(Math.min(5, Math.ceil((r.accuracy / 100) * 5)));

    container.innerHTML = `
      <div class="results-screen animate-in" style="padding:20px;text-align:center;">
        <div style="font-size:72px;margin:16px 0;">🎉</div>
        <h2 style="font-size:28px;font-weight:900;color:#333;margin-bottom:8px;">
          ${ui.congratulations || "Congratulations!"}
        </h2>
        <div style="font-size:36px;margin:12px 0;">${stars}</div>
        <div class="results-stats" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0;">
          ${_resultStat("✅", ui.correctAnswer || "Correct", `${r.correct} / ${r.total}`)}
          ${_resultStat("⭐", ui.stars || "Stars", `+${r.starsEarned}`)}
          ${_resultStat("🎯", "Accuracy", `${r.accuracy}%`)}
          ${_resultStat("⏱️", "Time", `${r.duration}s`)}
        </div>
        <div style="font-size:18px;font-weight:700;color:#667eea;margin-bottom:24px;">
          Total ⭐ ${r.totalStars}
        </div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-play btn-play-again" onclick="if(window.App)App.goToMap()" 
            style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;font-size:17px;font-weight:800;padding:14px 24px;border-radius:20px;border:none;cursor:pointer;">
            🗺️ ${ui.backToMap || "World Map"}
          </button>
        </div>
      </div>
    `;
    if (window.MascotSystem) {
      MascotSystem.celebrate();
      if (typeof MascotSystem.triggerConfetti === "function")
        MascotSystem.triggerConfetti();
    }
  }

  function _resultStat(icon, label, value) {
    return `<div style="background:#f8f9ff;border-radius:16px;padding:14px 8px;">
      <div style="font-size:24px;">${icon}</div>
      <div style="font-size:11px;color:#888;font-weight:700;margin:4px 0;">${label}</div>
      <div style="font-size:22px;font-weight:900;color:#333;">${value}</div>
    </div>`;
  }

  // ── Stop (quit) current game ──────────────────────────────────
  function stop() {
    if (_active) {
      try {
        if (typeof _active.game.cleanup === "function") _active.game.cleanup();
        else if (typeof _active.game.end === "function") _active.game.end();
      } catch (e) {}
      _active = null;
    }
    stopTimer();
    if (window.EventBus) EventBus.emit(EventBus.Events.GAME_STOPPED, {});
    if (window.App && typeof App.goToMap === "function") App.goToMap();
  }

  // ── HUD updaters ──────────────────────────────────────────────
  function updateScore(stars) {
    const el = document.getElementById("hud-score");
    if (el) {
      el.textContent = `⭐ ${stars}`;
      el.classList.add("hud-score-bump");
      setTimeout(() => el.classList.remove("hud-score-bump"), 300);
    }
  }

  function updateStreak(n) {
    const el = document.getElementById("hud-streak");
    if (!el) return;
    if (n >= 2) {
      el.textContent = `🔥 ${n}`;
      el.classList.remove("hidden");
    } else el.classList.add("hidden");
  }

  function updateDifficulty(d) {
    const el = document.getElementById("hud-diff");
    if (el) el.textContent = d === 1 ? "⭐" : d === 2 ? "⭐⭐" : "⭐⭐⭐";
  }

  function updateProgress(current, total) {
    const el = document.getElementById("hud-progress");
    if (el) el.textContent = `${current} / ${total}`;
  }

  // ── Timer helpers ─────────────────────────────────────────────
  function startTimer(seconds, onTick, onExpire) {
    stopTimer();
    let t = seconds;
    if (onTick) onTick(t);
    _timerInterval = setInterval(() => {
      t--;
      if (onTick) onTick(t);
      if (t <= 0) {
        stopTimer();
        if (onExpire) onExpire();
      }
    }, 1000);
  }

  function stopTimer() {
    if (_timerInterval) {
      clearInterval(_timerInterval);
      _timerInterval = null;
    }
  }

  // ── Answer button builder ─────────────────────────────────────
  /**
   * Create answer buttons from choices array.
   * @param {Array}    choices  - [{ value, correct, display }, ...]
   * @param {Function} onChoose - (isCorrect, choice) => void
   * @param {string}   [cls]    - extra CSS class
   * @returns {HTMLButtonElement[]}
   */
  function buildAnswerButtons(choices, onChoose, cls = "") {
    return choices.map((ch) => {
      const btn = document.createElement("button");
      btn.className = `answer-btn ${cls}`.trim();
      btn.innerHTML = ch.display !== undefined ? ch.display : String(ch.value);
      btn.dataset.correct = ch.correct;

      // Ripple effect
      btn.addEventListener("click", (e) => {
        if (btn.disabled) return;
        // Ripple
        const ripple = document.createElement("span");
        ripple.className = "ripple-effect";
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px;`;
        btn.style.position = "relative";
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 650);

        // Disable all
        const peers = btn.closest(".answer-grid")
          ? btn.closest(".answer-grid").querySelectorAll(".answer-btn")
          : [btn];
        peers.forEach((b) => (b.disabled = true));

        // Visual feedback
        if (ch.correct) {
          btn.classList.add("answer-correct");
        } else {
          btn.classList.add("answer-wrong");
          peers.forEach((b) => {
            if (b.dataset.correct === "true") b.classList.add("answer-correct");
          });
        }

        onChoose(ch.correct, ch);
      });

      return btn;
    });
  }

  // ── Language ──────────────────────────────────────────────────
  function setLanguage(lang) {
    _lang = lang;
  }
  function getLanguage() {
    return _lang;
  }

  // ── Mascot guide for game ─────────────────────────────────────
  function _mascotGuide(gameId) {
    if (!window.MascotSystem) return;
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const guides = (data.mascot && data.mascot.guide) || ["Ready? Let's play!"];
    MascotSystem.guide(guides[Math.floor(Math.random() * guides.length)]);
  }

  // ── addStar shortcut ─────────────────────────────────────────
  function addStar() {
    if (window.StateManager) StateManager.addStars(1);
    else if (window.RewardSystem) RewardSystem.addStars(1);
  }

  // Public API
  return {
    registerGame,
    register, // legacy alias
    getGame,
    listGames,
    launch,
    startGame: launch, // alias
    stop,
    endGame,
    handleAnswer,
    updateScore,
    updateStreak,
    updateDifficulty,
    updateProgress,
    startTimer,
    stopTimer,
    buildAnswerButtons,
    setLanguage,
    getLanguage,
    addStar,
  };
})();

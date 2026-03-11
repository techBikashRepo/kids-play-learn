/**
 * Core Game Engine
 * Manages game lifecycle: load, start, answer, end, transition
 * Acts as the central coordinator between all modules
 */
window.GameEngine = (function () {
  "use strict";

  let _currentGame = null;
  let _questionTimer = null;
  let _timerInterval = null;
  let _timeLeft = 0;
  let _lang = "en-US";
  let _onComplete = null;

  // ── Game Registry ─────────────────────────────────────────────
  // Each game is an object with: { id, init(container, options), cleanup() }
  const _registry = {};

  function register(id, gameObj) {
    _registry[id] = gameObj;
  }

  // ── Launch a game ─────────────────────────────────────────────
  function launch(gameId, containerId, options = {}) {
    if (_currentGame) stop();

    const game = _registry[gameId];
    if (!game) {
      console.error(`GameEngine: Game "${gameId}" not found`);
      return;
    }

    const container = document.getElementById(containerId);
    if (!container) {
      console.error(`GameEngine: Container "${containerId}" not found`);
      return;
    }

    _currentGame = { id: gameId, game, container, options };

    // Create session for adaptive difficulty
    AdaptiveLearning.createSession(gameId);

    // Record in reward system
    RewardSystem.recordSessionPlay();

    // Show game UI
    container.innerHTML = "";
    container.className = "game-active-container";

    // Show game HUD
    _renderHUD(container, gameId, options);

    // Mount the game into the game area
    const gameArea = document.createElement("div");
    gameArea.id = "game-area";
    gameArea.className = "game-area";
    container.appendChild(gameArea);

    // Guide mascot
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const guides = data.mascot.guide;
    MascotSystem.guide(guides[Math.floor(Math.random() * guides.length)]);

    // Init game logic
    try {
      game.init(gameArea, { ...options, lang: _lang });
    } catch (e) {
      console.error("GameEngine: game.init error", e);
    }
  }

  function _renderHUD(container, gameId, options) {
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const gameName = (data.games[gameId] && data.games[gameId].name) || gameId;

    const hud = document.createElement("div");
    hud.id = "game-hud";
    hud.className = "game-hud";
    hud.innerHTML = `
      <div class="hud-left">
        <button class="btn-hud btn-back" onclick="GameEngine.stop()" title="${data.ui.backToMap}">
          🏠
        </button>
        <span class="hud-title">${data.games[gameId] ? data.games[gameId].emoji : "🎮"} ${gameName}</span>
      </div>
      <div class="hud-center">
        <span id="hud-score" class="hud-score">⭐ 0</span>
        <span id="hud-streak" class="hud-streak hidden"></span>
      </div>
      <div class="hud-right">
        <span id="hud-diff">${AdaptiveLearning.getDifficultyLabel(gameId)}</span>
        <span id="hud-progress" class="hud-progress"></span>
      </div>
    `;
    container.appendChild(hud);
  }

  // Update HUD score
  function updateScore(stars) {
    const el = document.getElementById("hud-score");
    if (el) {
      el.textContent = `⭐ ${stars}`;
      el.classList.add("hud-score-bump");
      setTimeout(() => el.classList.remove("hud-score-bump"), 300);
    }
  }

  // Update streak display
  function updateStreak(n) {
    const el = document.getElementById("hud-streak");
    if (!el) return;
    if (n >= 2) {
      el.textContent = `🔥 ${n}`;
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  }

  // Update difficulty
  function updateDifficulty(gameId) {
    const el = document.getElementById("hud-diff");
    if (el) el.textContent = AdaptiveLearning.getDifficultyLabel(gameId);
  }

  // Update progress (e.g., "3 / 10")
  function updateProgress(current, total) {
    const el = document.getElementById("hud-progress");
    if (el) el.textContent = `${current} / ${total}`;
  }

  // ── Answer Handling ───────────────────────────────────────────
  function handleAnswer(gameId, isCorrect, timeTakenMs) {
    const newDiff = AdaptiveLearning.recordAnswer(
      gameId,
      isCorrect,
      timeTakenMs,
    );
    updateDifficulty(gameId);

    if (isCorrect) {
      RewardSystem.recordCorrect();
      MascotSystem.celebrate();
      const stats = RewardSystem.getStats();
      updateScore(stats.stars);
      updateStreak(stats.consecutiveCorrect);
    } else {
      RewardSystem.recordWrong();
      MascotSystem.encourage();
    }
    return newDiff;
  }

  // ── End a game session ────────────────────────────────────────
  function endGame(gameId, extraStats = {}) {
    const result = AdaptiveLearning.endSession(gameId);
    RewardSystem.addStars(result.stars);

    const stats = RewardSystem.getStats();
    const container = _currentGame && _currentGame.container;

    // Show results screen
    if (container) {
      _showResults(container, result, stats, extraStats);
    }
    _currentGame = null;
    if (_onComplete) _onComplete(result);
  }

  function _showResults(container, result, stats, extra) {
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    container.innerHTML = `
      <div class="results-screen animate-in">
        <div class="results-header">
          <div class="results-emoji">🎉</div>
          <h2 class="results-title">${data.ui.congratulations}</h2>
        </div>
        <div class="results-stats">
          <div class="result-stat">
            <span class="result-icon">✅</span>
            <span class="result-label">${data.ui.correctAnswer}</span>
            <span class="result-value">${result.correct} / ${result.total}</span>
          </div>
          <div class="result-stat">
            <span class="result-icon">⭐</span>
            <span class="result-label">${data.ui.stars}</span>
            <span class="result-value">+${result.stars}</span>
          </div>
          <div class="result-stat">
            <span class="result-icon">🎯</span>
            <span class="result-label">Accuracy</span>
            <span class="result-value">${result.accuracy}%</span>
          </div>
          <div class="result-stat">
            <span class="result-icon">⏱️</span>
            <span class="result-label">Time</span>
            <span class="result-value">${result.duration}s</span>
          </div>
        </div>
        <div class="results-total">
          <span>Total ⭐ ${stats.stars}</span>
          <span>${stats.levelData ? stats.levelData.emoji + " " + stats.levelData.name : ""}</span>
        </div>
        <div class="results-buttons">
          <button class="btn-play btn-play-again" onclick="App.goToMap()">
            🗺️ ${data.ui.backToMap}
          </button>
          <button class="btn-play btn-play-more" onclick="App.goToMap()">
            🎮 ${data.ui.playMore}
          </button>
        </div>
      </div>
    `;
    MascotSystem.celebrate();
    MascotSystem.triggerConfetti();
  }

  // ── Stop current game ─────────────────────────────────────────
  function stop() {
    if (_currentGame) {
      try {
        if (_currentGame.game.cleanup) _currentGame.game.cleanup();
      } catch (e) {}
      _currentGame = null;
    }
    if (_timerInterval) {
      clearInterval(_timerInterval);
      _timerInterval = null;
    }
    // Return to world map
    if (window.App) App.goToMap();
  }

  // ── Countdown Timer ───────────────────────────────────────────
  function startTimer(seconds, onTick, onExpire) {
    if (_timerInterval) clearInterval(_timerInterval);
    _timeLeft = seconds;
    if (onTick) onTick(_timeLeft);
    _timerInterval = setInterval(() => {
      _timeLeft--;
      if (onTick) onTick(_timeLeft);
      if (_timeLeft <= 0) {
        clearInterval(_timerInterval);
        _timerInterval = null;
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

  // ── Helpers ───────────────────────────────────────────────────
  // Generic answer button builder
  function buildAnswerButtons(choices, onChoose, extraClass = "") {
    return choices.map((ch) => {
      const btn = document.createElement("button");
      btn.className = `answer-btn ${extraClass}`;
      btn.innerHTML = ch.display || ch.value;
      btn.dataset.correct = ch.correct;
      btn.onclick = () => {
        if (btn.disabled) return;
        // Disable all buttons
        const allBtns = btn.parentElement
          ? btn.parentElement.querySelectorAll(".answer-btn")
          : [];
        allBtns.forEach((b) => (b.disabled = true));
        // Visual feedback
        if (ch.correct) {
          btn.classList.add("answer-correct");
        } else {
          btn.classList.add("answer-wrong");
          allBtns.forEach((b) => {
            if (b.dataset.correct === "true") b.classList.add("answer-correct");
          });
        }
        onChoose(ch.correct, ch);
      };
      return btn;
    });
  }

  // Animate element entrance
  function animateIn(el, cls = "animate-pop") {
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 600);
  }

  function setLanguage(lang) {
    _lang = lang;
  }
  function setOnComplete(cb) {
    _onComplete = cb;
  }

  return {
    register,
    launch,
    handleAnswer,
    endGame,
    stop,
    startTimer,
    stopTimer,
    updateScore,
    updateStreak,
    updateProgress,
    buildAnswerButtons,
    animateIn,
    setLanguage,
    setOnComplete,
  };
})();

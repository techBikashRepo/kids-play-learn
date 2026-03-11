/**
 * World Map Component
 * Renders the adventure world map with unlockable worlds and game grids
 */
window.WorldMap = (function () {
  "use strict";

  let _lang = "en-US";
  let _container = null;

  // World definitions with their games list
  const WORLDS = [
    {
      id: "forest",
      color: "#56ab2f",
      gradient: "linear-gradient(135deg,#a8e063,#56ab2f)",
      games: [
        { id: "letterMatch", starsNeeded: 0 },
        { id: "missingLetter", starsNeeded: 5 },
        { id: "wordBuilder", starsNeeded: 10 },
        { id: "phonicsGame", starsNeeded: 20 },
        { id: "alphabetPuzzle", starsNeeded: 30 },
      ],
    },
    {
      id: "ocean",
      color: "#2193b0",
      gradient: "linear-gradient(135deg,#6dd5ed,#2193b0)",
      games: [
        { id: "animalSounds", starsNeeded: 0 },
        { id: "fruitMatch", starsNeeded: 5 },
        { id: "memoryCards", starsNeeded: 15 },
      ],
    },
    {
      id: "castle",
      color: "#8e44ad",
      gradient: "linear-gradient(135deg,#d7a7f8,#8e44ad)",
      games: [
        { id: "wordBuilder", starsNeeded: 0 },
        { id: "wordScramble", starsNeeded: 10 },
        { id: "spellingBee", starsNeeded: 25 },
      ],
    },
    {
      id: "space",
      color: "#1a1a2e",
      gradient: "linear-gradient(135deg,#4a4a8a,#1a1a2e)",
      games: [
        { id: "planetQuiz", starsNeeded: 0 },
        { id: "rocketQuiz", starsNeeded: 10 },
        { id: "starCollector", starsNeeded: 20 },
      ],
    },
    {
      id: "art",
      color: "#f7971e",
      gradient: "linear-gradient(135deg,#ffd200,#f7971e)",
      games: [
        { id: "shapeSort", starsNeeded: 0 },
        { id: "colorMatch", starsNeeded: 10 },
        { id: "patternMatch", starsNeeded: 20 },
      ],
    },
    {
      id: "city",
      color: "#e74c3c",
      gradient: "linear-gradient(135deg,#f7b733,#e74c3c)",
      games: [
        { id: "countingGame", starsNeeded: 0 },
        { id: "additionRace", starsNeeded: 5 },
        { id: "subtractionFun", starsNeeded: 15 },
        { id: "numberOrder", starsNeeded: 25 },
        { id: "balloonPop", starsNeeded: 35 },
        { id: "treasureHunt", starsNeeded: 50 },
      ],
    },
  ];

  function render(containerId, lang) {
    _lang = lang || _lang;
    _container = document.getElementById(containerId);
    if (!_container) return;

    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const stats = RewardSystem.getStats();

    _container.innerHTML = `
      <div class="map-header">
        <div class="map-player-bar">
          <div class="player-avatar">${stats.levelData ? stats.levelData.emoji : "🌱"}</div>
          <div class="player-info">
            <div class="player-level">${data.ui.level} ${stats.level} — ${stats.levelData ? stats.levelData.name : ""}</div>
            <div class="player-stars">⭐ ${stats.stars} ${data.ui.stars}</div>
          </div>
          <div class="player-streak">🔥 ${stats.streak}</div>
        </div>
        <div class="map-progress-strip">
          ${_renderLevelProgress(stats, data)}
        </div>
      </div>
      <div class="worlds-container" id="worlds-container">
        ${WORLDS.map((w, i) => _renderWorld(w, i, data, stats)).join("")}
      </div>
    `;
  }

  function _renderLevelProgress(stats, data) {
    const next = RewardSystem.getNextLevelData();
    if (!next) return '<div class="level-max">👑 MAX LEVEL!</div>';
    const cur = RewardSystem.getLevelData();
    const pct = Math.min(
      100,
      Math.round(
        ((stats.totalStars - cur.minStars) / (next.minStars - cur.minStars)) *
          100,
      ),
    );
    return `
      <div class="level-progress-wrap">
        <span class="lp-label">${cur.emoji}</span>
        <div class="lp-bar"><div class="lp-fill" style="width:${pct}%"></div></div>
        <span class="lp-label">${next.emoji}</span>
        <span class="lp-pct">${pct}%</span>
      </div>
    `;
  }

  function _renderWorld(world, idx, data, stats) {
    const worldData = data.worlds[world.id];
    const unlocked = idx === 0 || stats.totalStars >= _worldUnlockStars(idx);
    const progress = stats.worldProgress[world.id] || 0;
    const lockClass = unlocked ? "" : "world-locked";

    return `
      <div class="world-card ${lockClass}" id="world-${world.id}"
           style="background:${world.gradient}" 
           onclick="${unlocked ? `WorldMap.openWorld('${world.id}')` : "WorldMap.showLocked()"}">
        <div class="world-emoji">${worldData.emoji}</div>
        <div class="world-info">
          <div class="world-name">${worldData.name}</div>
          <div class="world-theme">${worldData.theme}</div>
          <div class="world-desc">${worldData.desc}</div>
        </div>
        <div class="world-progress-bar">
          <div class="world-progress-fill" style="width:${progress}%"></div>
        </div>
        ${!unlocked ? `<div class="world-lock-overlay">🔒 ${_worldUnlockStars(idx)} ⭐</div>` : ""}
        ${progress >= 100 ? '<div class="world-complete-badge">✅ Done!</div>' : ""}
      </div>
    `;
  }

  function _worldUnlockStars(idx) {
    const thresholds = [0, 10, 30, 60, 100, 150];
    return thresholds[idx] || 0;
  }

  function openWorld(worldId) {
    VoiceSystem.playClickSound();
    const world = WORLDS.find((w) => w.id === worldId);
    if (!world) return;

    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const stats = RewardSystem.getStats();
    const worldData = data.worlds[worldId];

    // Show the world's game list
    _container.innerHTML = `
      <div class="world-detail animate-in">
        <div class="world-detail-header" style="background:${world.gradient}">
          <button class="btn-back-world" onclick="WorldMap.render('${_container.id}','${_lang}')">← ${data.ui.backToMap}</button>
          <div class="wd-emoji">${worldData.emoji}</div>
          <div class="wd-name">${worldData.name}</div>
          <div class="wd-theme">${worldData.theme}</div>
        </div>
        <div class="world-games-grid">
          ${world.games.map((g) => _renderGameCard(g, data, stats, world.gradient)).join("")}
        </div>
      </div>
    `;

    const wName = worldData.name;
    MascotSystem.guide(`Welcome to ${wName}! Choose a game!`);
  }

  function _renderGameCard(gameDef, data, stats, gradient) {
    const gameData = data.games[gameDef.id];
    if (!gameData) return "";
    const unlocked = stats.totalStars >= gameDef.starsNeeded;
    const lockClass = unlocked ? "" : "game-locked";

    return `
      <div class="game-card-thumb ${lockClass}"
           style="${unlocked ? `border-top: 4px solid ${gradient.split(",")[1] || "#aaa"}` : ""}"
           onclick="${unlocked ? `App.launchGame('${gameDef.id}')` : `App.showNeedStars(${gameDef.starsNeeded})`}">
        <div class="gct-emoji">${gameData.emoji}</div>
        <div class="gct-name">${gameData.name}</div>
        <div class="gct-desc">${gameData.desc}</div>
        ${!unlocked ? `<div class="gct-lock">🔒 ${gameDef.starsNeeded}⭐</div>` : ""}
      </div>
    `;
  }

  function showLocked() {
    MascotSystem.say("Earn more ⭐ stars to unlock this world!", 2500);
    VoiceSystem.playWrongSound();
  }

  function setLanguage(lang) {
    _lang = lang;
  }

  return { render, openWorld, showLocked, setLanguage, WORLDS };
})();

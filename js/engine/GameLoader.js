/* ============================================================
   GameLoader.js — Dynamic Game Module Loader
   Discovers and loads game scripts from /js/games/ and
   registers them with the GameEngine automatically.
   ============================================================ */
"use strict";

window.GameLoader = (function () {
  // Known game modules under /js/games/
  const GAME_MODULES = [
    { file: "alphabetMatch.js", id: "alphabetMatch" },
    { file: "missingLetter.js", id: "missingLetter" },
    { file: "numberCounting.js", id: "numberCounting" },
    { file: "additionGame.js", id: "additionGame" },
    { file: "subtractionGame.js", id: "subtractionGame" },
    { file: "shapeFinder.js", id: "shapeFinder" },
    { file: "animalSounds.js", id: "animalSounds" },
    { file: "memoryGame.js", id: "memoryGame" },
    { file: "puzzleGame.js", id: "puzzleGame" },
    { file: "balloonPop.js", id: "balloonPop" },
  ];

  // Also load legacy game packs (from /games/ folder)
  const LEGACY_PACKS = [
    "games/alphabetGames.js",
    "games/mathGames.js",
    "games/logicGames.js",
    "games/knowledgeGames.js",
    "games/funGames.js",
  ];

  let _loaded = 0;
  let _total = 0;
  let _onReady = null;
  let _basePath = "js/games/";
  let _debugMode = false;

  // ── Load all game modules ─────────────────────────────────────
  /**
   * Load all game scripts dynamically.
   * @param {object}   opts
   * @param {Function} [opts.onReady]    - called when ALL scripts loaded
   * @param {Function} [opts.onEach]     - called after each script (file, ok)
   * @param {boolean}  [opts.loadLegacy] - also load the old /games/ packs
   * @param {string}   [opts.basePath]   - override default base path
   */
  function loadAll(opts = {}) {
    _onReady = opts.onReady || null;
    _debugMode = opts.debug || false;
    const loadLegacy = opts.loadLegacy !== false;

    const targets = GAME_MODULES.map((m) => ({
      src: (opts.basePath || _basePath) + m.file,
      id: m.id,
    }));

    if (loadLegacy) {
      LEGACY_PACKS.forEach((p) => targets.push({ src: p, id: null }));
    }

    _total = targets.length;
    _loaded = 0;

    if (_total === 0) {
      if (_onReady) _onReady([]);
      return;
    }

    const results = [];
    targets.forEach((t) => {
      _loadScript(t.src, (ok) => {
        _loaded++;
        results.push({ file: t.src, ok });
        if (opts.onEach) opts.onEach(t.src, ok);
        if (_debugMode) {
          console.log(
            `[GameLoader] ${ok ? "✅" : "❌"} ${t.src} (${_loaded}/${_total})`,
          );
        }
        if (_loaded === _total) {
          if (_onReady) _onReady(results);
        }
      });
    });
  }

  // ── Load a single script ──────────────────────────────────────
  /**
   * Load a script by URL and call back when done.
   * @param {string}   src
   * @param {Function} callback  (ok: boolean) => void
   */
  function _loadScript(src, callback) {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      callback(true);
      return;
    }

    const tag = document.createElement("script");
    tag.src = src;
    tag.async = false; // maintain load order within the batch
    tag.onload = () => callback(true);
    tag.onerror = () => {
      console.warn(`[GameLoader] Failed to load: ${src}`);
      callback(false);
    };
    document.head.appendChild(tag);
  }

  // ── Load a single game by id / file ──────────────────────────
  /**
   * Load and register one game module on demand.
   * @param {string}   gameId
   * @param {Function} [callback]  (ok: boolean) => void
   */
  function loadGame(gameId, callback) {
    const module = GAME_MODULES.find((m) => m.id === gameId);
    if (!module) {
      console.warn(`[GameLoader] Unknown game id: "${gameId}"`);
      if (callback) callback(false);
      return;
    }
    const src = _basePath + module.file;
    _loadScript(src, (ok) => {
      if (ok && _debugMode) console.log(`[GameLoader] Loaded game: ${gameId}`);
      if (callback) callback(ok);
    });
  }

  // ── Preload critical games (first 3) ─────────────────────────
  function preload(callback) {
    const priority = GAME_MODULES.slice(0, 3);
    let done = 0;
    priority.forEach((m) => {
      _loadScript(_basePath + m.file, () => {
        done++;
        if (done === priority.length && callback) callback();
      });
    });
  }

  // ── Query helpers ─────────────────────────────────────────────
  function getLoadedCount() {
    return _loaded;
  }
  function getTotalCount() {
    return _total;
  }
  function getModuleList() {
    return [...GAME_MODULES];
  }

  function isLoaded(gameId) {
    const m = GAME_MODULES.find((x) => x.id === gameId);
    if (!m) return false;
    return !!document.querySelector(`script[src="${_basePath + m.file}"]`);
  }

  // ── Status bar (useful during splash screen) ───────────────────
  /**
   * Inject a simple loading progress bar into a container.
   * @param {string} containerId
   */
  function showLoadingBar(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div class="loader-wrap" style="padding:20px;text-align:center;">
        <div style="font-size:36px;margin-bottom:8px;">🎮</div>
        <div style="font-size:14px;font-weight:700;color:rgba(255,255,255,0.8);margin-bottom:12px;" id="_gl_label">
          Loading games…
        </div>
        <div style="background:rgba(255,255,255,0.2);border-radius:99px;height:8px;overflow:hidden;max-width:200px;margin:0 auto;">
          <div id="_gl_bar" style="height:100%;background:#FFD700;border-radius:99px;width:0%;transition:width 0.3s;"></div>
        </div>
      </div>
    `;
  }

  function updateLoadingBar(loaded, total) {
    const bar = document.getElementById("_gl_bar");
    const label = document.getElementById("_gl_label");
    const pct = total > 0 ? Math.round((loaded / total) * 100) : 0;
    if (bar) bar.style.width = pct + "%";
    if (label) label.textContent = `Loading games… ${loaded}/${total}`;
  }

  // Public API
  return {
    loadAll,
    loadGame,
    preload,
    getLoadedCount,
    getTotalCount,
    getModuleList,
    isLoaded,
    showLoadingBar,
    updateLoadingBar,
    GAME_MODULES,
    LEGACY_PACKS,
  };
})();

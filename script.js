/* ============================================================
   Kids Learning Adventure — Main App Bootstrap (script.js)
   Orchestrates all modules, screen routing, events
   ============================================================ */

"use strict";

window.App = (function () {
  /* ── State ────────────────────────────────────────────────── */
  let _currentScreen = "splash";
  let _lang = "en-US";
  let _deferredInstall = null;

  /* ── Screen IDs mapped to DOM element ids ─────────────────── */
  const SCREENS = [
    "splash",
    "home",
    "map",
    "game",
    "quests",
    "settings",
    "dashboard",
  ];

  /* ── Init ─────────────────────────────────────────────────── */
  function init() {
    // 1. Load rewards (creates fresh state if first run)
    if (window.RewardSystem) RewardSystem.load();

    // 2. Apply saved language preference
    const savedLang = localStorage.getItem("kla_lang") || "en-US";
    _lang = savedLang;

    // 3. Boot subsystems
    if (window.VoiceSystem) VoiceSystem.init && VoiceSystem.init(_lang);
    if (window.MascotSystem) MascotSystem.init("mascot-container");
    if (window.GameEngine) GameEngine.setLanguage(_lang);

    // 4. Set up all event listeners (rewards, badges, levels)
    _setupRewardEvents();

    // 5. Register PWA
    _registerPWA();
    _setupInstallBanner();

    // 6. Render home screen data
    _renderHomeStats();

    // 7. Show splash → then auto-advance to home after brief delay
    showScreen("splash");
    setTimeout(() => {
      showScreen("home");
    }, 2400);

    // 8. Bottom nav clicks
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.screen;
        if (target) showScreen(target);
      });
    });
  }

  /* ── showScreen ───────────────────────────────────────────── */
  function showScreen(name) {
    // hide all
    SCREENS.forEach((id) => {
      const el = document.getElementById("screen-" + id);
      if (el) el.classList.remove("active");
    });

    // deactivate nav tabs
    document
      .querySelectorAll(".nav-tab")
      .forEach((t) => t.classList.remove("active"));

    // show target
    const target = document.getElementById("screen-" + name);
    if (target) {
      target.classList.add("active");
      target.classList.add("animate-in");
      setTimeout(() => target.classList.remove("animate-in"), 400);
    }

    _currentScreen = name;

    // activate matching nav tab
    const tab = document.querySelector(`.nav-tab[data-screen="${name}"]`);
    if (tab) tab.classList.add("active");

    // render screen content
    _renderScreen(name);

    // Mascot greeting for certain screens
    if (name === "home" && window.MascotSystem) MascotSystem.greet();
    if (name === "quests" && window.MascotSystem) MascotSystem.encourage();
  }

  /* ── _renderScreen ────────────────────────────────────────── */
  function _renderScreen(name) {
    const L = _getL();
    switch (name) {
      case "home":
        _renderHomeStats();
        break;
      case "map":
        if (window.WorldMap) WorldMap.render("world-map-container", _lang);
        break;
      case "quests":
        if (window.QuestPanel)
          QuestPanel.render("quest-panel-container", _lang);
        break;
      case "settings":
        if (window.SettingsPanel) SettingsPanel.render("settings-container");
        break;
      case "dashboard":
        if (window.Dashboard) Dashboard.render("dashboard-container");
        break;
    }
  }

  /* ── _renderHomeStats ─────────────────────────────────────── */
  function _renderHomeStats() {
    if (!window.RewardSystem) return;
    const s = RewardSystem.getStats();
    const L = _getL();

    const el = (id) => document.getElementById(id);

    // Level display
    const level = _findLevel(s.stars);
    if (el("home-level-name"))
      el("home-level-name").textContent = level
        ? level.emoji +
          " " +
          (L.levels ? L.levels[s.level - 1]?.name : "Level " + s.level)
        : "";
    if (el("home-stars-count"))
      el("home-stars-count").textContent = "⭐ " + s.stars;
    if (el("home-streak-count"))
      el("home-streak-count").textContent = s.bestStreak
        ? "🔥" + s.bestStreak
        : "";

    // Quick stats
    if (el("qs-stars")) el("qs-stars").textContent = s.stars;
    if (el("qs-correct")) el("qs-correct").textContent = s.totalCorrect;
    if (el("qs-streak")) el("qs-streak").textContent = s.bestStreak;
    if (el("qs-sessions"))
      el("qs-sessions").textContent = s.sessionsPlayed || 0;
  }

  /* ── goToMap ──────────────────────────────────────────────── */
  function goToMap() {
    showScreen("map");
  }

  /* ── launchGame ───────────────────────────────────────────── */
  function launchGame(gameId) {
    // Show game screen first
    showScreen("game");

    // Remove any previous nav-active hint
    document
      .querySelectorAll(".nav-tab")
      .forEach((t) => t.classList.remove("active"));

    // Launch via GameEngine
    if (window.GameEngine) {
      const opts = { lang: _lang };
      try {
        GameEngine.launch(gameId, "game-container", opts);
      } catch (e) {
        console.warn("Game launch error:", e);
        _showToast("Game coming soon! 🚀", 2000);
        showScreen("map");
      }
    }

    // Click sound
    if (window.VoiceSystem)
      VoiceSystem.playClickSound && VoiceSystem.playClickSound();
  }

  /* ── setLanguage ──────────────────────────────────────────── */
  function setLanguage(lang) {
    _lang = lang;
    localStorage.setItem("kla_lang", lang);

    if (window.GameEngine) GameEngine.setLanguage(lang);

    // Re-render current screen
    _renderScreen(_currentScreen);

    if (window.MascotSystem)
      MascotSystem.say(
        lang === "hi-IN"
          ? "हिंदी में आपका स्वागत है! 🙏"
          : "Switched to English! 🎉",
      );
  }

  /* ── showNeedStars ────────────────────────────────────────── */
  function showNeedStars(n) {
    if (window.MascotSystem) {
      const L = _getL();
      const msg =
        L.ui && L.ui.needStars
          ? L.ui.needStars.replace("{n}", n)
          : `Earn ${n} ⭐ to unlock!`;
      MascotSystem.say(msg, 3000);
    }
    _showToast("🔒 Need " + n + " ⭐ to unlock!", 2500);
  }

  /* ── _setupRewardEvents ───────────────────────────────────── */
  function _setupRewardEvents() {
    if (!window.RewardSystem) return;

    RewardSystem.on("starsChanged", ({ total }) => {
      _renderHomeStats();
      _showStarBurst(total);
    });

    RewardSystem.on("levelUp", ({ level, name }) => {
      if (window.MascotSystem) MascotSystem.levelUp(name || "Level " + level);
      if (window.VoiceSystem)
        VoiceSystem.playLevelUpSound && VoiceSystem.playLevelUpSound();
      _showToast("🎉 Level Up! " + (name || "") + " 🎊", 4000);
    });

    RewardSystem.on("badgeEarned", ({ badge }) => {
      if (window.MascotSystem)
        MascotSystem.celebrate(badge.name || "Badge earned!");
      _showToast(badge.emoji + " Badge: " + badge.name + " earned! 🏆", 3500);
    });

    RewardSystem.on("questComplete", ({ quest }) => {
      if (window.MascotSystem)
        MascotSystem.say("Quest complete! " + (quest.emoji || "🎯"), 2500);
      _showToast(
        "Quest Complete! " + (quest.emoji || "") + " +" + quest.reward + "⭐",
        3000,
      );
    });
  }

  /* ── _showToast ───────────────────────────────────────────── */
  function _showToast(msg, duration = 2500) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = msg;
    container.appendChild(toast);

    // Trigger reflow + show
    requestAnimationFrame(() => toast.classList.add("toast-show"));

    setTimeout(() => {
      toast.classList.remove("toast-show");
      toast.addEventListener("transitionend", () => toast.remove(), {
        once: true,
      });
    }, duration);
  }

  /* ── _showStarBurst ───────────────────────────────────────── */
  function _showStarBurst(total) {
    const el = document.getElementById("qs-stars");
    if (el) {
      el.textContent = total;
      el.classList.add("bump-anim");
      el.addEventListener(
        "animationend",
        () => el.classList.remove("bump-anim"),
        { once: true },
      );
    }
  }

  /* ── _findLevel ───────────────────────────────────────────── */
  function _findLevel(stars) {
    const L = _getL();
    if (!L.levels) return null;
    let found = L.levels[0];
    for (const lv of L.levels) {
      if (stars >= lv.minStars) found = lv;
    }
    return found;
  }

  /* ── _getL: current language data ────────────────────────── */
  function _getL() {
    return _lang === "hi-IN" && window.LANG_HI ? LANG_HI : window.LANG_EN || {};
  }

  /* ── _registerPWA ─────────────────────────────────────────── */
  function _registerPWA() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("pwa/service-worker.js")
        .then((reg) => console.log("[SW] Registered:", reg.scope))
        .catch((err) => console.warn("[SW] Registration failed:", err));
    }
  }

  /* ── _setupInstallBanner ──────────────────────────────────── */
  function _setupInstallBanner() {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      _deferredInstall = e;
      const banner = document.getElementById("install-banner");
      if (banner) banner.classList.remove("hidden");
    });

    const installBtn = document.getElementById("install-btn");
    if (installBtn) {
      installBtn.addEventListener("click", () => {
        if (!_deferredInstall) return;
        _deferredInstall.prompt();
        _deferredInstall.userChoice.then((r) => {
          if (r.outcome === "accepted") {
            const banner = document.getElementById("install-banner");
            if (banner) banner.classList.add("hidden");
          }
          _deferredInstall = null;
        });
      });
    }

    const dismissBtn = document.getElementById("install-dismiss");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        const banner = document.getElementById("install-banner");
        if (banner) banner.classList.add("hidden");
      });
    }
  }

  /* Public API */
  return { init, showScreen, goToMap, launchGame, setLanguage, showNeedStars };
})();

/* ── Boot on DOM ready ─────────────────────────────────────── */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => App.init());
} else {
  App.init();
}

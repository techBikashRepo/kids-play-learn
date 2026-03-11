/* ============================================================
   MascotSystem.js (js/systems/) — Animated Mascot Guide
   Controls the on-screen mascot character with speech
   bubbles, state-driven animations, and reactions to events.
   ============================================================ */
"use strict";

window.MascotSystem = (function () {
  // ── Mascot definitions ─────────────────────────────────────────
  const MASCOTS = {
    dino: {
      name: "Dino",
      emoji: "🦖",
      color: "#4CAF50",
      states: {
        idle: "🦖",
        thinking: "🦕",
        jump: "🦖",
        celebrate: "🦖",
        confused: "🦕",
        sleep: "💤",
        wave: "🦖",
      },
    },
    panda: {
      name: "Panda",
      emoji: "🐼",
      color: "#607D8B",
      states: {
        idle: "🐼",
        thinking: "🐼",
        jump: "🐼",
        celebrate: "🐼",
        confused: "🐼",
        sleep: "😴",
        wave: "🐼",
      },
    },
    owl: {
      name: "Ollie",
      emoji: "🦉",
      color: "#795548",
      states: {
        idle: "🦉",
        thinking: "🤔",
        jump: "🦉",
        celebrate: "🦉",
        confused: "😕",
        sleep: "💤",
        wave: "🦉",
      },
    },
    cat: {
      name: "Kitty",
      emoji: "😺",
      color: "#FF9800",
      states: {
        idle: "😺",
        thinking: "🤔",
        jump: "😸",
        celebrate: "😻",
        confused: "😿",
        sleep: "😴",
        wave: "😸",
      },
    },
    bot: {
      name: "Beep",
      emoji: "🤖",
      color: "#2196F3",
      states: {
        idle: "🤖",
        thinking: "🤔",
        jump: "🤖",
        celebrate: "🤖",
        confused: "🤖",
        sleep: "⚡",
        wave: "🤖",
      },
    },
  };

  let _mascotKey = "dino";
  let _container = null;
  let _bodyEl = null;
  let _bubbleEl = null;
  let _state = "idle";
  let _lang = "en-US";
  let _bubbleTimer = null;
  let _idleTimer = null;

  // ── Init ──────────────────────────────────────────────────────
  function init(containerId, lang) {
    if (lang) _lang = lang;
    _container = document.getElementById(containerId);
    if (!_container) {
      _container = document.createElement("div");
      _container.id = "mascot-container";
      document.body.appendChild(_container);
    }
    _render();
    _startIdleLoop();
  }

  // ── Choose a mascot ───────────────────────────────────────────
  function setMascot(key) {
    _mascotKey = MASCOTS[key] ? key : "dino";
    _render();
  }

  // ── Internal render ───────────────────────────────────────────
  function _render() {
    const m = MASCOTS[_mascotKey];
    _container.className = "mascot-container";
    _container.innerHTML = `
      <div class="mascot-bubble" id="mascot-bubble" role="status" aria-live="polite" style="display:none;"></div>
      <div class="mascot-body mascot-idle" id="mascot-body" data-state="idle" title="${m.name}">
        <span class="mascot-emoji" aria-label="${m.name} mascot">${m.states.idle}</span>
      </div>
    `;
    _bodyEl = document.getElementById("mascot-body");
    _bubbleEl = document.getElementById("mascot-bubble");

    // Click mascot to get a random tip
    _bodyEl.addEventListener("click", () => {
      const data =
        _lang === "hi-IN" && window.LANG_HI
          ? window.LANG_HI
          : window.LANG_EN || {};
      const msgs = (data.mascot && data.mascot.idle) || ["Hi there! 👋"];
      say(msgs[Math.floor(Math.random() * msgs.length)], 2500);
    });
  }

  // ── State machine ─────────────────────────────────────────────
  const STATE_CSS = {
    idle: "mascot-idle",
    celebrate: "mascot-celebrate",
    thinking: "mascot-thinking",
    confused: "mascot-confused",
    wave: "mascot-wave",
    jump: "mascot-jump",
    sleep: "",
  };

  function setState(s) {
    _state = s;
    if (!_bodyEl) return;
    // Remove all state classes
    Object.values(STATE_CSS).forEach((c) => c && _bodyEl.classList.remove(c));
    const cls = STATE_CSS[s] || "";
    if (cls) _bodyEl.classList.add(cls);
    _bodyEl.setAttribute("data-state", s);

    const m = MASCOTS[_mascotKey];
    const emoji = _bodyEl.querySelector(".mascot-emoji");
    if (emoji) emoji.textContent = m.states[s] || m.emoji;

    // Auto-reset to idle
    if (s !== "idle" && s !== "sleep") {
      setTimeout(() => {
        if (_state === s) setState("idle");
      }, 2400);
    }
  }

  // ── Speech bubble ─────────────────────────────────────────────
  /**
   * Show a speech bubble with text (and speak it via VoiceSystem).
   * @param {string} text
   * @param {number} [duration] ms — default 3 000
   * @param {boolean} [speak]   — default true
   */
  function say(text, duration = 3000, speak = true) {
    if (!_bubbleEl) return;
    if (_bubbleTimer) clearTimeout(_bubbleTimer);

    _bubbleEl.textContent = text;
    _bubbleEl.style.display = "block";
    _bubbleEl.classList.remove("bubble-hide");
    _bubbleEl.classList.add("bubble-show");

    if (speak && window.VoiceSystem) VoiceSystem.speakGuide(text, _lang);
    if (window.EventBus)
      EventBus.emit &&
        EventBus.emit(EventBus.Events && EventBus.Events.MASCOT_SAY, { text });

    _bubbleTimer = setTimeout(() => {
      _bubbleEl.classList.add("bubble-hide");
      setTimeout(() => {
        if (_bubbleEl) _bubbleEl.style.display = "none";
      }, 400);
    }, duration);
  }

  // ── Reactions ─────────────────────────────────────────────────
  /** Celebrate a correct answer */
  function celebrate(msg) {
    setState("celebrate");
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.celebrate) || ["Amazing! 🎊"];
    say(msg || msgs[Math.floor(Math.random() * msgs.length)], 2000, false);
    if (window.VoiceSystem) VoiceSystem.playCorrectSound();
    _triggerConfetti();
  }

  /** Encourage after a wrong answer */
  function encourage(msg) {
    setState("confused");
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.wrong) || ["Try again! 💪"];
    say(msg || msgs[Math.floor(Math.random() * msgs.length)], 2500, false);
    if (window.VoiceSystem) VoiceSystem.playWrongSound();
  }

  /** Show thinking state */
  function think(msg) {
    setState("thinking");
    if (msg) say(msg, 3000, false);
  }

  /** Show guide / instruction text */
  function guide(text) {
    setState("thinking");
    say(text, 4000);
  }

  /** Greet the player */
  function greet() {
    setState("wave");
    const data =
      _lang === "hi-IN" && window.LANG_HI
        ? window.LANG_HI
        : window.LANG_EN || {};
    const msgs = (data.mascot && data.mascot.greet) || ["Welcome back! 🎉"];
    say(msgs[Math.floor(Math.random() * msgs.length)], 3000);
  }

  /** Level-up celebration */
  function levelUp(levelName) {
    setState("celebrate");
    say(`🎉 ${levelName}!`, 3500, false);
    if (window.VoiceSystem) {
      VoiceSystem.playLevelUpSound();
      VoiceSystem.speakCelebrate(_lang);
    }
    _triggerConfetti();
  }

  // ── Idle random messages ──────────────────────────────────────
  function _startIdleLoop() {
    if (_idleTimer) clearInterval(_idleTimer);
    _idleTimer = setInterval(() => {
      if (_state === "idle" && !document.hidden && Math.random() < 0.2) {
        const data =
          _lang === "hi-IN" && window.LANG_HI
            ? window.LANG_HI
            : window.LANG_EN || {};
        const msgs = (data.mascot && data.mascot.idle) || ["Hi there! 👋"];
        say(msgs[Math.floor(Math.random() * msgs.length)], 2000, false);
      }
    }, 12000);
  }

  // ── Confetti particle burst ───────────────────────────────────
  function triggerConfetti() {
    _triggerConfetti();
  }

  function _triggerConfetti() {
    const COLORS = [
      "#FFD700",
      "#FF6B6B",
      "#4ECDC4",
      "#45B7D1",
      "#96CEB4",
      "#FFEAA7",
      "#DDA0DD",
      "#98D8C8",
    ];
    const count = 40;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      el.style.cssText = `
        position: fixed;
        top: -20px;
        left: ${Math.random() * 100}%;
        width: ${6 + Math.random() * 8}px;
        height: ${6 + Math.random() * 8}px;
        background: ${COLORS[Math.floor(Math.random() * COLORS.length)]};
        border-radius: ${Math.random() > 0.5 ? "50%" : "2px"};
        z-index: 9999;
        pointer-events: none;
        --fall-dur: ${1.5 + Math.random() * 2}s;
        --fall-delay: ${Math.random() * 0.8}s;
        animation: confettiFall var(--fall-dur) var(--fall-delay) ease-in forwards;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 4000);
    }
  }

  // ── Language ──────────────────────────────────────────────────
  function setLanguage(lang) {
    _lang = lang;
  }

  // Public API
  return {
    init,
    setMascot,
    setState,
    say,
    celebrate,
    encourage,
    think,
    guide,
    greet,
    levelUp,
    triggerConfetti,
    setLanguage,
    MASCOTS,
  };
})();

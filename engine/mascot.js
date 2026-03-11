/**
 * Mascot System — Animated Dino guide character
 * Controls mascot appearance, speech bubbles, and animations
 */
window.MascotSystem = (function () {
  "use strict";

  const MASCOTS = {
    dino: {
      name: "Dino",
      emoji: "🦖",
      color: "#4CAF50",
      frames: {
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
      frames: {
        idle: "🐼",
        thinking: "🐼",
        jump: "🐼",
        celebrate: "🐼",
        confused: "🐼",
        sleep: "😴",
        wave: "🐼",
      },
    },
    cat: {
      name: "Kitty",
      emoji: "😺",
      color: "#FF9800",
      frames: {
        idle: "😺",
        thinking: "🤔",
        jump: "😸",
        celebrate: "😻",
        confused: "😿",
        sleep: "😴",
        wave: "😸",
      },
    },
  };

  let _currentMascot = "dino";
  let _el = null; // mascot container DOM element
  let _bubbleEl = null; // speech bubble DOM element
  let _state = "idle";
  let _bubbleTimer = null;
  let _idleTimer = null;
  let _lang = "en-US";

  function init(containerId) {
    _el = document.getElementById(containerId);
    if (!_el) {
      // Create mascot overlay if container not found
      _el = document.createElement("div");
      _el.id = "mascot-container";
      document.body.appendChild(_el);
    }
    _render();
    _startIdleLoop();
  }

  function _render() {
    const m = MASCOTS[_currentMascot];
    _el.className = "mascot-container";
    _el.innerHTML = `
      <div class="mascot-bubble" id="mascot-bubble" style="display:none;"></div>
      <div class="mascot-body" id="mascot-body" data-state="idle">
        <span class="mascot-emoji">${m.frames.idle}</span>
      </div>
      <div class="mascot-name">${m.name}</div>
    `;
    _bubbleEl = document.getElementById("mascot-bubble");
  }

  // Change mascot animation state
  function setState(state) {
    _state = state;
    const body = document.getElementById("mascot-body");
    if (!body) return;
    body.setAttribute("data-state", state);
    body.className = `mascot-body mascot-${state}`;

    const m = MASCOTS[_currentMascot];
    const emojiEl = body.querySelector(".mascot-emoji");
    if (emojiEl) {
      emojiEl.textContent = m.frames[state] || m.emoji;
    }

    // Auto-return to idle after animations
    if (state !== "idle") {
      setTimeout(() => {
        if (_state === state) setState("idle");
      }, 2000);
    }
  }

  // Show a speech bubble with text
  function say(text, duration = 3000) {
    if (!_bubbleEl) return;
    if (_bubbleTimer) clearTimeout(_bubbleTimer);

    _bubbleEl.textContent = text;
    _bubbleEl.style.display = "block";
    _bubbleEl.classList.remove("bubble-hide");
    _bubbleEl.classList.add("bubble-show");

    VoiceSystem.speakGuide(text, _lang);

    _bubbleTimer = setTimeout(() => {
      _bubbleEl.classList.add("bubble-hide");
      setTimeout(() => {
        if (_bubbleEl) _bubbleEl.style.display = "none";
      }, 400);
    }, duration);
  }

  // React to correct answer
  function celebrate() {
    setState("celebrate");
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.celebrate;
    say(msgs[Math.floor(Math.random() * msgs.length)], 2000);
    VoiceSystem.playCorrectSound();
    _triggerConfetti();
  }

  // React to wrong answer
  function encourage() {
    setState("confused");
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.wrong;
    say(msgs[Math.floor(Math.random() * msgs.length)], 2500);
    VoiceSystem.playWrongSound();
  }

  // React to level-up
  function levelUp(levelName) {
    setState("celebrate");
    say(`🎉 ${levelName}!`, 3000);
    VoiceSystem.playLevelUpSound();
    _triggerConfetti();
  }

  // Greet the player
  function greet() {
    setState("wave");
    const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const msgs = data.mascot.greet;
    say(msgs[Math.floor(Math.random() * msgs.length)], 3000);
  }

  // Guide text for current game
  function guide(text) {
    setState("thinking");
    say(text, 4000);
  }

  // Idle loop — occasionally show idle messages
  function _startIdleLoop() {
    _idleTimer = setInterval(() => {
      if (_state === "idle" && !document.hidden) {
        const data = _lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
        const msgs = data.mascot.idle;
        // 20% chance
        if (Math.random() < 0.2) {
          say(msgs[Math.floor(Math.random() * msgs.length)], 2500);
        }
      }
    }, 10000);
  }

  // Confetti effect
  function _triggerConfetti() {
    const container = document.body;
    const colors = [
      "#FFD700",
      "#FF6B6B",
      "#4ECDC4",
      "#45B7D1",
      "#96CEB4",
      "#FFEAA7",
      "#DDA0DD",
      "#98D8C8",
    ];
    for (let i = 0; i < 40; i++) {
      const confetti = document.createElement("div");
      confetti.className = "confetti-piece";
      confetti.style.cssText = `
        position: fixed;
        width: ${Math.random() * 10 + 8}px;
        height: ${Math.random() * 10 + 8}px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        left: ${Math.random() * 100}vw;
        top: -10px;
        border-radius: ${Math.random() > 0.5 ? "50%" : "0"};
        animation: confettiFall ${Math.random() * 2 + 2}s ease-in forwards;
        animation-delay: ${Math.random() * 0.5}s;
        z-index: 9999;
        pointer-events: none;
      `;
      container.appendChild(confetti);
      setTimeout(() => confetti.remove(), 4000);
    }
  }

  // Change mascot character
  function setMascot(name) {
    if (MASCOTS[name]) {
      _currentMascot = name;
      _render();
    }
  }

  function setLanguage(lang) {
    _lang = lang;
  }
  function getMascots() {
    return Object.keys(MASCOTS);
  }
  function triggerConfetti() {
    _triggerConfetti();
  }

  return {
    init,
    setState,
    say,
    celebrate,
    encourage,
    levelUp,
    greet,
    guide,
    setMascot,
    setLanguage,
    getMascots,
    triggerConfetti,
  };
})();

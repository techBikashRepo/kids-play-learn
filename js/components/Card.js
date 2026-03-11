/* ============================================================
   Card.js (js/components/) — Game card / UI card factory
   ============================================================ */
"use strict";

window.Card = (function () {
  // ── Game card ─────────────────────────────────────────────────
  /**
   * Create a game-selection card.
   * @param {object} opts
   * @param {string}   opts.id         — game id
   * @param {string}   opts.title      — display name
   * @param {string}   opts.emoji      — large emoji icon
   * @param {string}   [opts.subtitle] — short description
   * @param {string}   [opts.badge]    — lock / star count
   * @param {boolean}  [opts.locked]   — show lock overlay
   * @param {string}   [opts.color]    — accent color (CSS color string)
   * @param {Function} [opts.onClick]
   */
  function createGameCard(opts) {
    const card = document.createElement("div");
    card.className = "game-card" + (opts.locked ? " game-card-locked" : "");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", opts.locked ? "-1" : "0");
    if (opts.id) card.dataset.gameId = opts.id;
    if (opts.color) card.style.setProperty("--card-accent", opts.color);

    card.innerHTML = `
      <div class="game-card-icon">${opts.emoji || "🎮"}</div>
      <div class="game-card-body">
        <div class="game-card-title">${opts.title || opts.id || ""}</div>
        ${opts.subtitle ? `<div class="game-card-sub">${opts.subtitle}</div>` : ""}
        ${opts.badge ? `<div class="game-card-badge">${opts.badge}</div>` : ""}
      </div>
      ${opts.locked ? '<div class="game-card-lock">🔒</div>' : ""}
    `;

    if (!opts.locked && typeof opts.onClick === "function") {
      card.addEventListener("click", function (e) {
        card.classList.add("card-bump");
        if (window.SoundSystem)
          SoundSystem.playClick && SoundSystem.playClick();
        opts.onClick(e, card);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") card.click();
      });
    }

    card.addEventListener("animationend", () =>
      card.classList.remove("card-bump"),
    );
    return card;
  }

  // ── Answer card ───────────────────────────────────────────────
  /**
   * Flip-card for memory games and vocabulary.
   * @param {object} opts
   * @param {string}   opts.front      — front face content (emoji or text)
   * @param {string}   opts.back       — back face content
   * @param {string}   [opts.id]
   * @param {Function} [opts.onFlip]  — called with (cardEl, isFlipped)
   */
  function createFlipCard(opts) {
    const wrapper = document.createElement("div");
    wrapper.className = "flip-card";
    if (opts.id) wrapper.dataset.cardId = opts.id;

    wrapper.innerHTML = `
      <div class="flip-card-inner">
        <div class="flip-card-front">${opts.front || "?"}</div>
        <div class="flip-card-back">${opts.back || ""}</div>
      </div>
    `;

    let flipped = false;
    wrapper.addEventListener("click", function () {
      if (wrapper.dataset.locked) return;
      flipped = !flipped;
      wrapper.classList.toggle("flipped", flipped);
      if (window.SoundSystem) SoundSystem.playFlip && SoundSystem.playFlip();
      if (typeof opts.onFlip === "function") opts.onFlip(wrapper, flipped);
    });

    wrapper.flip = (v) => {
      flipped = v !== undefined ? v : !flipped;
      wrapper.classList.toggle("flipped", flipped);
    };
    wrapper.isFlipped = () => flipped;
    wrapper.lock = () => {
      wrapper.dataset.locked = "1";
    };
    wrapper.unlock = () => {
      delete wrapper.dataset.locked;
    };

    return wrapper;
  }

  // ── World card ────────────────────────────────────────────────
  /**
   * Decorative world/level selection card.
   */
  function createWorldCard(opts) {
    const card = document.createElement("div");
    card.className = "world-card" + (opts.locked ? " world-locked" : "");
    card.dataset.world = opts.id || "";

    // Build star bar (out of 3)
    const stars = opts.stars || 0;
    const starHTML = [1, 2, 3]
      .map(
        (i) =>
          `<span class="world-star ${i <= stars ? "star-filled" : "star-empty"}">⭐</span>`,
      )
      .join("");

    card.innerHTML = `
      <div class="world-card-bg" style="${opts.color ? `background:${opts.color}` : ""}"></div>
      <div class="world-card-icon">${opts.emoji || "🌍"}</div>
      <div class="world-card-name">${opts.name || ""}</div>
      <div class="world-stars">${starHTML}</div>
      ${opts.locked ? '<div class="world-lock">🔒</div>' : ""}
    `;

    if (!opts.locked && typeof opts.onClick === "function") {
      card.addEventListener("click", (e) => opts.onClick(e, card));
    }
    return card;
  }

  // ── Info card (stats / dashboard) ─────────────────────────────
  /**
   * Small info/stats card.
   */
  function createInfoCard(opts) {
    const card = document.createElement("div");
    card.className = "info-card" + (opts.className ? " " + opts.className : "");

    card.innerHTML = `
      <div class="info-card-icon">${opts.icon || "📊"}</div>
      <div class="info-card-value">${opts.value !== undefined ? opts.value : "–"}</div>
      <div class="info-card-label">${opts.label || ""}</div>
    `;
    return card;
  }

  // ── Alphabet / memory tile ────────────────────────────────────
  /**
   * Square tile used in alphabet and memory grids.
   */
  function createTile(opts) {
    const tile = document.createElement("div");
    tile.className = "game-tile" + (opts.className ? " " + opts.className : "");
    tile.textContent = opts.text || opts.emoji || "";
    if (opts.id !== undefined) tile.dataset.id = opts.id;
    if (opts.value !== undefined) tile.dataset.value = opts.value;
    if (typeof opts.onClick === "function") {
      tile.addEventListener("click", (e) => opts.onClick(e, tile));
    }
    return tile;
  }

  // ── Balloon ───────────────────────────────────────────────────
  function createBalloon(opts) {
    const balloon = document.createElement("div");
    balloon.className = "balloon";
    balloon.style.setProperty("--balloon-color", opts.color || "#ff6b6b");
    balloon.style.left = (opts.x || Math.random() * 80) + "%";
    balloon.style.animationDuration = 1.5 + Math.random() * 2 + "s";
    balloon.innerHTML = `<span class="balloon-label">${opts.label || ""}</span>`;
    if (opts.value !== undefined) balloon.dataset.value = opts.value;
    if (typeof opts.onClick === "function") {
      balloon.addEventListener("click", (e) => {
        balloon.classList.add("balloon-pop");
        opts.onClick(e, balloon);
      });
    }
    return balloon;
  }

  return {
    createGameCard,
    createFlipCard,
    createWorldCard,
    createInfoCard,
    createTile,
    createBalloon,
  };
})();

/* ============================================================
   Modal.js (js/components/) — Overlay / Sheet / Dialog
   ============================================================ */
"use strict";

window.Modal = (function () {
  let _overlay = null;
  let _stack = [];
  let _activeId = null;

  // ── Bootstrap overlay ─────────────────────────────────────────
  function _ensureOverlay() {
    if (_overlay) return;
    _overlay = document.createElement("div");
    _overlay.id = "modal-overlay";
    _overlay.className = "modal-overlay hidden";
    _overlay.addEventListener("click", function (e) {
      if (e.target === _overlay) _closeTop();
    });
    document.body.appendChild(_overlay);
  }

  // ── Show modal ────────────────────────────────────────────────
  /**
   * Show a modal dialog.
   * @param {object} opts
   * @param {string}      opts.id         — unique id (used to close later)
   * @param {string}      [opts.title]    — header title text
   * @param {string|Node} opts.content    — body HTML string or DOM node
   * @param {Array}       [opts.buttons]  — [{text, variant, onClick, closeOnClick}]
   * @param {boolean}     [opts.closable] — show X button (default true)
   * @param {boolean}     [opts.celebration] — add confetti style
   * @param {Function}    [opts.onOpen]
   * @param {Function}    [opts.onClose]
   * @returns {HTMLElement} dialog element
   */
  function show(opts) {
    _ensureOverlay();
    opts = opts || {};

    const id = opts.id || "modal_" + Date.now();

    const dialog = document.createElement("div");
    dialog.className =
      "modal-dialog" + (opts.celebration ? " modal-celebration" : "");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    if (opts.title) dialog.setAttribute("aria-label", opts.title);

    // Header
    let headerHTML = "";
    if (opts.title) {
      headerHTML = `<div class="modal-header">
        <h2 class="modal-title">${opts.title}</h2>
        ${opts.closable !== false ? `<button class="modal-close-btn" aria-label="Close">✕</button>` : ""}
      </div>`;
    }

    // Body
    const bodyEl = document.createElement("div");
    bodyEl.className = "modal-body";
    if (typeof opts.content === "string") {
      bodyEl.innerHTML = opts.content;
    } else if (opts.content instanceof Node) {
      bodyEl.appendChild(opts.content);
    }

    // Footer buttons
    let footerHTML = "";
    if (opts.buttons && opts.buttons.length) {
      const btnHTML = opts.buttons
        .map(
          (b) =>
            `<button class="btn btn-${b.variant || "primary"}" data-modal-action="${b.text}">${b.text}</button>`,
        )
        .join("");
      footerHTML = `<div class="modal-footer">${btnHTML}</div>`;
    }

    dialog.innerHTML = headerHTML + footerHTML;
    dialog.insertBefore(bodyEl, dialog.querySelector(".modal-footer"));

    // Wire close button
    const closeBtn = dialog.querySelector(".modal-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", () => close(id));

    // Wire footer buttons
    if (opts.buttons) {
      opts.buttons.forEach((b) => {
        const el = dialog.querySelector(`[data-modal-action="${b.text}"]`);
        if (!el) return;
        el.addEventListener("click", (e) => {
          if (typeof b.onClick === "function") b.onClick(e, dialog);
          if (b.closeOnClick !== false) close(id);
        });
      });
    }

    _overlay.innerHTML = "";
    _overlay.appendChild(dialog);
    _overlay.classList.remove("hidden");
    _overlay.classList.add("visible");
    document.body.classList.add("modal-open");

    _stack.push({ id, dialog, opts });
    _activeId = id;

    if (window.SoundSystem) SoundSystem.playFlip && SoundSystem.playFlip();
    if (typeof opts.onOpen === "function") opts.onOpen(dialog);

    return dialog;
  }

  // ── Result modal (end-of-game celebration) ────────────────────
  /**
   * Show a results/celebration modal.
   * @param {object} r — { stars, score, correct, wrong, message, onNext, onHome }
   */
  function showResult(r) {
    r = r || {};
    const stars = Math.max(0, Math.min(3, r.stars || 0));
    const starHTML = [1, 2, 3]
      .map(
        (i) =>
          `<span class="result-star ${i <= stars ? "star-glow" : "star-dim"}">⭐</span>`,
      )
      .join("");

    const content = `
      <div class="result-body">
        <div class="result-emoji">${stars >= 3 ? "🏆" : stars >= 2 ? "🥈" : "🥉"}</div>
        <div class="result-stars">${starHTML}</div>
        <div class="result-message">${r.message || (stars >= 3 ? "Amazing!" : stars >= 2 ? "Great job!" : "Keep going!")}</div>
        <div class="result-stats">
          <span>✅ ${r.correct || 0} Correct</span>
          <span>❌ ${r.wrong || 0} Wrong</span>
          ${r.score !== undefined ? `<span>⭐ ${r.score} Stars</span>` : ""}
        </div>
      </div>
    `;

    const buttons = [];
    if (typeof r.onNext === "function")
      buttons.push({
        text: "Play Again 🔄",
        variant: "primary",
        onClick: r.onNext,
        closeOnClick: true,
      });
    buttons.push({
      text: "Home 🏠",
      variant: "ghost",
      onClick:
        r.onHome ||
        function () {
          window.App && App.showScreen("home");
        },
      closeOnClick: true,
    });

    if (window.MascotSystem) MascotSystem.celebrate && MascotSystem.celebrate();
    if (window.Confetti) Confetti.burst();

    return show({
      id: "result_modal",
      title: "Game Over!",
      content,
      buttons,
      closable: false,
      celebration: true,
    });
  }

  // ── Alert / Info modal ────────────────────────────────────────
  function alert(message, title) {
    return show({
      id: "alert_modal",
      title: title || "Notice",
      content: `<p class="modal-msg">${message}</p>`,
      buttons: [{ text: "OK", variant: "primary", closeOnClick: true }],
    });
  }

  // ── Confirm modal ─────────────────────────────────────────────
  function confirm(message, onConfirm, onCancel) {
    return show({
      id: "confirm_modal",
      title: "Are you sure?",
      content: `<p class="modal-msg">${message}</p>`,
      buttons: [
        {
          text: "OK",
          variant: "primary",
          onClick: onConfirm,
          closeOnClick: true,
        },
        {
          text: "Cancel",
          variant: "ghost",
          onClick: onCancel,
          closeOnClick: true,
        },
      ],
    });
  }

  // ── Close ─────────────────────────────────────────────────────
  function close(id) {
    _ensureOverlay();
    const idx = id ? _stack.findIndex((s) => s.id === id) : _stack.length - 1;
    if (idx < 0) return;
    const entry = _stack.splice(idx, 1)[0];
    if (typeof entry.opts.onClose === "function") entry.opts.onClose();
    if (_stack.length === 0) {
      _overlay.classList.add("hidden");
      _overlay.classList.remove("visible");
      _overlay.innerHTML = "";
      document.body.classList.remove("modal-open");
      _activeId = null;
    }
  }

  function closeAll() {
    while (_stack.length) close(_stack[_stack.length - 1].id);
  }

  function _closeTop() {
    if (_stack.length) close(_stack[_stack.length - 1].id);
  }

  function isOpen() {
    return _stack.length > 0;
  }

  return { show, showResult, alert, confirm, close, closeAll, isOpen };
})();

/* ============================================================
   Button.js (js/components/) — Reusable accessible buttons
   Provides animated, themed button factory for games and UI.
   ============================================================ */
"use strict";

window.Button = (function () {
  // ── Variants ──────────────────────────────────────────────────
  const VARIANTS = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    answer: "btn-answer",
    correct: "btn-answer answer-correct",
    wrong: "btn-answer answer-wrong",
    icon: "btn-icon",
    ghost: "btn-ghost",
    danger: "btn-danger",
  };

  // ── Sizes ─────────────────────────────────────────────────────
  const SIZES = { sm: "btn-sm", md: "", lg: "btn-lg", xl: "btn-xl" };

  // ── Core factory ─────────────────────────────────────────────
  /**
   * Create a <button> element.
   * @param {object} opts
   * @param {string}   opts.text         — visible label
   * @param {string}   [opts.emoji]      — optional emoji prefix
   * @param {string}   [opts.variant]    — one of VARIANTS keys (default "primary")
   * @param {string}   [opts.size]       — one of SIZES keys (default "md")
   * @param {string}   [opts.id]
   * @param {string}   [opts.ariaLabel]
   * @param {boolean}  [opts.disabled]
   * @param {boolean}  [opts.ripple]     — enable ripple effect (default true)
   * @param {boolean}  [opts.bounce]     — bounce animate on click (default true)
   * @param {Function} [opts.onClick]
   * @param {object}   [opts.data]       — data-* attributes { value, index, ... }
   * @returns {HTMLButtonElement}
   */
  function create(opts) {
    opts = opts || {};
    const btn = document.createElement("button");

    const variantClass = VARIANTS[opts.variant] || VARIANTS.primary;
    const sizeClass = SIZES[opts.size] || "";

    btn.className = ["btn", variantClass, sizeClass, opts.className || ""]
      .filter(Boolean)
      .join(" ");

    if (opts.id) btn.id = opts.id;
    if (opts.disabled) btn.disabled = true;
    if (opts.ariaLabel) btn.setAttribute("aria-label", opts.ariaLabel);

    // Content
    const label = opts.emoji
      ? `<span class="btn-emoji">${opts.emoji}</span> ${opts.text || ""}`
      : opts.text || "";
    btn.innerHTML = label;

    // Data attributes
    if (opts.data) {
      Object.keys(opts.data).forEach((k) =>
        btn.setAttribute(`data-${k}`, opts.data[k]),
      );
    }

    // Ripple
    const useRipple = opts.ripple !== false;
    if (useRipple) btn.classList.add("btn-ripple");

    // Click handler
    if (opts.onClick && typeof opts.onClick === "function") {
      btn.addEventListener("click", function (e) {
        if (btn.disabled) return;
        if (useRipple) _spawnRipple(btn, e);
        if (opts.bounce !== false) btn.classList.add("animate-pop");
        if (window.SoundSystem)
          SoundSystem.playClick && SoundSystem.playClick();
        opts.onClick(e, btn);
      });
    } else if (useRipple) {
      btn.addEventListener("click", function (e) {
        if (btn.disabled) return;
        _spawnRipple(btn, e);
      });
    }

    // Remove animation class after it ends
    btn.addEventListener("animationend", function () {
      btn.classList.remove("animate-pop");
    });

    return btn;
  }

  // ── Answer button ─────────────────────────────────────────────
  /**
   * Creates a large answer button for game choices.
   * @param {string|object} textOrOpts  — text string OR full opts object
   * @param {*}             [value]     — answer value
   * @param {Function}      [onClick]
   */
  function createAnswer(textOrOpts, value, onClick) {
    if (typeof textOrOpts === "object")
      return create({ variant: "answer", ripple: true, ...textOrOpts });
    return create({
      text: String(textOrOpts),
      variant: "answer",
      ripple: true,
      data: { value: value !== undefined ? value : textOrOpts },
      onClick,
    });
  }

  // ── Icon button ───────────────────────────────────────────────
  function createIcon(emoji, label, onClick) {
    return create({
      emoji,
      text: "",
      variant: "icon",
      ariaLabel: label,
      onClick,
    });
  }

  // ── Back button ───────────────────────────────────────────────
  function createBack(label, onClick) {
    return create({
      emoji: "⬅️",
      text: label || "Back",
      variant: "ghost",
      ariaLabel: "Go back",
      onClick,
    });
  }

  // ── Mark answer state ─────────────────────────────────────────
  function markCorrect(btn) {
    btn.classList.remove("answer-wrong");
    btn.classList.add("answer-correct");
    btn.disabled = true;
  }

  function markWrong(btn) {
    btn.classList.remove("answer-correct");
    btn.classList.add("answer-wrong");
    setTimeout(() => btn.classList.add("animate-shake"), 0);
  }

  function reset(btn) {
    btn.classList.remove("answer-correct", "answer-wrong", "animate-shake");
    btn.disabled = false;
  }

  // ── Build answer grid ─────────────────────────────────────────
  /**
   * Build a container filled with answer buttons.
   * @param {Array}    choices    — array of { text, value, emoji }
   * @param {Function} onAnswer   — called with (value, btnEl)
   * @param {string}   [cols]     — CSS grid-template-columns value
   */
  function buildAnswerGrid(choices, onAnswer, cols) {
    const grid = document.createElement("div");
    grid.className = "answer-grid";
    if (cols) grid.style.gridTemplateColumns = cols;

    choices.forEach((choice) => {
      const text =
        typeof choice === "object"
          ? String(choice.text || choice.label || choice.value)
          : String(choice);
      const value = typeof choice === "object" ? choice.value : choice;
      const emoji = typeof choice === "object" ? choice.emoji : null;

      const btn = create({
        text,
        emoji,
        variant: "answer",
        data: { value },
        onClick: (e, el) => onAnswer && onAnswer(value, el),
      });
      grid.appendChild(btn);
    });

    return grid;
  }

  // ── Ripple helper ─────────────────────────────────────────────
  function _spawnRipple(btn, e) {
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
    const y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;
    const ripple = document.createElement("span");
    ripple.className = "ripple-wave";
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
    btn.style.position = "relative";
    btn.style.overflow = "hidden";
    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove());
  }

  return {
    create,
    createAnswer,
    createIcon,
    createBack,
    markCorrect,
    markWrong,
    reset,
    buildAnswerGrid,
    VARIANTS,
    SIZES,
  };
})();

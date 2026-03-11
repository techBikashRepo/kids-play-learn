/* ============================================================
   ProgressBar.js (js/components/) — Animated progress bars
   ============================================================ */
"use strict";

window.ProgressBar = (function () {
  // ── Factory ───────────────────────────────────────────────────
  /**
   * Create a progress bar element.
   * @param {object} opts
   * @param {number}  [opts.value]    — initial value 0-100 (default 0)
   * @param {number}  [opts.max]      — max value (default 100)
   * @param {string}  [opts.color]    — fill color (CSS color string)
   * @param {string}  [opts.label]    — text label shown above bar
   * @param {boolean} [opts.showPct]  — show percentage text (default true)
   * @param {boolean} [opts.animated] — smooth transition (default true)
   * @param {string}  [opts.size]     — "sm" | "md" | "lg" (default "md")
   * @param {string}  [opts.id]
   * @returns {object} { el, set, get, increment, animate }
   */
  function create(opts) {
    opts = opts || {};
    const max = opts.max || 100;
    let val = Math.min(max, Math.max(0, opts.value || 0));

    const wrapper = document.createElement("div");
    wrapper.className = "progress-wrap progress-" + (opts.size || "md");
    if (opts.id) wrapper.id = opts.id;

    const labelEl = document.createElement("div");
    labelEl.className = "progress-label";
    if (opts.label) labelEl.textContent = opts.label;

    const track = document.createElement("div");
    track.className = "progress-track";

    const fill = document.createElement("div");
    fill.className =
      "progress-fill" + (opts.animated !== false ? " progress-anim" : "");
    if (opts.color) fill.style.background = opts.color;

    const pctEl = document.createElement("span");
    pctEl.className = "progress-pct";

    track.appendChild(fill);
    if (opts.showPct !== false) track.appendChild(pctEl);
    if (opts.label) wrapper.appendChild(labelEl);
    wrapper.appendChild(track);

    function _render() {
      const pct = max > 0 ? (val / max) * 100 : 0;
      fill.style.width = pct.toFixed(1) + "%";
      fill.setAttribute("aria-valuenow", val);
      fill.setAttribute("aria-valuemax", max);
      if (opts.showPct !== false) pctEl.textContent = Math.round(pct) + "%";
    }

    _render();

    // API
    function set(newVal) {
      val = Math.min(max, Math.max(0, newVal));
      _render();
    }
    function get() {
      return val;
    }
    function increment(by) {
      set(val + (by || 1));
    }
    function setMax(newMax) {
      opts.max = max;
      _render();
    }
    function setLabel(txt) {
      labelEl.textContent = txt;
    }
    function setColor(c) {
      fill.style.background = c;
    }

    /** Animate from current value to target, optionally with pulse at end */
    function animateTo(target, onDone) {
      const from = val;
      const to = Math.min(max, Math.max(0, target));
      const dur = 600;
      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / dur);
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        val = from + (to - from) * ease;
        _render();
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          val = to;
          _render();
          fill.classList.add("progress-pulse");
          fill.addEventListener(
            "animationend",
            function () {
              fill.classList.remove("progress-pulse");
            },
            { once: true },
          );
          if (typeof onDone === "function") onDone();
        }
      }
      requestAnimationFrame(step);
    }

    return {
      el: wrapper,
      set,
      get,
      increment,
      animateTo,
      setMax,
      setLabel,
      setColor,
    };
  }

  // ── XP / Level bar ────────────────────────────────────────────
  function createXPBar(current, max, level) {
    const bar = create({
      value: current,
      max: max,
      label: "Level " + (level || 1) + " XP",
      color: "linear-gradient(90deg, #ffd700, #ff9800)",
      size: "lg",
      showPct: false,
    });

    const levelBadge = document.createElement("div");
    levelBadge.className = "xp-level-badge";
    levelBadge.textContent = "⭐ Lv." + (level || 1);
    bar.el.insertBefore(levelBadge, bar.el.firstChild);
    bar.el.classList.add("xp-bar-wrap");

    return bar;
  }

  // ── Star progress (3-star rating bar) ────────────────────────
  function createStarRating(starCount, maxStars) {
    maxStars = maxStars || 3;
    starCount = Math.min(maxStars, Math.max(0, starCount || 0));

    const wrap = document.createElement("div");
    wrap.className = "star-rating-row";
    const stars = [];

    for (let i = 1; i <= maxStars; i++) {
      const s = document.createElement("span");
      s.className = "rating-star " + (i <= starCount ? "star-on" : "star-off");
      s.textContent = "⭐";
      wrap.appendChild(s);
      stars.push(s);
    }

    function set(n) {
      n = Math.min(maxStars, Math.max(0, n));
      stars.forEach((s, i) => {
        s.className = "rating-star " + (i < n ? "star-on" : "star-off");
      });
    }

    return { el: wrap, set };
  }

  // ── Circular progress ────────────────────────────────────────
  /**
   * SVG-based circular progress indicator.
   */
  function createCircular(opts) {
    opts = opts || {};
    const size = opts.size || 80;
    const stroke = opts.stroke || 8;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    let val = opts.value || 0;
    const max = opts.max || 100;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.classList.add("circular-progress");

    const bg = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    bg.setAttribute("cx", size / 2);
    bg.setAttribute("cy", size / 2);
    bg.setAttribute("r", r);
    bg.setAttribute("fill", "none");
    bg.setAttribute("stroke", opts.trackColor || "#e0e0e0");
    bg.setAttribute("stroke-width", stroke);

    const arc = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    arc.setAttribute("cx", size / 2);
    arc.setAttribute("cy", size / 2);
    arc.setAttribute("r", r);
    arc.setAttribute("fill", "none");
    arc.setAttribute("stroke", opts.color || "#4a90e2");
    arc.setAttribute("stroke-width", stroke);
    arc.setAttribute("stroke-linecap", "round");
    arc.style.transformOrigin = "50% 50%";
    arc.style.transform = "rotate(-90deg)";
    arc.style.transition = "stroke-dashoffset 0.5s ease";

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "50%");
    text.setAttribute("y", "50%");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("fill", opts.textColor || "#333");
    text.setAttribute("font-size", size * 0.2);
    text.setAttribute("font-weight", "bold");

    svg.appendChild(bg);
    svg.appendChild(arc);
    svg.appendChild(text);

    function _render() {
      const pct = max > 0 ? val / max : 0;
      const offset = circ * (1 - pct);
      arc.setAttribute("stroke-dasharray", circ);
      arc.setAttribute("stroke-dashoffset", offset);
      text.textContent =
        opts.showPct !== false ? Math.round(pct * 100) + "%" : "";
    }

    _render();

    function set(v) {
      val = Math.min(max, Math.max(0, v));
      _render();
    }
    function get() {
      return val;
    }

    return { el: svg, set, get };
  }

  return { create, createXPBar, createStarRating, createCircular };
})();

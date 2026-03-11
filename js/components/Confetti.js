/* ============================================================
   Confetti.js (js/components/) — Canvas-based confetti bursts
   Standalone module. Call Confetti.burst() anywhere.
   ============================================================ */
"use strict";

window.Confetti = (function () {
  const COLORS = [
    "#ff6b6b",
    "#ffd666",
    "#51cf66",
    "#339af0",
    "#cc5de8",
    "#ff922b",
    "#f06595",
    "#20c997",
    "#fab005",
  ];
  const SHAPES = ["rect", "circle", "ribbon"];

  let _canvas = null;
  let _ctx = null;
  let _pieces = [];
  let _rafId = null;
  let _running = false;

  // ── Bootstrap canvas ──────────────────────────────────────────
  function _ensureCanvas() {
    if (_canvas) return;
    _canvas = document.createElement("canvas");
    _canvas.id = "confetti-canvas";
    _canvas.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999";
    document.body.appendChild(_canvas);
    _ctx = _canvas.getContext("2d");
    _resize();
    window.addEventListener("resize", _resize);
  }

  function _resize() {
    if (!_canvas) return;
    _canvas.width = window.innerWidth;
    _canvas.height = window.innerHeight;
  }

  // ── Piece factory ─────────────────────────────────────────────
  function _makePiece(x, y) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 8;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 6, // initial upward kick
      vr: (Math.random() - 0.5) * 0.4, // rotation speed
      r: 0, // current rotation
      w: 6 + Math.random() * 10,
      h: 4 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      gravity: 0.25 + Math.random() * 0.1,
      drift: (Math.random() - 0.5) * 0.2,
      alpha: 1,
      ttl: 180 + Math.floor(Math.random() * 80), // frames
      age: 0,
    };
  }

  // ── Draw ──────────────────────────────────────────────────────
  function _drawPiece(p) {
    _ctx.save();
    _ctx.globalAlpha = p.alpha;
    _ctx.fillStyle = p.color;
    _ctx.translate(p.x, p.y);
    _ctx.rotate(p.r);

    switch (p.shape) {
      case "circle":
        _ctx.beginPath();
        _ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        _ctx.fill();
        break;
      case "ribbon":
        _ctx.fillRect(-p.w / 2, -p.h / 8, p.w, p.h / 4);
        break;
      default: // rect
        _ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        break;
    }
    _ctx.restore();
  }

  // ── Loop ──────────────────────────────────────────────────────
  function _loop() {
    _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

    _pieces.forEach((p) => {
      p.vy += p.gravity;
      p.vx += p.drift;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.age++;
      if (p.age > p.ttl * 0.7)
        p.alpha = Math.max(0, 1 - (p.age - p.ttl * 0.7) / (p.ttl * 0.3));
      _drawPiece(p);
    });

    _pieces = _pieces.filter((p) => p.age < p.ttl && p.y < _canvas.height + 40);

    if (_pieces.length > 0) {
      _rafId = requestAnimationFrame(_loop);
    } else {
      _running = false;
      _ctx.clearRect(0, 0, _canvas.width, _canvas.height);
    }
  }

  // ── Public API ────────────────────────────────────────────────
  /**
   * Burst confetti from a point (or centre of screen).
   * @param {object} [opts]
   * @param {number}  [opts.x]       — origin x (default: centre)
   * @param {number}  [opts.y]       — origin y (default: 40% height)
   * @param {number}  [opts.count]   — number of pieces (default 120)
   * @param {boolean} [opts.spread]  — if true, spawn across width
   */
  function burst(opts) {
    _ensureCanvas();
    opts = opts || {};
    const cx = opts.x !== undefined ? opts.x : _canvas.width / 2;
    const cy = opts.y !== undefined ? opts.y : _canvas.height * 0.4;
    const n = opts.count || 120;

    if (opts.spread) {
      // Confetti shower from top
      for (let i = 0; i < n; i++) {
        const p = _makePiece(Math.random() * _canvas.width, -10);
        p.vy = 1 + Math.random() * 3;
        p.vx = (Math.random() - 0.5) * 2;
        p.gravity = 0.05;
        _pieces.push(p);
      }
    } else {
      for (let i = 0; i < n; i++) _pieces.push(_makePiece(cx, cy));
    }

    if (!_running) {
      _running = true;
      _rafId = requestAnimationFrame(_loop);
    }
  }

  /** Confetti shower from top of screen */
  function shower(count) {
    burst({ spread: true, count: count || 150 });
  }

  /** Stop and clear immediately */
  function stop() {
    if (_rafId) cancelAnimationFrame(_rafId);
    _pieces = [];
    _running = false;
    if (_ctx && _canvas) _ctx.clearRect(0, 0, _canvas.width, _canvas.height);
  }

  /** Emoji particle burst (DOM-based, no canvas needed) */
  function emojiBurst(emoji, container) {
    container = container || document.body;
    for (let i = 0; i < 12; i++) {
      const el = document.createElement("span");
      el.className = "confetti-emoji-piece";
      el.textContent = emoji;
      el.style.cssText = `
        position:absolute;font-size:${20 + Math.random() * 16}px;
        left:${10 + Math.random() * 80}%;top:${20 + Math.random() * 30}%;
        pointer-events:none;z-index:9998;
        animation:confettiFall ${1 + Math.random()}s ease-out forwards;
        animation-delay:${Math.random() * 0.3}s;
      `;
      container.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
  }

  return { burst, shower, stop, emojiBurst };
})();

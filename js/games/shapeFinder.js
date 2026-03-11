/* ============================================================
   shapeFinder.js (js/games/) — Identify the shape shown
   ============================================================ */
"use strict";

(function () {
  const SHAPES = [
    { name: "Circle", emoji: "⭕", desc: "Round like a ball" },
    { name: "Square", emoji: "🟥", desc: "4 equal sides" },
    { name: "Triangle", emoji: "🔺", desc: "3 sides" },
    { name: "Rectangle", emoji: "▬", desc: "2 long, 2 short sides" },
    { name: "Star", emoji: "⭐", desc: "Pointy all around" },
    { name: "Heart", emoji: "❤️", desc: "Symbol of love" },
    { name: "Diamond", emoji: "💎", desc: "Like a rotated square" },
    { name: "Oval", emoji: "🥚", desc: "Like a stretched circle" },
    { name: "Pentagon", emoji: "⬠", desc: "5 sides" },
    { name: "Hexagon", emoji: "⬡", desc: "6 sides, like a honeycomb" },
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "shapeFinder",
    name: "Shape Finder 🔷",

    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 8,
    _difficulty: 1,
    _current: null,

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = 8;
      container.innerHTML = "";
      container.className = "game-area shape-finder-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      // For difficulty 1 use first 5 shapes; higher = more shapes
      const pool = SHAPES.slice(
        0,
        this._difficulty === 1 ? 5 : this._difficulty === 2 ? 7 : 10,
      );
      const correct = pool[Math.floor(Math.random() * pool.length)];
      this._current = { correct };

      // Choices
      const wrong = _shuffle(pool.filter((s) => s.name !== correct.name)).slice(
        0,
        3,
      );
      const choices = _shuffle([correct, ...wrong]);

      if (window.VoiceSystem)
        VoiceSystem.speak &&
          VoiceSystem.speak(`What shape is this? ${correct.desc}`);

      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">
          <div class="shape-display">${correct.emoji}</div>
          <div class="question-prompt">What shape is this? 🔍</div>
        </div>
        <div class="answer-grid answer-grid-2" id="shape-answers"></div>
      `;

      const grid = this._container.querySelector("#shape-answers");
      const self = this;
      choices.forEach((shape) => {
        const btn = document.createElement("button");
        btn.className = "btn btn-answer btn-shape";
        btn.innerHTML = `<span class="shape-emoji">${shape.emoji}</span><span class="shape-name">${shape.name}</span>`;
        btn.dataset.shape = shape.name;
        btn.addEventListener("click", function () {
          self._onAnswer(shape, this);
        });
        grid.appendChild(btn);
      });

      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onAnswer: function (chosen, btnEl) {
      const correct = this._current.correct;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((b) => (b.disabled = true));

      if (chosen.name === correct.name) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speak &&
            VoiceSystem.speak(
              `Yes! This is a ${correct.name}. ${correct.desc}`,
            );
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        const correctBtn = this._container.querySelector(
          `[data-shape="${correct.name}"]`,
        );
        if (correctBtn) correctBtn.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playWrong && SoundSystem.playWrong();
        if (window.MascotSystem)
          MascotSystem.encourage && MascotSystem.encourage();
      }

      const self = this;
      setTimeout(() => self._nextRound(), 1300);
    },

    _end: function () {
      const stars = this._wrong === 0 ? 3 : this._wrong <= 2 ? 2 : 1;
      if (window.GameEngine)
        GameEngine.endGame &&
          GameEngine.endGame({
            stars,
            score: this._score,
            correct: this._correct,
            wrong: this._wrong,
          });
    },

    update: function () {},
    cleanup: function () {
      if (this._container) this._container.innerHTML = "";
    },
  };

  if (window.GameEngine) {
    GameEngine.registerGame && GameEngine.registerGame(game.id, game);
  } else {
    window.addEventListener(
      "gameEngineReady",
      () => GameEngine.registerGame && GameEngine.registerGame(game.id, game),
    );
  }
})();

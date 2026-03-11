/* ============================================================
   subtractionGame.js (js/games/) — Subtraction math for kids
   Show a - b; player picks the correct result.
   ============================================================ */
"use strict";

(function () {
  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "subtractionGame",
    name: "Take Away! ➖",

    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 10,
    _difficulty: 1,
    _current: null,

    _maxNum: function () {
      return this._difficulty === 1 ? 5 : this._difficulty === 2 ? 10 : 20;
    },

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = 10;
      container.innerHTML = "";
      container.className = "game-area subtraction-game-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      const max = this._maxNum();
      // a >= b so result is always >= 0
      let a = 1 + Math.floor(Math.random() * max);
      let b = Math.floor(Math.random() * a); // 0 <= b <= a
      if (b === 0 && a > 1) b = 1; // avoid trivial x - 0
      const ans = a - b;

      this._current = { a, b, ans };

      // Distractors
      const pool = new Set([ans]);
      while (pool.size < 4) {
        const d = ans + Math.floor(Math.random() * 5) - 2;
        if (d >= 0) pool.add(d);
      }
      const choices = _shuffle(Array.from(pool));

      // Visual aid for easy mode
      const total = "🍎".repeat(a);
      const removed = "❌".repeat(b);
      const emojiRow =
        this._difficulty === 1
          ? `<div class="emoji-equation"><span class="taken-away">${total}</span><span class="op-label">take away</span>${removed}</div>`
          : "";

      if (window.VoiceSystem)
        VoiceSystem.speak && VoiceSystem.speak(`What is ${a} minus ${b}?`);

      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">
          <div class="math-equation">
            <span class="math-num">${a}</span>
            <span class="math-op">−</span>
            <span class="math-num">${b}</span>
            <span class="math-op">=</span>
            <span class="math-blank">?</span>
          </div>
          ${emojiRow}
        </div>
        <div class="answer-grid answer-grid-4" id="sub-answers"></div>
      `;

      const grid = this._container.querySelector("#sub-answers");
      const self = this;
      choices.forEach((n) => {
        const btn = document.createElement("button");
        btn.className = "btn btn-answer btn-number";
        btn.textContent = String(n);
        btn.dataset.val = n;
        btn.addEventListener("click", function () {
          self._onAnswer(n, this);
        });
        grid.appendChild(btn);
      });

      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onAnswer: function (chosen, btnEl) {
      const { a, b, ans } = this._current;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((bx) => (bx.disabled = true));

      if (chosen === ans) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");

        const blank = this._container.querySelector(".math-blank");
        if (blank) {
          blank.textContent = ans;
          blank.classList.add("math-revealed");
        }

        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speak &&
            VoiceSystem.speak(`${a} minus ${b} equals ${ans}!`);
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        const correctBtn = this._container.querySelector(`[data-val="${ans}"]`);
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
      const stars = this._wrong === 0 ? 3 : this._wrong <= 3 ? 2 : 1;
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

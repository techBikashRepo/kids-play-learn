/* ============================================================
   numberCounting.js (js/games/) — Count the emoji objects
   A group of emoji is shown; player picks the correct count.
   ============================================================ */
"use strict";

(function () {
  const EMOJIS = [
    "🍎",
    "🐱",
    "⭐",
    "🌸",
    "🐶",
    "🎈",
    "🍕",
    "🦋",
    "🌻",
    "🐸",
    "🍦",
    "🎵",
    "🏀",
    "🚀",
    "🌈",
    "🐢",
    "🦁",
    "🍓",
    "🌙",
    "🎯",
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "numberCounting",
    name: "Count It!",

    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 10,
    _difficulty: 1,
    _current: null,

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = 10;
      container.innerHTML = "";
      container.className = "game-area counting-game-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      // Choose count based on difficulty
      const maxCount =
        this._difficulty === 1 ? 5 : this._difficulty === 2 ? 9 : 15;
      const count = 1 + Math.floor(Math.random() * maxCount);
      const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

      this._current = { count, emoji };

      // Build distractors (nearby numbers)
      const pool = new Set();
      pool.add(count);
      while (pool.size < 4) {
        let n = count + Math.floor(Math.random() * 5) - 2;
        if (n > 0 && n <= maxCount + 2) pool.add(n);
      }
      const choices = _shuffle(Array.from(pool));

      const emojiHTML = Array.from({ length: count })
        .map(() => `<span class="count-emoji">${emoji}</span>`)
        .join("");

      if (window.VoiceSystem)
        VoiceSystem.speak && VoiceSystem.speak("How many can you count?");

      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">
          <div class="question-prompt">How many? 🔢</div>
          <div class="count-grid">${emojiHTML}</div>
        </div>
        <div class="answer-grid answer-grid-4" id="count-answers"></div>
      `;

      const grid = this._container.querySelector("#count-answers");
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
      const correct = this._current.count;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((b) => (b.disabled = true));

      if (chosen === correct) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speakNumber && VoiceSystem.speakNumber(correct);
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        const correctBtn = this._container.querySelector(
          `[data-val="${correct}"]`,
        );
        if (correctBtn) correctBtn.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playWrong && SoundSystem.playWrong();
        if (window.MascotSystem)
          MascotSystem.encourage && MascotSystem.encourage();
      }

      const self = this;
      setTimeout(() => self._nextRound(), 1200);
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

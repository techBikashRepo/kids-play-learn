/* ============================================================
   memoryGame.js (js/games/) — Flip-card pair matching game
   ============================================================ */
"use strict";

(function () {
  const EMOJI_POOL = [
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
    "🐯",
    "🦆",
    "🍉",
    "🐬",
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "memoryGame",
    name: "Memory Match 🧠",

    _container: null,
    _score: 0,
    _pairs: 0,
    _matched: 0,
    _wrong: 0,
    _flipped: [],
    _locked: false,
    _cards: [],
    _difficulty: 1,
    _totalPairs: 6,

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._matched = 0;
      this._wrong = 0;
      this._flipped = [];
      this._locked = false;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalPairs =
        this._difficulty === 1 ? 6 : this._difficulty === 2 ? 8 : 10;

      container.innerHTML = "";
      container.className = "game-area memory-game-area";
      this._build();
    },

    _build: function () {
      const emojis = _shuffle(EMOJI_POOL).slice(0, this._totalPairs);
      const tiles = _shuffle([...emojis, ...emojis]);
      this._cards = [];

      const cols = this._totalPairs <= 6 ? 3 : 4;
      const grid = document.createElement("div");
      grid.className = "memory-grid";
      grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

      if (window.VoiceSystem)
        VoiceSystem.speak && VoiceSystem.speak("Find the matching pairs!");

      const self = this;
      tiles.forEach((emoji, idx) => {
        const card = document.createElement("div");
        card.className = "memory-card";
        card.dataset.idx = idx;
        card.dataset.emoji = emoji;
        card.innerHTML = `
          <div class="memory-card-inner">
            <div class="memory-card-front">🌟</div>
            <div class="memory-card-back">${emoji}</div>
          </div>
        `;
        card.addEventListener("click", function () {
          self._onFlip(this);
        });
        grid.appendChild(card);
        self._cards.push(card);
      });

      const hud = document.createElement("div");
      hud.className = "memory-hud";
      hud.innerHTML = `<span>Pairs: <b id="mem-matched">0</b>/${this._totalPairs}</span>
                       <span>Mistakes: <b id="mem-wrong">0</b></span>`;

      this._container.appendChild(hud);
      this._container.appendChild(grid);
    },

    _onFlip: function (card) {
      if (this._locked) return;
      if (
        card.classList.contains("flipped") ||
        card.classList.contains("matched")
      )
        return;

      card.classList.add("flipped");
      this._flipped.push(card);
      if (window.SoundSystem) SoundSystem.playFlip && SoundSystem.playFlip();

      if (this._flipped.length === 2) {
        this._locked = true;
        this._checkMatch();
      }
    },

    _checkMatch: function () {
      const [c1, c2] = this._flipped;
      const self = this;

      if (c1.dataset.emoji === c2.dataset.emoji) {
        // Match!
        this._matched++;
        this._score += 20 * this._difficulty;
        c1.classList.add("matched");
        c2.classList.add("matched");
        if (window.SoundSystem)
          SoundSystem.playMatch && SoundSystem.playMatch();
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
        document.getElementById("mem-matched") &&
          (document.getElementById("mem-matched").textContent = this._matched);

        this._flipped = [];
        this._locked = false;

        if (this._matched === this._totalPairs) {
          setTimeout(() => self._end(), 600);
        }
      } else {
        // No match
        this._wrong++;
        document.getElementById("mem-wrong") &&
          (document.getElementById("mem-wrong").textContent = this._wrong);
        if (window.SoundSystem)
          SoundSystem.playWrong && SoundSystem.playWrong();

        setTimeout(() => {
          c1.classList.remove("flipped");
          c2.classList.remove("flipped");
          self._flipped = [];
          self._locked = false;
        }, 900);
      }
    },

    _end: function () {
      const stars = this._wrong === 0 ? 3 : this._wrong <= 3 ? 2 : 1;
      if (window.Confetti) Confetti.burst();
      if (window.GameEngine)
        GameEngine.endGame &&
          GameEngine.endGame({
            stars,
            score: this._score,
            correct: this._matched,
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

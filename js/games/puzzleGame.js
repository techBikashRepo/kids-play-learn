/* ============================================================
   puzzleGame.js (js/games/) — Emoji puzzle scramble (3×3)
   Nine emoji are shown in scrambled order; player sorts them
   by dragging/tapping to swap until the order is correct.
   ============================================================ */
"use strict";

(function () {
  const PUZZLES = [
    {
      emojis: ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"],
      sort: "123456789",
      label: "Count 1 to 9",
    },
    {
      emojis: ["🍎", "🍌", "🍇", "🍊", "🍓", "🍒", "🍑", "🥭", "🍍"],
      sort: "ABCDEFGHI",
      label: "Put the fruits in order",
    },
    {
      emojis: ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘", "🌑"],
      sort: "123456789",
      label: "Moon phases in order",
    },
    {
      emojis: ["🐣", "🐥", "🐤", "🐓", "🦃", "🦆", "🦅", "🦉", "🦚"],
      sort: "123456789",
      label: "Birds in order",
    },
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "puzzleGame",
    name: "Puzzle Sort 🧩",

    _container: null,
    _score: 0,
    _moves: 0,
    _difficulty: 1,
    _puzzle: null,
    _order: [], // current order (indices into original)
    _target: [], // correct order
    _selected: null, // index of selected tile

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._moves = 0;
      this._selected = null;
      this._difficulty = (opts && opts.difficulty) || 1;

      const p = PUZZLES[Math.floor(Math.random() * PUZZLES.length)];
      this._puzzle = p;
      this._target = p.emojis.map((_, i) => i); // 0,1,2,...,8 = solved
      this._order = _shuffle(this._target.slice());

      container.innerHTML = "";
      container.className = "game-area puzzle-game-area";
      this._render();

      if (window.VoiceSystem) VoiceSystem.speak && VoiceSystem.speak(p.label);
    },

    _render: function () {
      const self = this;
      const cols = 3;
      const solved = this._isSolved();

      this._container.innerHTML = `
        <div class="question-card">
          <div class="puzzle-label">${this._puzzle.label}</div>
          <div class="puzzle-hint">Tap two tiles to swap them 🔄</div>
          <div class="puzzle-moves">Moves: <b>${this._moves}</b></div>
        </div>
        <div class="puzzle-grid" id="puzzle-grid" style="grid-template-columns:repeat(${cols},1fr)"></div>
      `;

      const grid = this._container.querySelector("#puzzle-grid");
      this._order.forEach((origIdx, pos) => {
        const tile = document.createElement("div");
        tile.className =
          "puzzle-tile" + (pos === this._selected ? " puzzle-selected" : "");
        tile.dataset.pos = pos;
        tile.textContent = this._puzzle.emojis[origIdx];
        tile.addEventListener("click", function () {
          self._onTileClick(pos);
        });
        grid.appendChild(tile);
      });
    },

    _onTileClick: function (pos) {
      if (this._selected === null) {
        this._selected = pos;
        this._render();
      } else if (this._selected === pos) {
        this._selected = null;
        this._render();
      } else {
        // Swap
        const a = this._selected;
        const b = pos;
        const tmp = this._order[a];
        this._order[a] = this._order[b];
        this._order[b] = tmp;
        this._moves++;
        this._selected = null;
        if (window.SoundSystem) SoundSystem.playFlip && SoundSystem.playFlip();

        if (this._isSolved()) {
          this._render();
          this._end();
        } else {
          this._render();
        }
      }
    },

    _isSolved: function () {
      return this._order.every((v, i) => v === i);
    },

    _end: function () {
      const stars =
        this._moves <= this._puzzle.emojis.length + 2
          ? 3
          : this._moves <= this._puzzle.emojis.length + 6
            ? 2
            : 1;
      this._score = Math.max(0, 500 - this._moves * 10);
      if (window.SoundSystem)
        SoundSystem.playLevelUp && SoundSystem.playLevelUp();
      if (window.Confetti) Confetti.burst();
      if (window.MascotSystem)
        MascotSystem.celebrate && MascotSystem.celebrate();
      const self = this;
      setTimeout(function () {
        if (window.GameEngine)
          GameEngine.endGame &&
            GameEngine.endGame({
              stars,
              score: self._score,
              correct: 1,
              wrong: 0,
            });
      }, 800);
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

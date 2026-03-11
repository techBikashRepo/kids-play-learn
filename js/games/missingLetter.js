/* ============================================================
   missingLetter.js (js/games/) — Fill the missing letter
   A word is shown with one letter blanked; player picks it.
   ============================================================ */
"use strict";

(function () {
  const WORDS = [
    { word: "CAT", hint: "🐱" },
    { word: "DOG", hint: "🐶" },
    { word: "SUN", hint: "☀️" },
    { word: "CUP", hint: "☕" },
    { word: "HAT", hint: "🎩" },
    { word: "BUS", hint: "🚌" },
    { word: "FAN", hint: "🌀" },
    { word: "PIG", hint: "🐷" },
    { word: "HEN", hint: "🐔" },
    { word: "ANT", hint: "🐜" },
    { word: "OWL", hint: "🦉" },
    { word: "BEE", hint: "🐝" },
    { word: "EGG", hint: "🥚" },
    { word: "ICE", hint: "🧊" },
    { word: "JAM", hint: "🍓" },
    { word: "FISH", hint: "🐟" },
    { word: "BIRD", hint: "🐦" },
    { word: "CAKE", hint: "🎂" },
    { word: "DUCK", hint: "🦆" },
    { word: "FROG", hint: "🐸" },
    { word: "LION", hint: "🦁" },
    { word: "MOON", hint: "🌙" },
    { word: "STAR", hint: "⭐" },
    { word: "TREE", hint: "🌳" },
    { word: "APPLE", hint: "🍎" },
    { word: "GRAPE", hint: "🍇" },
    { word: "CAMEL", hint: "🐪" },
    { word: "TIGER", hint: "🐯" },
    { word: "SNAKE", hint: "🐍" },
    { word: "HORSE", hint: "🐴" },
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  const game = {
    id: "missingLetter",
    name: "Missing Letter",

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
      this._totalRounds = this._difficulty >= 3 ? 15 : 10;
      container.innerHTML = "";
      container.className = "game-area missing-letter-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      const entry = WORDS[Math.floor(Math.random() * WORDS.length)];
      const word = entry.word;
      // Pick blank position (not first, prefer middle for easy)
      const blankPos =
        this._difficulty === 1
          ? Math.floor(word.length / 2)
          : Math.floor(Math.random() * word.length);

      const correctLetter = word[blankPos];

      // Build display string with blank
      const display = word
        .split("")
        .map(
          (ch, i) =>
            `<span class="word-letter ${i === blankPos ? "word-blank" : ""}">${i === blankPos ? "_" : ch}</span>`,
        )
        .join("");

      // Choices: correct + 3 distractors from alphabet
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const pool = alphabet.split("").filter((ch) => ch !== correctLetter);
      const distractorsCount = this._difficulty >= 3 ? 5 : 3;
      const distractors = _shuffle(pool).slice(0, distractorsCount);
      const choices = _shuffle([correctLetter, ...distractors]);

      this._current = { word, blankPos, correctLetter, entry };

      if (window.VoiceSystem)
        VoiceSystem.speak && VoiceSystem.speak(word.toLowerCase());

      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">
          <div class="question-emoji">${entry.hint}</div>
          <div class="word-display">${display}</div>
          <div class="question-prompt">Pick the missing letter!</div>
        </div>
        <div class="answer-grid answer-grid-4" id="ml-answers"></div>
      `;

      const grid = this._container.querySelector("#ml-answers");
      const self = this;
      choices.forEach((ch) => {
        const btn = document.createElement("button");
        btn.className = "btn btn-answer btn-letter";
        btn.textContent = ch;
        btn.dataset.letter = ch;
        btn.addEventListener("click", function () {
          self._onAnswer(ch, this);
        });
        grid.appendChild(btn);
      });

      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onAnswer: function (chosen, btnEl) {
      const { word, blankPos, correctLetter } = this._current;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((b) => (b.disabled = true));

      if (chosen === correctLetter) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");

        // Fill blank in display
        const blanks = this._container.querySelectorAll(".word-blank");
        blanks.forEach((b) => {
          b.textContent = correctLetter;
          b.classList.add("word-reveal");
        });

        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speak && VoiceSystem.speak(word.toLowerCase());
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        const correctBtn = this._container.querySelector(
          `[data-letter="${correctLetter}"]`,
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

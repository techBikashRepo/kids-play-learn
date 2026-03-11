/* ============================================================
   alphabetMatch.js (js/games/) — Tap the correct letter
   Show a picture/emoji; player taps the matching letter.
   ============================================================ */
"use strict";

(function () {
  function _data() {
    const L = (window.LANG_EN || {}).alphabet || [];
    if (L.length) return L;
    // minimal fallback
    return [
      { letter: "A", emoji: "🍎", word: "Apple", pronounce: "A for Apple" },
      { letter: "B", emoji: "🐝", word: "Bee", pronounce: "B for Bee" },
      { letter: "C", emoji: "🐱", word: "Cat", pronounce: "C for Cat" },
      { letter: "D", emoji: "🐶", word: "Dog", pronounce: "D for Dog" },
      {
        letter: "E",
        emoji: "🐘",
        word: "Elephant",
        pronounce: "E for Elephant",
      },
      { letter: "F", emoji: "🐸", word: "Frog", pronounce: "F for Frog" },
      { letter: "G", emoji: "🦒", word: "Giraffe", pronounce: "G for Giraffe" },
      { letter: "H", emoji: "🐴", word: "Horse", pronounce: "H for Horse" },
      {
        letter: "I",
        emoji: "🍦",
        word: "Ice Cream",
        pronounce: "I for Ice Cream",
      },
      { letter: "J", emoji: "🦘", word: "Jumping", pronounce: "J for Jump" },
      { letter: "K", emoji: "🪁", word: "Kite", pronounce: "K for Kite" },
      { letter: "L", emoji: "🦁", word: "Lion", pronounce: "L for Lion" },
    ];
  }

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  function _distractors(items, correct, count) {
    const pool = items.filter((x) => x.letter !== correct.letter);
    return _shuffle(pool).slice(0, count);
  }

  function _getLang() {
    const l = localStorage.getItem("kla_lang") || "en-US";
    return l === "hi-IN" && window.LANG_HI
      ? window.LANG_HI
      : window.LANG_EN || {};
  }

  // ── Game definition ───────────────────────────────────────────
  const game = {
    id: "alphabetMatch",
    name: "Alphabet Match",

    _items: [],
    _current: null,
    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 10,
    _difficulty: 1,

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = this._difficulty >= 3 ? 15 : 10;
      this._items = _data();

      container.innerHTML = "";
      container.className = "game-area alphabet-match-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      const items = this._items;
      const correct = items[Math.floor(Math.random() * items.length)];
      this._current = correct;

      const distractorCount =
        this._difficulty >= 3 ? 5 : this._difficulty === 2 ? 3 : 3;
      const wrong = _distractors(items, correct, distractorCount);
      const choices = _shuffle([correct, ...wrong]);

      // Speak
      if (window.VoiceSystem)
        VoiceSystem.speakLetter && VoiceSystem.speakLetter(correct.letter);

      // Build UI
      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">
          <div class="question-emoji">${correct.emoji}</div>
          <div class="question-word">${correct.word}</div>
          <div class="question-prompt">Tap the letter!</div>
        </div>
        <div class="answer-grid answer-grid-4" id="alpha-answers"></div>
      `;

      const grid = this._container.querySelector("#alpha-answers");
      const self = this;
      choices.forEach((item) => {
        const btn = document.createElement("button");
        btn.className = "btn btn-answer btn-letter";
        btn.textContent = item.letter;
        btn.dataset.letter = item.letter;
        btn.addEventListener("click", function () {
          self._onAnswer(item, this);
        });
        grid.appendChild(btn);
      });

      // Update HUD
      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onAnswer: function (chosen, btnEl) {
      const correct = this._current;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((b) => (b.disabled = true));

      if (chosen.letter === correct.letter) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speakGuide &&
            VoiceSystem.speakGuide(
              correct.pronounce || `${correct.letter} for ${correct.word}`,
            );
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        // highlight correct
        const correctBtn = this._container.querySelector(
          `[data-letter="${correct.letter}"]`,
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

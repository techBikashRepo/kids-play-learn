/* ============================================================
   animalSounds.js (js/games/) — Match animal to its sound
   ============================================================ */
"use strict";

(function () {
  const ANIMALS = [
    {
      name: "Dog",
      emoji: "🐶",
      sound: "Woof woof!",
      speak: "Dog says woof woof",
    },
    { name: "Cat", emoji: "🐱", sound: "Meow!", speak: "Cat says meow" },
    { name: "Cow", emoji: "🐄", sound: "Moo!", speak: "Cow says moo" },
    {
      name: "Duck",
      emoji: "🦆",
      sound: "Quack quack!",
      speak: "Duck says quack quack",
    },
    {
      name: "Sheep",
      emoji: "🐑",
      sound: "Baa baa!",
      speak: "Sheep says baa baa",
    },
    {
      name: "Pig",
      emoji: "🐷",
      sound: "Oink oink!",
      speak: "Pig says oink oink",
    },
    { name: "Horse", emoji: "🐴", sound: "Neigh!", speak: "Horse says neigh" },
    { name: "Frog", emoji: "🐸", sound: "Ribbit!", speak: "Frog says ribbit" },
    { name: "Lion", emoji: "🦁", sound: "Roar!", speak: "Lion says roar" },
    {
      name: "Elephant",
      emoji: "🐘",
      sound: "Trumpet!",
      speak: "Elephant trumpets",
    },
    {
      name: "Bird",
      emoji: "🐦",
      sound: "Tweet tweet!",
      speak: "Bird says tweet tweet",
    },
    { name: "Snake", emoji: "🐍", sound: "Hiss!", speak: "Snake says hiss" },
    {
      name: "Bee",
      emoji: "🐝",
      sound: "Buzz buzz!",
      speak: "Bee says buzz buzz",
    },
    { name: "Owl", emoji: "🦉", sound: "Hoo hoo!", speak: "Owl says hoo hoo" },
    {
      name: "Monkey",
      emoji: "🐒",
      sound: "Ooh ooh!",
      speak: "Monkey says ooh ooh",
    },
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  /** Two question modes: pick animal from sound, or pick sound from animal */
  const MODES = ["animal_from_sound", "sound_from_animal"];

  const game = {
    id: "animalSounds",
    name: "Animal Sounds 🔊",

    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 10,
    _difficulty: 1,
    _current: null,
    _mode: "animal_from_sound",

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = 10;
      container.innerHTML = "";
      container.className = "game-area animal-sounds-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      const pool = ANIMALS.slice(
        0,
        this._difficulty === 1 ? 5 : this._difficulty === 2 ? 10 : 15,
      );
      const correct = pool[Math.floor(Math.random() * pool.length)];
      this._current = { correct };
      this._mode = MODES[this._round % 2];

      const wrong = _shuffle(pool.filter((a) => a.name !== correct.name)).slice(
        0,
        3,
      );
      const choices = _shuffle([correct, ...wrong]);

      if (window.VoiceSystem)
        VoiceSystem.speak && VoiceSystem.speak(correct.speak);

      let questionHTML, answerHTML;
      if (this._mode === "animal_from_sound") {
        // Show sound text → pick animal
        questionHTML = `
          <div class="animal-sound-display">"${correct.sound}"</div>
          <div class="question-prompt">Which animal makes this sound? 🦁</div>
        `;
        answerHTML = choices
          .map(
            (a) =>
              `<button class="btn btn-answer btn-animal" data-name="${a.name}">
            ${a.emoji} ${a.name}
          </button>`,
          )
          .join("");
      } else {
        // Show animal emoji → pick sound
        questionHTML = `
          <div class="animal-emoji-display">${correct.emoji}</div>
          <div class="question-prompt">${correct.name} says...? 🔊</div>
        `;
        answerHTML = choices
          .map(
            (a) =>
              `<button class="btn btn-answer btn-sound" data-name="${a.name}">
            "${a.sound}"
          </button>`,
          )
          .join("");
      }

      this._container.innerHTML = `
        <div class="question-header">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
        </div>
        <div class="question-card">${questionHTML}</div>
        <div class="answer-grid answer-grid-2" id="animal-answers">${answerHTML}</div>
      `;

      const grid = this._container.querySelector("#animal-answers");
      const self = this;
      grid.querySelectorAll(".btn-answer").forEach((btn) => {
        btn.addEventListener("click", function () {
          self._onAnswer(this.dataset.name, this);
        });
      });

      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onAnswer: function (chosenName, btnEl) {
      const correct = this._current.correct;
      const allBtns = this._container.querySelectorAll(".btn-answer");
      allBtns.forEach((b) => (b.disabled = true));

      if (chosenName === correct.name) {
        this._correct++;
        this._score += 10 * this._difficulty;
        btnEl.classList.add("answer-correct");
        if (window.SoundSystem)
          SoundSystem.playCorrect && SoundSystem.playCorrect();
        if (window.VoiceSystem)
          VoiceSystem.speak && VoiceSystem.speak(`Yes! ${correct.speak}`);
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);
      } else {
        this._wrong++;
        btnEl.classList.add("answer-wrong");
        const correctBtn = this._container.querySelector(
          `[data-name="${correct.name}"]`,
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

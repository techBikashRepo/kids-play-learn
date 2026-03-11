/* ============================================================
   balloonPop.js (js/games/) — Pop the balloon with the correct answer
   Balloons float up; player taps the one with the right answer.
   ============================================================ */
"use strict";

(function () {
  const BALLOON_COLORS = [
    "#ff6b6b",
    "#ffd666",
    "#51cf66",
    "#339af0",
    "#cc5de8",
    "#ff922b",
    "#f06595",
    "#20c997",
  ];

  function _shuffle(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
  }

  /** Generate a question based on difficulty */
  function _makeQuestion(difficulty) {
    const max = difficulty === 1 ? 5 : difficulty === 2 ? 10 : 20;
    const type =
      difficulty >= 2 ? (Math.random() < 0.5 ? "add" : "sub") : "add";

    let a, b, ans, question;
    if (type === "add") {
      a = 1 + Math.floor(Math.random() * max);
      b = 1 + Math.floor(Math.random() * max);
      ans = a + b;
      question = `${a} + ${b} = ?`;
    } else {
      a = 2 + Math.floor(Math.random() * max);
      b = 1 + Math.floor(Math.random() * (a - 1));
      ans = a - b;
      question = `${a} − ${b} = ?`;
    }

    return { question, ans, a, b, type };
  }

  const game = {
    id: "balloonPop",
    name: "Balloon Pop 🎈",

    _container: null,
    _score: 0,
    _correct: 0,
    _wrong: 0,
    _round: 0,
    _totalRounds: 10,
    _difficulty: 1,
    _current: null,
    _animFrames: [],

    start: function (container, opts) {
      this._container = container;
      this._score = 0;
      this._correct = 0;
      this._wrong = 0;
      this._round = 0;
      this._difficulty = (opts && opts.difficulty) || 1;
      this._totalRounds = 10;
      this._animFrames = [];

      container.innerHTML = "";
      container.className = "game-area balloon-pop-area";
      this._nextRound();
    },

    _nextRound: function () {
      if (this._round >= this._totalRounds) {
        this._end();
        return;
      }
      this._round++;

      const q = _makeQuestion(this._difficulty);
      this._current = q;

      // Build distractors
      const pool = new Set([q.ans]);
      while (pool.size < 4) {
        const d = q.ans + Math.floor(Math.random() * 7) - 3;
        if (d >= 0) pool.add(d);
      }
      const values = _shuffle(Array.from(pool));
      const colors = _shuffle(BALLOON_COLORS.slice(0, 4));

      if (window.VoiceSystem)
        VoiceSystem.speak &&
          VoiceSystem.speak(
            q.question.replace("−", "minus").replace("+", "plus"),
          );

      this._container.innerHTML = `
        <div class="balloon-hud">
          <span class="round-badge">Round ${this._round}/${this._totalRounds}</span>
          <span class="balloon-question">${q.question}</span>
          <span class="balloon-score">⭐ ${this._score}</span>
        </div>
        <div class="balloon-stage" id="balloon-stage"></div>
      `;

      const stage = this._container.querySelector("#balloon-stage");
      const self = this;

      values.forEach((val, i) => {
        const balloon = document.createElement("div");
        balloon.className = "balloon-item";
        balloon.dataset.val = val;
        balloon.style.setProperty("--balloon-color", colors[i]);
        balloon.style.left = 10 + i * 22 + "%";
        balloon.style.animationDuration = 2.5 + Math.random() * 2 + "s";
        balloon.style.animationDelay = Math.random() * 0.8 + "s";
        balloon.innerHTML = `
          <div class="balloon-body">
            <span class="balloon-num">${val}</span>
          </div>
          <div class="balloon-string"></div>
        `;
        balloon.addEventListener("click", function () {
          self._onPop(val, this);
        });
        stage.appendChild(balloon);
      });

      if (window.GameEngine)
        GameEngine.updateProgress &&
          GameEngine.updateProgress(this._round, this._totalRounds);
    },

    _onPop: function (chosen, balloonEl) {
      const correct = this._current.ans;
      const allBalloons = this._container.querySelectorAll(".balloon-item");
      allBalloons.forEach((b) => (b.style.pointerEvents = "none"));

      if (chosen === correct) {
        this._correct++;
        this._score += 15 * this._difficulty;
        balloonEl.classList.add("balloon-popped");
        if (window.SoundSystem) SoundSystem.playPop && SoundSystem.playPop();
        if (window.MascotSystem)
          MascotSystem.celebrate && MascotSystem.celebrate();
        if (window.GameEngine)
          GameEngine.updateScore && GameEngine.updateScore(this._score);

        // Show correct answer briefly
        const q = this._current;
        const msg = document.createElement("div");
        msg.className = "balloon-correct-msg";
        msg.textContent = `✅ ${q.question.replace("?", correct)}`;
        this._container.querySelector(".balloon-stage") &&
          this._container.querySelector(".balloon-stage").appendChild(msg);
        setTimeout(() => msg.remove(), 900);
      } else {
        this._wrong++;
        balloonEl.classList.add("balloon-wrong");
        if (window.SoundSystem)
          SoundSystem.playWrong && SoundSystem.playWrong();
        if (window.MascotSystem)
          MascotSystem.encourage && MascotSystem.encourage();
        // Highlight correct
        const correctBalloon = this._container.querySelector(
          `[data-val="${correct}"]`,
        );
        if (correctBalloon) correctBalloon.classList.add("balloon-glow");
      }

      const self = this;
      setTimeout(() => self._nextRound(), 1200);
    },

    _end: function () {
      const stars = this._wrong === 0 ? 3 : this._wrong <= 3 ? 2 : 1;
      if (stars === 3 && window.Confetti) Confetti.burst();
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

/**
 * Math Games Module
 * Games: Counting Fun, Addition Race, Subtraction Fun, Number Order, Balloon Pop
 */

// ─────────────────────────────────────────
// GAME 1: Counting Fun
// Count the emojis shown and pick the answer
// ─────────────────────────────────────────
GameEngine.register("countingGame", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    const emojis = ["🍎", "🐣", "⭐", "🌟", "🎈", "🐠", "🦋", "🐝", "🌸", "⚽"];
    this._questions = Array.from({ length: this._total }, () => {
      const diff = AdaptiveLearning.getDifficulty("countingGame");
      const max = diff === 1 ? 5 : diff === 2 ? 10 : 20;
      const count = AdaptiveLearning.rand(1, max);
      const emoji = emojis[Math.floor(Math.random() * emojis.length)];
      return { count, emoji };
    });
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("countingGame");
      return;
    }
    const q = this._questions[this._qIndex];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    const choices = AdaptiveLearning.buildChoices(q.count, 4);
    const data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="emoji-grid" id="emoji-grid">
            ${Array(q.count)
              .fill(q.emoji)
              .map((e) => `<span class="count-emoji">${e}</span>`)
              .join("")}
          </div>
          <div class="question-hint">How many ${q.emoji} do you see?</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(
      `Count the ${q.emoji}. How many are there?`,
      this._lang,
    );

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices.map((c) => ({ ...c, display: c.value })),
      (isCorrect) => {
        GameEngine.handleAnswer("countingGame", isCorrect);
        RewardSystem.recordMathSolved();
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "number-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 2: Addition Race
// Solve addition problems fast!
// ─────────────────────────────────────────
GameEngine.register("additionRace", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("additionRace");
      return;
    }
    const q = AdaptiveLearning.getMathQuestion("additionRace");
    // Force addition only
    const a = q.a,
      b = q.b,
      answer = a + b;
    const choices = AdaptiveLearning.buildChoices(answer, 4);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="math-equation">
            <span class="math-num">${a}</span>
            <span class="math-op">+</span>
            <span class="math-num">${b}</span>
            <span class="math-op">=</span>
            <span class="math-blank">?</span>
          </div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(`What is ${a} plus ${b}?`, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices.map((c) => ({ ...c, display: c.value })),
      (isCorrect) => {
        GameEngine.handleAnswer("additionRace", isCorrect);
        RewardSystem.recordMathSolved();
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "number-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 3: Subtraction Fun
// ─────────────────────────────────────────
GameEngine.register("subtractionFun", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("subtractionFun");
      return;
    }
    const diff = AdaptiveLearning.getDifficulty("subtractionFun");
    const max = diff === 1 ? 8 : diff === 2 ? 15 : 20;
    const a = AdaptiveLearning.rand(3, max);
    const b = AdaptiveLearning.rand(1, a);
    const answer = a - b;
    const choices = AdaptiveLearning.buildChoices(answer, 4);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="emoji-row">
            ${Array(a)
              .fill("🍎")
              .map(
                (e, i) =>
                  `<span class="count-emoji ${i >= a - b ? "crossed" : ""}">${e}</span>`,
              )
              .join("")}
          </div>
          <div class="math-equation">
            <span class="math-num">${a}</span>
            <span class="math-op">−</span>
            <span class="math-num">${b}</span>
            <span class="math-op">=</span>
            <span class="math-blank">?</span>
          </div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(`What is ${a} minus ${b}?`, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices.map((c) => ({ ...c, display: c.value })),
      (isCorrect) => {
        GameEngine.handleAnswer("subtractionFun", isCorrect);
        RewardSystem.recordMathSolved();
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "number-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 4: Number Order
// Arrange 4 numbers from smallest to largest
// ─────────────────────────────────────────
GameEngine.register("numberOrder", {
  _qIndex: 0,
  _total: 8,
  _selected: [],

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("numberOrder");
      return;
    }
    const diff = AdaptiveLearning.getDifficulty("numberOrder");
    const max = diff === 1 ? 10 : diff === 2 ? 20 : 50;
    // Generate 4 unique random numbers
    const nums = new Set();
    while (nums.size < 4) nums.add(AdaptiveLearning.rand(1, max));
    const arr = AdaptiveLearning.shuffle([...nums]);
    this._correct = [...nums].sort((a, b) => a - b);
    this._selected = [];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-hint">Tap numbers from smallest to largest! 📊</div>
          <div class="order-slots" id="order-slots">
            ${this._correct.map(() => '<div class="order-slot">_</div>').join("")}
          </div>
        </div>
        <div class="number-pool" id="number-pool">
          ${arr.map((n) => `<button class="pool-number-btn" data-value="${n}">${n}</button>`).join("")}
        </div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(
      "Tap the numbers from smallest to biggest!",
      this._lang,
    );

    document.querySelectorAll(".pool-number-btn").forEach((btn) => {
      btn.onclick = () => this._selectNumber(parseInt(btn.dataset.value), btn);
    });
  },

  _selectNumber(n, btn) {
    btn.disabled = true;
    btn.classList.add("used");
    this._selected.push(n);
    const slots = document.querySelectorAll(".order-slot");
    slots[this._selected.length - 1].textContent = n;
    slots[this._selected.length - 1].classList.add("filled");

    VoiceSystem.playClickSound();

    if (this._selected.length === 4) {
      const isCorrect = this._selected.join(",") === this._correct.join(",");
      setTimeout(() => {
        GameEngine.handleAnswer("numberOrder", isCorrect);
        RewardSystem.recordMathSolved();
        // Highlight correct/wrong
        slots.forEach((s, i) => {
          s.classList.add(
            this._selected[i] === this._correct[i]
              ? "slot-correct"
              : "slot-wrong",
          );
        });
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1200);
      }, 200);
    }
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 5: Balloon Pop Counting
// Pop balloons that show the correct number
// ─────────────────────────────────────────
GameEngine.register("balloonPop", {
  _score: 0,
  _round: 0,
  _total: 10,

  init(container, options) {
    this._score = 0;
    this._round = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._render();
  },

  _render() {
    if (this._round >= this._total) {
      GameEngine.endGame("balloonPop");
      return;
    }
    const diff = AdaptiveLearning.getDifficulty("balloonPop");
    const max = diff === 1 ? 5 : diff === 2 ? 10 : 20;
    const target = AdaptiveLearning.rand(1, max);
    const nums = new Set([target]);
    while (nums.size < 6) nums.add(AdaptiveLearning.rand(1, max + 5));
    const numArr = AdaptiveLearning.shuffle([...nums]);
    GameEngine.updateProgress(this._round + 1, this._total);

    const colors = [
      "#FF6B6B",
      "#4ECDC4",
      "#45B7D1",
      "#96CEB4",
      "#FFEAA7",
      "#DDA0DD",
      "#FF8C94",
      "#88D8C0",
    ];

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-hint">🎈 Pop all balloons showing <strong>${target}</strong>!</div>
        </div>
        <div class="balloon-grid" id="balloon-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._round / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakNumber(target, this._lang);
    VoiceSystem.speakGuide(
      `Pop the balloon with number ${target}!`,
      this._lang,
    );

    const grid = document.getElementById("balloon-grid");
    numArr.forEach((n, i) => {
      const balloon = document.createElement("button");
      balloon.className = "balloon-btn";
      balloon.style.background = colors[i % colors.length];
      balloon.innerHTML = `<span class="balloon-num">${n}</span>`;
      balloon.onclick = () => {
        if (balloon.disabled) return;
        balloon.disabled = true;
        const isCorrect = n === target;
        if (isCorrect) {
          balloon.classList.add("balloon-pop");
          VoiceSystem.playCorrectSound();
          GameEngine.handleAnswer("balloonPop", true);
          RewardSystem.recordMathSolved();
          setTimeout(() => {
            this._round++;
            this._render();
          }, 800);
        } else {
          balloon.classList.add("balloon-wrong");
          VoiceSystem.playWrongSound();
          GameEngine.handleAnswer("balloonPop", false);
        }
      };
      grid.appendChild(balloon);
    });
  },

  cleanup() {},
});

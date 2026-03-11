/**
 * Logic Games Module
 * Games: Memory Match, Pattern Match, Shape Sort, Color Match
 */

// ─────────────────────────────────────────
// GAME 1: Memory Match (Flip & Match Cards)
// ─────────────────────────────────────────
GameEngine.register("memoryCards", {
  _cards: [],
  _flipped: [],
  _matched: [],
  _moves: 0,
  _locked: false,

  init(container, options) {
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._flipped = [];
    this._matched = [];
    this._moves = 0;
    this._locked = false;

    const diff = AdaptiveLearning.getDifficulty("memoryCards");
    const pairCount = diff === 1 ? 4 : diff === 2 ? 6 : 8;

    // Build pairs from animals/fruits
    const pool = [...this._data.animals, ...this._data.fruits].slice(
      0,
      pairCount,
    );
    const pairs = pool
      .map((item, i) => [
        { id: `${i}a`, pairId: i, text: item.emoji, matched: false },
        { id: `${i}b`, pairId: i, text: item.emoji, matched: false },
      ])
      .flat();
    this._cards = AdaptiveLearning.shuffle(pairs);
    this._render();
  },

  _render() {
    const cols = this._cards.length <= 8 ? 4 : 4;
    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-hint">🃏 Find the matching pairs! Moves: <span id="moves-count">${this._moves}</span></div>
        </div>
        <div class="memory-grid memory-grid-${cols}" id="memory-grid"></div>
      </div>
    `;

    const grid = document.getElementById("memory-grid");
    this._cards.forEach((card, idx) => {
      const el = document.createElement("button");
      el.className = `memory-card ${card.matched ? "memory-matched" : ""}`;
      el.dataset.id = card.id;
      el.dataset.idx = idx;
      el.innerHTML = card.matched
        ? `<span class="card-front">${card.text}</span>`
        : '<span class="card-back">❓</span>';
      if (!card.matched) {
        el.onclick = () => this._flip(el, idx);
      }
      grid.appendChild(el);
    });

    VoiceSystem.speakGuide(
      "Find the matching pairs! Flip the cards!",
      this._lang,
    );
  },

  _flip(el, idx) {
    if (this._locked) return;
    const card = this._cards[idx];
    if (card.matched || this._flipped.some((f) => f.idx === idx)) return;

    el.innerHTML = `<span class="card-front">${card.text}</span>`;
    el.classList.add("flipped");
    VoiceSystem.playClickSound();
    this._flipped.push({ idx, card, el });

    if (this._flipped.length === 2) {
      this._moves++;
      const movesEl = document.getElementById("moves-count");
      if (movesEl) movesEl.textContent = this._moves;
      this._locked = true;

      const [f1, f2] = this._flipped;
      if (f1.card.pairId === f2.card.pairId) {
        // Match!
        this._cards[f1.idx].matched = true;
        this._cards[f2.idx].matched = true;
        f1.el.classList.add("memory-matched");
        f2.el.classList.add("memory-matched");
        this._matched.push(f1.card.pairId);
        GameEngine.handleAnswer("memoryCards", true);
        VoiceSystem.playCorrectSound();
        this._flipped = [];
        this._locked = false;

        if (this._matched.length === this._cards.length / 2) {
          setTimeout(
            () => GameEngine.endGame("memoryCards", { moves: this._moves }),
            800,
          );
        }
      } else {
        // No match
        GameEngine.handleAnswer("memoryCards", false);
        setTimeout(() => {
          f1.el.innerHTML = '<span class="card-back">❓</span>';
          f2.el.innerHTML = '<span class="card-back">❓</span>';
          f1.el.classList.remove("flipped");
          f2.el.classList.remove("flipped");
          this._flipped = [];
          this._locked = false;
        }, 1000);
      }
    }
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 2: Pattern Match
// What comes next in the pattern?
// ─────────────────────────────────────────
GameEngine.register("patternMatch", {
  _qIndex: 0,
  _total: 8,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._questions = this._generateQuestions();
    this._render();
  },

  _generateQuestions() {
    const sets = [
      ["🔴", "🔵", "🟡"],
      ["⭐", "🌙", "☀️"],
      ["🐱", "🐶", "🐸"],
      ["🍎", "🍌", "🍇"],
      ["🚗", "🚂", "✈️"],
      ["🔺", "🟥", "⭕"],
      ["1️⃣", "2️⃣", "3️⃣"],
      ["🌸", "🌻", "🌹"],
    ];
    return AdaptiveLearning.shuffle(sets)
      .slice(0, 8)
      .map((set) => {
        const diff = AdaptiveLearning.getDifficulty("patternMatch");
        const len = diff === 1 ? 2 : 3;
        // Create pattern: A B A B … or A B C A B C …
        const pattern = [];
        for (let i = 0; i < 4; i++) pattern.push(set[i % len]);
        const correct = set[pattern.length % len];
        const distractors = AdaptiveLearning.shuffle(
          set.filter((s) => s !== correct),
        ).slice(0, 3);
        return { pattern, correct, distractors };
      });
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("patternMatch");
      return;
    }
    const q = this._questions[this._qIndex];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    const choices = AdaptiveLearning.shuffle([
      { value: q.correct, correct: true, display: q.correct },
      ...q.distractors.map((d) => ({ value: d, correct: false, display: d })),
    ]);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="pattern-row">
            ${q.pattern.map((p) => `<span class="pattern-item">${p}</span>`).join("")}
            <span class="pattern-item pattern-blank">?</span>
          </div>
          <div class="question-hint">What comes next?</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide("What comes next in the pattern?", this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("patternMatch", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "pattern-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 3: Shape Sort
// Drag/tap shapes into the correct bin
// ─────────────────────────────────────────
GameEngine.register("shapeSort", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._questions = AdaptiveLearning.shuffle([...this._data.shapes]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("shapeSort");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.shapes,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      {
        value: correct.name,
        correct: true,
        display: `${correct.emoji}<br><small>${correct.name}</small>`,
      },
      ...wrong.map((s) => ({
        value: s.name,
        correct: false,
        display: `${s.emoji}<br><small>${s.name}</small>`,
      })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="shape-display">${correct.emoji}</div>
          <div class="question-hint">What shape is this?</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakWord(correct.name, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("shapeSort", isCorrect);
        if (isCorrect) RewardSystem.recordShapeMatched();
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "shape-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 4: Color Match
// Match the color name to the correct color
// ─────────────────────────────────────────
GameEngine.register("colorMatch", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._questions = AdaptiveLearning.shuffle([...this._data.colors]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("colorMatch");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.colors,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      { value: correct.name, correct: true, display: correct.name },
      ...wrong.map((c) => ({ value: c.name, correct: false, display: c.name })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="color-swatch" style="background:${correct.hex};border:4px solid #fff;box-shadow:0 4px 15px rgba(0,0,0,0.2)">
            ${correct.emoji}
          </div>
          <div class="question-hint">What color is this?</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakWord(correct.name, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("colorMatch", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "color-choice-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

/**
 * Fun Games Module
 * Games: Star Collector, Word Scramble, Spelling Bee, Rocket Quiz, Dino Runner Math
 */

// ─────────────────────────────────────────
// GAME 1: Star Collector
// Tap falling stars, avoid meteors
// ─────────────────────────────────────────
GameEngine.register("starCollector", {
  _score: 0,
  _timer: null,
  _gameTime: 30,
  _timeLeft: 30,
  _active: false,
  _interval: null,

  init(container, options) {
    this._container = container;
    this._lang = options.lang || "en-US";
    this._score = 0;
    this._timeLeft = 30;
    this._active = true;

    this._container.innerHTML = `
      <div class="star-game animate-in">
        <div class="star-hud">
          <span id="star-score">⭐ 0</span>
          <span id="star-timer">⏱️ 30s</span>
        </div>
        <div class="star-arena" id="star-arena">
          <div class="star-hint">Tap the ⭐ stars!</div>
        </div>
      </div>
    `;

    AdaptiveLearning.createSession("starCollector");
    RewardSystem.recordSessionPlay();
    VoiceSystem.speakGuide("Tap the stars! Avoid the meteors!", this._lang);

    this._arena = document.getElementById("star-arena");
    this._spawnInterval = setInterval(() => this._spawnObject(), 800);
    GameEngine.startTimer(
      30,
      (t) => {
        this._timeLeft = t;
        const el = document.getElementById("star-timer");
        if (el) el.textContent = `⏱️ ${t}s`;
        if (t <= 5) el && el.classList.add("timer-urgent");
      },
      () => this._finish(),
    );
  },

  _spawnObject() {
    if (!this._active || !this._arena) return;
    const isStar = Math.random() > 0.3;
    const obj = document.createElement("button");
    obj.className = isStar ? "falling-star" : "falling-meteor";
    obj.textContent = isStar ? "⭐" : "☄️";
    obj.style.left = `${Math.random() * 80 + 5}%`;
    obj.style.animationDuration = `${Math.random() * 1.5 + 2}s`;
    obj.onclick = () => {
      if (!this._active) return;
      obj.remove();
      if (isStar) {
        this._score++;
        const el = document.getElementById("star-score");
        if (el) el.textContent = `⭐ ${this._score}`;
        VoiceSystem.playStarSound();
        this._spawnPop(obj, true);
      } else {
        this._score = Math.max(0, this._score - 1);
        const el = document.getElementById("star-score");
        if (el) el.textContent = `⭐ ${this._score}`;
        VoiceSystem.playWrongSound();
        this._spawnPop(obj, false);
      }
    };
    this._arena.appendChild(obj);
    // Auto-remove after falling
    setTimeout(() => obj.remove(), 4000);
  },

  _spawnPop(ref, good) {
    const pop = document.createElement("div");
    pop.className = good ? "pop-good" : "pop-bad";
    pop.textContent = good ? "+1 ⭐" : "-1";
    pop.style.left = ref.style.left;
    pop.style.top = "40%";
    this._arena.appendChild(pop);
    setTimeout(() => pop.remove(), 800);
  },

  _finish() {
    this._active = false;
    clearInterval(this._spawnInterval);
    RewardSystem.addStars(this._score);
    GameEngine.endGame("starCollector", { score: this._score });
  },

  cleanup() {
    this._active = false;
    clearInterval(this._spawnInterval);
    GameEngine.stopTimer();
  },
});

// ─────────────────────────────────────────
// GAME 2: Word Scramble
// Unscramble the letters to form the correct word
// ─────────────────────────────────────────
GameEngine.register("wordScramble", {
  _qIndex: 0,
  _total: 8,
  _built: [],

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const entries = Object.entries(this._data.alphabet.words);
    this._questions = AdaptiveLearning.shuffle(entries).slice(0, this._total);
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("wordScramble");
      return;
    }
    const [letter, entry] = this._questions[this._qIndex];
    const word = entry.word.toUpperCase();
    this._target = word;
    this._built = [];

    // Scramble ensuring it differs from original
    let scrambled;
    do {
      scrambled = AdaptiveLearning.shuffle(word.split(""));
    } while (scrambled.join("") === word && word.length > 2);

    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-emoji">${entry.emoji}</div>
          <div class="question-hint">Unscramble the word!</div>
          <div class="word-slots" id="word-slots">
            ${word
              .split("")
              .map(() => '<div class="word-slot">_</div>')
              .join("")}
          </div>
        </div>
        <div class="letter-pool" id="letter-pool">
          ${scrambled.map((c, i) => `<button class="pool-letter-btn" data-idx="${i}" data-char="${c}">${c}</button>`).join("")}
        </div>
        <button class="btn-hint-clear" id="clear-btn">🔄 Clear</button>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakWord(entry.word, this._lang);

    document.querySelectorAll(".pool-letter-btn").forEach((btn) => {
      btn.onclick = () => this._addLetter(btn.dataset.char, btn);
    });
    document.getElementById("clear-btn").onclick = () => this._clear();
  },

  _addLetter(char, btn) {
    if (this._built.length >= this._target.length) return;
    btn.disabled = true;
    btn.classList.add("used");
    this._built.push(char);

    const slots = document.querySelectorAll(".word-slot");
    slots[this._built.length - 1].textContent = char;
    slots[this._built.length - 1].classList.add("filled");

    VoiceSystem.playClickSound();

    if (this._built.length === this._target.length) {
      const built = this._built.join("");
      const isCorrect = built === this._target;
      setTimeout(() => {
        GameEngine.handleAnswer("wordScramble", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1200);
      }, 300);
    }
  },

  _clear() {
    this._built = [];
    document.querySelectorAll(".word-slot").forEach((s) => {
      s.textContent = "_";
      s.classList.remove("filled");
    });
    document.querySelectorAll(".pool-letter-btn").forEach((b) => {
      b.disabled = false;
      b.classList.remove("used");
    });
    VoiceSystem.playClickSound();
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 3: Spelling Bee
// Hear a word, spell it correctly
// ─────────────────────────────────────────
GameEngine.register("spellingBee", {
  _qIndex: 0,
  _total: 8,
  _built: [],

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const entries = Object.entries(this._data.alphabet.words);
    this._questions = AdaptiveLearning.shuffle(entries)
      .filter(([, e]) => e.word.length <= 5)
      .slice(0, this._total);
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("spellingBee");
      return;
    }
    const [letter, entry] = this._questions[this._qIndex];
    const word = entry.word.toUpperCase();
    this._target = word;
    this._built = [];

    // Show a subset of relevant letters + noise
    const wordLetters = [...new Set(word.split(""))];
    const extras = "AEIOURSTLN"
      .split("")
      .filter((c) => !wordLetters.includes(c))
      .slice(0, 4);
    const pool = AdaptiveLearning.shuffle([...word.split(""), ...extras]);

    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <button class="speak-btn bounce-btn" id="spell-speak">🔊 Listen!</button>
          <div class="question-hint">🐝 Spell what you hear!</div>
          <div class="word-slots" id="word-slots">
            ${word
              .split("")
              .map(() => '<div class="word-slot">_</div>')
              .join("")}
          </div>
        </div>
        <div class="letter-pool" id="letter-pool">
          ${pool.map((c, i) => `<button class="pool-letter-btn" data-idx="${i}" data-char="${c}">${c}</button>`).join("")}
        </div>
        <button class="btn-hint-clear" id="clear-btn">🔄 Clear</button>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    const speakFn = () => VoiceSystem.speakWord(entry.word, this._lang);
    document.getElementById("spell-speak").onclick = speakFn;
    speakFn();

    document.querySelectorAll(".pool-letter-btn").forEach((btn) => {
      btn.onclick = () => this._addLetter(btn.dataset.char, btn);
    });
    document.getElementById("clear-btn").onclick = () => this._clear();
  },

  _addLetter(char, btn) {
    if (this._built.length >= this._target.length) return;
    btn.disabled = true;
    btn.classList.add("used");
    this._built.push(char);

    const slots = document.querySelectorAll(".word-slot");
    slots[this._built.length - 1].textContent = char;
    slots[this._built.length - 1].classList.add("filled");

    VoiceSystem.playClickSound();

    if (this._built.length === this._target.length) {
      const isCorrect = this._built.join("") === this._target;
      setTimeout(() => {
        GameEngine.handleAnswer("spellingBee", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1200);
      }, 300);
    }
  },

  _clear() {
    this._built = [];
    document.querySelectorAll(".word-slot").forEach((s) => {
      s.textContent = "_";
      s.classList.remove("filled");
    });
    document.querySelectorAll(".pool-letter-btn").forEach((b) => {
      b.disabled = false;
      b.classList.remove("used");
    });
    VoiceSystem.playClickSound();
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 4: Rocket Quiz (Fast-fire Mixed Quiz)
// ─────────────────────────────────────────
GameEngine.register("rocketQuiz", {
  _qIndex: 0,
  _total: 15,
  _fuel: 3, // wrong answers remaining

  init(container, options) {
    this._qIndex = 0;
    this._fuel = 3;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;

    // Mixed questions: math + letters + animals
    this._questions = this._buildMixedQuestions();
    this._render();
  },

  _buildMixedQuestions() {
    const data = this._data;
    const qs = [];

    // Math questions
    for (let i = 0; i < 5; i++) {
      const a = AdaptiveLearning.rand(1, 10);
      const b = AdaptiveLearning.rand(1, 10);
      const ans = a + b;
      qs.push({
        type: "math",
        question: `${a} + ${b} = ?`,
        emoji: "🚀",
        answer: String(ans),
        choices: AdaptiveLearning.buildChoices(ans, 4).map((c) => ({
          ...c,
          display: String(c.value),
        })),
      });
    }

    // Animal questions
    data.animals.slice(0, 5).forEach((a) => {
      const wrong = AdaptiveLearning.pickDistractors(a, data.animals, 3);
      qs.push({
        type: "animal",
        question: `Which animal is ${a.emoji}?`,
        emoji: a.emoji,
        answer: a.name,
        choices: AdaptiveLearning.shuffle([
          { value: a.name, correct: true, display: a.name },
          ...wrong.map((w) => ({
            value: w.name,
            correct: false,
            display: w.name,
          })),
        ]),
      });
    });

    // Letter questions
    const letters = Object.keys(data.alphabet.words).slice(0, 5);
    letters.forEach((l) => {
      const entry = data.alphabet.words[l];
      const wrongL = AdaptiveLearning.pickDistractors(
        l,
        Object.keys(data.alphabet.words),
        3,
      );
      qs.push({
        type: "letter",
        question: `${entry.emoji} ${entry.word} starts with?`,
        emoji: entry.emoji,
        answer: l,
        choices: AdaptiveLearning.shuffle([
          { value: l, correct: true, display: l },
          ...wrongL.map((w) => ({ value: w, correct: false, display: w })),
        ]),
      });
    });

    return AdaptiveLearning.shuffle(qs).slice(0, this._total);
  },

  _render() {
    if (this._qIndex >= this._total || this._fuel <= 0) {
      GameEngine.endGame("rocketQuiz");
      return;
    }

    const q = this._questions[this._qIndex];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card rocket-bg animate-in">
        <div class="rocket-fuel">
          🚀 Lives: ${"❤️".repeat(this._fuel)}${"🖤".repeat(3 - this._fuel)}
        </div>
        <div class="game-question">
          <div class="question-emoji">${q.emoji}</div>
          <div class="rocket-question">${q.question}</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(q.question, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      q.choices,
      (isCorrect) => {
        GameEngine.handleAnswer("rocketQuiz", isCorrect);
        if (!isCorrect) {
          this._fuel--;
          if (this._fuel <= 0) {
            setTimeout(() => GameEngine.endGame("rocketQuiz"), 800);
            return;
          }
        }
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "rocket-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 5: Treasure Hunt (Number Guessing)
// ─────────────────────────────────────────
GameEngine.register("treasureHunt", {
  _target: 0,
  _guesses: 0,
  _maxGuesses: 5,
  _min: 1,
  _max: 10,

  init(container, options) {
    this._container = container;
    this._lang = options.lang || "en-US";
    const diff = AdaptiveLearning.getDifficulty("treasureHunt");
    this._max = diff === 1 ? 10 : diff === 2 ? 20 : 50;
    this._maxGuesses = diff === 1 ? 5 : 7;
    this._target = AdaptiveLearning.rand(1, this._max);
    this._guesses = 0;
    AdaptiveLearning.createSession("treasureHunt");
    RewardSystem.recordSessionPlay();
    this._render();
  },

  _render() {
    this._container.innerHTML = `
      <div class="game-card treasure-bg animate-in">
        <div class="game-question">
          <div class="question-emoji">🏴‍☠️</div>
          <div class="question-hint">
            Find the hidden treasure! (1-${this._max})<br>
            Guesses left: ${"💎".repeat(this._maxGuesses - this._guesses)}
          </div>
          <div id="treasure-hint" class="treasure-hint-text"></div>
        </div>
        <div class="treasure-buttons" id="treasure-buttons"></div>
      </div>
    `;

    VoiceSystem.speakGuide(
      `Find the treasure hidden between 1 and ${this._max}!`,
      this._lang,
    );

    const btnContainer = document.getElementById("treasure-buttons");
    // Show buttons in a grid
    for (let i = 1; i <= this._max; i++) {
      const btn = document.createElement("button");
      btn.className = "treasure-num-btn";
      btn.textContent = i;
      btn.dataset.val = i;
      btn.onclick = () => this._guess(i);
      btnContainer.appendChild(btn);
    }
  },

  _guess(n) {
    this._guesses++;
    const hintEl = document.getElementById("treasure-hint");
    const btn =
      document.querySelector(`[data-value="${n}"]`) ||
      [...document.querySelectorAll(".treasure-num-btn")].find(
        (b) => parseInt(b.textContent) === n,
      );
    if (btn) btn.disabled = true;

    if (n === this._target) {
      if (btn) {
        btn.style.background = "#4CAF50";
        btn.textContent = "🏆";
      }
      if (hintEl)
        hintEl.textContent = `🎉 You found it! It was ${this._target}!`;
      GameEngine.handleAnswer("treasureHunt", true);
      VoiceSystem.speakCelebrate(this._lang);
      setTimeout(() => GameEngine.endGame("treasureHunt"), 1500);
    } else if (this._guesses >= this._maxGuesses) {
      if (btn) {
        btn.style.background = "#FF6B6B";
      }
      if (hintEl)
        hintEl.textContent = `😢 The treasure was at ${this._target}!`;
      GameEngine.handleAnswer("treasureHunt", false);
      setTimeout(() => GameEngine.endGame("treasureHunt"), 1500);
    } else {
      const hint = n < this._target ? "⬆️ Go Higher!" : "⬇️ Go Lower!";
      if (btn) {
        btn.style.background = n < this._target ? "#FFA726" : "#66BB6A";
      }
      if (hintEl) hintEl.textContent = hint;
      VoiceSystem.speakGuide(hint, this._lang);
    }
  },

  cleanup() {},
});

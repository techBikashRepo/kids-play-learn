/**
 * Alphabet Games Module
 * Games: Letter Match, Missing Letter, Word Builder, Phonics Fun
 */

// ─────────────────────────────────────────
// GAME 1: Letter Match
// Tap the correct letter for the shown picture
// ─────────────────────────────────────────
GameEngine.register("letterMatch", {
  _qIndex: 0,
  _total: 10,
  _startTime: 0,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._letters = AdaptiveLearning.shuffle([
      ...Object.keys(this._data.alphabet.words),
    ]).slice(0, this._total);
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("letterMatch");
      return;
    }
    const letter = this._letters[this._qIndex];
    const entry = this._data.alphabet.words[letter];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    // Distractors: 3 other letters
    const wrongLetters = AdaptiveLearning.pickDistractors(
      letter,
      Object.keys(this._data.alphabet.words),
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      { value: letter, correct: true, display: letter },
      ...wrongLetters.map((l) => ({ value: l, correct: false, display: l })),
    ]);

    this._startTime = Date.now();
    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-emoji">${entry.emoji}</div>
          <div class="question-text">${entry.word}</div>
          <div class="question-hint">Which letter starts this word?</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakLetter(letter, this._lang);

    const grid = document.getElementById("answer-grid");
    const btns = GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        const time = Date.now() - this._startTime;
        GameEngine.handleAnswer("letterMatch", isCorrect, time);
        if (isCorrect) RewardSystem.recordLetterLearned(letter);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "letter-btn",
    );
    btns.forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 2: Missing Letter
// "A_PLE" — which letter is missing?
// ─────────────────────────────────────────
GameEngine.register("missingLetter", {
  _qIndex: 0,
  _total: 8,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const allLetters = Object.keys(this._data.alphabet.words);
    this._questions = AdaptiveLearning.shuffle(allLetters)
      .slice(0, this._total)
      .map((letter) => {
        const entry = this._data.alphabet.words[letter];
        const word = entry.word.toUpperCase();
        // Randomly hide one letter (not first)
        const hideIdx = AdaptiveLearning.rand(1, word.length - 1);
        const display = word
          .split("")
          .map((c, i) => (i === hideIdx ? "_" : c))
          .join("");
        return {
          letter,
          word,
          display,
          missing: word[hideIdx],
          emoji: entry.emoji,
        };
      });
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("missingLetter");
      return;
    }
    const q = this._questions[this._qIndex];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    const allLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const wrongLetters = AdaptiveLearning.pickDistractors(
      q.missing,
      allLetters,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      { value: q.missing, correct: true, display: q.missing },
      ...wrongLetters.map((l) => ({ value: l, correct: false, display: l })),
    ]);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-emoji">${q.emoji}</div>
          <div class="missing-word">${q.display}</div>
          <div class="question-hint">Fill in the missing letter!</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakWord(q.word, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("missingLetter", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "letter-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 3: Word Builder
// Drag or tap letters to build a word
// ─────────────────────────────────────────
GameEngine.register("wordBuilder", {
  _qIndex: 0,
  _total: 6,
  _built: [],

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const entries = Object.entries(this._data.alphabet.words);
    // Pick 3-letter words for easy, 4-5 for harder
    this._words = AdaptiveLearning.shuffle(entries)
      .filter(([, v]) => v.word.length >= 3 && v.word.length <= 5)
      .slice(0, this._total);
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("wordBuilder");
      return;
    }
    const [letter, entry] = this._words[this._qIndex];
    const word = entry.word.toUpperCase();
    this._target = word;
    this._built = [];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    // Scramble letters + add 2 extras
    const wordLetters = word.split("");
    const extras = "AEIOU"
      .split("")
      .filter((c) => !wordLetters.includes(c))
      .slice(0, 2);
    const pool = AdaptiveLearning.shuffle([...wordLetters, ...extras]);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-emoji">${entry.emoji}</div>
          <div class="question-hint">Build the word! ${entry.word}</div>
        </div>
        <div class="word-slots" id="word-slots">
          ${wordLetters.map(() => '<div class="word-slot">_</div>').join("")}
        </div>
        <div class="letter-pool" id="letter-pool">
          ${pool.map((c, i) => `<button class="pool-letter-btn" data-idx="${i}" data-char="${c}">${c}</button>`).join("")}
        </div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakWord(entry.word, this._lang);

    document.querySelectorAll(".pool-letter-btn").forEach((btn) => {
      btn.onclick = () => this._addLetter(btn.dataset.char, btn);
    });
  },

  _addLetter(char, btn) {
    if (this._built.length >= this._target.length) return;
    btn.disabled = true;
    btn.classList.add("used");
    this._built.push(char);

    // Update slots
    const slots = document.querySelectorAll(".word-slot");
    slots[this._built.length - 1].textContent = char;
    slots[this._built.length - 1].classList.add("filled");

    VoiceSystem.playClickSound();

    if (this._built.length === this._target.length) {
      const built = this._built.join("");
      const isCorrect = built.toUpperCase() === this._target.toUpperCase();
      setTimeout(() => {
        GameEngine.handleAnswer("wordBuilder", isCorrect);
        if (isCorrect) RewardSystem.recordQuizComplete();
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1200);
      }, 300);
    }
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 4: Phonics Fun
// Hear a sound, pick the correct letter
// ─────────────────────────────────────────
GameEngine.register("phonicsGame", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const allLetters = Object.keys(this._data.alphabet.words);
    this._letters = AdaptiveLearning.shuffle([...allLetters]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("phonicsGame");
      return;
    }
    const letter = this._letters[this._qIndex];
    const entry = this._data.alphabet.words[letter];
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    const wrongLetters = AdaptiveLearning.pickDistractors(
      letter,
      Object.keys(this._data.alphabet.words),
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      {
        value: letter,
        correct: true,
        display: `${letter}<br><small>${entry.emoji}</small>`,
      },
      ...wrongLetters.map((l) => ({
        value: l,
        correct: false,
        display: `${l}<br><small>${this._data.alphabet.words[l].emoji}</small>`,
      })),
    ]);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <button class="speak-btn" id="speak-btn">🔊 Listen!</button>
          <div class="question-hint">Which letter makes this sound?</div>
        </div>
        <div class="answer-grid answer-grid-4" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    const speakFn = () => VoiceSystem.speakLetter(letter, this._lang);
    document.getElementById("speak-btn").onclick = speakFn;
    speakFn();

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("phonicsGame", isCorrect);
        if (isCorrect) RewardSystem.recordLetterLearned(letter);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "phonics-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 5: Alphabet Puzzle
// Match letters to their words via drag/tap
// ─────────────────────────────────────────
GameEngine.register("alphabetPuzzle", {
  _score: 0,
  _round: 0,
  _total: 8,

  init(container, options) {
    this._score = 0;
    this._round = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    const allLetters = Object.keys(this._data.alphabet.words);
    this._questions = AdaptiveLearning.shuffle(allLetters).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._round >= this._total) {
      GameEngine.endGame("alphabetPuzzle");
      return;
    }
    const letter = this._questions[this._round];
    const entry = this._data.alphabet.words[letter];
    GameEngine.updateProgress(this._round + 1, this._total);

    // Pick 3 other entries as distractors
    const wrongLetters = AdaptiveLearning.pickDistractors(
      letter,
      Object.keys(this._data.alphabet.words),
      3,
    );
    const wordChoices = AdaptiveLearning.shuffle([
      { value: letter, correct: true, display: `${entry.emoji} ${entry.word}` },
      ...wrongLetters.map((l) => ({
        value: l,
        correct: false,
        display: `${this._data.alphabet.words[l].emoji} ${this._data.alphabet.words[l].word}`,
      })),
    ]);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="puzzle-letter">${letter}</div>
          <div class="question-hint">Match this letter to its word!</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._round / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakLetter(letter, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      wordChoices,
      (isCorrect) => {
        GameEngine.handleAnswer("alphabetPuzzle", isCorrect);
        if (isCorrect) {
          this._score++;
          RewardSystem.recordLetterLearned(letter);
        }
        setTimeout(() => {
          this._round++;
          this._render();
        }, 1000);
      },
      "word-match-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

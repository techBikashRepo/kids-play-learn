/**
 * Knowledge Games Module
 * Games: Animal Sounds, Fruit Match, Vehicle Match, Planet Quiz
 */

// ─────────────────────────────────────────
// GAME 1: Animal Sounds
// Hear the sound, pick the animal
// ─────────────────────────────────────────
GameEngine.register("animalSounds", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._questions = AdaptiveLearning.shuffle([...this._data.animals]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("animalSounds");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.animals,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      {
        value: correct.name,
        correct: true,
        display: `${correct.emoji}<br><small>${correct.name}</small>`,
      },
      ...wrong.map((a) => ({
        value: a.name,
        correct: false,
        display: `${a.emoji}<br><small>${a.name}</small>`,
      })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <button class="speak-btn bounce-btn" id="sound-btn" onclick="document.getElementById('sound-btn').classList.add('btn-pressed')">
            🔊 ${correct.sound}!
          </button>
          <div class="question-hint">Which animal makes this sound?</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    const speak = () =>
      VoiceSystem.speakGuide(`${correct.sound}! ${correct.sound}!`, this._lang);
    document.getElementById("sound-btn").onclick = speak;
    speak();

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("animalSounds", isCorrect);
        if (isCorrect) RewardSystem.recordAnimalLearned(correct.name);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "animal-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 2: Fruit Match
// Match the fruit to its name
// ─────────────────────────────────────────
GameEngine.register("fruitMatch", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._questions = AdaptiveLearning.shuffle([...this._data.fruits]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("fruitMatch");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.fruits,
      3,
    );

    // Random mode: show emoji → pick name, OR show name → pick emoji
    const mode = Math.random() > 0.5 ? "emoji_to_name" : "name_to_emoji";
    const choices = AdaptiveLearning.shuffle([
      {
        value: correct.name,
        correct: true,
        display: mode === "emoji_to_name" ? correct.name : correct.emoji,
      },
      ...wrong.map((f) => ({
        value: f.name,
        correct: false,
        display: mode === "emoji_to_name" ? f.name : f.emoji,
      })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="question-emoji big-emoji">
            ${mode === "emoji_to_name" ? correct.emoji : correct.name}
          </div>
          <div class="question-hint">
            ${mode === "emoji_to_name" ? "What fruit is this?" : "Which emoji is this fruit?"}
          </div>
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
        GameEngine.handleAnswer("fruitMatch", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "fruit-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 3: Vehicle Match
// Match vehicles to Land / Air / Water / Space categories
// ─────────────────────────────────────────
GameEngine.register("vehicleMatch", {
  _qIndex: 0,
  _total: 10,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = this._lang === "hi-IN" ? window.LANG_HI : window.LANG_EN;
    this._questions = AdaptiveLearning.shuffle([...this._data.vehicles]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("vehicleMatch");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.vehicles,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      {
        value: correct.name,
        correct: true,
        display: `${correct.emoji}<br><small>${correct.name}</small>`,
      },
      ...wrong.map((v) => ({
        value: v.name,
        correct: false,
        display: `${v.emoji}<br><small>${v.name}</small>`,
      })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card animate-in">
        <div class="game-question">
          <div class="vehicle-type-badge type-${correct.type.toLowerCase()}">${correct.type}</div>
          <div class="question-hint">Which vehicle travels by ${correct.type}?</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(
      `Which vehicle travels by ${correct.type}?`,
      this._lang,
    );

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("vehicleMatch", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1000);
      },
      "vehicle-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

// ─────────────────────────────────────────
// GAME 4: Planet Quiz
// Learn about our solar system
// ─────────────────────────────────────────
GameEngine.register("planetQuiz", {
  _qIndex: 0,
  _total: 8,

  init(container, options) {
    this._qIndex = 0;
    this._container = container;
    this._lang = options.lang || "en-US";
    this._data = window.LANG_EN; // Planet data only in English
    this._questions = AdaptiveLearning.shuffle([...this._data.planets]).slice(
      0,
      this._total,
    );
    this._render();
  },

  _render() {
    if (this._qIndex >= this._total) {
      GameEngine.endGame("planetQuiz");
      return;
    }
    const correct = this._questions[this._qIndex];
    const wrong = AdaptiveLearning.pickDistractors(
      correct,
      this._data.planets,
      3,
    );
    const choices = AdaptiveLearning.shuffle([
      {
        value: correct.name,
        correct: true,
        display: `${correct.emoji}<br><small>${correct.name}</small>`,
      },
      ...wrong.map((p) => ({
        value: p.name,
        correct: false,
        display: `${p.emoji}<br><small>${p.name}</small>`,
      })),
    ]);
    GameEngine.updateProgress(this._qIndex + 1, this._total);

    this._container.innerHTML = `
      <div class="game-card space-bg animate-in">
        <div class="game-question">
          <div class="planet-fact-card">
            <div class="planet-emoji">${correct.emoji}</div>
            <div class="planet-fact">${correct.fact}</div>
          </div>
          <div class="question-hint">Which planet is this?</div>
        </div>
        <div class="answer-grid answer-grid-2" id="answer-grid"></div>
        <div class="game-progress-bar">
          <div class="progress-fill" style="width:${(this._qIndex / this._total) * 100}%"></div>
        </div>
      </div>
    `;

    VoiceSystem.speakGuide(correct.fact, this._lang);

    const grid = document.getElementById("answer-grid");
    GameEngine.buildAnswerButtons(
      choices,
      (isCorrect) => {
        GameEngine.handleAnswer("planetQuiz", isCorrect);
        setTimeout(() => {
          this._qIndex++;
          this._render();
        }, 1200);
      },
      "planet-btn",
    ).forEach((b) => grid.appendChild(b));
  },

  cleanup() {},
});

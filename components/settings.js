/**
 * Settings Component
 * Sound toggle, language switch, mascot selector, data reset
 */
window.SettingsPanel = (function () {
  "use strict";

  function render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const state = RewardSystem.getState();
    const soundOn = RewardSystem.isSoundEnabled();
    const curLang = state.language || "en-US";
    const curMasc = state.mascot || "dino";

    el.innerHTML = `
      <div class="settings-panel animate-in">
        <h2 class="settings-title">⚙️ Settings</h2>

        <!-- Sound -->
        <div class="setting-row">
          <span class="setting-label">🔊 Sound</span>
          <button class="toggle-btn ${soundOn ? "toggle-on" : "toggle-off"}" id="sound-toggle"
                  onclick="SettingsPanel.toggleSound()">
            ${soundOn ? "ON" : "OFF"}
          </button>
        </div>

        <!-- Language -->
        <div class="setting-row">
          <span class="setting-label">🌍 Language</span>
          <div class="lang-toggle-group">
            <button class="lang-btn ${curLang === "en-US" ? "lang-active" : ""}"
                    onclick="SettingsPanel.setLang('en-US')">🇺🇸 English</button>
            <button class="lang-btn ${curLang === "hi-IN" ? "lang-active" : ""}"
                    onclick="SettingsPanel.setLang('hi-IN')">🇮🇳 हिंदी</button>
          </div>
        </div>

        <!-- Mascot -->
        <div class="setting-row setting-row-col">
          <span class="setting-label">🦖 Mascot</span>
          <div class="mascot-selector">
            ${[
              ["dino", "🦖", "Dino"],
              ["panda", "🐼", "Panda"],
              ["cat", "😺", "Kitty"],
            ]
              .map(
                ([id, em, nm]) => `
              <button class="mascot-opt ${curMasc === id ? "mascot-opt-active" : ""}"
                      onclick="SettingsPanel.selectMascot('${id}')">
                <span>${em}</span><span>${nm}</span>
              </button>
            `,
              )
              .join("")}
          </div>
        </div>

        <!-- Progress Divider -->
        <div class="setting-divider"></div>

        <!-- Parent Dashboard Link -->
        <button class="settings-nav-btn" onclick="App.showScreen('dashboard')">
          📊 Parent Dashboard
        </button>

        <!-- Reset -->
        <div class="setting-divider"></div>
        <button class="settings-reset-btn" onclick="SettingsPanel.confirmReset()">
          🗑️ Reset All Progress
        </button>
      </div>
    `;
  }

  function toggleSound() {
    const on = VoiceSystem.toggleSound();
    RewardSystem.setSoundEnabled(on);
    const btn = document.getElementById("sound-toggle");
    if (btn) {
      btn.textContent = on ? "ON" : "OFF";
      btn.className = `toggle-btn ${on ? "toggle-on" : "toggle-off"}`;
    }
    if (on) VoiceSystem.playClickSound();
  }

  function setLang(lang) {
    App.setLanguage(lang);
    RewardSystem.recordBilingualPlay();
    render(
      document.querySelector(".settings-panel")
        ? document.querySelector(".settings-panel").parentElement.id
        : "screen-settings",
    );
  }

  function selectMascot(name) {
    MascotSystem.setMascot(name);
    RewardSystem.setMascot(name);
    render(
      document.querySelector(".settings-panel")
        ? document.querySelector(".settings-panel").parentElement.id
        : "screen-settings",
    );
    MascotSystem.greet();
  }

  function confirmReset() {
    if (confirm("⚠️ Are you sure? All progress will be lost!")) {
      RewardSystem.reset();
      App.init();
    }
  }

  return { render, toggleSound, setLang, selectMascot, confirmReset };
})();

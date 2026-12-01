import { getProgress, getPreferences, setSoundPreference } from "./core/storage.js";
import { createSoundPlayer } from "./core/sound.js";
import { games } from "./games/index.js";

const app = document.querySelector("#app");
const sound = createSoundPlayer(() => getPreferences().sound);

let activeGame = null;
let cleanupGame = null;
let isPaused = false;

function iconButton({ label, icon, id }) {
  return `<button class="control-button" id="${id}" type="button" aria-label="${label}" title="${label}"><span aria-hidden="true">${icon}</span></button>`;
}

function renderHome() {
  cleanupGame?.();
  cleanupGame = null;
  activeGame = null;
  isPaused = false;
  document.title = "Our Little Arcade";

  const progress = getProgress();
  const preferences = getPreferences();
  const badges = progress.achievements.length;
  const starStats = progress.games["star-garden"] ?? { bestScore: 0, plays: 0 };

  app.innerHTML = `
    <div class="arcade">
      <header class="arcade-header">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">🎮</div>
          <div>
            <p class="eyebrow">Made by Dad &amp; Son</p>
            <h1>Our Little Arcade</h1>
          </div>
        </div>
        <button class="round-button" id="home-sound" type="button" aria-label="${preferences.sound ? "Turn sound off" : "Turn sound on"}" title="Sound">
          <span aria-hidden="true">${preferences.sound ? "🔊" : "🔇"}</span>
        </button>
      </header>

      <main class="arcade-main">
        <section class="welcome" aria-labelledby="welcome-title">
          <div>
            <h2 id="welcome-title">Pick an adventure!</h2>
            <p>Tap a big picture to play.</p>
          </div>
          <div class="badge-counter" aria-label="${badges} badges earned"><span aria-hidden="true">🏆</span> ${badges}</div>
        </section>

        <section class="game-grid" aria-label="Games">
          <article class="game-card game-card--star">
            <div class="game-card__copy">
              <p class="game-card__label">Ready to play</p>
              <h3>Star Garden</h3>
              <p class="game-card__description">Find the twinkling stars and make the night glow!</p>
              <button class="play-button" type="button" data-game="star-garden"><span aria-hidden="true">▶️</span> Play</button>
            </div>
            <div class="game-card__art" aria-hidden="true">
              <div class="moon"></div>
              <span class="preview-star preview-star--one">⭐</span>
              <span class="preview-star preview-star--two">🌟</span>
              <span class="preview-star preview-star--three">✨</span>
              <span class="rocket">🚀</span>
            </div>
          </article>

          <article class="game-card coming-card">
            <div class="coming-card__art" aria-hidden="true">💭</div>
            <h3>Your idea goes here!</h3>
            <p>We will imagine the next game together.</p>
          </article>
        </section>

        <section class="shelf" aria-label="Achievement shelf">
          <div class="shelf__icon" aria-hidden="true">${badges ? "🌟" : "🪄"}</div>
          <div>
            <h3>${badges ? "Star Friend badge unlocked!" : "Your trophy shelf is ready"}</h3>
            <p>${starStats.plays ? `Star Garden played ${starStats.plays} ${starStats.plays === 1 ? "time" : "times"} · Best ${starStats.bestScore}` : "Play a game to earn your first shiny badge."}</p>
          </div>
        </section>
      </main>
    </div>`;

  document.querySelector("#home-sound").addEventListener("click", toggleSound);
  document.querySelector("[data-game='star-garden']").addEventListener("click", () => openGame("star-garden"));
}

function toggleSound() {
  const next = !getPreferences().sound;
  setSoundPreference(next);
  if (next) sound.play("tap");
  if (activeGame) {
    const button = document.querySelector("#game-sound");
    if (button) {
      button.innerHTML = `<span aria-hidden="true">${next ? "🔊" : "🔇"}</span>`;
      button.setAttribute("aria-label", next ? "Turn sound off" : "Turn sound on");
    }
  } else {
    renderHome();
  }
}

async function openGame(gameId) {
  const game = games.find((item) => item.id === gameId);
  if (!game) return;

  activeGame = game;
  document.title = `${game.title} · Our Little Arcade`;
  const preferences = getPreferences();
  app.innerHTML = `
    <main class="game-shell">
      <nav class="game-toolbar" aria-label="Game controls">
        <div class="game-toolbar__group">
          ${iconButton({ label: "Go home", icon: "🏠", id: "game-home" })}
        </div>
        <div class="game-toolbar__group">
          ${iconButton({ label: "Restart game", icon: "↻", id: "game-restart" })}
          ${iconButton({ label: "Pause game", icon: "⏸️", id: "game-pause" })}
          ${iconButton({ label: preferences.sound ? "Turn sound off" : "Turn sound on", icon: preferences.sound ? "🔊" : "🔇", id: "game-sound" })}
        </div>
      </nav>
      <div id="game-content" class="game-content"></div>
    </main>`;

  document.querySelector("#game-home").addEventListener("click", renderHome);
  document.querySelector("#game-restart").addEventListener("click", restartGame);
  document.querySelector("#game-pause").addEventListener("click", togglePause);
  document.querySelector("#game-sound").addEventListener("click", toggleSound);
  await mountActiveGame();
}

async function mountActiveGame() {
  cleanupGame?.();
  const container = document.querySelector("#game-content");
  const module = await activeGame.load();
  cleanupGame = module.mount(container, {
    sound,
    onExit: renderHome,
    onRestart: mountActiveGame,
    events: activeGame.events,
  });
}

function restartGame() {
  sound.play("tap");
  isPaused = false;
  closeModal();
  mountActiveGame();
}

function closeModal() {
  document.querySelector(".modal-backdrop")?.remove();
}

function togglePause() {
  if (!activeGame) return;
  isPaused = !isPaused;
  activeGame.events.dispatchEvent(new CustomEvent(isPaused ? "pause" : "resume"));

  if (isPaused) {
    document.body.insertAdjacentHTML("beforeend", `
      <div class="modal-backdrop" id="pause-modal" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <div class="modal-card">
          <p class="modal-card__emoji" aria-hidden="true">🌙</p>
          <h2 id="pause-title">Little break</h2>
          <p>The stars will wait for you.</p>
          <button class="primary-button" id="resume-game" type="button">▶️ Keep playing</button>
        </div>
      </div>`);
    document.querySelector("#resume-game").addEventListener("click", togglePause);
    document.querySelector("#resume-game").focus();
  } else {
    closeModal();
  }
}

window.addEventListener("hashchange", renderHome);
renderHome();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}

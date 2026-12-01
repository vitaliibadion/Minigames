import { getProgress, getPreferences, setFavoriteIdea, setPlayerName, setSoundPreference } from "./core/storage.js";
import { createSoundPlayer } from "./core/sound.js";
import { games } from "./games/index.js";

const app = document.querySelector("#app");
const sound = createSoundPlayer(() => getPreferences().sound);
const ideas = [
  { id: "garage", icon: "🏎️", label: "Гараж" },
  { id: "ride", icon: "🚲", label: "Колеса" },
  { id: "pool", icon: "🏊", label: "Басейн" },
  { id: "pasta", icon: "🍝", label: "Болоньєзе" },
  { id: "dragon", icon: "🐉", label: "Дракони" },
  { id: "tower", icon: "🧱", label: "Вежа" },
];

let activeGame = null;
let cleanupGame = null;
let mountVersion = 0;
let pauseDialog = null;

function iconButton({ label, icon, id }) {
  return `<button class="control-button" id="${id}" type="button" aria-label="${label}" title="${label}"><span aria-hidden="true">${icon}</span></button>`;
}

function soundButton(enabled, id) {
  return iconButton({ label: enabled ? "Вимкнути звук" : "Увімкнути звук", icon: enabled ? "🔊" : "🔇", id });
}

function renderHome(focusId) {
  mountVersion += 1;
  cleanupGame?.();
  cleanupGame = null;
  activeGame = null;
  pauseDialog?.remove();
  pauseDialog = null;
  document.title = "Комікс-клуб";
  const progress = getProgress();
  const preferences = getPreferences();
  const hasStarBadge = progress.achievements.includes("star-friend");
  const favorite = ideas.find((idea) => idea.id === preferences.idea);

  app.innerHTML = `
    <div class="arcade">
      <header class="arcade-header">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">✦</div>
          <div>
            <p class="eyebrow">Тато і я</p>
            <h1>Комікс-клуб</h1>
          </div>
        </div>
        <div class="header-actions">
          ${iconButton({ label: "Ім’я гравця", icon: "👤", id: "player-settings" })}
          ${soundButton(preferences.sound, "home-sound")}
        </div>
      </header>

      <main class="arcade-main">
        <section class="mission-comic" aria-labelledby="mission-title">
          <div class="mission-copy">
            <p class="mission-kicker" id="welcome-player"></p>
            <h2 id="mission-title">Зоряний<br /> патруль</h2>
            <p class="mission-description">Злови 8 зірок і засвіти нічне місто!</p>
          </div>
          <div class="mission-art">
            <img src="assets/comic-patrol.webp" width="1000" height="750" alt="" fetchpriority="high" />
          </div>
          <button class="mission-link" type="button" data-game="star-garden" aria-label="Грати в Зоряний патруль">
            <span class="play-button"><span aria-hidden="true">▶</span> Грати</span>
          </button>
        </section>

        <div class="club-grid">
          <section class="club-panel sticker-panel" aria-labelledby="stickers-title">
            <h2 id="stickers-title">Мої наліпки</h2>
            <div class="sticker-row">
              <span class="sticker-stamp ${hasStarBadge ? "sticker-stamp--earned" : ""}" aria-hidden="true">${hasStarBadge ? "🌟" : "☆"}</span>
              <div>
                <h3>Друг зірок</h3>
                <p>${hasStarBadge ? "Ти вже засвітив нічне місто!" : "Збери 8 зірок, щоб додати наліпку."}</p>
              </div>
            </div>
          </section>

          <section class="club-panel idea-panel" aria-labelledby="ideas-title">
            <h2 id="ideas-title">Майстерня ідей</h2>
            <p>Що вигадаємо з татом?</p>
            <div class="idea-list" role="group" aria-label="Ідеї для нових ігор">
              ${ideas.map(({ id, icon, label }) => `<button type="button" class="idea-button" data-idea="${id}" aria-pressed="${favorite?.id === id}"><span aria-hidden="true">${icon}</span> ${label}</button>`).join("")}
            </div>
            <p class="idea-status" id="idea-status" role="status">${favorite ? `✦ Ідею «${favorite.label}» збережено!` : "Обери ідею для нової гри."}</p>
          </section>
        </div>
      </main>
    </div>`;

  document.querySelector("#welcome-player").textContent = preferences.playerName ? `Привіт, ${preferences.playerName}!` : "Час для пригод!";
  document.querySelector("#home-sound").addEventListener("click", toggleSound);
  document.querySelector("#player-settings").addEventListener("click", showPlayerSettings);
  document.querySelector("[data-game='star-garden']").addEventListener("click", () => openGame("star-garden"));

  const ideaButtons = document.querySelectorAll("[data-idea]");
  for (const button of ideaButtons) {
    button.addEventListener("click", () => {
      const idea = ideas.find(({ id }) => id === button.dataset.idea);
      const isSelected = button.getAttribute("aria-pressed") === "true";
      setFavoriteIdea(isSelected ? "" : idea.id);
      for (const item of ideaButtons) item.setAttribute("aria-pressed", String(item === button && !isSelected));
      document.querySelector("#idea-status").textContent = isSelected ? "Обери ідею для нової гри." : `✦ Ідею «${idea.label}» збережено!`;
      sound.play("tap");
    });
  }

  if (focusId) document.querySelector(focusId)?.focus();
}

function showPlayerSettings() {
  const button = document.querySelector("#player-settings");
  const dialog = document.createElement("dialog");
  dialog.className = "modal-card player-dialog";
  dialog.setAttribute("aria-labelledby", "player-title");
  dialog.innerHTML = `
    <form method="dialog">
      <h2 id="player-title">Ім’я гравця</h2>
      <p id="player-help">Ім’я або прізвисько видно лише на цьому пристрої.</p>
      <label class="visually-hidden" for="player-name">Ім’я або прізвисько</label>
      <input id="player-name" name="playerName" maxlength="24" autocomplete="off" aria-describedby="player-help" />
      <div class="modal-actions">
        <button class="primary-button" value="save" type="submit">Зберегти</button>
        <button class="home-button" value="cancel" type="submit">Назад</button>
      </div>
    </form>`;
  app.append(dialog);
  const input = dialog.querySelector("#player-name");
  input.value = getPreferences().playerName;
  dialog.addEventListener("close", () => {
    const saved = dialog.returnValue === "save";
    if (saved) setPlayerName(input.value);
    dialog.remove();
    if (saved) renderHome("#player-settings");
    else button.focus();
  }, { once: true });
  dialog.showModal();
}

function toggleSound() {
  const next = !getPreferences().sound;
  const button = document.querySelector(activeGame ? "#game-sound" : "#home-sound");
  setSoundPreference(next);
  if (next) sound.play("tap");
  else window.speechSynthesis?.cancel();
  const label = next ? "Вимкнути звук" : "Увімкнути звук";
  button.querySelector("span").textContent = next ? "🔊" : "🔇";
  button.setAttribute("aria-label", label);
  button.title = label;
}

function openGame(gameId) {
  const game = games.find((item) => item.id === gameId);
  if (!game) return;

  activeGame = game;
  document.title = `${game.title} · Комікс-клуб`;
  app.innerHTML = `
    <main class="game-shell">
      <nav class="game-toolbar" aria-label="Керування грою">
        <div class="game-toolbar__group">
          ${iconButton({ label: "До клубу", icon: "🏠", id: "game-home" })}
        </div>
        <div class="game-toolbar__group">
          ${iconButton({ label: "Почати спочатку", icon: "↻", id: "game-restart" })}
          ${iconButton({ label: "Пауза", icon: "⏸", id: "game-pause" })}
          ${soundButton(getPreferences().sound, "game-sound")}
        </div>
      </nav>
      <div id="game-content" class="game-content"></div>
    </main>`;

  document.querySelector("#game-home").addEventListener("click", returnToClub);
  document.querySelector("#game-restart").addEventListener("click", restartGame);
  document.querySelector("#game-pause").addEventListener("click", pauseGame);
  document.querySelector("#game-sound").addEventListener("click", toggleSound);
  mountActiveGame();
}

function returnToClub() {
  renderHome("[data-game='star-garden']");
}

async function mountActiveGame() {
  const game = activeGame;
  const version = ++mountVersion;
  cleanupGame?.();
  cleanupGame = null;
  const container = document.querySelector("#game-content");
  try {
    const module = await game.load();
    if (version !== mountVersion) return;
    cleanupGame = module.mount(container, {
      sound,
      onExit: returnToClub,
      onRestart: restartGame,
      events: game.events,
    });
    if (pauseDialog) game.events.dispatchEvent(new Event("pause"));
  } catch {
    if (version !== mountVersion) return;
    container.innerHTML = '<p class="game-load-error" role="alert">Гра не завантажилася. Спробуй натиснути ↻.</p>';
  }
}

function restartGame() {
  sound.play("tap");
  mountActiveGame();
}

function pauseGame() {
  if (!activeGame || pauseDialog) return;
  const game = activeGame;
  game.events.dispatchEvent(new Event("pause"));
  window.speechSynthesis?.cancel();

  const dialog = document.createElement("dialog");
  dialog.className = "modal-card pause-dialog";
  dialog.setAttribute("aria-labelledby", "pause-title");
  dialog.innerHTML = `
    <form method="dialog">
      <p class="modal-card__emoji" aria-hidden="true">🌙</p>
      <h2 id="pause-title">Перепочинок</h2>
      <p>Зірки зачекають на тебе.</p>
      <button class="primary-button" type="submit" autofocus>▶ Далі грати</button>
    </form>`;
  pauseDialog = dialog;
  app.append(dialog);
  dialog.addEventListener("close", () => {
    if (pauseDialog !== dialog) return;
    dialog.remove();
    pauseDialog = null;
    game.events.dispatchEvent(new Event("resume"));
  }, { once: true });
  dialog.showModal();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && document.querySelector(".tap-star, .star-milestone:not(:empty)")) pauseGame();
});
renderHome();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}

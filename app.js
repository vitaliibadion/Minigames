import { getProgress, getPreferences, setFavoriteIdea, setPlayerName, setSoundPreference } from "./core/storage.js";
import { createSoundPlayer } from "./core/sound.js";
import { games } from "./games/index.js";
import { drawCover } from "./games/dragon-cave/art.js";
import { renderLeaderboard } from "./games/dragon-cave/board.js";
import { drawTanksCover } from "./games/tanks/art.js";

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
  const hasDragonBadge = progress.achievements.includes("dragon-friend");
  const hasTankBadge = progress.achievements.includes("tank-champion");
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
          <a class="control-button board-shortcut" href="?page=leaderboard" aria-label="Таблиця рекордів" title="Таблиця рекордів"><span aria-hidden="true">🏆</span></a>
          ${iconButton({ label: "Ім’я гравця", icon: "👤", id: "player-settings" })}
          ${soundButton(preferences.sound, "home-sound")}
        </div>
      </header>

      <main class="arcade-main">
        <section class="mission-comic mission-comic--flight" aria-labelledby="flight-mission-title">
          <div class="mission-copy">
            <h2 id="flight-mission-title">Перший<br /> політ</h2>
            <p class="mission-description">Злети на своєму літачку, політай над аеродромом і повернися на смугу.</p>
          </div>
          <div class="mission-art">
            <img src="games/first-flight/cover.webp" width="800" height="800" alt="" />
          </div>
          <button class="mission-link" type="button" data-game="first-flight" aria-label="Грати в Перший політ">
            <span class="play-button"><span aria-hidden="true">✈</span> Літати</span>
          </button>
        </section>

        <section class="mission-comic mission-comic--carols" aria-labelledby="carols-mission-title">
          <div class="mission-copy">
            <h2 id="carols-mission-title">Колядки<br /> разом</h2>
            <p class="mission-description">Послухай, повтори й заспівай українські колядки!</p>
          </div>
          <div class="mission-art">
            <img src="assets/shchedryk/swallow.webp" width="1200" height="800" alt="" />
          </div>
          <button class="mission-link" type="button" data-game="carols" aria-label="Відкрити Колядки разом">
            <span class="play-button"><span aria-hidden="true">♫</span> Співати</span>
          </button>
        </section>

        <section class="mission-comic mission-comic--logos" aria-labelledby="logos-mission-title">
          <div class="mission-copy">
            <h2 id="logos-mission-title" lang="en">Car Logo<br /> Challenge</h2>
            <p class="mission-description">Послухай назву марки й знайди її логотип!</p>
          </div>
          <div class="mission-logos-art" aria-hidden="true">
            <span class="mission-logo"><img src="public/logos/audi.png" alt="" width="140" height="140" /></span>
            <span class="mission-logo"><img src="public/logos/bmw.png" alt="" width="140" height="140" /></span>
            <span class="mission-logo"><img src="public/logos/porsche.png" alt="" width="140" height="140" /></span>
          </div>
          <button class="mission-link" type="button" data-game="car-logos" aria-label="Грати в Car Logo Challenge">
            <span class="play-button"><span aria-hidden="true">▶</span> Грати</span>
          </button>
        </section>

        <section class="mission-comic mission-comic--tanks" aria-labelledby="tank-mission-title">
          <div class="mission-copy">
            <p class="mission-kicker" id="welcome-player"></p>
            <h2 id="tank-mission-title">Танчики</h2>
            <p class="mission-description">Три рівні, три боси й бонуси, що падають!</p>
          </div>
          <div class="mission-art" aria-hidden="true">
            <canvas id="tanks-cover" width="960" height="660"></canvas>
          </div>
          <button class="mission-link" type="button" data-game="tanks" aria-label="Грати в Танчики">
            <span class="play-button"><span aria-hidden="true">▶</span> Грати</span>
          </button>
        </section>

        <section class="mission-comic mission-comic--dragon" aria-labelledby="dragon-mission-title">
          <div class="mission-copy">
            <h2 id="dragon-mission-title">Драконяча<br /> печера</h2>
            <p class="mission-description">Збери яйця й зігрій дракончиків!</p>
          </div>
          <div class="mission-art" aria-hidden="true">
            <canvas id="dragon-cover" width="960" height="660"></canvas>
          </div>
          <button class="mission-link" type="button" data-game="dragon-cave" aria-label="Грати в Драконячу печеру">
            <span class="play-button"><span aria-hidden="true">▶</span> Грати</span>
          </button>
        </section>

        <section class="mission-comic mission-comic--patrol" aria-labelledby="mission-title">
          <div class="mission-copy">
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
            <div class="sticker-row">
              <span class="sticker-stamp ${hasDragonBadge ? "sticker-stamp--earned" : ""}" aria-hidden="true">${hasDragonBadge ? "🐉" : "🥚"}</span>
              <div>
                <h3>Друг драконів</h3>
                <p>${hasDragonBadge ? "Дракончики вже гріються біля багаття!" : "Допоможи вилупитися хоча б одному дракончику."}</p>
              </div>
            </div>
            <div class="sticker-row">
              <span class="sticker-stamp ${hasTankBadge ? "sticker-stamp--earned" : ""}" aria-hidden="true">${hasTankBadge ? "🏆" : "🛞"}</span>
              <div>
                <h3>Чемпіон арени</h3>
                <p>${hasTankBadge ? "Великого танчика подолано!" : "Подолай великого танчика."}</p>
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
  drawTanksCover(document.querySelector("#tanks-cover"));
  drawCover(document.querySelector("#dragon-cover"));
  document.querySelector("#home-sound").addEventListener("click", toggleSound);
  document.querySelector("#player-settings").addEventListener("click", showPlayerSettings);
  for (const button of document.querySelectorAll("[data-game]")) {
    button.addEventListener("click", () => openGame(button.dataset.game));
  }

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
    <main class="game-shell${game.frameLayout ? " game-shell--framed" : ""}">
      <nav class="game-toolbar" aria-label="Керування грою">
        <div class="game-toolbar__group">
          ${iconButton({ label: "До клубу", icon: "🏠", id: "game-home" })}
        </div>
        ${game.frameLayout ? `<h1 class="game-toolbar__title">${game.title}</h1>` : ""}
        ${game.ownControls ? "" : `<div class="game-toolbar__group">
          ${iconButton({ label: "Почати спочатку", icon: "↻", id: "game-restart" })}
          ${iconButton({ label: "Пауза", icon: "⏸", id: "game-pause" })}
          ${soundButton(getPreferences().sound, "game-sound")}
        </div>`}
      </nav>
      <div id="game-content" class="game-content"></div>
    </main>`;

  document.querySelector("#game-home").addEventListener("click", returnToClub);
  document.querySelector("#game-restart")?.addEventListener("click", restartGame);
  document.querySelector("#game-pause")?.addEventListener("click", pauseGame);
  document.querySelector("#game-sound")?.addEventListener("click", toggleSound);
  mountActiveGame();
}

function returnToClub() {
  const url = new URL(location.href);
  if (url.searchParams.has("game")) {
    url.searchParams.delete("game");
    if (activeGame.id === "carols") url.searchParams.delete("song");
    history.replaceState(null, "", url);
  }
  renderHome(`[data-game='${activeGame.id}']`);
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
    container.innerHTML = '<div class="game-load-error"><p role="alert">Гра не завантажилася.</p><button class="primary-button" type="button">Спробувати ще раз</button></div>';
    container.querySelector("button").addEventListener("click", restartGame);
  }
}

function restartGame() {
  sound.play("tap");
  mountActiveGame();
}

function pauseGame() {
  if (!activeGame || pauseDialog) return;
  const game = activeGame;
  const pauseMessage = {
    "dragon-cave": "Дракон зачекає на тебе.",
    "star-garden": "Зірки зачекають на тебе.",
    tanks: "Танчики зачекають на тебе.",
  }[game.id];
  game.events.dispatchEvent(new Event("pause"));
  window.speechSynthesis?.cancel();

  const dialog = document.createElement("dialog");
  dialog.className = "modal-card pause-dialog";
  dialog.setAttribute("aria-labelledby", "pause-title");
  dialog.innerHTML = `
    <form method="dialog">
      <p class="modal-card__emoji" aria-hidden="true">🌙</p>
      <h2 id="pause-title">Перепочинок</h2>
      <p>${pauseMessage}</p>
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
  const playing = ".tap-star, .star-milestone:not(:empty), [data-cave-phase='playing'], [data-cave-phase='finale'], [data-tank-phase='playing']";
  if (document.hidden && document.querySelector(playing)) pauseGame();
});
const route = new URLSearchParams(location.search);
const linkedGame = route.get("game");
if (route.get("page") === "leaderboard") renderLeaderboard(app, Number(route.get("seconds")));
else if (games.some(({ id }) => id === linkedGame)) openGame(linkedGame);
else renderHome();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}

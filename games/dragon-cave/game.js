import { saveGameResult } from "../../core/storage.js";
import { EGGS, eggColors, loadDragonArt, PALETTES, paintBreath, paintCampfire, paintCave, paintDragon, paintEgg, randomEggColor } from "./art.js";
import { awardMarkup, cleanName, getPersonalBest, saveDragonAttempt } from "./records.js";
import { createRound, EGG_COUNT, recordId, requiredEggColor, ROUND_LENGTHS } from "./round.js";

const positions = [
  { x: .17, y: .46 }, { x: .50, y: .46 }, { x: .82, y: .46 },
  { x: .23, y: .65 }, { x: .56, y: .65 }, { x: .80, y: .65 },
  { x: .16, y: .83 }, { x: .45, y: .83 }, { x: .76, y: .83 },
];
const finaleLength = 4900;
const feedbackMessages = {
  real: "+1 бал",
  crystal: "💎 Кристал! +2 бали",
  fake: "Кам’яне яйце · 0 балів",
  wrong: "Інший колір · −3 с",
};

function option(name, value, label, content, checked) {
  return `<label class="cave-choice">
    <input type="radio" name="${name}" value="${value}" ${checked ? "checked" : ""} />
    <span class="cave-choice__label">${content}<span>${label}</span></span>
  </label>`;
}

export function mount(container, { sound, events }) {
  container.innerHTML = `
    <section class="dragon-cave" aria-label="Драконяча печера" data-cave-phase="setup">
      <canvas class="cave-canvas" id="cave-backdrop" aria-hidden="true"></canvas>
      <canvas class="cave-canvas cave-canvas--actors" id="cave-actors" aria-hidden="true"></canvas>
      <div class="cave-eggs" aria-label="Яйця у печері" hidden></div>
      <div class="cave-hud" hidden>
        <div class="cave-sequence-panel">
          <span>Збирай по черзі</span>
          <ol class="cave-sequence" aria-label="Черга яєць"></ol>
        </div>
        <div class="cave-timing">
          <div class="cave-pill" id="cave-clock"><span aria-hidden="true">⏱</span><strong id="cave-time">30</strong><span>с</span></div>
          <progress class="cave-timebar" aria-label="Час, що залишився" max="30" value="30"></progress>
          <div class="cave-pill"><span aria-hidden="true">⭐</span><span class="visually-hidden">Бали</span><strong id="cave-score">0</strong></div>
        </div>
      </div>
      <p class="cave-feedback" role="status" hidden></p>
      <form class="cave-sheet cave-setup">
        <div class="cave-setup__heading">
          <div>
            <p class="cave-kicker">🐉 Місія в печері</p>
            <h1>Драконяча печера</h1>
            <p>Збирай яйця по черзі: звіряй колір і знак.</p>
          </div>
          <canvas class="cave-preview" width="172" height="100" aria-hidden="true"></canvas>
        </div>
        <p class="cave-rules">💎 Кристал дає +1 до бала за яйце. Інший колір забирає 3 секунди. Кам’яне яйце пропускай.</p>
        <label class="cave-player" for="cave-player-name">
          Хто грає?
          <input id="cave-player-name" name="player" type="text" maxlength="24" autocomplete="off" placeholder="Ім’я або прізвисько" required />
        </label>
        <fieldset>
          <legend>Колір дракона</legend>
          <div class="cave-choices cave-choices--colors">
            ${PALETTES.map((color, i) => option("color", color.id, color.title, `<span class="cave-swatch" style="--swatch:${color.swatch}" aria-hidden="true">${color.icon}</span>`, i === 0)).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Час на пошуки</legend>
          <div class="cave-choices">
            ${ROUND_LENGTHS.map((seconds) => option("seconds", seconds, `${seconds} с`, "", seconds === 30)).join("")}
          </div>
        </fieldset>
        <div class="cave-setup__links">
          <p class="cave-start-record" id="cave-start-record"></p>
          <a class="cave-board-link" id="cave-setup-board" href="?page=leaderboard">🏆 Таблиця рекордів</a>
        </div>
        <button class="primary-button cave-start" type="submit">▶ Грати</button>
      </form>
      <p class="cave-finale-line" role="status" hidden></p>
      <section class="cave-sheet cave-result" aria-labelledby="cave-result-title" hidden>
        <h2 id="cave-result-title">Драконяча місія завершена!</h2>
        <div class="cave-totals" role="status">
          <p>⭐ Балів <strong id="cave-total"></strong></p>
          <p>🥚 Яєць <strong id="cave-egg-total"></strong></p>
          <p>Найкраще за <span id="cave-record-mode"></span> с <strong id="cave-record"></strong></p>
        </div>
        <p id="cave-result-award" class="cave-result-award" hidden></p>
        <div class="cave-actions">
          <button class="primary-button" id="cave-replay" type="button">↻ Ще раз</button>
          <a class="home-button board-link" id="cave-result-board" href="?page=leaderboard">🏆 Таблиця рекордів</a>
        </div>
      </section>
    </section>`;

  const stage = container.querySelector(".dragon-cave");
  const background = stage.querySelector("#cave-backdrop");
  const actors = stage.querySelector("#cave-actors");
  const backdrop = background.getContext("2d");
  const ctx = actors.getContext("2d");
  const setup = stage.querySelector(".cave-setup");
  const nameInput = setup.querySelector("#cave-player-name");
  const preview = setup.querySelector("canvas");
  const previewContext = preview.getContext("2d");
  const eggLayer = stage.querySelector(".cave-eggs");
  const hud = stage.querySelector(".cave-hud");
  const sequenceList = stage.querySelector(".cave-sequence");
  const feedback = stage.querySelector(".cave-feedback");
  const timeBox = stage.querySelector("#cave-clock");
  const timeText = stage.querySelector("#cave-time");
  const scoreText = stage.querySelector("#cave-score");
  const timeBar = stage.querySelector("progress");
  const finaleLine = stage.querySelector(".cave-finale-line");
  const result = stage.querySelector(".cave-result");
  const replay = stage.querySelector("#cave-replay");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eggs = new Map();
  const collected = [];
  let width = 0;
  let height = 0;
  let palette = PALETTES[0];
  let seconds = 30;
  let player = "";
  let round = null;
  let phase = "setup";
  let pausedAt = null;
  let dragon = { x: .18, y: .78, facing: 1 };
  let flight = null;
  let lastTime = -1;
  let previousSlot = -1;
  let animationId = 0;
  let finaleStart = 0;
  let feedbackUntil = 0;

  function setPhase(value) {
    phase = value;
    stage.dataset.cavePhase = value;
  }

  function showPersonalBest() {
    const name = cleanName(nameInput.value);
    stage.querySelector("#cave-start-record").textContent = name
      ? `Найкраще за ${seconds} с: ${getPersonalBest(name, seconds)}`
      : "";
    stage.querySelector("#cave-setup-board").href = `?page=leaderboard&seconds=${seconds}`;
  }

  function syncSelection() {
    const form = new FormData(setup);
    palette = PALETTES.find(({ id }) => id === form.get("color")) ?? PALETTES[0];
    seconds = Number(form.get("seconds"));
    showPersonalBest();
    paintPreview();
    paintScene(performance.now());
  }

  function paintPreview() {
    if (!previewContext) return;
    previewContext.clearRect(0, 0, preview.width, preview.height);
    paintDragon(previewContext, 96, 56, 98, palette, { flap: .35 });
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    const scale = Math.min(window.devicePixelRatio || 1, 1.65);
    for (const canvas of [background, actors]) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      canvas.getContext("2d")?.setTransform(scale, 0, 0, scale, 0, 0);
    }
    if (backdrop) paintCave(backdrop, width, height);
    paintScene(pausedAt ?? performance.now());
  }

  function drawSequence() {
    sequenceList.replaceChildren(...round.sequence.map((color, index) => {
      const { light, dark, mark, title } = EGGS[color];
      const item = document.createElement("li");
      item.dataset.color = color;
      item.style.setProperty("--target-fill", `linear-gradient(145deg, ${light}, ${dark})`);
      item.textContent = mark;
      item.setAttribute("aria-label", `${index === 0 ? "Наступне: " : ""}${title} яйце`);
      if (index === 0) item.setAttribute("aria-current", "step");
      return item;
    }));
  }

  function addEgg(kind) {
    const open = positions.map((_, slot) => slot).filter((slot) => !eggs.has(slot) && slot !== previousSlot);
    const slot = open[Math.floor(Math.random() * open.length)];
    const { x, y } = positions[slot];
    const active = [...eggs.values()];
    const required = requiredEggColor(active, kind, round.targetColor);
    const variant = randomEggColor(active.map(({ color }) => color), Math.random, required);
    const colors = eggColors(variant);
    const { mark, title } = EGGS[variant.base];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cave-egg";
    button.dataset.kind = kind;
    button.dataset.color = variant.base;
    button.setAttribute("aria-label", kind === "fake" ? "Кам’яне яйце" : `${title} яйце${kind === "crystal" ? " з кристалом" : ""}`);
    button.innerHTML = `<span class="cave-egg__shell" aria-hidden="true">${kind === "fake" ? "×" : mark}</span>${kind === "crystal" ? '<span class="cave-egg__crystal" aria-hidden="true">💎</span>' : ""}`;
    button.style.setProperty("--x", `${x * 100}%`);
    button.style.setProperty("--y", `${y * 100}%`);
    button.style.setProperty("--egg-light", colors.light);
    button.style.setProperty("--egg-dark", colors.dark);
    button.style.setProperty("--egg-main", EGGS[variant.base].dark);
    button.style.setProperty("--egg-accent", colors.accent);
    button.style.setProperty("--egg-spot", colors.spot);
    const egg = { button, slot, x, y, variant, kind, color: variant.base };
    button.addEventListener("click", () => flyTo(egg));
    eggs.set(slot, egg);
    eggLayer.append(button);
    return egg;
  }

  function flyTo(egg) {
    if (phase !== "playing" || pausedAt !== null || flight) return;
    const left = round.remaining(performance.now());
    if (left === 0) return;
    const distance = Math.hypot(dragon.x - egg.x, dragon.y - egg.y);
    flight = { egg, start: { ...dragon }, fromTime: left, duration: Math.min(570, 220 + distance * 370) };
    dragon.facing = egg.x >= dragon.x ? 1 : -1;
    egg.button.classList.add("cave-egg--target");
  }

  function moveDragon(now, left) {
    if (!flight) return;
    const fraction = Math.max(0, Math.min(1, (flight.fromTime - left) / flight.duration));
    const eased = 1 - (1 - fraction) ** 2;
    const { egg, start } = flight;
    dragon.x = start.x + (egg.x - start.x) * eased;
    dragon.y = start.y + (egg.y - start.y) * eased;
    if (fraction < 1) return;
    const outcome = round.collect(now, egg);
    if (!outcome) return;

    const counts = outcome === "real" || outcome === "crystal";
    if (counts) {
      collected.push(egg.variant);
      scoreText.textContent = round.score;
      drawSequence();
    }
    feedback.textContent = feedbackMessages[outcome];
    feedback.dataset.outcome = outcome;
    feedback.hidden = false;
    feedbackUntil = now + 1450;
    const restoreFocus = document.activeElement === egg.button && egg.button.matches(":focus-visible");
    egg.button.remove();
    eggs.delete(egg.slot);
    previousSlot = egg.slot;
    sound.play(counts ? "star" : "tap");
    flight = null;
    const next = addEgg(egg.kind);
    if (restoreFocus) next.button.focus({ preventScroll: true });
  }

  function startRound(event) {
    event.preventDefault();
    if (pausedAt !== null || phase !== "setup") return;
    player = cleanName(nameInput.value);
    if (!player) {
      nameInput.setCustomValidity("Введи ім’я або прізвисько.");
      nameInput.reportValidity();
      return;
    }
    nameInput.value = player;
    syncSelection();
    collected.length = 0;
    eggs.clear();
    eggLayer.replaceChildren();
    previousSlot = -1;
    dragon = { x: .18, y: .78, facing: 1 };
    flight = null;
    setup.hidden = true;
    result.hidden = true;
    finaleLine.hidden = true;
    feedback.hidden = true;
    hud.hidden = false;
    eggLayer.hidden = false;
    timeBar.max = seconds;
    lastTime = -1;
    scoreText.textContent = "0";
    timeBox.classList.remove("cave-pill--last");
    const now = performance.now();
    round = createRound(seconds, now, EGGS.length);
    drawSequence();
    const crystalSlot = Math.floor(Math.random() * (EGG_COUNT - 1));
    for (let i = 0; i < EGG_COUNT - 1; i += 1) addEgg(i === crystalSlot ? "crystal" : "real");
    addEgg("fake");
    sound.play("tap");
    setPhase("playing");
    tick(now);
    eggLayer.querySelector("button")?.focus({ preventScroll: true });
  }

  function finish(now) {
    const { attempt, rank, personalBest } = saveDragonAttempt({ name: player, seconds, score: round.score });
    saveGameResult(recordId(seconds), round.score, round.score > 0 ? "dragon-friend" : undefined);
    stage.querySelector("#cave-result-title").textContent = attempt.award ? "Новий особистий рекорд!" : "Драконяча місія завершена!";
    stage.querySelector("#cave-total").textContent = round.score;
    stage.querySelector("#cave-egg-total").textContent = collected.length;
    stage.querySelector("#cave-record-mode").textContent = seconds;
    stage.querySelector("#cave-record").textContent = personalBest;
    stage.querySelector("#cave-result-board").href = `?page=leaderboard&seconds=${seconds}`;
    const prize = stage.querySelector("#cave-result-award");
    prize.innerHTML = attempt.award ? `<span>${rank} місце</span> ${awardMarkup(attempt.award)}` : "";
    prize.hidden = !attempt.award;
    flight = null;
    eggLayer.replaceChildren();
    eggLayer.hidden = true;
    hud.hidden = true;
    finaleStart = now;
    setPhase("finale");
    if (round.score) sound.play("win");
  }

  function paintScene(now) {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width, height);
    if (phase === "setup") {
      paintEgg(ctx, width * .09, height * .80, size * .102, 3);
      paintEgg(ctx, width * .83, height * .76, size * .118, 2);
      paintEgg(ctx, width * .91, height * .79, size * .106, 0);
    } else if (phase === "playing") {
      const flap = flight && !reducedMotion ? Math.sin(now / 83) : .22;
      paintDragon(ctx, width * dragon.x, height * dragon.y, Math.min(size * .17, 128), palette, { facing: dragon.facing, flap });
    } else {
      const elapsed = phase === "finished" || reducedMotion ? finaleLength : now - finaleStart;
      paintFinale(elapsed, size);
    }
  }

  function paintFinale(elapsed, size) {
    const short = height < 540;
    const sceneCenter = height * (short ? .44 : .50);
    const baseY = phase === "finished" ? Math.min(sceneCenter, result.offsetTop - size * .20) : sceneCenter;
    const warm = elapsed < 1800 && collected.length > 0;
    const adultSize = Math.min(size * .26, 193);
    paintCampfire(ctx, width * .50, baseY + size * .09, size * .19, elapsed);
    paintDragon(ctx, width * .27, baseY, adultSize, palette, { breath: warm, flap: warm ? .48 : .12 });
    if (warm) {
      paintBreath(ctx, width * .27 + adultSize * .59, baseY - adultSize * .33, width * .79, baseY + size * .05, adultSize, elapsed);
    }

    const count = collected.length;
    const columns = Math.max(1, Math.ceil(Math.sqrt(count * 2.8)));
    const rows = Math.max(1, Math.ceil(count / columns));
    const span = Math.min(width * .32, columns * size * .113);
    const spacing = span / columns;
    const step = size * .15 / rows;
    const eggSize = Math.min(size * .104, spacing * .92, rows > 2 ? step * 1.44 : Infinity);
    collected.forEach((variant, index) => {
      const x = width * .78 - span / 2 + spacing * ((index % columns) + .5);
      const y = baseY + size * .048 + Math.floor(index / columns) * step;
      const hatchAt = 1960 + 780 * (count === 1 ? .35 : index / (count - 1));
      if (elapsed < hatchAt) {
        const wobble = reducedMotion ? 0 : Math.sin(elapsed / 82 + index) * (elapsed > 1200 ? 2 : 0);
        paintEgg(ctx, x + wobble, y, eggSize, variant, elapsed > 1400);
      } else {
        const jump = Math.sin(Math.PI * Math.min(1, (elapsed - hatchAt) / 650)) * size * .077;
        const towardFire = Math.max(0, Math.min(1, (elapsed - hatchAt - 400) / 1100));
        paintDragon(ctx, x - towardFire * width * .035, y - jump, eggSize * .90, PALETTES[(variant.accent + 1) % PALETTES.length], { facing: -1, young: true });
      }
    });
  }

  function updateFinale(now) {
    const elapsed = now - finaleStart;
    if (elapsed >= (collected.length && !reducedMotion ? finaleLength : 300)) {
      setPhase("finished");
      finaleLine.hidden = true;
      feedback.hidden = true;
      result.hidden = false;
      replay.focus({ preventScroll: true });
      return;
    }
    if (!collected.length || reducedMotion) return;
    const message = elapsed < 1800 ? "Теплий подих…" : elapsed < 3100 ? "Дракончики вилуплюються!" : "Усі гріються біля багаття!";
    finaleLine.hidden = false;
    if (finaleLine.textContent !== message) finaleLine.textContent = message;
  }

  function tick(now) {
    animationId = 0;
    if (pausedAt !== null) return;
    if (!feedback.hidden && now >= feedbackUntil) feedback.hidden = true;
    const paintFlight = flight !== null || lastTime === -1;
    if (phase === "playing") {
      let left = round.remaining(now);
      if (left > 0) {
        moveDragon(now, left);
        left = round.remaining(now);
      }
      const display = Math.ceil(left / 1000);
      if (display !== lastTime) {
        lastTime = display;
        timeText.textContent = display;
        timeBar.value = display;
        timeBox.classList.toggle("cave-pill--last", display <= 7);
      }
      if (left === 0) finish(now);
    }
    if (phase === "finale") updateFinale(now);
    if (phase !== "playing" || paintFlight) paintScene(now);
    if (phase === "playing" || phase === "finale") animationId = requestAnimationFrame(tick);
  }

  function pause() {
    if (pausedAt !== null) return;
    pausedAt = performance.now();
    if (phase === "playing") round.pause(pausedAt);
    cancelAnimationFrame(animationId);
  }

  function resume() {
    if (pausedAt === null) return;
    const now = performance.now();
    if (phase === "playing") round.resume(now);
    if (phase === "finale") finaleStart += now - pausedAt;
    pausedAt = null;
    if (phase === "playing" || phase === "finale") tick(now);
  }

  function resetToSetup() {
    setPhase("setup");
    sound.play("tap");
    result.hidden = true;
    setup.hidden = false;
    syncSelection();
    setup.querySelector("button").focus({ preventScroll: true });
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();
  syncSelection();
  loadDragonArt().then(() => {
    if (!stage.isConnected) return;
    paintPreview();
    paintScene(pausedAt ?? performance.now());
  });
  setup.addEventListener("change", syncSelection);
  nameInput.addEventListener("input", () => {
    nameInput.setCustomValidity("");
    showPersonalBest();
  });
  setup.addEventListener("submit", startRound);
  replay.addEventListener("click", resetToSetup);
  events.addEventListener("pause", pause);
  events.addEventListener("resume", resume);

  return () => {
    cancelAnimationFrame(animationId);
    resizeObserver.disconnect();
    events.removeEventListener("pause", pause);
    events.removeEventListener("resume", resume);
  };
}

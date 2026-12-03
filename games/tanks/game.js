import { saveGameResult } from "../../core/storage.js";
import { drawTankPreview, paintTrack, paintWorld, TANK_COLORS } from "./art.js";
import {
  advanceLevel, BOSSES, createWorld, DIFFICULTIES, LEVEL_COUNT, levelEnemyCount, PERKS,
  PICKUPS, PLAYER_HEALTH, resizeWorld, stepWorld, WEAPONS,
} from "./engine.js";

const directions = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

function colorOptions() {
  return TANK_COLORS.map((color, index) => `
    <label class="tank-color">
      <input type="radio" name="color" value="${color.id}" ${index === 0 ? "checked" : ""} />
      <span class="tank-color__label">
        <i style="--tank-swatch:linear-gradient(135deg, ${color.swatch})" aria-hidden="true"></i>${color.title}
      </span>
    </label>`).join("");
}

function difficultyOptions() {
  return Object.entries(DIFFICULTIES).map(([id, { title }]) => `
    <label class="tank-color">
      <input type="radio" name="difficulty" value="${id}" ${id === "easy" ? "checked" : ""} />
      <span class="tank-color__label">${title}</span>
    </label>`).join("");
}

export function mount(container, { sound, events, onExit }) {
  container.innerHTML = `
    <section class="tanks-game" data-tank-phase="setup" aria-label="Танчики">
      <header class="tank-hud" hidden>
        <p id="tank-hearts" class="tank-pill"></p>
        <div class="tank-progress">
          <strong id="tank-progress-label"></strong>
          <meter id="tank-progress-meter" aria-labelledby="tank-progress-label" min="0" value="0"></meter>
        </div>
        <p id="tank-weapon" class="tank-weapon" aria-live="polite"></p>
      </header>
      <div class="tank-arena" tabindex="0" role="group" aria-label="Ігрове поле. Затисни танчик і води ліворуч та праворуч" aria-describedby="tank-drag-hint">
        <canvas id="tank-track" aria-hidden="true"></canvas>
        <canvas id="tank-world" aria-hidden="true"></canvas>
        <p class="tank-boss-banner" role="status" hidden></p>
        <div class="tank-perks">
          <span id="tank-shield" hidden></span>
          <span id="tank-slow" hidden></span>
        </div>
      </div>
      <p class="tank-drag-hint" id="tank-drag-hint" hidden>↔️ Затисни танчик і води ліворуч та праворуч</p>
      <form class="tank-sheet tank-setup">
        <div class="tank-setup-heading">
          <div>
            <p class="tank-kicker">Іграшкова арена</p>
            <h1>Танчики</h1>
            <p>Три рівні, три різні боси!</p>
          </div>
          <canvas class="tank-preview" width="172" height="110" aria-hidden="true"></canvas>
        </div>
        <fieldset>
          <legend>Колір твого танчика</legend>
          <div class="tank-colors">${colorOptions()}</div>
        </fieldset>
        <fieldset>
          <legend>Складність</legend>
          <div class="tank-difficulties">${difficultyOptions()}</div>
          <p id="tank-enemy-preview" class="tank-enemy-preview" aria-live="polite"></p>
        </fieldset>
        <p class="tank-guide"><span aria-hidden="true">👆</span> Тримай танчик і води вбік. Він стріляє сам! Лови бонуси, що падають.</p>
        <button class="primary-button tank-play" type="submit">Грати</button>
      </form>
      <section class="tank-sheet tank-result" aria-labelledby="tank-result-title" hidden>
        <p class="tank-result-badge" aria-hidden="true"></p>
        <h2 id="tank-result-title"></h2>
        <p class="tank-result-copy"></p>
        <div class="tank-result-actions">
          <button type="button" class="primary-button" id="tank-next" hidden></button>
          <button type="button" class="primary-button" id="tank-replay">Ще раз</button>
          <button type="button" class="home-button" id="tank-exit">🏠 До клубу</button>
        </div>
      </section>
    </section>`;

  const stage = container.querySelector(".tanks-game");
  const arena = stage.querySelector(".tank-arena");
  const track = stage.querySelector("#tank-track");
  const actors = stage.querySelector("#tank-world");
  const trackContext = track.getContext("2d");
  const context = actors.getContext("2d");
  const setup = stage.querySelector(".tank-setup");
  const preview = stage.querySelector(".tank-preview");
  const hud = stage.querySelector(".tank-hud");
  const hearts = stage.querySelector("#tank-hearts");
  const progressLabel = stage.querySelector("#tank-progress-label");
  const progressMeter = stage.querySelector("#tank-progress-meter");
  const weaponLabel = stage.querySelector("#tank-weapon");
  const perkLabels = Object.keys(PERKS).map((kind) => [kind, stage.querySelector(`#tank-${kind}`)]);
  const enemyPreview = stage.querySelector("#tank-enemy-preview");
  const banner = stage.querySelector(".tank-boss-banner");
  const hint = stage.querySelector("#tank-drag-hint");
  const result = stage.querySelector(".tank-result");
  const replay = stage.querySelector("#tank-replay");
  const nextLevel = stage.querySelector("#tank-next");
  const inputListeners = new AbortController();
  const listen = { signal: inputListeners.signal };
  const keys = new Set();
  let world = createWorld(650, 420);
  let palette = TANK_COLORS[0];
  let dragPointer = null;
  let dragOffset = 0;
  let nextDragX = null;
  let paused = false;
  let previousFrame = 0;
  let frameId = 0;
  let bannerUntil = 0;
  let lastHud = "";

  function resize() {
    const { width, height } = arena.getBoundingClientRect();
    if (!width || !height || !context || !trackContext) return;
    const toWorld = (height < 270 ? 335 : 420) / Math.min(width, height);
    resizeWorld(world, width * toWorld, height * toWorld);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.8);
    for (const [canvas, ctx] of [[track, trackContext], [actors, context]]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio / toWorld, 0, 0, ratio / toWorld, 0, 0);
    }
    paintTrack(trackContext, world.width, world.height);
    if (stage.dataset.tankPhase !== "setup") paintWorld(context, world, palette);
  }

  function updateHud() {
    const segment = world.bossAppeared ? (world.enemies[0]?.hp ?? 0) : world.levelDefeated;
    const status = [world.level, world.player.hp, world.bossAppeared, segment, world.weapon,
      Math.ceil(world.shield), Math.ceil(world.slow)].join(":");
    if (status === lastHud) return;
    lastHud = status;
    hearts.textContent = "❤️".repeat(world.player.hp) + "♡".repeat(PLAYER_HEALTH - world.player.hp);
    hearts.setAttribute("aria-label", `Сердечка: ${world.player.hp} з ${PLAYER_HEALTH}`);
    const boss = BOSSES[world.level];
    const total = levelEnemyCount(world.difficulty, world.level);
    const target = world.bossAppeared ? boss.title : `Танчики ${segment}/${total}`;
    const progressText = `Рівень ${world.level + 1}/${LEVEL_COUNT} · ${target}`;
    if (progressLabel.textContent !== progressText) progressLabel.textContent = progressText;
    progressMeter.max = world.bossAppeared ? boss.hp : total;
    progressMeter.value = segment;
    progressMeter.setAttribute("aria-valuetext", `${segment} з ${progressMeter.max}`);
    progressMeter.classList.toggle("tank-meter--boss", world.bossAppeared);
    weaponLabel.dataset.weapon = world.weapon;
    const { icon, title } = WEAPONS[world.weapon];
    const weaponText = `${icon} ${title}`;
    if (weaponLabel.textContent !== weaponText) weaponLabel.textContent = weaponText;
    for (const [kind, label] of perkLabels) {
      const remaining = Math.ceil(world[kind]);
      label.hidden = remaining === 0;
      const text = `${PERKS[kind].icon} ${PERKS[kind].title} · ${remaining} с`;
      if (label.textContent !== text) label.textContent = text;
    }
  }

  function resetPointer() {
    dragPointer = nextDragX = null;
    keys.clear();
    arena.classList.remove("tank-arena--dragging");
  }

  function showResult() {
    const won = world.phase === "won";
    const cleared = world.phase === "level-clear";
    stage.dataset.tankPhase = world.phase;
    hint.hidden = true;
    banner.hidden = true;
    resetPointer();
    if (!cleared) saveGameResult("tanks", world.defeated + world.level + Number(won), won ? "tank-champion" : undefined);
    result.querySelector(".tank-result-badge").textContent = won ? "🏆" : cleared ? "⭐" : "🔧";
    result.querySelector("h2").textContent = won ? "Три боси переможені!" : cleared
      ? `Рівень ${world.level + 1} пройдено!` : "Танчик на перепочинку";
    result.querySelector(".tank-result-copy").textContent = won ? "Уся арена твоя. Наліпка чекає в клубі!" : cleared
      ? "Далі танчики рухаються й стріляють швидше. Твої сердечка відновляться."
      : "Натисни «Ще раз», щоб почати з першого рівня.";
    nextLevel.hidden = !cleared;
    replay.hidden = cleared;
    if (cleared) nextLevel.textContent = `Грати рівень ${world.level + 2}`;
    result.hidden = false;
    if (won || cleared) sound.play("win");
    (cleared ? nextLevel : replay).focus({ preventScroll: true });
  }

  function showBanner(text) {
    banner.textContent = text;
    banner.hidden = false;
    bannerUntil = world.elapsed + 1.8;
  }

  function frame(now) {
    frameId = 0;
    if (paused || world.phase !== "playing" || stage.dataset.tankPhase !== "playing") return;
    const direction = [...keys].reduce((sum, key) => sum + directions[key], 0);
    const signals = stepWorld(world, { targetX: nextDragX, direction }, previousFrame ? (now - previousFrame) / 1000 : 0);
    nextDragX = null;
    previousFrame = now;
    if (signals.rivalHit) sound.play("star");
    if (signals.picked) {
      const { icon, title, duration } = PICKUPS[signals.picked];
      showBanner(duration ? `${icon} ${title} · ${duration} с` : `${icon} Нова зброя: ${title}!`);
      sound.play("win");
    }
    if (signals.bossArrived) {
      const { title, hint: attackHint } = BOSSES[world.level];
      showBanner(`⭐ Бос «${title}». ${attackHint}`);
      bannerUntil = world.elapsed + 3;
    }
    if (!banner.hidden && world.elapsed >= bannerUntil) banner.hidden = true;
    updateHud();
    if (context) paintWorld(context, world, palette);
    if (world.phase === "playing") frameId = requestAnimationFrame(frame);
    else showResult();
  }

  function selectColor() {
    const { value } = setup.elements.color;
    palette = TANK_COLORS.find(({ id }) => id === value) ?? TANK_COLORS[0];
    drawTankPreview(preview, palette);
  }

  function updateEnemyPreview() {
    const total = levelEnemyCount(setup.elements.difficulty.value, 0);
    enemyPreview.textContent = `Суперників на першому рівні — ${total}`;
  }

  function startLevel() {
    resetPointer();
    previousFrame = 0;
    lastHud = "";
    stage.dataset.tankPhase = "playing";
    setup.hidden = true;
    result.hidden = true;
    hud.hidden = false;
    hint.hidden = false;
    banner.hidden = true;
    resize();
    updateHud();
    sound.play("tap");
    arena.focus({ preventScroll: true });
    frameId = requestAnimationFrame(frame);
  }

  function start(event) {
    event.preventDefault();
    if (paused || stage.dataset.tankPhase !== "setup") return;
    selectColor();
    world = createWorld(world.width, world.height, setup.elements.difficulty.value);
    startLevel();
  }

  function retry() {
    stage.dataset.tankPhase = "setup";
    result.hidden = true;
    hud.hidden = true;
    for (const [, label] of perkLabels) label.hidden = true;
    setup.hidden = false;
    if (context) context.clearRect(0, 0, world.width, world.height);
    setup.querySelector("button").focus({ preventScroll: true });
  }

  function pointInArena(event) {
    const rect = arena.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * world.width / rect.width,
      y: (event.clientY - rect.top) * world.height / rect.height,
      touchRadius: Math.max(38, 42 * world.width / rect.width),
    };
  }

  function steer(event) {
    if (dragPointer !== event.pointerId) return;
    nextDragX = pointInArena(event).x - dragOffset;
  }

  function release(event) {
    if (dragPointer !== event.pointerId) return;
    if (event.type === "pointerup") steer(event);
    else nextDragX = null;
    dragPointer = null;
    arena.classList.remove("tank-arena--dragging");
  }

  arena.addEventListener("pointerdown", (event) => {
    if (stage.dataset.tankPhase !== "playing" || paused || dragPointer !== null || event.button !== 0) return;
    const { x, y, touchRadius } = pointInArena(event);
    if (Math.abs(x - world.player.x) > touchRadius || Math.abs(y - world.player.y) > touchRadius) return;
    event.preventDefault();
    dragPointer = event.pointerId;
    dragOffset = x - world.player.x;
    arena.setPointerCapture(event.pointerId);
    arena.classList.add("tank-arena--dragging");
  }, listen);
  arena.addEventListener("pointermove", steer, listen);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) arena.addEventListener(type, release, listen);
  window.addEventListener("keydown", (event) => {
    if (stage.dataset.tankPhase !== "playing" || paused || event.metaKey || event.ctrlKey || event.altKey || !directions[event.code]) return;
    event.preventDefault();
    keys.add(event.code);
  }, listen);
  window.addEventListener("keyup", (event) => keys.delete(event.code), listen);
  window.addEventListener("blur", resetPointer, listen);
  events.addEventListener("pause", () => {
    paused = true;
    resetPointer();
    cancelAnimationFrame(frameId);
    frameId = 0;
  }, listen);
  events.addEventListener("resume", () => {
    paused = false;
    previousFrame = 0;
    if (stage.dataset.tankPhase === "playing" && !frameId) frameId = requestAnimationFrame(frame);
  }, listen);
  setup.addEventListener("change", (event) => {
    if (event.target.name === "difficulty") updateEnemyPreview();
    else selectColor();
  }, listen);
  setup.addEventListener("submit", start, listen);
  nextLevel.addEventListener("click", () => {
    if (!paused && advanceLevel(world)) startLevel();
  }, listen);
  replay.addEventListener("click", retry, listen);
  stage.querySelector("#tank-exit").addEventListener("click", onExit, listen);

  const observer = new ResizeObserver(resize);
  observer.observe(arena);
  resize();
  selectColor();
  updateEnemyPreview();
  return () => {
    inputListeners.abort();
    observer.disconnect();
    cancelAnimationFrame(frameId);
  };
}

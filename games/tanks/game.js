import { saveGameResult } from "../../core/storage.js";
import { drawTankPreview, paintTrack, paintWorld, TANK_COLORS } from "./art.js";
import { BOSS_HEALTH, createWorld, PLAYER_HEALTH, resizeWorld, SMALL_TOTAL, stepWorld } from "./engine.js";

const keysByDirection = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
};

function colorOptions() {
  return TANK_COLORS.map((color, index) => `
    <label class="tank-color">
      <input type="radio" name="color" value="${color.id}" ${index === 0 ? "checked" : ""} />
      <span class="tank-color__label">
        <i style="--tank-swatch:linear-gradient(135deg, ${color.swatch})" aria-hidden="true"></i>${color.title}
      </span>
    </label>`).join("");
}

export function mount(container, { sound, events, onExit }) {
  container.innerHTML = `
    <section class="tanks-game" data-tank-phase="setup" aria-label="Танчики">
      <header class="tank-hud" hidden>
        <p id="tank-hearts" class="tank-pill"></p>
        <div class="tank-progress">
          <strong id="tank-progress-label"></strong>
          <meter id="tank-progress-meter" aria-labelledby="tank-progress-label" min="0" max="${SMALL_TOTAL}" value="0"></meter>
        </div>
      </header>
      <div class="tank-arena" tabindex="0" role="group" aria-label="Ігрове поле">
        <canvas id="tank-track" aria-hidden="true"></canvas>
        <canvas id="tank-world" aria-hidden="true"></canvas>
        <p class="tank-boss-banner" role="status" hidden>⭐ Виїхав великий танчик!</p>
      </div>
      <div class="tank-controls" hidden>
        <div class="tank-control">
          <div class="tank-joystick" role="group" aria-label="Джойстик для руху й повороту">
            <span class="tank-joystick__knob" aria-hidden="true">✦</span>
          </div>
          <span>Рухай</span>
        </div>
        <p class="tank-keyboard">Стрілки або WASD · пробіл</p>
        <div class="tank-control">
          <button type="button" class="tank-fire" aria-label="Стріляти"><span aria-hidden="true">✹</span></button>
          <span>Стріляй</span>
        </div>
      </div>
      <form class="tank-sheet tank-setup">
        <div class="tank-setup-heading">
          <div>
            <p class="tank-kicker">Іграшкова арена</p>
            <h1>Танчики</h1>
            <p>Чотири маленькі танчики, а потім великий бос!</p>
          </div>
          <canvas class="tank-preview" width="172" height="110" aria-hidden="true"></canvas>
        </div>
        <fieldset>
          <legend>Колір твого танчика</legend>
          <div class="tank-colors">${colorOptions()}</div>
        </fieldset>
        <p class="tank-guide"><span aria-hidden="true">🕹️</span> Кружечок повертає танчик. Велика кнопка стріляє.</p>
        <button class="primary-button tank-play" type="submit">Грати</button>
      </form>
      <section class="tank-sheet tank-result" aria-labelledby="tank-result-title" hidden>
        <p class="tank-result-badge" aria-hidden="true"></p>
        <h2 id="tank-result-title"></h2>
        <p class="tank-result-copy"></p>
        <div class="tank-result-actions">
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
  const bossBanner = stage.querySelector(".tank-boss-banner");
  const controls = stage.querySelector(".tank-controls");
  const stick = stage.querySelector(".tank-joystick");
  const knob = stage.querySelector(".tank-joystick__knob");
  const fireButton = stage.querySelector(".tank-fire");
  const result = stage.querySelector(".tank-result");
  const replay = stage.querySelector("#tank-replay");
  const inputListeners = new AbortController();
  const listen = { signal: inputListeners.signal };
  const keys = new Set();
  let world = createWorld(650, 420);
  let palette = TANK_COLORS[0];
  let steerPointer = null;
  let firePointer = null;
  let stickX = 0;
  let stickY = 0;
  let fireQueued = false;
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
    const boss = world.enemies.find(({ boss: big }) => big);
    const segment = world.bossAppeared ? (boss?.hp ?? 0) : world.defeated;
    const status = `${world.player.hp}:${world.bossAppeared}:${segment}`;
    if (status === lastHud) return;
    lastHud = status;
    hearts.textContent = "❤️".repeat(world.player.hp) + "♡".repeat(PLAYER_HEALTH - world.player.hp);
    hearts.setAttribute("aria-label", `Сердечка: ${world.player.hp} з ${PLAYER_HEALTH}`);
    progressLabel.textContent = world.bossAppeared ? "Великий танчик" : `Танчики ${world.defeated} / ${SMALL_TOTAL}`;
    progressMeter.max = world.bossAppeared ? BOSS_HEALTH : SMALL_TOTAL;
    progressMeter.value = segment;
    progressMeter.setAttribute("aria-valuetext", `${segment} з ${progressMeter.max}`);
    progressMeter.classList.toggle("tank-meter--boss", world.bossAppeared);
  }

  function resetPointers() {
    steerPointer = firePointer = null;
    stickX = stickY = 0;
    fireQueued = false;
    keys.clear();
    knob.style.removeProperty("--stick-x");
    knob.style.removeProperty("--stick-y");
    fireButton.classList.remove("tank-fire--held");
  }

  function showResult() {
    const won = world.phase === "won";
    stage.dataset.tankPhase = world.phase;
    controls.hidden = true;
    bossBanner.hidden = true;
    resetPointers();
    saveGameResult("tanks", world.defeated + (won ? 1 : 0), won ? "tank-champion" : undefined);
    result.querySelector(".tank-result-badge").textContent = won ? "🏆" : "🔧";
    result.querySelector("h2").textContent = won ? "Ти здолав боса!" : "Танчик на перепочинку";
    result.querySelector(".tank-result-copy").textContent = won
      ? "Уся арена твоя. Наліпка чекає в клубі!"
      : "У наступному раунді в танчика знову буде три сердечка.";
    result.hidden = false;
    if (won) sound.play("win");
    replay.focus({ preventScroll: true });
  }

  function readInput() {
    let x = stickX;
    let y = stickY;
    for (const key of keys) {
      const direction = keysByDirection[key];
      if (!direction) continue;
      x += direction[0];
      y += direction[1];
    }
    return { x, y, fire: fireQueued || firePointer !== null || keys.has("Space") };
  }

  function frame(now) {
    frameId = 0;
    if (paused || world.phase !== "playing" || stage.dataset.tankPhase !== "playing") return;
    const signals = stepWorld(world, readInput(), previousFrame ? (now - previousFrame) / 1000 : 0);
    previousFrame = now;
    if (signals.fired) {
      fireQueued = false;
      sound.play("tap");
    }
    if (signals.rivalHit) sound.play("star");
    if (signals.bossArrived) {
      bossBanner.hidden = false;
      bannerUntil = world.elapsed + 2.2;
    }
    if (!bossBanner.hidden && world.elapsed >= bannerUntil) bossBanner.hidden = true;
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

  function start(event) {
    event.preventDefault();
    if (paused || stage.dataset.tankPhase !== "setup") return;
    selectColor();
    resetPointers();
    world = createWorld(world.width, world.height);
    previousFrame = 0;
    lastHud = "";
    stage.dataset.tankPhase = "playing";
    setup.hidden = true;
    result.hidden = true;
    hud.hidden = false;
    controls.hidden = false;
    bossBanner.hidden = true;
    resize();
    updateHud();
    sound.play("tap");
    arena.focus({ preventScroll: true });
    frameId = requestAnimationFrame(frame);
  }

  function retry() {
    stage.dataset.tankPhase = "setup";
    result.hidden = true;
    hud.hidden = true;
    setup.hidden = false;
    if (context) context.clearRect(0, 0, world.width, world.height);
    setup.querySelector("button").focus({ preventScroll: true });
  }

  function moveStick(event) {
    if (steerPointer !== event.pointerId) return;
    const area = stick.getBoundingClientRect();
    const radius = area.width * .34;
    const x = event.clientX - area.left - area.width / 2;
    const y = event.clientY - area.top - area.height / 2;
    const divisor = Math.max(radius, Math.hypot(x, y));
    stickX = x / divisor;
    stickY = y / divisor;
    knob.style.setProperty("--stick-x", `${stickX * radius}px`);
    knob.style.setProperty("--stick-y", `${stickY * radius}px`);
  }

  function stopStick(event) {
    if (steerPointer !== event.pointerId) return;
    steerPointer = null;
    stickX = stickY = 0;
    knob.style.removeProperty("--stick-x");
    knob.style.removeProperty("--stick-y");
  }

  function stopFire(event) {
    if (firePointer !== event.pointerId) return;
    firePointer = null;
    fireButton.classList.remove("tank-fire--held");
  }

  stick.addEventListener("pointerdown", (event) => {
    if (paused || steerPointer !== null || event.button !== 0) return;
    event.preventDefault();
    steerPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  }, listen);
  stick.addEventListener("pointermove", moveStick, listen);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    stick.addEventListener(type, stopStick, listen);
    fireButton.addEventListener(type, stopFire, listen);
  }
  fireButton.addEventListener("pointerdown", (event) => {
    if (paused || firePointer !== null || event.button !== 0) return;
    firePointer = event.pointerId;
    fireQueued = true;
    fireButton.setPointerCapture(event.pointerId);
    fireButton.classList.add("tank-fire--held");
  }, listen);
  fireButton.addEventListener("click", (event) => {
    if (!paused && event.detail === 0) fireQueued = true;
  }, listen);
  window.addEventListener("keydown", (event) => {
    if (stage.dataset.tankPhase !== "playing" || paused || event.metaKey || event.ctrlKey || event.altKey) return;
    if (!keysByDirection[event.code] && event.code !== "Space") return;
    if (event.code === "Space" && event.target instanceof HTMLButtonElement && event.target !== fireButton) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space") fireQueued = true;
  }, listen);
  window.addEventListener("keyup", (event) => keys.delete(event.code), listen);
  window.addEventListener("blur", resetPointers, listen);
  events.addEventListener("pause", () => {
    paused = true;
    resetPointers();
    cancelAnimationFrame(frameId);
    frameId = 0;
  }, listen);
  events.addEventListener("resume", () => {
    paused = false;
    previousFrame = 0;
    if (stage.dataset.tankPhase === "playing" && !frameId) frameId = requestAnimationFrame(frame);
  }, listen);
  setup.addEventListener("change", selectColor, listen);
  setup.addEventListener("submit", start, listen);
  replay.addEventListener("click", retry, listen);
  stage.querySelector("#tank-exit").addEventListener("click", onExit, listen);

  const observer = new ResizeObserver(resize);
  observer.observe(arena);
  resize();
  selectColor();
  return () => {
    inputListeners.abort();
    observer.disconnect();
    cancelAnimationFrame(frameId);
  };
}

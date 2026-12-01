import { getProgress, saveGameResult } from "../../core/storage.js";

const GOAL = 8;
const instructions = "Торкайся зірок. Збери вісім, щоб засвітити нічне місто!";

export function mount(container, { sound, onExit, onRestart, events }) {
  let score = 0;
  let playing = false;
  let paused = false;
  let transitionTimer;

  container.innerHTML = `
    <section class="star-game" aria-label="Зоряний патруль">
      <div class="star-game__sky" id="star-sky">
        <div class="star-game__cloud star-game__cloud--one" aria-hidden="true">☁️</div>
        <div class="star-game__cloud star-game__cloud--two" aria-hidden="true">☁️</div>
        <div class="star-game__planet" aria-hidden="true">🪐</div>
        <div class="star-score" aria-live="polite"><span class="visually-hidden">Зірок зібрано</span><span aria-hidden="true">⭐</span> <strong id="star-score">0</strong><span> / ${GOAL}</span></div>
        <div class="star-meter" aria-hidden="true">${'<i></i>'.repeat(GOAL)}</div>
        <p class="star-milestone" id="star-milestone" role="status"></p>
        <div class="star-guide" id="star-guide">
          <p class="star-guide__hero" aria-hidden="true">🌟</p>
          <h1>Зоряний патруль</h1>
          <p>Торкайся зірок. Збери ${GOAL}, щоб засвітити нічне місто!</p>
          <div class="star-guide__buttons">
            <button class="primary-button" id="start-stars" type="button">⭐ Почати</button>
            <button class="voice-button" id="hear-stars" type="button" aria-label="Послухати підказку">🔊</button>
          </div>
        </div>
      </div>
    </section>`;

  const sky = container.querySelector("#star-sky");
  const guide = container.querySelector("#star-guide");
  const scoreElement = container.querySelector("#star-score");
  const meter = container.querySelector(".star-meter");
  const milestone = container.querySelector("#star-milestone");

  function start() {
    if (playing || paused) return;
    playing = true;
    sound.play("tap");
    guide.remove();
    spawnStar();
  }

  function spawnStar() {
    sky.querySelector(".tap-star")?.remove();
    const star = document.createElement("button");
    const size = 84 + Math.round(Math.random() * 22);
    const edge = 9;
    const x = edge + Math.random() * (82 - edge);
    const y = 22 + Math.random() * 62;
    star.type = "button";
    star.className = "tap-star";
    star.setAttribute("aria-label", "Лови зірку");
    star.style.setProperty("--star-size", `${size}px`);
    star.style.setProperty("--star-x", `${x}%`);
    star.style.setProperty("--star-y", `${y}%`);
    star.innerHTML = `<span aria-hidden="true">${score % 2 ? "🌟" : "⭐"}</span>`;
    star.addEventListener("click", catchStar);
    sky.append(star);
    star.focus({ preventScroll: true });
  }

  function catchStar(event) {
    if (!playing || paused) return;
    const star = event.currentTarget;
    score += 1;
    scoreElement.textContent = score;
    meter.children[score - 1].classList.add("is-lit");
    if (score === 1) milestone.textContent = "Є перша зірка!";
    if (score === 4) milestone.textContent = "Половина неба вже світиться!";
    if (score === 7) milestone.textContent = "Ще одна зірка!";
    sound.play("star");
    star.disabled = true;
    star.classList.add("tap-star--caught");
    burst(star.offsetLeft, star.offsetTop);
    transitionTimer = window.setTimeout(advance, score === GOAL ? 420 : 260);
  }

  function advance() {
    if (!playing || paused) return;
    if (score === GOAL) celebrate();
    else spawnStar();
  }

  function burst(x, y) {
    for (let index = 0; index < 8; index += 1) {
      const sparkle = document.createElement("i");
      sparkle.className = "sparkle";
      sparkle.style.left = `${x}px`;
      sparkle.style.top = `${y}px`;
      sparkle.style.setProperty("--angle", `${index * 45}deg`);
      sky.append(sparkle);
      window.setTimeout(() => sparkle.remove(), 700);
    }
  }

  function celebrate() {
    playing = false;
    milestone.textContent = "";
    sky.querySelector(".tap-star")?.remove();
    const newBadge = !getProgress().achievements.includes("star-friend");
    saveGameResult("star-garden", score, "star-friend");
    sound.play("win");

    for (let index = 0; index < 24; index += 1) {
      const confetti = document.createElement("i");
      confetti.className = "confetti";
      confetti.style.left = `${5 + Math.random() * 90}%`;
      confetti.style.setProperty("--delay", `${Math.random() * 0.8}s`);
      confetti.style.setProperty("--hue", `${Math.floor(Math.random() * 360)}`);
      sky.append(confetti);
    }

    sky.insertAdjacentHTML("beforeend", `
      <dialog class="star-celebration" aria-labelledby="star-win-title">
        <div class="star-celebration__badge" aria-hidden="true">🌟</div>
        <p class="star-guide__kicker">${newBadge ? "Нова наліпка · Друг зірок" : "Місію виконано"}</p>
        <h2 id="star-win-title">Місто сяє!</h2>
        <p>Ти зібрав усі зірки. Оце командна робота!</p>
        <div class="star-celebration__actions">
          <button class="primary-button" id="play-again" type="button">↻ Ще раз</button>
          <button class="home-button" id="win-home" type="button">🏠 До клубу</button>
        </div>
      </dialog>`);
    const celebration = container.querySelector(".star-celebration");
    celebration.addEventListener("cancel", (event) => event.preventDefault());
    container.querySelector("#play-again").addEventListener("click", onRestart);
    container.querySelector("#win-home").addEventListener("click", onExit);
    celebration.showModal();
  }

  function onPause() {
    paused = true;
    window.clearTimeout(transitionTimer);
  }

  function onResume() {
    paused = false;
    if (!playing) return;
    const star = sky.querySelector(".tap-star");
    if (!star || star.disabled) advance();
    else star.focus({ preventScroll: true });
  }

  container.querySelector("#start-stars").addEventListener("click", start);
  container.querySelector("#hear-stars").addEventListener("click", () => sound.speak(instructions, "uk-UA"));

  events.addEventListener("pause", onPause);
  events.addEventListener("resume", onResume);

  return () => {
    playing = false;
    window.clearTimeout(transitionTimer);
    events.removeEventListener("pause", onPause);
    events.removeEventListener("resume", onResume);
    window.speechSynthesis?.cancel();
  };
}

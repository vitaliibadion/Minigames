import { saveGameResult } from "../../core/storage.js";

const GOAL = 8;

export function mount(container, { sound, onExit, onRestart, events }) {
  let score = 0;
  let playing = false;
  let paused = false;
  let starTimer;

  container.innerHTML = `
    <section class="star-game" aria-labelledby="star-title">
      <div class="star-game__sky" id="star-sky">
        <div class="star-game__cloud star-game__cloud--one" aria-hidden="true">☁️</div>
        <div class="star-game__cloud star-game__cloud--two" aria-hidden="true">☁️</div>
        <div class="star-game__planet" aria-hidden="true">🪐</div>
        <div class="star-score" aria-live="polite"><span aria-hidden="true">⭐</span> <strong id="star-score">0</strong><span> / ${GOAL}</span></div>
        <div class="star-guide" id="star-guide">
          <p class="star-guide__hero" aria-hidden="true">🚀</p>
          <p class="star-guide__kicker">A tiny adventure</p>
          <h1 id="star-title">Wake up the stars!</h1>
          <p>Tap ${GOAL} twinkling stars to make the sky sparkle.</p>
          <div class="star-guide__buttons">
            <button class="primary-button" id="start-stars" type="button">⭐ Let's play!</button>
            <button class="voice-button" id="hear-stars" type="button" aria-label="Hear the instructions">🔊</button>
          </div>
        </div>
      </div>
    </section>`;

  const sky = container.querySelector("#star-sky");
  const guide = container.querySelector("#star-guide");
  const scoreElement = container.querySelector("#star-score");

  function start() {
    if (playing) return;
    playing = true;
    sound.play("tap");
    guide.classList.add("star-guide--hidden");
    window.setTimeout(() => guide.remove(), 350);
    spawnStar();
  }

  function spawnStar() {
    window.clearTimeout(starTimer);
    if (!playing || paused) return;

    sky.querySelector(".tap-star")?.remove();
    const star = document.createElement("button");
    const size = 84 + Math.round(Math.random() * 22);
    const edge = 9;
    const x = edge + Math.random() * (82 - edge);
    const y = 22 + Math.random() * 62;
    star.type = "button";
    star.className = "tap-star";
    star.setAttribute("aria-label", "Catch this star");
    star.style.setProperty("--star-size", `${size}px`);
    star.style.left = `${x}%`;
    star.style.top = `${y}%`;
    star.innerHTML = `<span aria-hidden="true">${score % 2 ? "🌟" : "⭐"}</span>`;
    star.addEventListener("pointerdown", catchStar, { once: true });
    sky.append(star);
    starTimer = window.setTimeout(() => {
      star.classList.add("tap-star--drift");
      window.setTimeout(spawnStar, 380);
    }, 3500);
  }

  function catchStar(event) {
    if (!playing || paused) return;
    const star = event.currentTarget;
    score += 1;
    scoreElement.textContent = score;
    sound.play("star");
    star.disabled = true;
    star.classList.add("tap-star--caught");
    burst(star.offsetLeft + star.offsetWidth / 2, star.offsetTop + star.offsetHeight / 2);

    if (score >= GOAL) {
      window.clearTimeout(starTimer);
      window.setTimeout(celebrate, 440);
    } else {
      window.setTimeout(spawnStar, 300);
    }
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
    sky.querySelector(".tap-star")?.remove();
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
      <div class="star-celebration" role="dialog" aria-modal="true" aria-labelledby="star-win-title">
        <div class="star-celebration__badge" aria-hidden="true">🏆</div>
        <p class="star-guide__kicker">New badge!</p>
        <h2 id="star-win-title">You are a Star Friend!</h2>
        <p>The whole night is sparkling because of you.</p>
        <div class="star-celebration__actions">
          <button class="primary-button" id="play-again" type="button">↻ Play again</button>
          <button class="home-button" id="win-home" type="button">🏠 Home</button>
        </div>
      </div>`);
    container.querySelector("#play-again").addEventListener("click", onRestart);
    container.querySelector("#win-home").addEventListener("click", onExit);
    container.querySelector("#play-again").focus();
  }

  function onPause() {
    paused = true;
    window.clearTimeout(starTimer);
  }

  function onResume() {
    paused = false;
    if (playing) spawnStar();
  }

  container.querySelector("#start-stars").addEventListener("click", start);
  container.querySelector("#hear-stars").addEventListener("click", () => sound.speak("Tap eight twinkling stars to make the sky sparkle!"));

  events.addEventListener("pause", onPause);
  events.addEventListener("resume", onResume);

  return () => {
    playing = false;
    window.clearTimeout(starTimer);
    events.removeEventListener("pause", onPause);
    events.removeEventListener("resume", onResume);
    window.speechSynthesis?.cancel();
  };
}

import { cover, fullTrack, phraseAt, phrases, recordingLicense, recordingSource, scoreSource } from "./song.js";

const instructions = {
  listen: ["🔊", "Послухай", "Послухай, як співає хор."],
  repeat: ["💬", "Я повторив", "Твоя черга! Повтори цей рядок уголос."],
  together: ["🎵", "Заспівай разом", "Тепер співай цей рядок разом із хором."],
  done: ["⭐", "Далі", "Вийшло! Спробуй наступний рядок."],
};

function picture(index) {
  return `<span class="carol-picture" data-picture="${index}" aria-hidden="true"></span>`;
}

export function mount(container) {
  const lifecycle = new AbortController();
  const listen = { signal: lifecycle.signal };
  const learned = new Set();
  let line = 0;
  let displayedLine = -1;
  let phase = "listen";
  let slow = true;
  let playback;
  let error = "";

  container.innerHTML = `
    <section class="carol-game" aria-labelledby="carol-title">
      <div class="carol-inner">
        <header class="carol-header">
          <div><p class="carol-series">Колядки разом</p><h1 id="carol-title">Щедрик</h1></div>
          <button class="carol-button carol-button--quiet" type="button" data-action="full">🎶 Заспівати всю пісню</button>
        </header>
        <div class="carol-board">
          <div class="carol-art">
            <img src="${cover}" alt="" width="1200" height="800" />
            <div class="carol-sticker">${picture(0)}</div>
          </div>
          <div class="carol-practice">
            <div class="carol-tools">
              <p data-position></p>
              <button class="carol-button carol-button--quiet" data-action="tempo" type="button" aria-pressed="true" aria-label="Повільний темп">🐢 Повільно</button>
            </div>
            <ol class="carol-steps" aria-label="Кроки вправи">
              <li data-step="listen"><span aria-hidden="true">🔊</span> Слухай</li>
              <li data-step="repeat"><span aria-hidden="true">💬</span> Повтори</li>
              <li data-step="together"><span aria-hidden="true">🎵</span> Співай разом</li>
            </ol>
            <p class="carol-words" data-words></p>
            <progress class="carol-audio-progress" max="1" value="0" aria-label="Прогрес відтворення" data-audio-progress></progress>
            <p class="carol-status" data-status role="status"></p>
            <button class="carol-button carol-primary" data-action="main" type="button"></button>
            <div class="carol-navigation">
              <button class="carol-button" data-action="previous" type="button">Назад</button>
              <button class="carol-button" data-action="replay" type="button">🔁 Ще раз</button>
              <button class="carol-button" data-action="next" type="button">Далі</button>
            </div>
          </div>
        </div>
        <section class="carol-lines" aria-labelledby="carol-lines-title">
          <h2 id="carol-lines-title">Торкнися картинки, щоб почути рядок</h2>
          <div class="carol-pictures">
            ${phrases.map(({ words }, index) => `<button class="carol-tile" type="button" data-line="${index}" aria-label="Рядок ${index + 1}. ${words}">
              ${picture(index)}<span class="carol-tile__star" aria-hidden="true" hidden>⭐</span>
            </button>`).join("")}
          </div>
        </section>
        <details class="carol-credits carol-lyrics">
          <summary>Усі слова</summary>
          <ol>${phrases.map(({ words }) => `<li>${words}</li>`).join("")}</ol>
        </details>
        <details class="carol-credits">
          <summary>Про пісню та запис</summary>
          <p>Українська народна щедрівка в обробці Миколи Леонтовича. Співає вінницький хор «Соломія», 2016 рік. Автор запису — Oktoih.</p>
          <p>Аудіо виділено з відео, вирівняно за гучністю й поділено на навчальні фрагменти. Аудіозаписи поширюються за CC BY-SA 4.0.</p>
          <a href="${recordingSource}" target="_blank" rel="noopener noreferrer">Оригінальний запис</a>
          <a href="${recordingLicense}" target="_blank" rel="noopener noreferrer">Ліцензія аудіо</a>
          <a href="${scoreSource}" target="_blank" rel="noopener noreferrer">Ноти й слова</a>
        </details>
      </div>
    </section>`;

  const game = container.querySelector(".carol-game");
  const query = (selector) => game.querySelector(selector);
  const control = (action) => query(`[data-action="${action}"]`);
  const steps = [...game.querySelectorAll("[data-step]")];
  const tiles = [...game.querySelectorAll("[data-line]")];
  const words = query("[data-words]");
  const progress = query("[data-audio-progress]");
  const art = query(".carol-sticker .carol-picture");
  const lyrics = [...game.querySelectorAll(".carol-lyrics li")];

  function showLine(index) {
    if (displayedLine === index) return;
    lyrics[displayedLine]?.removeAttribute("aria-current");
    tiles[displayedLine]?.removeAttribute("aria-current");
    displayedLine = index;
    const { words: lyric } = phrases[index];
    words.textContent = lyric;
    art.dataset.picture = index;
    tiles[index].setAttribute("aria-current", "true");
    lyrics[index].setAttribute("aria-current", "true");
  }

  function render() {
    const full = playback?.kind === "full";
    showLine(full ? phraseAt(playback.audio.currentTime) : line);
    game.classList.toggle("carol-game--playing", Boolean(playback));
    const last = line === phrases.length - 1;
    const [icon, label, tip] = instructions[phase];
    query("[data-position]").textContent = full ? "Ціла пісня" : `Рядок ${line + 1} із ${phrases.length}`;
    query("[data-status]").textContent = error || (full ? "Підспівуй хору. Картинка підкаже наступний рядок."
      : phase === "done" && last ? "Час заспівати цілу пісню!" : tip);
    control("main").textContent = playback ? "⏸ Зупинити" : phase === "done" && last ? "🎵 Заспівати всю" : `${icon} ${label}`;
    control("full").textContent = full ? "⏸ Зупинити пісню" : "🎶 Заспівати всю пісню";
    control("previous").disabled = line === 0;
    control("next").disabled = last;
    control("replay").disabled = playback?.kind === "listen";
    control("tempo").textContent = slow ? "🐢 Повільно" : "♪ Звичайно";
    control("tempo").setAttribute("aria-pressed", String(slow));
    words.classList.toggle("carol-words--active", Boolean(playback));
    for (const step of steps) {
      const current = !full && step.dataset.step === (phase === "done" ? "together" : phase);
      if (current) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
    for (const [index, tile] of tiles.entries()) tile.lastElementChild.hidden = !learned.has(index);
    if (!playback) progress.value = 0;
  }

  function stop() {
    if (!playback) return;
    const { audio, controller } = playback;
    playback = null;
    controller.abort();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  function setRate(audio) {
    audio.preservesPitch = true;
    if ("webkitPreservesPitch" in audio) audio.webkitPreservesPitch = true;
    audio.playbackRate = slow ? .76 : 1;
  }

  function play(kind) {
    stop();
    error = "";
    if (kind === "listen" || kind === "together") phase = kind;
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.src = kind === "full" ? fullTrack : phrases[line].clip;
    const controller = new AbortController();
    const audioEvents = { signal: controller.signal };
    const active = { audio, kind, controller };
    playback = active;
    progress.value = 0;
    setRate(audio);
    audio.addEventListener("timeupdate", () => {
      if (playback !== active) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) progress.value = audio.currentTime / audio.duration;
      if (kind === "full") showLine(phraseAt(audio.currentTime));
    }, audioEvents);
    audio.addEventListener("ended", () => {
      if (playback !== active) return;
      stop();
      if (kind === "listen") phase = "repeat";
      if (kind === "together") {
        learned.add(line);
        phase = "done";
      }
      render();
    }, { ...audioEvents, once: true });

    function onAudioError() {
      if (playback !== active) return;
      stop();
      error = "Не вдалося відкрити запис. Спробуй ще раз.";
      render();
    }
    audio.addEventListener("error", onAudioError, { ...audioEvents, once: true });
    audio.play().catch(onAudioError);
    render();
  }

  function select(index, playNow = false) {
    if (index < 0 || index >= phrases.length) return;
    stop();
    error = "";
    line = index;
    phase = "listen";
    if (playNow) play("listen");
    else render();
  }

  const actions = {
    main() {
      if (playback) {
        stop();
        render();
      } else if (phase === "repeat") {
        phase = "together";
        render();
      } else if (phase === "done") {
        if (line + 1 < phrases.length) select(line + 1, true);
        else play("full");
      } else {
        play(phase);
      }
    },
    full() {
      if (playback?.kind === "full") {
        stop();
        render();
      } else play("full");
    },
    tempo() {
      slow = !slow;
      if (playback) setRate(playback.audio);
      render();
    },
    previous: () => select(line - 1),
    next: () => select(line + 1),
    replay: () => play("listen"),
  };

  game.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.hasAttribute("data-line")) {
      select(Number(button.dataset.line), true);
      query(".carol-board").scrollIntoView({ block: "nearest" });
      if (event.detail === 0) control("main").focus({ preventScroll: true });
    } else actions[button.dataset.action]?.();
  }, listen);
  render();
  return () => {
    lifecycle.abort();
    stop();
  };
}

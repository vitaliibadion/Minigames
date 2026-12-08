import { novaRadist } from "./nova-radist.js";
import { shchedryk } from "./song.js";

const songs = [shchedryk, novaRadist];

const instructions = {
  listen: ["🔊", "Послухай", "Послухай, як звучить цей рядок."],
  repeat: ["💬", "Я повторив", "Твоя черга! Повтори цей рядок уголос."],
  together: ["🎵", "Заспівай разом", "Тепер підспівуй цей рядок."],
  done: ["⭐", "Далі", "Вийшло! Спробуй наступний рядок."],
};

export function mount(container) {
  const lifecycle = new AbortController();
  container.innerHTML = `
    <section class="carol-game" aria-label="Колядки разом">
      <div class="carol-inner">
        <nav class="carol-song-picker" aria-label="Обрати колядку">
          ${songs.map(({ id, title, cover }) => `<button class="carol-button carol-song" type="button" data-song="${id}" aria-pressed="false">
            <img src="${cover}" alt="" width="58" height="43" /><span>${title}</span>
          </button>`).join("")}
        </nav>
        <div data-lesson-panel></div>
      </div>
    </section>`;
  const picker = container.querySelector(".carol-song-picker");
  const buttons = [...picker.querySelectorAll("[data-song]")];
  const panel = container.querySelector("[data-lesson-panel]");
  let selected;
  let cleanup;

  function choose(song) {
    if (song === selected) return;
    cleanup?.();
    selected = song;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.song === song.id));
    cleanup = mountLesson(panel, song);
  }

  picker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-song]");
    if (button) choose(songs.find(({ id }) => id === button.dataset.song));
  }, { signal: lifecycle.signal });
  const requested = new URLSearchParams(location.search).get("song");
  choose(songs.find(({ id }) => id === requested) ?? songs[0]);
  return () => {
    lifecycle.abort();
    cleanup();
  };
}

function mountLesson(container, { title, cover, pictures, phrases, phraseAt, fullTrack, endOfSong, credits, sources }) {
  const lifecycle = new AbortController();
  const listen = { signal: lifecycle.signal };
  const learned = new Set();
  let line = 0;
  let displayedLine = -1;
  let phase = "listen";
  let slow = true;
  let playback;
  let error = "";
  let localTrack;

  function pictureStyle(index) {
    const { url, size, x, y } = pictures[index];
    return `--carol-sheet:url('${url}');--carol-size:${size};--carol-x:${x}%;--carol-y:${y}%`;
  }

  function picture(index) {
    return `<span class="carol-picture" data-picture="${index}" style="${pictureStyle(index)}" aria-hidden="true"></span>`;
  }

  container.innerHTML = `
    <section class="carol-lesson" aria-labelledby="carol-title">
        <header class="carol-header">
          <div><p class="carol-series">Колядки разом</p><h1 id="carol-title">${title}</h1></div>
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
            ${fullTrack ? "" : '<input type="file" accept="audio/*,.mp3,.m4a,.wav" data-audio-file hidden />'}
            <button class="carol-button carol-primary" data-action="main" type="button"></button>
            <div class="carol-navigation">
              <button class="carol-button" data-action="previous" type="button">Назад</button>
              <button class="carol-button" data-action="replay" type="button">🔁 Ще раз</button>
              <button class="carol-button" data-action="next" type="button">Далі</button>
            </div>
          </div>
        </div>
        <section class="carol-lines" aria-labelledby="carol-lines-title">
          <h2 id="carol-lines-title">${fullTrack ? "Торкнися картинки, щоб почути рядок" : "Обери картинку"}</h2>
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
          ${credits.map((credit) => `<p>${credit}</p>`).join("")}
          ${sources.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("")}
          ${fullTrack ? "" : '<button type="button" class="carol-button" data-action="file" hidden>Обрати інший аудіофайл</button>'}
        </details>
    </section>`;

  const game = container.querySelector(".carol-lesson");
  const query = (selector) => game.querySelector(selector);
  const control = (action) => query(`[data-action="${action}"]`);
  const steps = [...game.querySelectorAll("[data-step]")];
  const tiles = [...game.querySelectorAll("[data-line]")];
  const words = query("[data-words]");
  const progress = query("[data-audio-progress]");
  const art = query(".carol-sticker .carol-picture");
  const lyrics = [...game.querySelectorAll(".carol-lyrics li")];
  const fileInput = query("[data-audio-file]");

  function showLine(index) {
    if (displayedLine === index) return;
    lyrics[displayedLine]?.removeAttribute("aria-current");
    tiles[displayedLine]?.removeAttribute("aria-current");
    displayedLine = index;
    const { words: lyric } = phrases[index];
    words.textContent = lyric;
    art.dataset.picture = index;
    art.style.cssText = pictureStyle(index);
    tiles[index].setAttribute("aria-current", "true");
    lyrics[index].setAttribute("aria-current", "true");
  }

  function render() {
    const full = playback?.kind === "full";
    showLine(full ? phraseAt(playback.audio.currentTime) : line);
    const last = line === phrases.length - 1;
    const needsFile = !fullTrack && !localTrack;
    const [icon, label, tip] = instructions[phase];
    query("[data-position]").textContent = full ? "Ціла пісня" : `Рядок ${line + 1} із ${phrases.length}`;
    query("[data-status]").textContent = error || (needsFile ? "Обери аудіофайл виконання МАЛДІВИ (1:58)."
      : full ? "Підспівуй. Картинка підкаже, який рядок співати."
      : phase === "done" && last ? "Час заспівати цілу пісню!" : tip);
    if (fileInput) {
      control("file").hidden = needsFile;
      query("#carol-lines-title").textContent = needsFile ? "Обери картинку" : "Торкнися картинки, щоб почути рядок";
    }
    control("main").textContent = needsFile ? "♫ Обрати аудіофайл" : playback ? "⏸ Зупинити"
      : phase === "done" && last ? "🎵 Заспівати всю" : `${icon} ${label}`;
    control("full").textContent = full ? "⏸ Зупинити пісню" : "🎶 Заспівати всю пісню";
    control("full").disabled = needsFile;
    control("previous").disabled = line === 0;
    control("next").disabled = last;
    control("replay").disabled = needsFile || playback?.kind === "listen";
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
    const { audio, controller, boundaryTimer } = playback;
    playback = null;
    clearInterval(boundaryTimer);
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
    const phrase = kind === "full" ? undefined : phrases[line];
    const range = localTrack && phrase;
    const audio = new Audio();
    if (!localTrack) audio.crossOrigin = "anonymous";
    audio.src = localTrack ?? phrase?.clip ?? fullTrack;
    if (range) audio.currentTime = range.start;
    const controller = new AbortController();
    const audioEvents = { signal: controller.signal };
    const active = { audio, controller, kind };
    playback = active;
    progress.value = 0;
    setRate(audio);

    function onTime() {
      if (playback !== active) return;
      const { currentTime: seconds, duration } = audio;
      if (range) {
        if (seconds >= range.end) {
          onEnd();
          return;
        }
        progress.value = Math.max(0, (seconds - range.start) / (range.end - range.start));
      } else if (Number.isFinite(duration) && duration > 0) progress.value = seconds / duration;
      if (kind === "full") showLine(phraseAt(seconds));
    }

    function onEnd() {
      if (playback !== active) return;
      stop();
      if (kind === "listen") phase = "repeat";
      if (kind === "together") {
        learned.add(line);
        phase = "done";
      }
      render();
    }

    function onAudioError() {
      if (playback !== active) return;
      stop();
      error = "Не вдалося відкрити запис. Спробуй ще раз.";
      render();
    }
    if (localTrack) {
      audio.addEventListener("loadedmetadata", () => {
        if (Math.abs(audio.duration - endOfSong) <= 1.5) return;
        stop();
        URL.revokeObjectURL(localTrack);
        localTrack = undefined;
        error = "Обери запис МАЛДІВИ з оригінальним вступом (1:58).";
        render();
      }, { ...audioEvents, once: true });
    }
    if (range) active.boundaryTimer = setInterval(onTime, 75);
    audio.addEventListener("timeupdate", onTime, audioEvents);
    audio.addEventListener("ended", onEnd, { ...audioEvents, once: true });
    audio.addEventListener("error", onAudioError, { ...audioEvents, once: true });
    audio.play().catch(onAudioError);
    render();
  }

  fileInput?.addEventListener("change", () => {
    const [file] = fileInput.files;
    if (!file) return;
    stop();
    if (localTrack) URL.revokeObjectURL(localTrack);
    localTrack = URL.createObjectURL(file);
    fileInput.value = "";
    error = "";
    phase = "listen";
    render();
    control("main").focus({ preventScroll: true });
  }, listen);

  function select(index, playNow = false) {
    if (index < 0 || index >= phrases.length) return;
    stop();
    error = "";
    line = index;
    phase = "listen";
    if (playNow && (fullTrack || localTrack)) play("listen");
    else render();
  }

  const actions = {
    main() {
      if (fileInput && !localTrack) {
        fileInput.click();
      } else if (playback) {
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
    file: () => fileInput.click(),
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
    if (localTrack) URL.revokeObjectURL(localTrack);
  };
}

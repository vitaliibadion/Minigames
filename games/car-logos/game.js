import { getPreferences, setSoundPreference } from "../../core/storage.js";
import { brandsForDifficulty, DIFFICULTIES, filterBrands, loadBrands } from "./logos.js";
import { createQuestionGenerator } from "./questions.js";
import { cleanNickname, createRecordStore } from "./records.js";
import { createRound, FEEDBACK_MS, formatTime } from "./round.js";
import {
  AboutScreen, ErrorBoundary, HomeScreen, Leaderboard, LearningCatalog, LogoCard, QuizScreen, ResultScreen,
} from "./screens.js";
import { createSpeech } from "./speech.js";

export function mount(container, { sound }, {
  now = Date.now, load = loadBrands, makeSpeech = createSpeech, records = createRecordStore(),
} = {}) {
  const lifecycle = new AbortController();
  const listen = { signal: lifecycle.signal };
  const query = (selector) => container.querySelector(selector);
  let screen;
  let brands = [];
  let loading = true;
  let loadError = false;
  let nickname = records.getNickname();
  let enabled = getPreferences().sound;
  let difficulty = "easy";
  let filter = "";
  let letter = "";
  let lastBrand = null;
  let round = null;
  let questionId = 0;
  let ticker;
  let nextTimer;

  container.innerHTML = `<div class="car-logos">
    <div class="logo-stage" data-car-screen></div><p class="logo-notice logo-audio-notice" data-audio-notice role="status" hidden></p>
  </div>`;
  const stage = query("[data-car-screen]");
  const notice = query("[data-audio-notice]");

  function audioNotice(message) {
    notice.hidden = !message;
    notice.textContent = message;
  }

  const noSpeech = "Для дорослих. Озвучення недоступне в цьому браузері. Спробуйте Safari або Chrome з англійським голосом.";
  const speech = makeSpeech(() => {
    audioNotice("Для дорослих. Не вдалося озвучити назву. Перевірте англійський голос у налаштуваннях пристрою й натисніть динамік.");
  });

  function speak(brand) {
    if (!speech.supported) {
      audioNotice(noSpeech);
      return;
    }
    if (enabled) {
      audioNotice("");
      speech.speak(brand);
    }
  }

  function setSound(value) {
    enabled = value;
    setSoundPreference(value);
    if (!value) speech.cancel();
  }

  function stopRound() {
    clearInterval(ticker);
    clearTimeout(nextTimer);
    speech.cancel();
    round = null;
  }

  function show(next, markup, focus = true) {
    screen = next;
    stage.dataset.carScreen = next;
    stage.innerHTML = markup;
    audioNotice(speech.supported || next === "about" || next === "records" ? "" : noSpeech);
    if (focus) query("[data-focus]")?.focus({ preventScroll: true });
  }

  function home(focus = true) {
    stopRound();
    show("home", HomeScreen({ nickname, enabled, brands, difficulty, loading, error: loadError }), focus);
  }

  async function loadCatalog() {
    loading = true;
    loadError = false;
    if (screen === "home") home(false);
    try {
      const loaded = await load(lifecycle.signal);
      if (lifecycle.signal.aborted) return;
      brands = loaded;
    } catch {
      if (lifecycle.signal.aborted) return;
      loadError = true;
    }
    loading = false;
    if (screen === "home") {
      const focus = document.activeElement;
      home(false);
      if (focus?.id === "logo-nickname") query("#logo-nickname").focus();
    }
  }

  function onError() {
    stopRound();
    show("error", ErrorBoundary());
  }

  function leaderboard(message) {
    stopRound();
    show("records", Leaderboard(records.getRecords(), message));
  }

  function renderCatalog() {
    const matches = filterBrands(brandsForDifficulty(brands, difficulty), filter, letter);
    query("[data-count]").textContent = matches.length ? `Марок: ${matches.length}` : "За цим пошуком нічого не знайдено.";
    query("[data-catalog]").innerHTML = matches.map((brand) => LogoCard(brand)).join("");
  }

  function learn() {
    show("learn", LearningCatalog(filter, letter, lastBrand, difficulty));
    renderCatalog();
  }

  function showQuestion(focusChoice = false) {
    questionId += 1;
    const choices = query("[data-choices]");
    choices.dataset.question = questionId;
    choices.innerHTML = round.question.options.map(LogoCard).join("");
    query("[data-feedback-text]").textContent = "";
    if (focusChoice) query("[data-option]").focus({ preventScroll: true });
    speak(round.question.correct);
  }

  function tick() {
    if (!round) return;
    const timer = query("[data-timer]");
    const time = formatTime(round.remaining());
    if (timer.textContent !== time) timer.textContent = time;
    const result = round.result();
    if (!result) return;
    const saved = records.saveResult(result, nickname);
    stopRound();
    show("result", ResultScreen(result, saved));
  }

  function startRound() {
    if (loading || loadError || !brands.length) return;
    nickname = cleanNickname(nickname);
    records.setNickname(nickname);
    stopRound();
    round = createRound(createQuestionGenerator(brandsForDifficulty(brands, difficulty)), now);
    show("quiz", QuizScreen(round));
    showQuestion();
    query('[data-action="replay"]').focus({ preventScroll: true });
    ticker = setInterval(tick, 100);
  }

  function answer(button, keyboard) {
    tick();
    if (!round || button.parentElement?.dataset.question !== String(questionId)) return;
    const question = round.question;
    const option = question.options[Number(button.dataset.option)];
    const feedback = option && round.answer(option.slug, question);
    if (!feedback) {
      tick();
      return;
    }
    query("[data-score]").textContent = round.correct;
    showPromptName(question.correct, feedback.isCorrect ? "Правильно! " : "Правильна відповідь — ");
    const buttons = stage.querySelectorAll("[data-option]");
    for (const [index, choice] of buttons.entries()) {
      choice.disabled = true;
      const brand = question.options[index];
      if (brand.slug === question.correct.slug || choice === button) {
        const correct = brand.slug === question.correct.slug;
        const mark = document.createElement("span");
        mark.className = "logo-card__mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = correct ? "✓" : "×";
        choice.append(mark);
        choice.dataset.feedback = correct ? "correct" : "wrong";
      }
    }
    if (enabled) sound.play(feedback.isCorrect ? "star" : "tap");
    nextTimer = setTimeout(() => {
      tick();
      if (round?.advance()) showQuestion(keyboard);
    }, FEEDBACK_MS);
  }

  function showPromptName(brand, prefix) {
    const name = document.createElement("span");
    name.lang = "en";
    name.textContent = brand.name;
    query("[data-feedback-text]").replaceChildren(prefix, name);
  }

  function repeat(brand) {
    if (!enabled && speech.supported) setSound(true);
    speak(brand);
  }

  const actions = {
    home: () => home(),
    learn,
    records: () => leaderboard(),
    about: () => show("about", AboutScreen()),
    retry: loadCatalog,
    "replay-round": startRound,
    answer,
    replay: () => {
      tick();
      if (!round) return;
      const { correct } = round.question;
      if (!round.feedback) showPromptName(correct, "");
      repeat(correct);
    },
    "repeat-brand": () => { if (lastBrand) repeat(lastBrand); },
    speak: (button) => {
      lastBrand = brands.find(({ slug }) => slug === button.dataset.brand);
      if (!lastBrand) return;
      query('[data-action="repeat-brand"]').disabled = false;
      repeat(lastBrand);
    },
    sound: () => {
      setSound(!enabled);
      if (enabled) sound.play("tap");
      home(false);
      query('[data-action="sound"]').focus();
    },
    letter: (button) => {
      letter = button.dataset.letter;
      for (const item of stage.querySelectorAll("[data-letter]")) item.setAttribute("aria-pressed", String(item === button));
      renderCatalog();
    },
    "ask-clear": () => query("dialog").showModal(),
    "cancel-clear": () => query("dialog").close(),
    "confirm-clear": () => {
      query("dialog").close();
      const cleared = records.clear();
      leaderboard(cleared ? "Рекорди очищено." : "Браузер не дозволив очистити рекорди.");
    },
  };

  stage.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    try {
      actions[button.dataset.action](button, event.detail === 0);
    } catch {
      onError();
    }
  }, listen);
  stage.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      startRound();
    } catch {
      onError();
    }
  }, listen);
  stage.addEventListener("input", (event) => {
    if (event.target.id === "logo-nickname") nickname = event.target.value;
    if (event.target.id === "logo-search") {
      filter = event.target.value;
      renderCatalog();
    }
  }, listen);
  stage.addEventListener("change", (event) => {
    const { name, value } = event.target;
    if (name !== "logo-difficulty" || !DIFFICULTIES.some(({ id }) => id === value)) return;
    difficulty = value;
    if (screen === "learn") {
      lastBrand = null;
      speech.cancel();
      query('[data-action="repeat-brand"]').disabled = true;
      renderCatalog();
    }
  }, listen);
  stage.addEventListener("error", (event) => {
    if (event.target.tagName !== "IMG") return;
    event.target.hidden = true;
    event.target.nextElementSibling.hidden = false;
  }, { ...listen, capture: true });
  document.addEventListener("visibilitychange", tick, listen);
  home();
  loadCatalog();

  return () => {
    lifecycle.abort();
    stopRound();
    speech.destroy();
  };
}

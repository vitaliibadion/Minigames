import { DIFFICULTIES, sourceLink } from "./logos.js";
import { formatTime } from "./round.js";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const dateFormat = new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium" });
const symbols = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const html = (value) => String(value).replace(/[&<>"']/g, (symbol) => symbols[symbol]);
const back = '<button class="logo-button logo-button--quiet" type="button" data-action="home">До меню</button>';

export function AudioButton(action, label, disabled = false) {
  return `<button class="logo-button logo-audio" type="button" data-action="${action}"
    aria-label="${html(label)}" ${disabled ? "disabled" : ""}><span aria-hidden="true">🔊</span> ${html(label)}</button>`;
}

export function Settings(enabled) {
  return `<button class="logo-button logo-button--quiet" type="button" data-action="sound" aria-pressed="${enabled}">
    <span aria-hidden="true">${enabled ? "🔊" : "🔇"}</span> Звук <span aria-hidden="true">${enabled ? "увімкнено" : "вимкнено"}</span></button>`;
}

function DifficultyPicker(difficulty) {
  return `<fieldset class="logo-difficulty">
    <legend>Складність</legend>
    <div class="logo-difficulty__choices">
      ${DIFFICULTIES.map(({ id, label, description }) => `<label class="logo-difficulty__choice">
        <input type="radio" name="logo-difficulty" value="${id}" ${difficulty === id ? "checked" : ""} />
        <span class="logo-difficulty__face"><strong>${label}</strong><small>${description}</small></span>
      </label>`).join("")}
    </div>
  </fieldset>`;
}

function LogoImage(brand, lazy) {
  return `<span class="logo-emblem">
    <img src="${html(brand.image)}" alt="" ${lazy ? 'loading="lazy" decoding="async"' : ""} />
    <span class="logo-placeholder" hidden aria-hidden="true">—</span>
  </span>`;
}

export function LogoCard(brand, index) {
  if (index === undefined) {
    return `<button class="logo-card logo-learn-card" type="button" data-action="speak" data-brand="${brand.slug}"
      aria-label="Послухати ${html(brand.name)}">${LogoImage(brand, true)}
      <span class="logo-card__name" lang="en">${html(brand.name)}</span><span class="logo-card__audio" aria-hidden="true">🔊</span></button>`;
  }
  return `<button class="logo-card logo-quiz-card" type="button" data-action="answer" data-option="${index}"
    aria-label="Логотип ${index + 1}">${LogoImage(brand, false)}</button>`;
}

export function HomeScreen({ nickname, enabled, brands, difficulty, loading, error }) {
  const brandStickers = ["audi", "bmw", "porsche"].map((slug) => brands.find((brand) => brand.slug === slug)).filter(Boolean);
  return `<section class="logo-panel logo-home">
    <div class="logo-home__art" aria-hidden="true">${brandStickers.map((brand) => LogoImage(brand, false)).join("")}</div>
    <div class="logo-home__body">
      <h1 class="logo-title" lang="en" tabindex="-1" data-focus>Car Logo Challenge</h1>
      <p class="logo-intro">Послухай назву марки англійською й торкнися її логотипа. У тебе 60 секунд!</p>
      <form class="logo-play-form">
        ${DifficultyPicker(difficulty)}
        <label for="logo-nickname">Нікнейм <span>(за бажанням)</span></label>
        <input id="logo-nickname" name="nickname" value="${html(nickname)}" maxlength="12" autocomplete="off" placeholder="Гість" />
        <button class="logo-button logo-button--primary" type="submit" lang="en" ${loading || error ? "disabled" : ""}>Play</button>
      </form>
      <div class="logo-menu">
        <button class="logo-button" type="button" data-action="learn" lang="en" ${loading || error ? "disabled" : ""}>Learn</button>
        <button class="logo-button" type="button" data-action="records" lang="en">Records</button>
        ${Settings(enabled)}
      </div>
      ${loading ? '<p role="status">Завантажую логотипи…</p>' : ""}
      ${error ? '<p class="logo-notice" role="alert">Каталог логотипів недоступний. Спробуй завантажити його ще раз.</p><button class="logo-button" type="button" data-action="retry">Повторити</button>' : ""}
      <button class="logo-button logo-button--quiet logo-credits" type="button" data-action="about" lang="en">About / Credits</button>
    </div>
  </section>`;
}

export function Timer(remaining) {
  return `<span class="logo-timer" role="timer" aria-label="Залишок часу" data-timer>${formatTime(remaining)}</span>`;
}

export function QuizScreen(round) {
  return `<section class="logo-quiz" aria-labelledby="logo-quiz-title">
    <div class="logo-scoreboard">
      ${Timer(round.remaining())}
      <span class="logo-score">Правильно <strong data-score>${round.correct}</strong></span>
    </div>
    <h1 id="logo-quiz-title" class="logo-quiz-title">Знайди логотип</h1>
    ${AudioButton("replay", "Повторити назву")}
    <p class="logo-feedback" data-feedback-text role="status"></p>
    <div class="logo-choices" data-choices aria-label="Варіанти відповіді"></div>
  </section>`;
}

export function ResultScreen(result, saved) {
  return `<section class="logo-panel logo-result">
    <span class="logo-result__flag" aria-hidden="true">🏁</span>
    <h1 class="logo-title" tabindex="-1" data-focus>Час вийшов!</h1>
    <dl class="logo-stats">
      <div><dt>Правильно</dt><dd>${result.correct}</dd></div>
      <div><dt>Відповідей</dt><dd>${result.answered}</dd></div>
      <div><dt>Точність</dt><dd>${result.accuracy}%</dd></div>
    </dl>
    ${saved ? "" : '<p class="logo-notice" role="status">Браузер не зберіг результат. Можна зіграти ще раз.</p>'}
    <div class="logo-menu">
      <button class="logo-button logo-button--primary" type="button" data-action="replay-round">Зіграти ще раз</button>
      <button class="logo-button" type="button" data-action="records" lang="en">Records</button>
      ${back}
    </div>
  </section>`;
}

export function LearningCatalog(query, letter, lastBrand, difficulty) {
  return `<section class="logo-library" aria-labelledby="logo-library-title">
    <div class="logo-header">
      <div><h1 class="logo-title" id="logo-library-title" tabindex="-1" data-focus>Вивчай логотипи</h1>
        <p>Торкнися картки, щоб почути назву англійською.</p></div>
      ${back}
    </div>
    ${DifficultyPicker(difficulty)}
    <div class="logo-search">
      <label for="logo-search">Пошук марки</label>
      <input id="logo-search" type="search" value="${html(query)}" placeholder="Наприклад, Audi" autocomplete="off" />
      ${AudioButton("repeat-brand", "Повторити назву", !lastBrand)}
    </div>
    <div class="logo-alphabet" role="group" aria-label="Перша літера">
      <button class="logo-button" type="button" data-action="letter" data-letter="" aria-pressed="${!letter}">Усі</button>
      ${[...letters].map((value) => `<button class="logo-button" type="button" data-action="letter" data-letter="${value}"
        aria-pressed="${letter === value}">${value}</button>`).join("")}
    </div>
    <p class="logo-match-count" data-count role="status"></p>
    <div class="logo-catalog" data-catalog></div>
  </section>`;
}

export function Leaderboard(records, notice) {
  return `<section class="logo-panel logo-records">
    <div class="logo-header"><h1 class="logo-title" tabindex="-1" data-focus>Рекорди</h1>${back}</div>
    <p>До 10 найкращих результатів на цьому пристрої.</p>
    ${records.length ? `
      <div class="logo-table-wrap" role="region" aria-label="Таблиця рекордів" tabindex="0">
        <table class="logo-table">
          <thead><tr><th scope="col">Місце</th><th scope="col">Ім’я</th><th scope="col">Правильно</th><th scope="col">Точність</th><th scope="col">Дата</th></tr></thead>
          <tbody>${records.map(({ nickname, correct, accuracy, date }, index) => `<tr>
            <th scope="row">${index + 1}</th><td>${html(nickname)}</td><td>${correct}</td><td>${accuracy}%</td>
            <td><time datetime="${html(date)}">${dateFormat.format(new Date(date))}</time></td></tr>`).join("")}</tbody>
        </table>
      </div>
      <button class="logo-button logo-button--quiet" type="button" data-action="ask-clear">Очистити рекорди</button>`
    : '<p class="logo-empty">Тут з’явиться твій перший результат.</p>'}
    ${notice ? `<p class="logo-notice" role="status">${html(notice)}</p>` : ""}
    <dialog class="logo-panel logo-clear-dialog" aria-labelledby="logo-clear-title">
      <h2 id="logo-clear-title">Очистити всі рекорди гри?</h2>
      <p>Результати на цьому пристрої буде видалено.</p>
      <div class="logo-menu">
        <button class="logo-button" type="button" data-action="cancel-clear" autofocus>Скасувати</button>
        <button class="logo-button logo-button--danger" type="button" data-action="confirm-clear">Очистити</button>
      </div>
    </dialog>
  </section>`;
}

export function AboutScreen() {
  return `<section class="logo-panel logo-about">
    <h1 class="logo-title" tabindex="-1" data-focus lang="en">About / Credits</h1>
    <p>Справжні логотипи й назви марок походять із <a href="${sourceLink}" target="_blank" rel="noopener noreferrer">Car Logos Dataset</a>, версія 2.8.0.</p>
    <p>Код і метадані набору поширюються за ліцензією MIT. Логотипи є торговельними марками відповідних власників і використовуються тут для ідентифікації та навчання. Гра не має офіційного зв’язку з автовиробниками.</p>
    ${back}
  </section>`;
}

export function ErrorBoundary() {
  return `<section class="logo-panel logo-result" role="alert">
    <h1 class="logo-title" tabindex="-1" data-focus>Гра зупинилася</h1>
    <p>Повернися до меню, щоб спробувати ще раз.</p>
    ${back}
  </section>`;
}

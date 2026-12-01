import { awardMarkup, AWARDS, getDragonRuns, rankPlayers } from "./records.js";
import { ROUND_LENGTHS } from "./round.js";

function rowFor(run, award, rank) {
  const row = document.createElement("tr");
  if (rank !== undefined) {
    const place = row.insertCell();
    place.className = "board-position";
    place.textContent = rank;
  }
  const name = document.createElement("th");
  name.scope = "row";
  name.textContent = run.name;
  row.append(name);
  row.insertCell().textContent = run.score;
  row.insertCell().innerHTML = awardMarkup(award) || '<span aria-hidden="true">—</span>';
  return row;
}

export function renderLeaderboard(app, selectedSeconds) {
  document.title = "Таблиця рекордів · Комікс-клуб";
  const options = ROUND_LENGTHS.map((seconds) =>
    `<button class="home-button" type="button" data-seconds="${seconds}">${seconds} с</button>`
  ).join("");

  app.innerHTML = `
    <div class="arcade">
      <header class="arcade-header board-header">
        <a class="home-button board-link" href="./">🏠 До клубу</a>
        <a class="primary-button board-link" href="?game=dragon-cave">🐉 Грати</a>
      </header>
      <main class="arcade-main">
        <section class="club-panel dragon-board" aria-labelledby="board-title">
          <div class="board-intro">
            <div>
              <p class="cave-kicker">Драконяча печера</p>
              <h1 id="board-title">Таблиця рекордів</h1>
              <p>Найкраща спроба кожного гравця.</p>
            </div>
            <div class="board-modes" role="group" aria-label="Тривалість раунду">${options}</div>
          </div>
          <p class="board-empty" role="status" hidden>Тут з’являться результати після першого раунду.</p>
          <table class="board-standings">
            <caption class="visually-hidden">Найкращі спроби</caption>
            <thead><tr><th scope="col">Місце</th><th scope="col">Гравець</th><th scope="col">Бали</th><th scope="col">Нагорода</th></tr></thead>
            <tbody></tbody>
          </table>
          <details class="board-history" hidden>
            <summary>Усі спроби й отримані нагороди</summary>
            <table>
              <caption class="visually-hidden">Останні спроби спочатку</caption>
              <thead><tr><th scope="col">Гравець</th><th scope="col">Бали</th><th scope="col">Нагорода</th></tr></thead>
              <tbody></tbody>
            </table>
          </details>
          <p class="board-footnote">Імена та результати зберігаються в цьому браузері.</p>
        </section>
      </main>
    </div>`;

  const buttons = [...app.querySelectorAll("[data-seconds]")];
  const standings = app.querySelector(".board-standings");
  const empty = app.querySelector(".board-empty");
  const historyPanel = app.querySelector(".board-history");

  function showMode(seconds) {
    const runs = getDragonRuns();
    const ranked = rankPlayers(runs, seconds);
    for (const button of buttons) button.setAttribute("aria-pressed", String(Number(button.dataset.seconds) === seconds));
    empty.hidden = ranked.length > 0;
    standings.hidden = historyPanel.hidden = ranked.length === 0;
    standings.tBodies[0].replaceChildren(...ranked.map((run) => (
      rowFor(run, run.score > 0 && run.rank <= 6 ? AWARDS[run.rank - 1].id : null, run.rank)
    )));
    historyPanel.querySelector("tbody").replaceChildren(...runs.filter((run) => run.seconds === seconds).reverse().map((run) => rowFor(run, run.award)));
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const seconds = Number(button.dataset.seconds);
      showMode(seconds);
      const url = new URL(location.href);
      url.searchParams.set("seconds", seconds);
      history.replaceState(null, "", url);
    });
  }
  showMode(ROUND_LENGTHS.includes(selectedSeconds) ? selectedSeconds : ROUND_LENGTHS[0]);
}

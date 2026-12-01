import { ROUND_LENGTHS } from "./round.js";

const STORAGE_KEY = "our-little-arcade.dragon-runs.v1";
let sessionRuns = [];

export const AWARDS = [
  { id: "gold", text: "Золота медаль" },
  { id: "silver", text: "Срібна медаль" },
  { id: "bronze", text: "Бронзова медаль" },
  { id: "red", text: "Червоний кубок" },
  { id: "blue", text: "Синій кубок" },
  { id: "rainbow", text: "Веселковий кубок" },
  { id: "record", text: "Зірка за особистий рекорд" },
];

export function cleanName(value) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").slice(0, 24);
}

function playerKey(name) {
  return cleanName(name).toLocaleLowerCase("uk");
}

export function rankPlayers(runs, seconds) {
  const best = new Map();
  for (const [order, run] of runs.entries()) {
    if (run.seconds !== seconds) continue;
    const key = playerKey(run.name);
    if (!best.has(key) || run.score > best.get(key).score) best.set(key, { ...run, order });
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((run, i) => ({ ...run, rank: i + 1 }));
}

export function recordAttempt(runs, { name, seconds, score }) {
  const playerName = cleanName(name);
  const key = playerKey(playerName);
  const previous = rankPlayers(runs, seconds).find((row) => playerKey(row.name) === key);
  const personalBest = Math.max(previous?.score ?? 0, score);
  const attempt = { name: playerName, seconds, score, award: null };
  const updated = [...runs, attempt];
  const rank = rankPlayers(updated, seconds).find((row) => playerKey(row.name) === key).rank;
  if (score > (previous?.score ?? 0)) attempt.award = AWARDS[Math.min(rank, AWARDS.length) - 1].id;
  return { runs: updated, attempt, personalBest, rank };
}

export function getDragonRuns() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (Array.isArray(saved) && saved.length >= sessionRuns.length) {
      sessionRuns = saved.filter((run) => (
        typeof run?.name === "string" && run.name.trim() &&
        ROUND_LENGTHS.includes(run.seconds) && Number.isSafeInteger(run.score) && run.score >= 0
      ));
    }
  } catch {
    // Keep this session playable when browser storage is unavailable.
  }
  return sessionRuns;
}

export function getPersonalBest(name, seconds) {
  if (!name) return 0;
  return rankPlayers(getDragonRuns(), seconds).find((row) => playerKey(row.name) === playerKey(name))?.score ?? 0;
}

export function saveDragonAttempt(details) {
  const result = recordAttempt(getDragonRuns(), details);
  sessionRuns = result.runs;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionRuns));
  } catch {
    // The result is still available for the current page session.
  }
  return result;
}

export function awardMarkup(id) {
  const award = AWARDS.find((item) => item.id === id);
  if (!award) return "";
  const shape = AWARDS.indexOf(award) < 3 ? "medal" : "cup";
  const icon = id === "record" ? "⭐" : `<span class="dragon-prize__icon dragon-prize__icon--${shape} dragon-prize__icon--${id}" aria-hidden="true"></span>`;
  return `<span class="dragon-prize">${icon}<span>${award.text}</span></span>`;
}

import { normalizeProgress, recordGame } from "./progress.js";

const PROGRESS_KEY = "our-little-arcade.progress.v1";
const PREFERENCES_KEY = "our-little-arcade.preferences.v1";

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The arcade still works if Safari private browsing blocks storage.
  }
}

export function getProgress() {
  return normalizeProgress(read(PROGRESS_KEY, null));
}

export function saveGameResult(gameId, score, achievement) {
  const next = recordGame(getProgress(), gameId, score, achievement);
  write(PROGRESS_KEY, next);
  return next;
}

export function getPreferences() {
  const stored = read(PREFERENCES_KEY, {}) ?? {};
  return {
    sound: stored.sound !== false,
    playerName: typeof stored.playerName === "string" ? stored.playerName : "",
    idea: typeof stored.idea === "string" ? stored.idea : "",
  };
}

export function setSoundPreference(sound) {
  write(PREFERENCES_KEY, { ...getPreferences(), sound: Boolean(sound) });
}

export function setPlayerName(playerName) {
  write(PREFERENCES_KEY, { ...getPreferences(), playerName: playerName.trim().slice(0, 24) });
}

export function setFavoriteIdea(idea) {
  write(PREFERENCES_KEY, { ...getPreferences(), idea });
}

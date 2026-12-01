export const DEFAULT_PROGRESS = Object.freeze({
  version: 1,
  achievements: [],
  games: {},
});

export function normalizeProgress(value) {
  if (!value || typeof value !== "object") return { version: 1, achievements: [], games: {} };
  return {
    version: 1,
    achievements: Array.isArray(value.achievements) ? [...new Set(value.achievements.filter((item) => typeof item === "string"))] : [],
    games: value.games && typeof value.games === "object" ? value.games : {},
  };
}

export function recordGame(progress, gameId, score, achievement) {
  const next = normalizeProgress(progress);
  const previous = next.games[gameId] ?? { bestScore: 0, plays: 0 };
  next.games = {
    ...next.games,
    [gameId]: {
      bestScore: Math.max(previous.bestScore || 0, score),
      plays: (previous.plays || 0) + 1,
      lastPlayed: new Date().toISOString(),
    },
  };
  if (achievement && !next.achievements.includes(achievement)) {
    next.achievements = [...next.achievements, achievement];
  }
  return next;
}

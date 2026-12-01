export const ROUND_LENGTHS = [30, 60];
export const EGG_COUNT = 6;
const SEQUENCE_LENGTH = 3;
const WRONG_COLOR_COST = 3000;

export function recordId(seconds) {
  return `dragon-cave-${seconds}`;
}

export function createRound(seconds, startedAt, colorCount, random = Math.random) {
  const duration = seconds * 1000;
  let activeSince = startedAt;
  let elapsedBeforePause = 0;
  let timeLost = 0;
  let score = 0;
  let sequence = [];

  function nextColor(excluding) {
    const available = Array.from({ length: colorCount }, (_, index) => index)
      .filter((color) => color !== excluding);
    return available[Math.floor(random() * available.length)];
  }
  for (let i = 0; i < SEQUENCE_LENGTH; i += 1) sequence.push(nextColor(sequence.at(-1)));

  function remaining(now) {
    const activeTime = activeSince === null ? 0 : now - activeSince;
    return Math.max(0, duration - elapsedBeforePause - activeTime - timeLost);
  }

  return {
    get score() { return score; },
    get sequence() { return [...sequence]; },
    get targetColor() { return sequence[0]; },
    remaining,
    collect(now, { color, kind }) {
      if (activeSince === null || remaining(now) === 0) return null;
      if (kind === "fake") return "fake";
      if (color !== sequence[0]) {
        timeLost += WRONG_COLOR_COST;
        return "wrong";
      }

      score += kind === "crystal" ? 2 : 1;
      sequence = [...sequence.slice(1), nextColor(sequence.at(-1))];
      return kind;
    },
    pause(now) {
      if (activeSince === null) return;
      elapsedBeforePause += now - activeSince;
      activeSince = null;
    },
    resume(now) {
      if (activeSince === null && remaining(now) > 0) activeSince = now;
    },
  };
}

export function requiredEggColor(eggs, kind, targetColor) {
  if (kind === "fake" || eggs.some((egg) => egg.kind !== "fake" && egg.color === targetColor)) return undefined;
  return targetColor;
}

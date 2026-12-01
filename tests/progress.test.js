import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProgress, recordGame } from "../core/progress.js";

test("normalizes missing or malformed progress", () => {
  assert.deepEqual(normalizeProgress(null), { version: 1, achievements: [], games: {} });
  assert.deepEqual(normalizeProgress({ achievements: ["star-friend", "star-friend", 7] }).achievements, ["star-friend"]);
});

test("records plays, preserves the best score, and unlocks a badge once", () => {
  const first = recordGame(null, "star-garden", 8, "star-friend");
  const second = recordGame(first, "star-garden", 6, "star-friend");

  assert.equal(second.games["star-garden"].plays, 2);
  assert.equal(second.games["star-garden"].bestScore, 8);
  assert.deepEqual(second.achievements, ["star-friend"]);
});

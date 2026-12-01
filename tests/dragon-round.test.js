import assert from "node:assert/strict";
import test from "node:test";
import { recordGame } from "../core/progress.js";
import { createRound, recordId, requiredEggColor } from "../games/dragon-cave/round.js";

test("a round counts only eggs reached before time expires", () => {
  const round = createRound(30, 1000, 7);
  assert.equal(round.remaining(1000), 30_000);
  assert.equal(round.collect(30_999, { color: round.targetColor, kind: "real" }), "real");
  assert.equal(round.collect(31_000, { color: round.targetColor, kind: "real" }), null);
  assert.equal(round.score, 1);
});

test("a pause freezes the countdown and prevents collecting eggs", () => {
  const round = createRound(60, 1000, 7);
  round.pause(11_000);
  round.pause(12_000);
  assert.equal(round.remaining(21_000), 50_000);
  assert.equal(round.collect(21_000, { color: round.targetColor, kind: "real" }), null);
  round.resume(21_000);
  assert.equal(round.remaining(22_000), 49_000);
  assert.equal(round.collect(22_000, { color: round.targetColor, kind: "real" }), "real");
});

test("a decoy leaves the score, clock and queue alone even if its color matches", () => {
  const round = createRound(30, 0, 7, () => 0);
  const queue = round.sequence;
  assert.equal(round.collect(1000, { color: round.targetColor, kind: "fake" }), "fake");
  assert.deepEqual(round.sequence, queue);
  assert.equal(round.remaining(1000), 29_000);
  assert.equal(round.score, 0);
});

test("a wrong color costs three seconds while a matching crystal adds one bonus point", () => {
  const round = createRound(30, 0, 7, () => 0);
  const queue = round.sequence;
  assert.equal(round.collect(1000, { color: queue[1], kind: "crystal" }), "wrong");
  assert.deepEqual(round.sequence, queue);
  assert.equal(round.remaining(1000), 26_000);
  assert.equal(round.score, 0);
  assert.equal(round.collect(2000, { color: queue[0], kind: "crystal" }), "crystal");
  assert.equal(round.score, 2);
  assert.deepEqual(round.sequence.slice(0, 2), queue.slice(1));
  assert.equal(round.collect(26_000, { color: 6, kind: "real" }), "wrong");
  assert.equal(round.remaining(26_000), 0);
  assert.equal(round.collect(26_000, { color: round.targetColor, kind: "real" }), null);
});

test("an available real or crystal target is required even if a decoy shares the color", () => {
  const eggs = [{ color: 1, kind: "fake" }, { color: 2, kind: "crystal" }];
  assert.equal(requiredEggColor(eggs, "real", 1), 1);
  assert.equal(requiredEggColor(eggs, "crystal", 1), 1);
  assert.equal(requiredEggColor(eggs, "real", 2), undefined);
  assert.equal(requiredEggColor(eggs, "fake", 3), undefined);
});

test("records are independent for short and long rounds", () => {
  const short = recordGame(null, recordId(30), 8);
  const both = recordGame(short, recordId(60), 21);
  const nextShort = recordGame(both, recordId(30), 2);
  assert.equal(nextShort.games[recordId(30)].bestScore, 8);
  assert.equal(nextShort.games[recordId(60)].bestScore, 21);
});

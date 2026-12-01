import assert from "node:assert/strict";
import test from "node:test";
import { rankPlayers, recordAttempt } from "../games/dragon-cave/records.js";

test("the first six places award three medals followed by three cups", () => {
  let runs = [];
  for (const [index, award] of ["gold", "silver", "bronze", "red", "blue", "rainbow", "record"].entries()) {
    const result = recordAttempt(runs, { name: `Гравець ${index}`, seconds: 30, score: 20 - index });
    assert.equal(result.rank, index + 1);
    assert.equal(result.attempt.award, award);
    runs = result.runs;
  }
});

test("a new personal best awards again while ties and lower scores only enter the history", () => {
  const first = recordAttempt([], { name: " Марко ", seconds: 30, score: 7 });
  const second = recordAttempt(first.runs, { name: "марко", seconds: 30, score: 9 });
  const tie = recordAttempt(second.runs, { name: "МАРКО", seconds: 30, score: 9 });
  const lower = recordAttempt(tie.runs, { name: "Марко", seconds: 30, score: 4 });
  assert.equal(first.attempt.award, "gold");
  assert.equal(second.attempt.award, "gold");
  assert.equal(tie.attempt.award, null);
  assert.equal(lower.personalBest, 9);
  assert.equal(lower.attempt.award, null);
  assert.equal(lower.runs.length, 4);
  assert.equal(rankPlayers(lower.runs, 30).length, 1);
});

test("modes are independent and an earlier equal result ranks ahead", () => {
  const results = [
    { name: "Тато", seconds: 60, score: 8 },
    { name: "Капітан", seconds: 30, score: 7 },
  ];
  const tied = recordAttempt(results, { name: "Вершник", seconds: 30, score: 7 });
  assert.equal(tied.attempt.award, "silver");
  const zero = recordAttempt(tied.runs, { name: "Вершник", seconds: 60, score: 0 });
  assert.equal(zero.attempt.award, null);
  assert.deepEqual(rankPlayers(zero.runs, 60).map(({ name }) => name), ["Тато", "Вершник"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { eggColors, randomEggColor } from "../games/dragon-cave/art.js";

test("new eggs use a distinct visible base color and a different accent", () => {
  const first = randomEggColor([], () => 0);
  const second = randomEggColor([first.base], () => 0);
  assert.notEqual(first.base, first.accent);
  assert.notEqual(second.base, first.base);
  assert.notEqual(eggColors(second).dark, eggColors(second).accent);
});

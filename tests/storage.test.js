import test from "node:test";
import assert from "node:assert/strict";
import { getPreferences, setFavoriteIdea, setPlayerName, setSoundPreference } from "../core/storage.js";

test("preserves a local name and idea when a legacy sound setting is changed", () => {
  const key = "our-little-arcade.preferences.v1";
  const storage = new Map([[key, JSON.stringify({ sound: false })]]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (id) => storage.get(id), setItem: (id, value) => storage.set(id, value) },
  });
  try {
    assert.deepEqual(getPreferences(), { sound: false, playerName: "", idea: "" });
    setPlayerName("  Капітан  ");
    setFavoriteIdea("pool");
    setSoundPreference(true);
    assert.deepEqual(getPreferences(), { sound: true, playerName: "Капітан", idea: "pool" });
    setPlayerName("");
    assert.deepEqual(getPreferences(), { sound: true, playerName: "", idea: "pool" });
  } finally {
    delete globalThis.localStorage;
  }
});

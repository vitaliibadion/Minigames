import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { cover, endOfSong, fullTrack, phraseAt, phrases } from "../games/carols/song.js";

test("the archive contains a physical clip for each illustrated line", async () => {
  assert.equal(phrases.length, 12);
  assert.equal(new Set(phrases.map(({ clip }) => clip)).size, 12);
  for (const [index, { clip, start, end }] of phrases.entries()) {
    assert.ok((await stat(new URL(clip))).size > 1000);
    assert.ok(start < end && end < endOfSong);
    assert.equal(phraseAt((start + end) / 2), index);
  }
  assert.ok((await stat(new URL(fullTrack))).size > 100_000);
  assert.ok((await stat(new URL(cover))).size > 1000);
  assert.ok((await stat(new URL("pictures.webp", cover))).size > 1000);
  assert.ok(fullTrack.endsWith("/solomiya/complete.mp3"));
});

test("the full timeline returns to the opening pictures through the sung repeats", () => {
  assert.equal(phraseAt(21.20), 9);
  assert.equal(phraseAt(21.21), 8);
  assert.equal(phraseAt(26), 10);
  assert.equal(phraseAt(34), 0);
  assert.equal(phraseAt(36), 1);
  assert.equal(phraseAt(62), 11);
  assert.equal(phraseAt(72), 1);
});

test("cached audio responds to Safari byte probes and later range requests", async () => {
  const handlers = {};
  const source = await readFile(new URL("../service-worker.js", import.meta.url), "utf8");
  runInNewContext(source, {
    self: {
      location: { hostname: "arcade.example" },
      registration: { scope: "https://arcade.example/" },
      addEventListener(name, callback) { handlers[name] = callback; },
    },
    caches: { open: async () => ({ match: async () => new Response("abcdefgh", { headers: { "Content-Type": "audio/mpeg" } }) }) },
    Response,
  });
  async function getRange(range) {
    let response;
    handlers.fetch({
      request: { url: "https://arcade.example/line.mp3", method: "GET", destination: "audio", headers: new Headers({ Range: range }) },
      respondWith(value) { response = value; },
    });
    return response;
  }
  const probe = await getRange("bytes=0-1");
  assert.equal(probe.status, 206);
  assert.equal(probe.headers.get("Content-Range"), "bytes 0-1/8");
  assert.equal(await probe.text(), "ab");
  assert.equal(await (await getRange("bytes=4-")).text(), "efgh");
  assert.equal(await (await getRange("bytes=-3")).text(), "fgh");
  assert.equal((await getRange("bytes=8-")).status, 416);
});

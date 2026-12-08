import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { novaRadist } from "../games/carols/nova-radist.js";
import { shchedryk } from "../games/carols/song.js";

for (const [lesson, lineCount] of [[shchedryk, 12], [novaRadist, 20]]) {
  test(`${lesson.title} has an illustration and playback range for every line`, async () => {
    const { cover, pictures, endOfSong, fullTrack, phraseAt, phrases } = lesson;
    assert.equal(phrases.length, lineCount);
    assert.equal(pictures.length, lineCount);
    assert.equal(new Set(pictures.map(({ url, x, y }) => `${url}:${x}:${y}`)).size, lineCount);
    for (const [index, { clip, start, end }] of phrases.entries()) {
      if (fullTrack) assert.ok((await stat(new URL(clip))).size > 1000);
      else assert.equal(clip, undefined);
      assert.ok(start < end && end <= endOfSong);
      assert.equal(phraseAt((start + end) / 2), index);
    }
    if (fullTrack) assert.ok((await stat(new URL(fullTrack))).size > 100_000);
    for (const url of new Set([cover, ...pictures.map((picture) => picture.url)])) {
      assert.ok((await stat(new URL(url))).size > 1000);
    }
  });
}

test("Shchedryk returns to the opening pictures through the sung repeats", () => {
  const { phraseAt, fullTrack } = shchedryk;
  assert.ok(fullTrack.endsWith("/solomiya/complete.mp3"));
  assert.equal(phraseAt(21.20), 9);
  assert.equal(phraseAt(21.21), 8);
  assert.equal(phraseAt(26), 10);
  assert.equal(phraseAt(34), 0);
  assert.equal(phraseAt(36), 1);
  assert.equal(phraseAt(62), 11);
  assert.equal(phraseAt(72), 1);
});

test("the Maldivy recording returns to the pictures for both repeated lines", () => {
  const { phrases, phraseAt } = novaRadist;
  assert.equal(phrases[0].start, 9.45);
  assert.equal(phrases[19].end, 102.85);
  assert.equal(phraseAt(0), 0);
  assert.equal(phraseAt(22.84), 3);
  assert.equal(phraseAt(22.85), 2);
  assert.equal(phraseAt(25.90), 3);
  assert.equal(phraseAt(29.50), 4);
  assert.equal(phraseAt(102.85), 18);
  assert.equal(phraseAt(105.65), 19);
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

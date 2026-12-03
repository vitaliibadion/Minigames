import assert from "node:assert/strict";
import test from "node:test";
import { brandsForDifficulty, filterBrands, speechNameFor } from "../games/car-logos/logos.js";
import { createQuestionGenerator } from "../games/car-logos/questions.js";
import { cleanNickname, createRecordStore, sortRecords } from "../games/car-logos/records.js";
import { createRound, formatTime, ROUND_MS } from "../games/car-logos/round.js";
import { createSpeech } from "../games/car-logos/speech.js";

const pool = Array.from({ length: 12 }, (_, index) => ({ slug: `brand-${index}`, imageId: `image-${index}` }));

test("the European, American, and full quiz pools grow cumulatively", () => {
  const brands = ["audi", "bmw", "mercedes-benz", "skoda", "ford", "jeep", "tesla", "toyota", "hyundai"]
    .map((slug) => ({ slug, imageId: slug }));
  const easy = brandsForDifficulty(brands, "easy");
  const medium = brandsForDifficulty(brands, "medium");
  assert.deepEqual(easy, brands.slice(0, 4));
  assert.deepEqual(medium, brands.slice(0, 7));
  assert.deepEqual(brandsForDifficulty(brands, "hard"), brands);
  assert.ok(createQuestionGenerator(easy)().options.every((brand) => easy.includes(brand)));
});

test("questions have four unique logos and use each correct brand before repeating", () => {
  let seed = 42;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const next = createQuestionGenerator([...pool, { slug: "alias", imageId: pool[0].imageId }, pool[3]], random);
  const positions = new Set();
  let previous;
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const seen = new Set();
    for (let i = 0; i < pool.length; i += 1) {
      const { correct, options } = next();
      assert.equal(options.length, 4);
      assert.equal(new Set(options.map(({ imageId }) => imageId)).size, 4);
      assert.equal(options.filter(({ slug }) => slug === correct.slug).length, 1);
      assert.notEqual(correct.slug, previous);
      assert.ok(!seen.has(correct.slug));
      seen.add(correct.slug);
      positions.add(options.indexOf(correct));
      previous = correct.slug;
    }
    assert.equal(seen.size, pool.length);
  }
  assert.equal(positions.size, 4);
  assert.throws(() => createQuestionGenerator(pool.slice(0, 3)));
});

test("the 60 second deadline still applies after the tab is inactive", () => {
  let now = 1000;
  const round = createRound(createQuestionGenerator(pool), () => now);
  assert.equal(formatTime(round.remaining()), "00:60");
  assert.equal(round.result(), null);
  now += ROUND_MS - 1;
  assert.equal(formatTime(round.remaining()), "00:01");
  now += 1;
  assert.equal(formatTime(round.remaining()), "00:00");
  assert.equal(round.answer(round.question.correct.slug, round.question), null);
  assert.deepEqual(round.result(), { correct: 0, answered: 0, accuracy: 0 });
});

test("scoring counts one choice per question and rejects input left over from an older question", () => {
  let now = 0;
  const round = createRound(createQuestionGenerator(pool), () => now);
  const first = round.question;
  assert.equal(round.advance(), false);
  assert.equal(round.answer(first.correct.slug, first).isCorrect, true);
  assert.equal(round.answer(first.correct.slug, first), null);
  assert.equal(round.correct, 1);
  assert.equal(round.advance(), true);
  const actual = round.question;
  assert.equal(round.answer(first.correct.slug, first), null);
  assert.equal(round.answer("unknown", actual), null);
  const wrong = actual.options.find(({ slug }) => slug !== actual.correct.slug);
  assert.equal(round.answer(wrong.slug, actual).isCorrect, false);
  now = ROUND_MS;
  assert.equal(round.advance(), false);
  assert.deepEqual(round.result(), { correct: 1, answered: 2, accuracy: 50 });
});

test("records survive reloading localStorage, rank by score and accuracy, and retain ten entries", () => {
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const store = createRecordStore(storage);
  const date = new Date("2026-01-02");
  store.setNickname("  АвтоГравець12345 ");
  assert.equal(cleanNickname("   "), "");
  const reloaded = createRecordStore(storage);
  assert.equal(reloaded.getNickname(), "АвтоГравець1");
  for (let i = 0; i < 12; i += 1) store.saveResult({ correct: 2, answered: 4, accuracy: 50 }, "Player", date);
  store.saveResult({ correct: 4, answered: 8, accuracy: 50 }, "Alex", date);
  store.saveResult({ correct: 3, answered: 3, accuracy: 100 }, "Max", date);
  store.saveResult({ correct: 4, answered: 5, accuracy: 80 }, "Mark", date);
  const best = reloaded.getRecords();
  assert.equal(best.length, 10);
  assert.deepEqual(best.slice(0, 3).map(({ nickname }) => nickname), ["Mark", "Alex", "Max"]);
  assert.deepEqual(sortRecords(best.toReversed()), best);
  assert.equal(reloaded.clear(), true);
  assert.deepEqual(store.getRecords(), []);
  const blocked = createRecordStore({ getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
  assert.deepEqual(blocked.getRecords(), []);
  assert.equal(blocked.saveResult({ correct: 1, answered: 1, accuracy: 100 }, "Mark", date), false);
});

test("speech aliases and accent-insensitive alphabetic search use brand metadata", () => {
  for (const [slug, name, pronunciation] of [
    ["bmw", "BMW", "B M W"], ["gmc", "GMC", "G M C"], ["byd", "BYD", "B Y D"],
    ["mercedes-benz", "Mercedes-Benz", "Mercedes Benz"], ["alfa-romeo", "Alfa Romeo", "Alfa Romeo"],
    ["audi", "Audi", "Audi"], ["constructor", "Constructor", "Constructor"],
  ]) assert.equal(speechNameFor({ slug, name }), pronunciation);
  const brands = [{ name: "Škoda" }, { name: "Audi Sport" }, { name: "Audi" }];
  assert.deepEqual(filterBrands(brands, " skod ", "S"), [brands[0]]);
  assert.deepEqual(filterBrands(brands, "AUDI", "S"), []);
  assert.deepEqual(filterBrands(brands, "AUDI", ""), brands.slice(1));
});

test("speech refreshes late voices, prefers a local English voice, and cancels earlier prompts", () => {
  const synthesis = new EventTarget();
  let voices = [];
  let spoken;
  let cancellations = 0;
  let failures = 0;
  Object.assign(synthesis, {
    getVoices: () => voices,
    cancel: () => { cancellations += 1; },
    speak: (utterance) => { spoken = utterance; },
  });
  class Utterance {
    constructor(text) { this.text = text; }
  }
  const speech = createSpeech(() => { failures += 1; }, { speechSynthesis: synthesis, SpeechSynthesisUtterance: Utterance });
  speech.speak({ speechName: "B M W" });
  assert.equal(spoken.lang, "en-US");
  assert.equal(spoken.text, "B M W");
  voices = [
    { lang: "uk-UA", name: "Default", localService: true, default: true },
    { lang: "en-US", name: "Neural", localService: false, default: true },
    { lang: "en-GB", name: "Enhanced", localService: true, default: false },
  ];
  synthesis.dispatchEvent(new Event("voiceschanged"));
  speech.speak({ speechName: "Audi" });
  assert.equal(cancellations, 1);
  assert.equal(spoken.voice, voices[2]);
  assert.equal(spoken.rate, .88);
  spoken.onerror({ error: "not-allowed" });
  assert.equal(failures, 1);
  speech.destroy();
  assert.equal(createSpeech(() => {}, {}).supported, false);
});

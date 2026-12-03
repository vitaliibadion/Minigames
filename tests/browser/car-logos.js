import { getPreferences, setSoundPreference } from "../../core/storage.js";
import { mount } from "../../games/car-logos/game.js";
import { brandsForDifficulty, loadBrands } from "../../games/car-logos/logos.js";
import { createRecordStore } from "../../games/car-logos/records.js";

const fixture = document.querySelector("#fixture");
const report = document.querySelector("#report");
const find = (selector) => fixture.querySelector(selector);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const oldSound = getPreferences().sound;
const memory = new Map();
const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
let cleanup;

try {
  const brands = await loadBrands();
  const spoken = [];
  let time = 0;
  setSoundPreference(true);
  cleanup = mount(fixture, { sound: { play() {} } }, {
    load: async () => brands,
    now: () => time,
    records: createRecordStore(storage),
    makeSpeech: () => ({
      supported: true,
      speak: (brand) => spoken.push(brand),
      cancel() {},
      destroy() {},
    }),
  });
  await Promise.resolve();
  assert(find("h1")?.textContent === "Car Logo Challenge", "Main menu mounted");
  assert(find('[name="logo-difficulty"]:checked').value === "easy", "Easy is the default level");
  const input = find("#logo-nickname");
  input.value = "Марк";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  find('[type="submit"]').click();
  const cards = [...fixture.querySelectorAll("[data-option]")];
  assert(cards.length === 4, "Four choices rendered");
  assert(find("[data-timer]").textContent === "00:60", "Initial timer is 00:60");
  assert(new Set(cards.map((card) => card.querySelector("img").src)).size === 4, "All images are different");
  const easyImages = new Set(brandsForDifficulty(brands, "easy").map(({ image }) => image));
  assert(cards.every((card) => easyImages.has(card.querySelector("img").src)), "Easy questions use familiar European brands");
  assert(cards.every((card) => !card.innerText.trim()), "Quiz does not render brand names before choice");
  await Promise.all(cards.map((card) => card.querySelector("img").decode()));
  const firstBrand = spoken.at(-1);
  assert(!find("[data-feedback-text]").textContent, "The spelling starts hidden");
  find('[data-action="replay"]').click();
  assert(spoken.at(-1) === firstBrand && spoken.length === 2, "Repeat speaks the current prompt again");
  assert(find("[data-feedback-text]").textContent === firstBrand.name, "Repeat shows the brand's English spelling");
  assert(find("[data-score]").textContent === "0", "Repeat leaves the score alone");
  const target = cards.find((card) => card.querySelector("img").src === firstBrand?.image);
  assert(target, "An English prompt identifies a displayed logo");
  target.click();
  target.click();
  assert(target.dataset.feedback === "correct", "Correct card is marked");
  assert(cards.every((card) => card.disabled), "Answers lock after one selection");
  assert(find("[data-score]").textContent === "1", "Double tapping only awards one point");
  await new Promise((resolve) => setTimeout(resolve, 680));
  const second = [...fixture.querySelectorAll("[data-option]")];
  assert(spoken.length === 3 && second[0] !== cards[0], "The next question starts after feedback");
  assert(!find("[data-feedback-text]").textContent, "The spelling resets for each question");
  const wrong = second.find((card) => card.querySelector("img").src !== spoken.at(-1)?.image);
  wrong.click();
  assert(wrong.dataset.feedback === "wrong" && find('[data-feedback="correct"]'), "A missed answer also highlights the right choice");
  time = 60_000;
  document.dispatchEvent(new Event("visibilitychange"));
  assert(find('[data-car-screen="result"]'), "Deadline opens the result screen");
  assert([...fixture.querySelectorAll("dd")].map((item) => item.textContent).join() === "1,2,50%", "Result totals and accuracy");
  find('[data-action="records"]').click();
  assert(find("tbody").textContent.includes("Марк") && find("tbody").textContent.includes("50%"), "Nickname and score appear in records");
  assert(createRecordStore(storage).getRecords()[0].correct === 1, "Result persists in storage");
  find('[data-action="ask-clear"]').click();
  assert(find("dialog").open, "Record clearing asks for confirmation");
  find('[data-action="cancel-clear"]').click();
  assert(find("tbody"), "Cancel preserves records");
  find('[data-action="home"]').click();
  find('[data-action="learn"]').click();
  assert(fixture.querySelectorAll("[data-brand]").length === 22, "Learn uses the same easy pool as Play");
  find('[name="logo-difficulty"][value="medium"]').click();
  assert(fixture.querySelectorAll("[data-brand]").length === 35 && find('[data-brand="ford"]'), "Medium adds US marques to Europe");
  find('[name="logo-difficulty"][value="hard"]').click();
  assert(fixture.querySelectorAll("[data-brand]").length === 435 && find('[data-brand="toyota"]'), "Hard includes the full dataset");
  const search = find("#logo-search");
  search.value = "BMW";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  const bmw = find('[data-brand="bmw"]');
  assert(bmw && !find('[data-brand="audi"]'), "Searching filters the catalog");
  assert(bmw.querySelector("img").loading === "lazy", "Catalog images are lazy loaded");
  bmw.click();
  find('[data-action="repeat-brand"]').click();
  assert(spoken.slice(-2).every(({ speechName }) => speechName === "B M W"), "Catalog speaks and repeats the English brand");
  find('[data-letter="A"]').click();
  assert(!find("[data-brand]"), "Alphabet and text filters work together");
  find('[data-action="home"]').click();
  assert(find('[name="logo-difficulty"]:checked').value === "hard", "The level is shared between Learn and Play");
  report.textContent = "PASS — difficulty, logos, repeat, spelling, score, deadline, records and catalog";
} catch (error) {
  report.textContent = `FAIL — ${error.message}`;
  throw error;
} finally {
  cleanup?.();
  setSoundPreference(oldSound);
}

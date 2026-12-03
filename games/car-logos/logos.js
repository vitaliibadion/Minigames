export const sourceLink = "https://github.com/filippofilip95/car-logos-dataset";
const directory = new URL("../../public/logos/", import.meta.url);
const europeanBrands = new Set([
  "alfa-romeo", "audi", "bentley", "bmw", "citroen", "cupra", "dacia", "ferrari", "fiat", "jaguar", "lamborghini",
  "land-rover", "mercedes-benz", "mini", "opel", "peugeot", "porsche", "renault", "seat", "skoda", "volkswagen", "volvo",
]);
const americanBrands = new Set([
  "buick", "cadillac", "chevrolet", "chrysler", "dodge", "ford", "gmc", "hummer", "jeep", "lincoln", "ram", "rivian", "tesla",
]);

export const DIFFICULTIES = [
  { id: "easy", label: "Легкий", description: "Європа" },
  { id: "medium", label: "Середній", description: "Європа + США" },
  { id: "hard", label: "Складний", description: "Усі марки" },
];

export function brandsForDifficulty(brands, level) {
  if (level === "hard") return brands;
  return brands.filter(({ slug }) => europeanBrands.has(slug) || (level === "medium" && americanBrands.has(slug)));
}

const speechNames = {
  bmw: "B M W",
  "bmw-m": "B M W M",
  bmwmini: "B M W Mini",
  gmc: "G M C",
  byd: "B Y D",
  "mercedes-benz": "Mercedes Benz",
  "mercedes-amg": "Mercedes A M G",
  "alfa-romeo": "Alfa Romeo",
  skoda: "Shkoda",
  vw: "Volkswagen",
  "9ff": "Nine F F",
};

export function speechNameFor({ name, slug }) {
  return Object.hasOwn(speechNames, slug) ? speechNames[slug] : name;
}

export function foldName(name) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function filterBrands(brands, query, letter) {
  const needle = foldName(query.trim());
  return brands.filter(({ name }) => {
    const text = foldName(name);
    return text.includes(needle) && (!letter || text.startsWith(letter.toLowerCase()));
  });
}

export async function loadBrands(signal) {
  const response = await fetch(new URL("brands.json", directory), { signal });
  if (!response.ok) throw new Error(`Логотипи не завантажилися (HTTP ${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Каталог має неправильний формат");
  const brands = data.map(({ name, slug, file, imageId }) => {
    if (typeof name !== "string" || !name.trim() || !/^[a-z0-9][a-z0-9-]*$/.test(slug ?? "")
      || !/^[\w-]+(?:\.[\w-]+)*\.(png|jpe?g|webp|gif)$/i.test(file ?? "") || !/^[0-9a-f]{64}$/.test(imageId ?? "")) {
      throw new Error("У каталозі є запис із неповними даними");
    }
    return { name, slug, imageId, image: new URL(file, directory).href, speechName: speechNameFor({ name, slug }) };
  });
  if (new Set(brands.map(({ imageId }) => imageId)).size < 4) throw new Error("У каталозі замало різних логотипів");
  return brands.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

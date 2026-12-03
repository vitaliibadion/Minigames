import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = "https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@v2.8.0/logos/";
const directory = fileURLToPath(new URL("../public/logos/", import.meta.url));
const extensions = new Map([
  [".png", /^89504e470d0a1a0a/],
  [".jpg", /^ffd8ff/],
  [".jpeg", /^ffd8ff/],
  [".webp", /^52494646........57454250/],
  [".gif", /^474946383[79]61/],
]);

async function download(url) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.arrayBuffer();
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 400));
    }
  }
}

async function currentFile(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}

function isImage(file, signature) {
  return file && file.length > 32 && signature.test(file.subarray(0, 12).toString("hex"));
}

async function replace(path, contents) {
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, contents);
  await rename(temporary, path);
}

async function sync() {
  const metadata = join(directory, "brands.json");
  if (process.argv.includes("--if-missing") && await currentFile(metadata)) return;
  const data = JSON.parse(new TextDecoder().decode(await download(`${source}data.json`)));
  if (!Array.isArray(data) || data.length < 4) throw new Error("Очікував список автомобільних марок");
  await mkdir(directory, { recursive: true });
  const brands = [];
  const slugs = new Set();
  const files = new Set();
  const failures = [];

  for (const entry of data) {
    try {
      const { name, slug, image } = entry;
      if (typeof name !== "string" || !name.trim() || !/^[a-z0-9][a-z0-9-]*$/.test(slug ?? "")) {
        throw new Error("відсутня назва або slug");
      }
      const url = new URL(image?.optimized);
      const file = decodeURIComponent(basename(url.pathname));
      const extension = file.slice(file.lastIndexOf(".")).toLowerCase();
      const signature = extensions.get(extension);
      if (!url.href.startsWith(`${source}optimized/`) || !/^[\w.-]+$/.test(file) || !signature) {
        throw new Error("непідтримувана адреса optimized-зображення");
      }
      if (slugs.has(slug) || files.has(file)) throw new Error("дубль slug або імені файлу");
      slugs.add(slug);
      files.add(file);
      brands.push({ name, slug, file, url, signature });
    } catch (error) {
      failures.push(`${entry?.slug ?? entry?.name ?? "(без назви)"} — ${error.message}`);
    }
  }

  let downloaded = 0;
  let kept = 0;
  let cursor = 0;
  const results = new Array(brands.length);
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (cursor < brands.length) {
      const index = cursor++;
      const { name, slug, file, url, signature } = brands[index];
      try {
        const path = join(directory, file);
        let contents = await currentFile(path);
        if (isImage(contents, signature)) {
          kept += 1;
        } else {
          contents = Buffer.from(await download(url));
          if (!isImage(contents, signature)) throw new Error("відповідь не містить зображення");
          await replace(path, contents);
          downloaded += 1;
        }
        results[index] = { name, slug, file, imageId: createHash("sha256").update(contents).digest("hex") };
      } catch (error) {
        failures.push(`${slug} — ${error.message}`);
      }
    }
  }));
  console.log(`Car Logos Dataset v2.8.0: завантажено ${downloaded}, уже наявні ${kept}, невдалі ${failures.length}.`);
  if (failures.length) {
    for (const failure of failures.sort()) console.error(failure);
    throw new Error("Метадані не оновлено, бо набір ще не повний. Повтори npm run sync-logos.");
  }
  const output = Buffer.from(`${JSON.stringify(results, null, 2)}\n`);
  const previous = await currentFile(metadata);
  if (!previous?.equals(output)) await replace(metadata, output);
}

sync().catch((error) => {
  console.error(`Синхронізація логотипів: ${error.message}`);
  process.exitCode = 1;
});

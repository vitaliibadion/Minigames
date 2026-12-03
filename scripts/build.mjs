import { access, cp, mkdir, readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const files = [
  "index.html", "styles.css", "app.js", "manifest.webmanifest", "service-worker.js",
  "assets", "core", "games", "public",
];
const logoDirectory = new URL("public/logos/", root);
const logos = JSON.parse(await readFile(new URL("brands.json", logoDirectory), "utf8"));
if (logos.length < 4) throw new Error("Run npm run sync-logos to populate the car logo catalog");
await Promise.all(logos.map(({ file }) => access(new URL(file, logoDirectory))));
await mkdir(output, { recursive: true });
await Promise.all(files.map((file) => cp(new URL(file, root), new URL(file, output), { recursive: true })));
console.log("Built the arcade in dist/ with " + logos.length + " local car logos.");

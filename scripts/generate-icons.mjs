import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const palette = {
  ink: [41, 38, 74, 255],
  purpleTop: [117, 100, 247, 255],
  purpleBottom: [64, 52, 173, 255],
  yellow: [255, 212, 79, 255],
  moon: [255, 241, 174, 255],
  mint: [88, 214, 177, 255],
};

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function insidePolygon(x, y, points) {
  let inside = false;
  for (let current = 0, previous = points.length - 1; current < points.length; previous = current++) {
    const [xi, yi] = points[current];
    const [xj, yj] = points[previous];
    const crosses = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function starPoints(cx, cy, outer, inner) {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 ? inner : outer;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
}

function render(size) {
  const scale = size / 512;
  const width = size;
  const height = size;
  const rows = Buffer.alloc((width * 4 + 1) * height);
  const bigStar = starPoints(168 * scale, 190 * scale, 102 * scale, 49 * scale);
  const smallStar = starPoints(168 * scale, 190 * scale, 84 * scale, 39 * scale);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    rows[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const progress = y / height;
      let color = palette.purpleTop.map((channel, index) => index === 3 ? channel : Math.round(channel + (palette.purpleBottom[index] - channel) * progress));
      const normalizedX = x / scale;
      const normalizedY = y / scale;
      const moonDistance = Math.hypot(normalizedX - 368, normalizedY - 146);
      const hillDistance = Math.hypot(normalizedX - 304, normalizedY - 650);

      if (hillDistance < 376) color = palette.ink;
      if (hillDistance < 358) color = palette.mint;
      if (moonDistance < 82) color = palette.ink;
      if (moonDistance < 68) color = palette.moon;
      if (insidePolygon(x, y, bigStar)) color = palette.ink;
      if (insidePolygon(x, y, smallStar)) color = palette.yellow;

      const offset = rowStart + 1 + x * 4;
      rows.set(color, offset);
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return png;
}

for (const [file, size] of [["icon-192.png", 192], ["icon-512.png", 512], ["apple-touch-icon.png", 180]]) {
  writeFileSync(new URL(`../assets/icons/${file}`, import.meta.url), render(size));
}

console.log("Generated PWA icons.");

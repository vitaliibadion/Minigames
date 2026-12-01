export const PALETTES = [
  { id: "rainbow", title: "Веселковий", icon: "🌈", body: "#61d9c0", belly: "#ffe47c", wing: "#bd8bff", spikes: "#ff899e", highlight: "#a1f1dc", swatch: "#69d8c0, #c294ff, #ff819e, #ffe481" },
  { id: "green", title: "Зелений", icon: "🟢", body: "#7ed385", belly: "#ffe991", wing: "#50aa78", spikes: "#fbb868", highlight: "#bcf4a2", swatch: "#a6ef96, #51b579" },
  { id: "blue", title: "Синій", icon: "🔵", body: "#79b7ff", belly: "#d8f6ff", wing: "#6d76de", spikes: "#ef9cf3", highlight: "#b1dfff", swatch: "#a7eaff, #6678e6" },
  { id: "red", title: "Червоний", icon: "🔴", body: "#ff8487", belly: "#ffe29a", wing: "#ee6193", spikes: "#ffbd68", highlight: "#ffc4af", swatch: "#ffb482, #ed578c" },
];

export const EGGS = [
  { title: "Жовте", mark: "★", light: "#ffecab", dark: "#ffb156", spot: "#d36b75" },
  { title: "Зелене", mark: "●", light: "#defca7", dark: "#77d296", spot: "#278e87" },
  { title: "Фіолетове", mark: "◆", light: "#eee0ff", dark: "#b68cf5", spot: "#8552af" },
  { title: "Блакитне", mark: "✦", light: "#e5faff", dark: "#75c3f5", spot: "#4b72cb" },
  { title: "Рожеве", mark: "♥", light: "#ffd3df", dark: "#ff8ab4", spot: "#c34d91" },
  { title: "Коралове", mark: "▲", light: "#ffc7a6", dark: "#ff786e", spot: "#c23c55" },
  { title: "Синє", mark: "✚", light: "#c0dbff", dark: "#8491ff", spot: "#5251bb" },
];

const ink = "#161735";
const tints = {
  green: [[9, 33, 25], [46, 147, 91], [193, 244, 151]],
  blue: [[16, 29, 66], [56, 117, 200], [189, 229, 255]],
  red: [[52, 18, 30], [190, 62, 54], [255, 202, 135]],
};
const tintedSprites = new Map();
let dragonImage;
let artLoading;

export function loadDragonArt() {
  if (!artLoading) {
    artLoading = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        dragonImage = image;
        resolve();
      };
      image.onerror = () => resolve();
      image.src = new URL("../../assets/dragon-rainbow.webp", import.meta.url).href;
    });
  }
  return artLoading;
}

function dragonSprite(id) {
  if (!tints[id]) return dragonImage;
  if (tintedSprites.has(id)) return tintedSprites.get(id);
  const canvas = document.createElement("canvas");
  canvas.width = dragonImage.naturalWidth;
  canvas.height = dragonImage.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return dragonImage;
  ctx.drawImage(dragonImage, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  const ramp = tints[id];
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const level = (data[i] * .28 + data[i + 1] * .54 + data[i + 2] * .18) / 255;
    const segment = level < .50 ? 0 : 1;
    const mix = level * 2 - segment;
    for (let channel = 0; channel < 3; channel += 1) {
      data[i + channel] = ramp[segment][channel] + (ramp[segment + 1][channel] - ramp[segment][channel]) * mix;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  tintedSprites.set(id, canvas);
  return canvas;
}

export function randomEggColor(occupiedColors, random = Math.random, requiredBase) {
  const all = EGGS.map((_, i) => i);
  const unused = all.filter((i) => !occupiedColors.includes(i));
  const available = unused.length ? unused : all;
  const base = requiredBase ?? available[Math.floor(random() * available.length)];
  const accents = all.filter((i) => i !== base);
  return { base, accent: accents[Math.floor(random() * accents.length)] };
}

export function eggColors({ base, accent }) {
  return { ...EGGS[base], accent: EGGS[accent].dark, spot: EGGS[accent].spot };
}

function ellipse(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function shape(ctx, points, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function paintCave(ctx, width, height) {
  ctx.save();
  ctx.scale(width / 960, height / 660);
  const night = ctx.createLinearGradient(0, 0, 0, 660);
  night.addColorStop(0, "#11152e");
  night.addColorStop(.51, "#284369");
  night.addColorStop(1, "#423164");
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, 960, 660);

  const glow = ctx.createRadialGradient(702, 300, 10, 702, 300, 554);
  glow.addColorStop(0, "#62ded564");
  glow.addColorStop(.54, "#5147ba42");
  glow.addColorStop(1, "#14172f00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 960, 660);

  shape(ctx, [[0, 481], [0, 247], [82, 317], [123, 212], [181, 275], [266, 195], [323, 287], [399, 221], [451, 303], [515, 241], [594, 200], [672, 257], [747, 182], [824, 232], [912, 172], [960, 201], [960, 530]], "#1c2a504e");
  shape(ctx, [[0, 445], [106, 415], [198, 445], [295, 418], [394, 435], [487, 396], [602, 419], [704, 389], [826, 406], [960, 385], [960, 660], [0, 660]], "#35305b");
  shape(ctx, [[0, 526], [138, 499], [293, 532], [430, 509], [518, 526], [677, 486], [770, 502], [960, 470], [960, 660], [0, 660]], "#422f60");
  shape(ctx, [[0, 0], [960, 0], [960, 252], [920, 203], [887, 133], [847, 172], [809, 114], [763, 153], [733, 80], [683, 108], [615, 66], [548, 81], [506, 53], [419, 92], [348, 71], [279, 108], [223, 76], [149, 151], [115, 113], [80, 203], [48, 167], [0, 281]], "#131730");
  shape(ctx, [[0, 0], [960, 0], [960, 81], [910, 67], [820, 101], [745, 41], [657, 58], [534, 28], [390, 52], [255, 31], [121, 76], [0, 119]], "#202045");
  shape(ctx, [[0, 589], [56, 575], [116, 615], [191, 599], [305, 650], [496, 637], [608, 651], [785, 599], [862, 608], [924, 564], [960, 577], [960, 660], [0, 660]], "#1b1b38");

  for (let i = 0; i < 50; i += 1) {
    const x = 35 + (i * 197 % 890);
    const y = 110 + (i * 59 % 481);
    ellipse(ctx, x, y, i % 4 === 0 ? 2.2 : 1.15, 1.25, i % 5 === 0 ? "#a4f3d37e" : "#c0adf34b");
  }

  for (const [x, y, size, color] of [[45, 490, 47, "#a781f5"], [94, 515, 26, "#d791fa"], [875, 459, 35, "#62dbc9"], [924, 473, 57, "#7be6d6"], [808, 522, 16, "#d38df7"], [153, 587, 14, "#a490f2"]]) {
    shape(ctx, [[x - size * .29, y], [x - size * .36, y - size * .59], [x, y - size], [x + size * .31, y - size * .58], [x + size * .27, y]], color);
    shape(ctx, [[x, y - size], [x + size * .31, y - size * .58], [x + size * .27, y], [x + size * .04, y]], "#25326365");
  }
  ctx.restore();
}

export function paintDragon(ctx, x, y, size, palette, { facing = 1, flap = 0, breath = false, young = false } = {}) {
  if (dragonImage) {
    const sprite = dragonSprite(palette.id);
    const width = size * (young ? 1.39 : 1.57);
    const height = width * dragonImage.naturalHeight / dragonImage.naturalWidth;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ellipse(ctx, -size * .11, height * .38, width * .35, size * .046, "#0b132875");
    const lift = flap * size * .031;
    ctx.drawImage(sprite, -width * .57, -height * .59 - lift, width, height);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * facing / 100, size / 100);
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ellipse(ctx, -2, 31, 44, 8, "#0b132879");
  shape(ctx, [[-19, 10], [-52, 13], [-72, 0], [-79, -16], [-60, -8], [-51, 0], [-23, -8]], palette.body, ink);
  shape(ctx, [[-77, -16], [-64, -21], [-59, -8], [-73, -6]], palette.spikes, ink);

  ctx.save();
  ctx.translate(-18, -6);
  ctx.rotate(-.08 + flap * .115);
  shape(ctx, [[6, 14], [-3, -18], [-37, -34], [-49, -30], [-42, -8], [-30, -15], [-25, 4], [-13, 0]], palette.wing, ink);
  shape(ctx, [[4, 10], [-8, -15], [-39, -28], [-35, -16], [-23, -19], [-14, -2]], palette.highlight);
  ctx.restore();

  shape(ctx, [[-28, -10], [-33, -24], [-20, -19], [-17, -34], [-4, -23], [2, -37], [13, -23]], palette.spikes, ink);
  ellipse(ctx, -8, 9, 32, 24, palette.body, ink);
  ellipse(ctx, 10, 14, 14, 17, palette.belly);
  ellipse(ctx, -18, 27, 13, 7, palette.body, ink);
  ellipse(ctx, 14, 28, 12, 7, palette.body, ink);
  ellipse(ctx, -12, 9, 9, 3.5, palette.highlight);

  shape(ctx, [[8, -27], [5, -42], [18, -38], [23, -27]], palette.belly, ink);
  shape(ctx, [[27, -29], [28, -43], [39, -36], [40, -26]], palette.belly, ink);
  ellipse(ctx, 25, -12, 25, 23, palette.body, ink);
  ellipse(ctx, 40, -3, 18, 14, palette.highlight, ink);
  ellipse(ctx, 27, -17, 8, 10, "#fff9e7", ink);
  ellipse(ctx, 30, -16, 3.7, 5.3, ink);
  ellipse(ctx, 31, -18.4, 1.2, 1.4, "#fff");
  ellipse(ctx, 48, -7, 2, 2.3, ink);
  ellipse(ctx, 25, -2, 4, 2.5, palette.spikes);
  ctx.beginPath();
  if (breath) ctx.ellipse(51, 2, 5, 4, -.18, 0, Math.PI * 2);
  else {
    ctx.moveTo(40, 4);
    ctx.quadraticCurveTo(47, 7, 53, 2);
  }
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function paintEgg(ctx, x, y, size, variant, crack = false) {
  const colors = eggColors(typeof variant === "number" ? { base: variant, accent: (variant + 3) % EGGS.length } : variant);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 48, size / 48);
  ctx.lineWidth = 2.8;
  ctx.lineJoin = "round";
  const fill = ctx.createLinearGradient(-12, -24, 21, 21);
  fill.addColorStop(0, colors.light);
  fill.addColorStop(.47, colors.dark);
  fill.addColorStop(1, colors.accent);
  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.bezierCurveTo(12, -25, 22, -5, 22, 7);
  ctx.bezierCurveTo(22, 20, 12, 25, 0, 25);
  ctx.bezierCurveTo(-12, 25, -22, 20, -22, 7);
  ctx.bezierCurveTo(-22, -5, -12, -25, 0, -25);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.stroke();
  ellipse(ctx, -7, -11, 3.8, 6, "#fff8dbad");
  ellipse(ctx, 9, 9, 5, 4, colors.spot);
  ellipse(ctx, -5, 16, 3.5, 3, colors.spot);
  ellipse(ctx, 8, -4, 3, 2, colors.spot);
  if (crack) {
    ctx.beginPath();
    ctx.moveTo(-20, 2);
    ctx.lineTo(-8, -3);
    ctx.lineTo(-3, 4);
    ctx.lineTo(5, -6);
    ctx.lineTo(10, 1);
    ctx.lineTo(20, -3);
    ctx.stroke();
  }
  ctx.restore();
}

export function paintCampfire(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 115);
  glow.addColorStop(0, "#ffcb5b93");
  glow.addColorStop(1, "#ff914500");
  ctx.fillStyle = glow;
  ctx.fillRect(-115, -115, 230, 230);
  ctx.lineWidth = 4;
  for (const [angle, color] of [[.33, "#a15a4d"], [-.33, "#c07a52"]]) {
    ctx.save();
    ctx.rotate(angle);
    ellipse(ctx, 0, 15, 44, 7, color, ink);
    ctx.restore();
  }
  const sway = Math.sin(time / 160) * 5;
  ctx.beginPath();
  ctx.moveTo(-29, 12);
  ctx.bezierCurveTo(-42, -5, -30, -27, -17, -40);
  ctx.quadraticCurveTo(-17, -25, -8, -25);
  ctx.quadraticCurveTo(11 + sway, -45, 8 + sway, -65);
  ctx.quadraticCurveTo(34, -42, 30, -24);
  ctx.quadraticCurveTo(41, 4, 24, 12);
  ctx.closePath();
  ctx.fillStyle = "#ff905b";
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.stroke();
  shape(ctx, [[-13, 11], [-19, -4], [-5, -22], [2 + sway, -10], [12, -30], [20, 0], [14, 12]], "#ffe282");
  ctx.restore();
}

export function paintBreath(ctx, fromX, fromY, toX, toY, size, time) {
  for (let i = 0; i < 12; i += 1) {
    const age = ((time / 570 + i / 12) % 1);
    const x = fromX + (toX - fromX) * age;
    const y = fromY + (toY - fromY) * age - Math.sin(Math.PI * age) * size * .20;
    const radius = size * (.024 + age * .07);
    ctx.globalAlpha = .76 * (1 - age * .68);
    ellipse(ctx, x, y, radius * 1.48, radius, i % 3 === 0 ? "#fff0a0" : "#ffac68");
  }
  ctx.globalAlpha = 1;
}

export function drawCover(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  function draw() {
    paintCave(ctx, width, height);
    paintCampfire(ctx, width * .76, height * .66, height * .22, 0);
    paintDragon(ctx, width * .44, height * .55, height * .65, PALETTES[0], { flap: 1 });
    paintEgg(ctx, width * .68, height * .79, height * .19, 2);
    paintEgg(ctx, width * .83, height * .75, height * .16, 1);
    paintEgg(ctx, width * .56, height * .83, height * .145, 0);
  }
  draw();
  if (!dragonImage) loadDragonArt().then(() => { if (dragonImage && canvas.isConnected) draw(); });
}

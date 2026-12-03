import { PICKUPS } from "./engine.js";

export const TANK_COLORS = [
  { id: "rainbow", title: "Веселковий", swatch: "#f85f7c, #faaf49, #f8de6b, #62d587, #5fd6ef, #6d79fa, #c18ced", body: "#ffe685", accent: "#fc91be" },
  { id: "green", title: "Зелений", swatch: "#bded73, #64b982", body: "#7ada8f", accent: "#d8f385" },
  { id: "blue", title: "Синій", swatch: "#9ce5ff, #637be4", body: "#71bdff", accent: "#c5eafb" },
  { id: "red", title: "Червоний", swatch: "#ffbc81, #ea5a74", body: "#fc8c88", accent: "#ffd1a0" },
];

const ink = "#181b36";
const smallTanks = [
  { body: "#fa9c60", accent: "#ffd37a" },
  { body: "#b182e8", accent: "#ebc4fa" },
];
const bossTanks = [
  { body: "#646896", accent: "#ffb36e" },
  { body: "#982854", accent: "#ff9fca" },
  { body: "#254f89", accent: "#84ecf0" },
];

function box(ctx, x, y, w, h, r, fill, stroke) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function disk(ctx, x, y, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function paintTrack(ctx, width, height) {
  const center = ctx.createLinearGradient(0, 0, width * .7, height);
  center.addColorStop(0, "#def7c3");
  center.addColorStop(1, "#9edac4");
  ctx.fillStyle = "#417a79";
  ctx.fillRect(0, 0, width, height);
  const edge = Math.max(12, Math.min(width, height) * .03);
  ctx.lineWidth = 2.4;
  box(ctx, edge, edge, width - edge * 2, height - edge * 2, 26, center, "#294d5c");

  ctx.save();
  ctx.clip();
  const grid = 33;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#4d928a35";
  ctx.beginPath();
  for (let x = edge; x < width; x += grid) {
    ctx.moveTo(x, edge);
    ctx.lineTo(x, height - edge);
  }
  for (let y = edge; y < height; y += grid) {
    ctx.moveTo(edge, y);
    ctx.lineTo(width - edge, y);
  }
  ctx.stroke();

  for (const [x, y] of [[.25, .27], [.75, .27], [.25, .73], [.75, .73]]) {
    disk(ctx, x * width, y * height, 23, "#fbffe961", "#ffffff93");
    disk(ctx, x * width, y * height, 5, "#73b7a099");
  }

  ctx.strokeStyle = "#ffffffbd";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(width / 2, edge * 2);
  ctx.lineTo(width / 2, height - edge * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  disk(ctx, width / 2, height / 2, 43, "#fffce035", "#ffffffa6");
  box(ctx, edge + 2, height * .82, width - (edge + 2) * 2, height * .113, 11, "#fcffed58");
  ctx.lineWidth = 2;
  for (const fraction of [.14, .23, .32, .41, .50, .59, .68, .77, .86]) {
    disk(ctx, width * fraction, height * .875, 2.2, "#5eaa9b60");
  }
  ctx.restore();

  const pad = edge + 7;
  for (const [x, y] of [[pad, pad], [width - pad - 22, pad], [pad, height - pad - 9], [width - pad - 22, height - pad - 9]]) {
    box(ctx, x, y, 22, 9, 3, "#fbcc6d", "#315767");
  }
}

function paintTank(ctx, tank, palette, player = false) {
  const scale = tank.radius / 18;
  ctx.save();
  ctx.translate(tank.x, tank.y + scale * 3);
  ctx.scale(scale, scale * .73);
  if (player) disk(ctx, 0, 1, 25, "#edfffa37", "#f7fff0a2");
  disk(ctx, 0, 1, 18, "#28314349");
  ctx.restore();

  ctx.save();
  ctx.translate(tank.x, tank.y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 1.65;
  let paint = palette.body;
  if (palette.id === "rainbow") {
    paint = ctx.createLinearGradient(-17, -10, 15, 11);
    palette.swatch.split(", ").forEach((color, index, list) => paint.addColorStop(index / (list.length - 1), color));
  }

  ctx.save();
  ctx.rotate(tank.angle);
  for (const track of [-15, 9]) {
    box(ctx, -19, track, 38, 6, 3, "#374451", ink);
    for (let x = -14; x < 17; x += 8) box(ctx, x, track + 1.5, 3, 3, 1.3, "#81909d");
  }
  box(ctx, -17, -10.5, 33, 21, 5.2, paint, ink);
  box(ctx, -15, -7, 5, 14, 2, palette.accent, ink);
  box(ctx, 10.5, -8, 4.7, 4, 1.3, "#fff5c3", ink);
  box(ctx, 10.5, 4, 4.7, 4, 1.3, "#fff5c3", ink);
  ctx.restore();

  ctx.rotate(tank.aim ?? tank.angle);
  if (tank.boss && (tank.model ?? 0) === 0) {
    for (const y of [-6.4, 6.4]) {
      box(ctx, 2, y - 2.6, 24, 5.2, 2.4, palette.accent, ink);
      box(ctx, 22, y - 3.2, 6, 6.4, 2, "#414c6e", ink);
    }
  } else {
    const barrel = tank.boss ? 24 : 22;
    const muzzle = tank.model === 1 ? 12 : 8.4;
    box(ctx, 2, -3.2, barrel, 6.4, 3, palette.accent, ink);
    box(ctx, barrel - 2, -muzzle / 2, 6, muzzle, 2.8, "#414c6e", ink);
  }
  disk(ctx, -1.5, 0, 8.2, palette.accent, ink);
  disk(ctx, -1.5, 0, 4, player ? "#fff6be" : "#59657e");
  if (tank.boss) {
    if (tank.model === 2) disk(ctx, -1.5, 0, 4.7, "#fef28e", ink);
    else box(ctx, -9, -1.7, 14, 3.4, 1.2, "#f7e592");
  } else if (player) {
    disk(ctx, 0, 0, 2, "#f9ffff");
  }
  ctx.restore();
}

function paintBonus(ctx, x, y, radius, kind) {
  const { color, icon } = PICKUPS[kind];
  ctx.save();
  ctx.lineWidth = 2;
  disk(ctx, x, y + 2, radius + 3, "#22254d32");
  disk(ctx, x, y, radius + 7, "#fbfff663");
  box(ctx, x - radius, y - radius, radius * 2, radius * 2, 7, color, ink);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${radius * 1.48}px system-ui, sans-serif`;
  ctx.fillText(icon, x, y + 1);
  ctx.restore();
}

function paintWarnings(ctx, world) {
  if (!world.warning) return;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#853a64";
  ctx.fillStyle = "#fbc55a81";
  ctx.setLineDash([6, 5]);
  const top = world.enemies[0].y + 21;
  const bottom = Math.min(world.height - 14, world.player.y + 32);
  for (const lane of world.warning.lanes) {
    const x = world.width * lane;
    const halfWidth = world.player.radius + 8;
    ctx.fillRect(x - halfWidth, top, halfWidth * 2, bottom - top);
    ctx.strokeRect(x - halfWidth, top, halfWidth * 2, bottom - top);
  }
  ctx.restore();
}

export function paintWorld(ctx, world, playerColor) {
  ctx.clearRect(0, 0, world.width, world.height);
  paintWarnings(ctx, world);
  for (const effect of world.puffs) {
    const duration = effect.large ? .44 : .24;
    const expansion = 1 - effect.life / duration;
    ctx.save();
    ctx.globalAlpha = (1 - expansion) * .8;
    const radius = 4 + expansion * (effect.large ? 34 : 18);
    disk(ctx, effect.x, effect.y, radius, "#ffda77");
    disk(ctx, effect.x, effect.y, radius * .55, "#fff9d8");
    ctx.restore();
  }
  for (const tank of world.enemies) paintTank(ctx, tank, tank.boss ? bossTanks[tank.model] : smallTanks[tank.drift > 0 ? 0 : 1]);
  for (const drop of world.drops) paintBonus(ctx, drop.x, drop.y, drop.radius, drop.kind);
  for (const beam of world.beams) {
    ctx.save();
    ctx.globalAlpha = beam.life / .17;
    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(beam.x, 0);
    ctx.strokeStyle = PICKUPS.laser.color;
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.strokeStyle = "#ecffff";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
  if (world.player.hp > 0) {
    ctx.save();
    if (world.shield > 0) {
      ctx.lineWidth = 3;
      disk(ctx, world.player.x, world.player.y, 29, "#8df1e885", "#147d87");
    } else if (world.player.invincible > 0) {
      ctx.lineWidth = 2;
      disk(ctx, world.player.x, world.player.y, 26, "#63d9ef6e", "#fff4b8");
      ctx.globalAlpha = .8;
    }
    paintTank(ctx, world.player, playerColor, true);
    ctx.restore();
  }
  for (const shot of world.bullets) {
    ctx.lineWidth = 1.5;
    disk(ctx, shot.x, shot.y, shot.radius, shot.color, ink);
  }
}

export function drawTanksCover(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  paintTrack(ctx, width, height);
  paintTank(ctx, { x: width * .70, y: height * .36, radius: height * .13, angle: Math.PI / 2, boss: true }, bossTanks[0]);
  paintTank(ctx, { x: width * .28, y: height * .30, radius: height * .062, angle: Math.PI / 2 }, smallTanks[1]);
  paintTank(ctx, { x: width * .45, y: height * .29, radius: height * .062, angle: Math.PI / 2 }, smallTanks[0]);
  paintTank(ctx, { x: width * .41, y: height * .74, radius: height * .107, angle: -Math.PI / 2 }, TANK_COLORS[0], true);
  paintBonus(ctx, width * .67, height * .67, height * .046, "twin");
  ctx.lineWidth = 3;
  disk(ctx, width * .41, height * .52, height * .014, "#fff787", ink);
}

export function drawTankPreview(canvas, palette) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  paintTank(ctx, { x: canvas.width * .48, y: canvas.height * .56, radius: canvas.height * .27, angle: -.53 }, palette, true);
}

export const PLAYER_HEALTH = 3;
export const LEVEL_COUNT = 3;
export const DIFFICULTIES = {
  easy: { title: "Легкий", columns: 5, extraRows: [0, 0], speed: .85, fire: 1.16 },
  medium: { title: "Середній", columns: 6, extraRows: [0, 1], speed: 1, fire: .98 },
  hard: { title: "Тяжкий", columns: 7, extraRows: [1, 1], speed: 1.16, fire: .79 },
};

const levelRows = [[2, 2], [2, 3], [3, 3]];
export const BOSSES = [
  { title: "Дует", kind: "twin", hp: 8, delay: 1.55, hint: "Стріляє двома пострілами паралельно." },
  { title: "Віяло", kind: "fan", hp: 11, delay: 1.35, hint: "Розкидає постріли в різні боки." },
  { title: "Маяк", kind: "lanes", hp: 14, delay: 1.42, hint: "Позначає смуги, а потім стріляє по них." },
];

export const WEAPONS = {
  basic: { title: "Звичайна", icon: "•", shots: [[0, 0]], delay: .32, color: "#fff38a" },
  twin: { title: "Подвійна", icon: "••", shots: [[-9, 0], [9, 0]], delay: .30, color: "#83f8ee" },
  fan: { title: "Віяло", icon: "✴", shots: [[0, -.26], [0, 0], [0, .26]], delay: .33, color: "#ffd785" },
  rapid: { title: "Швидка", icon: "ϟ", shots: [[0, 0]], delay: .16, color: "#e8acff" },
  laser: { title: "Лазер", icon: "↟", delay: .57, color: "#79f2ff" },
  spark: { title: "Іскра", icon: "✺", shots: [[0, 0]], delay: .42, color: "#ffac91", splash: 49, radius: 7 },
};

export const PERKS = {
  shield: { title: "Щит", icon: "⬡", color: "#8df1e8", duration: 10 },
  slow: { title: "Уповільнення", icon: "⌛", color: "#d9b4ff", duration: 8 },
};

export const PICKUPS = { ...WEAPONS, ...PERKS };
const bonusCycle = ["twin", "shield", "laser", "slow", "fan", "spark", "rapid"];
const baseFacing = -Math.PI / 2;
const rivalFacing = Math.PI / 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function levelEnemyCount(difficulty, level) {
  const { columns, extraRows } = DIFFICULTIES[difficulty];
  return levelRows[level].reduce((total, rows, wave) => total + (rows + extraRows[wave]) * columns, 0);
}

function playerRow(world) {
  return Math.min(world.height * .87, world.height - 29);
}

function laneBound(world, radius) {
  const margin = radius + 12;
  return [margin, world.width - margin];
}

function placeFormation(world) {
  const span = .60;
  const { columns } = DIFFICULTIES[world.difficulty];
  const { offset, depth } = world.formation;
  const spacing = Math.min(world.height * .102, 52);
  for (const tank of world.enemies) {
    tank.x = world.width * ((1 - span) / 2 + tank.column * span / (columns - 1) + offset);
    tank.y = world.height * (.13 + depth) + tank.row * spacing;
  }
}

function spawnWave(world) {
  const { columns, extraRows, fire } = DIFFICULTIES[world.difficulty];
  const rows = levelRows[world.level][world.wave] + extraRows[world.wave];
  world.formation = { offset: 0, direction: world.wave % 2 ? -1 : 1, depth: 0, wait: .88 };
  world.rivalCooldown = (1.75 - world.level * .20 - world.wave * .12) * fire;
  world.enemies = Array.from({ length: rows * columns }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      x: 0, y: 0, column, row, angle: rivalFacing, aim: rivalFacing, radius: columns === 7 ? 15 : 17,
      hp: 1, boss: false, drift: (column + row) % 2 === 0 ? 1 : -1,
    };
  });
  placeFormation(world);
}

export function createWorld(width, height, difficulty = "easy") {
  const world = {
    width, height, difficulty: Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : "easy",
    player: { x: width / 2, y: 0, radius: 20, angle: baseFacing, hp: PLAYER_HEALTH, invincible: 0, cooldown: 0 },
    enemies: [], bullets: [], puffs: [], drops: [], beams: [], warning: null,
    defeated: 0, levelDefeated: 0, elapsed: 0, level: 0, wave: 0, formation: null, rivalCooldown: 0,
    shooterCursor: 0, bossAppeared: false, bonusIndex: 0, shield: 0, slow: 0, weapon: "basic", phase: "playing",
  };
  world.player.y = playerRow(world);
  spawnWave(world);
  return world;
}

export function advanceLevel(world) {
  if (world.phase !== "level-clear" || world.level + 1 >= LEVEL_COUNT) return false;
  world.level += 1;
  world.wave = world.levelDefeated = world.shooterCursor = 0;
  world.bossAppeared = false;
  world.warning = null;
  world.bullets = [];
  world.puffs = [];
  world.drops = [];
  world.beams = [];
  world.player.x = world.width / 2;
  world.player.hp = PLAYER_HEALTH;
  world.player.invincible = world.player.cooldown = 0;
  world.phase = "playing";
  spawnWave(world);
  return true;
}

export function resizeWorld(world, width, height) {
  const scaleX = width / world.width;
  const scaleY = height / world.height;
  world.width = width;
  world.height = height;
  for (const entity of [world.player, ...world.enemies, ...world.bullets, ...world.puffs, ...world.drops, ...world.beams]) {
    entity.x *= scaleX;
    entity.y *= scaleY;
  }
  world.player.x = clamp(world.player.x, ...laneBound(world, world.player.radius));
  world.player.y = playerRow(world);
  if (!world.bossAppeared) placeFormation(world);
}

function addShot(world, { team, x, y, angle, speed, radius, color, splash }) {
  world.bullets.push({
    team, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius, color, splash, life: 7,
  });
}

function puff(world, x, y, large = false) {
  world.puffs.push({ x, y, life: large ? .44 : .24, large });
}

function damageRival(world, tank, signals) {
  if (tank.hp === 0) return;
  tank.hp -= 1;
  signals.rivalHit = true;
  puff(world, tank.x, tank.y, tank.hp === 0);
}

function movePlayer(world, input, dt, signals) {
  const player = world.player;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.invincible = Math.max(0, player.invincible - dt);
  const bounds = laneBound(world, player.radius);
  const target = Number.isFinite(input.targetX) ? input.targetX : player.x + (input.direction || 0) * 230 * dt;
  player.x = clamp(target, ...bounds);
  if (player.cooldown > 0) return;

  const weapon = WEAPONS[world.weapon];
  if (world.weapon === "laser") {
    world.beams.push({ x: player.x, y: player.y - 27, life: .17 });
    for (const tank of world.enemies) {
      if (tank.y <= player.y && Math.abs(tank.x - player.x) <= tank.radius + 5) damageRival(world, tank, signals);
    }
  } else {
    for (const [offset, angle] of weapon.shots) {
      addShot(world, {
        team: "player", x: player.x + offset, y: player.y - 28, angle: baseFacing + angle,
        speed: 415, radius: weapon.radius ?? 5, color: weapon.color, splash: weapon.splash,
      });
    }
  }
  player.cooldown = weapon.delay;
  signals.fired = true;
}

function rivalShot(world, x, y, { angle = rivalFacing, speed = 114, radius = 4.6, color = "#fd947d" } = {}) {
  addShot(world, { team: "rival", x, y, angle, speed, radius, color });
}

function moveBoss(world, dt) {
  const [boss] = world.enemies;
  if (!boss?.hp) return;
  const rules = BOSSES[world.level];
  const { speed, fire } = DIFFICULTIES[world.difficulty];
  const [left, right] = laneBound(world, boss.radius + 8);
  boss.x += boss.drift * dt * (80 + world.level * 22) * speed;
  if (boss.x < left || boss.x > right) {
    boss.x = clamp(boss.x, left, right);
    boss.drift *= -1;
  }
  if (world.warning) {
    world.warning.time -= dt;
    if (world.warning.time > 0) return;
    for (const lane of world.warning.lanes) {
      rivalShot(world, world.width * lane, boss.y + 21, { speed: 182 * speed, radius: 8, color: "#f98eca" });
    }
    world.warning = null;
    world.rivalCooldown = rules.delay * fire;
    return;
  }
  if (world.rivalCooldown > 0) return;
  const y = boss.y + boss.radius + 8;
  const alternate = world.shooterCursor % 2 !== 0;
  world.shooterCursor += 1;
  if (rules.kind === "twin") {
    const gap = alternate ? 31 : 19;
    for (const offset of [-gap, gap]) rivalShot(world, boss.x + offset, y, { speed: 138 * speed, radius: 6 });
  } else if (rules.kind === "fan") {
    const spread = alternate ? .17 : .24;
    for (const angle of [-2 * spread, -spread, 0, spread, 2 * spread]) {
      rivalShot(world, boss.x, y, { angle: rivalFacing + angle, speed: 152 * speed, radius: 5.6, color: "#f9a4df" });
    }
  } else {
    const lanes = alternate ? [.10, .36, .64, .90] : [.20, .50, .80];
    world.warning = { time: .92, lanes };
    return;
  }
  world.rivalCooldown = rules.delay * fire;
}

function moveRivals(world, dt) {
  world.rivalCooldown -= dt;
  if (world.bossAppeared) return moveBoss(world, dt);

  const squad = world.formation;
  squad.wait -= dt;
  const difficulty = DIFFICULTIES[world.difficulty];
  if (squad.wait <= 0) {
    const speed = (.10 + world.wave * .021 + world.level * .026) * difficulty.speed;
    squad.offset += squad.direction * dt * speed;
    if (Math.abs(squad.offset) > .13) {
      squad.offset = clamp(squad.offset, -.13, .13);
      squad.direction *= -1;
      squad.depth = Math.min(.13, squad.depth + .026);
    }
    placeFormation(world);
  }

  if (world.rivalCooldown <= 0) {
    const front = new Map();
    for (const tank of world.enemies) {
      if (tank.hp && (!front.has(tank.column) || front.get(tank.column).row < tank.row)) front.set(tank.column, tank);
    }
    const tanks = [...front.values()];
    if (!tanks.length) return;
    const shooter = tanks[world.shooterCursor % tanks.length];
    rivalShot(world, shooter.x, shooter.y + shooter.radius + 8, { speed: (110 + world.level * 19 + world.wave * 9) * difficulty.speed });
    world.shooterCursor += 1;
    world.rivalCooldown = (2.03 - world.level * .27 - world.wave * .14) * difficulty.fire;
  }
}

function moveShots(world, dt, enemyDt, signals) {
  world.bullets = world.bullets.filter((shot) => {
    const elapsed = shot.team === "rival" ? enemyDt : dt;
    shot.x += shot.vx * elapsed;
    shot.y += shot.vy * elapsed;
    shot.life -= elapsed;
    if (shot.life <= 0 || shot.x < 0 || shot.y < 0 || shot.x > world.width || shot.y > world.height) return false;
    const targets = shot.team === "player" ? world.enemies : [world.player];
    const hit = targets.find((tank) => tank.hp > 0 && Math.hypot(tank.x - shot.x, tank.y - shot.y) < tank.radius + shot.radius);
    if (!hit) return true;
    if (hit === world.player) {
      if (hit.invincible === 0 && world.shield === 0) {
        hit.hp -= 1;
        hit.invincible = 1.35;
        signals.playerHit = true;
        puff(world, hit.x, hit.y);
      }
    } else {
      damageRival(world, hit, signals);
      if (shot.splash) {
        puff(world, hit.x, hit.y, true);
        for (const nearby of world.enemies) {
          if (nearby !== hit && Math.hypot(nearby.x - hit.x, nearby.y - hit.y) <= shot.splash) damageRival(world, nearby, signals);
        }
      }
    }
    return false;
  });
}

function moveDrops(world, dt, signals) {
  const player = world.player;
  world.drops = world.drops.filter((drop) => {
    drop.y += dt * Math.max(97, world.height * .20);
    const nearPlayer = Math.abs(drop.y - player.y) < 27 && Math.abs(drop.x - player.x) < player.radius + drop.radius + 7;
    if (nearPlayer && player.hp > 0) {
      const { kind } = drop;
      if (PERKS[kind]) world[kind] = PERKS[kind].duration;
      else {
        world.weapon = kind;
        player.cooldown = 0;
      }
      signals.picked = kind;
      return false;
    }
    return drop.y < world.height + drop.radius;
  });
}

function removeDefeated(world) {
  const down = world.enemies.filter(({ hp }) => hp === 0);
  world.enemies = world.enemies.filter(({ hp }) => hp > 0);
  for (const tank of down) {
    if (tank.boss) continue;
    world.defeated += 1;
    world.levelDefeated += 1;
    if (world.defeated % 2 === 1) {
      const kind = bonusCycle[world.bonusIndex % bonusCycle.length];
      world.bonusIndex += 1;
      world.drops.push({ x: tank.x, y: tank.y, radius: 14, kind });
    }
  }
  return down.some(({ boss }) => boss);
}

function spawnBoss(world, signals) {
  world.bossAppeared = true;
  world.shooterCursor = 0;
  world.enemies.push({
    x: world.width * .35, y: world.height * .20, angle: rivalFacing, aim: rivalFacing,
    radius: 30 + world.level * 3, hp: BOSSES[world.level].hp, boss: true, model: world.level, drift: 1,
  });
  world.rivalCooldown = 1.5;
  signals.bossArrived = true;
}

export function stepWorld(world, input, seconds) {
  const signals = { fired: false, playerHit: false, rivalHit: false, bossArrived: false, picked: null };
  if (world.phase !== "playing") return signals;
  const dt = clamp(seconds, 0, .04);
  const enemyDt = world.slow > 0 ? dt * .46 : dt;
  world.elapsed += dt;
  world.shield = Math.max(0, world.shield - dt);
  world.slow = Math.max(0, world.slow - dt);
  movePlayer(world, input, dt, signals);
  moveRivals(world, enemyDt);
  moveShots(world, dt, enemyDt, signals);
  moveDrops(world, dt, signals);
  world.puffs = world.puffs.filter((effect) => (effect.life -= dt) > 0);
  world.beams = world.beams.filter((beam) => (beam.life -= dt) > 0);

  const defeatedBoss = removeDefeated(world);
  if (defeatedBoss) {
    world.warning = null;
    world.phase = world.level + 1 === LEVEL_COUNT ? "won" : "level-clear";
  } else if (world.player.hp === 0) world.phase = "lost";
  else if (world.enemies.length === 0) {
    if (world.wave < 1) {
      world.wave += 1;
      spawnWave(world);
    } else spawnBoss(world, signals);
  }
  return signals;
}

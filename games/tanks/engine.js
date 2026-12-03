const WAVES = [2, 3];
const COLUMNS = 3;
export const SMALL_TOTAL = WAVES.reduce((total, rows) => total + rows * COLUMNS, 0);
export const BOSS_HEALTH = 8;
export const PLAYER_HEALTH = 3;

export const WEAPONS = {
  basic: { title: "Звичайна", icon: "•", shots: [[0, 0]], delay: .32, color: "#fff38a" },
  twin: { title: "Подвійна", icon: "••", shots: [[-9, 0], [9, 0]], delay: .30, color: "#83f8ee" },
  fan: { title: "Віяло", icon: "✴", shots: [[0, -.26], [0, 0], [0, .26]], delay: .32, color: "#ffd785" },
  rapid: { title: "Швидка", icon: "ϟ", shots: [[0, 0]], delay: .15, color: "#e8acff" },
};

const bonuses = ["twin", "fan", "rapid"];
const baseFacing = -Math.PI / 2;
const rivalFacing = Math.PI / 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function playerRow(world) {
  return Math.min(world.height * .87, world.height - 29);
}

function laneBound(world, radius) {
  const margin = radius + 12;
  return [margin, world.width - margin];
}

function placeFormation(world) {
  const offset = world.formation.offset;
  const depth = world.formation.depth;
  const spacing = Math.min(world.height * .115, 57);
  for (const tank of world.enemies) {
    tank.x = world.width * (.25 + tank.column * .25 + offset);
    tank.y = world.height * (.13 + depth) + tank.row * spacing;
  }
}

function spawnWave(world) {
  const rows = WAVES[world.wave];
  world.formation = { offset: 0, direction: world.wave % 2 ? -1 : 1, depth: 0, wait: .8 };
  world.rivalCooldown = 1.8;
  world.enemies = Array.from({ length: rows * COLUMNS }, (_, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    return {
      x: 0, y: 0, column, row, angle: rivalFacing, aim: rivalFacing, radius: 17,
      hp: 1, boss: false, drift: (column + row) % 2 === 0 ? 1 : -1,
    };
  });
  placeFormation(world);
}

export function createWorld(width, height) {
  const world = {
    width, height,
    player: { x: width / 2, y: 0, radius: 20, angle: baseFacing, hp: PLAYER_HEALTH, invincible: 0, cooldown: 0 },
    enemies: [], bullets: [], puffs: [], drops: [],
    defeated: 0, elapsed: 0, wave: 0, formation: null, rivalCooldown: 0, shooterCursor: 0, bossAppeared: false,
    bonusIndex: 0, weapon: "basic", phase: "playing",
  };
  world.player.y = playerRow(world);
  spawnWave(world);
  return world;
}

export function resizeWorld(world, width, height) {
  const scaleX = width / world.width;
  const scaleY = height / world.height;
  world.width = width;
  world.height = height;
  for (const entity of [world.player, ...world.enemies, ...world.bullets, ...world.puffs, ...world.drops]) {
    entity.x *= scaleX;
    entity.y *= scaleY;
  }
  world.player.x = clamp(world.player.x, ...laneBound(world, world.player.radius));
  world.player.y = playerRow(world);
  if (!world.bossAppeared) placeFormation(world);
}

function addShot(world, { team, x, y, angle, speed, radius, color }) {
  world.bullets.push({
    team, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius, color, life: 7,
  });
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
  for (const [offset, angle] of weapon.shots) {
    addShot(world, {
      team: "player", x: player.x + offset, y: player.y - 28, angle: baseFacing + angle,
      speed: 415, radius: 5, color: weapon.color,
    });
  }
  player.cooldown = weapon.delay;
  signals.fired = true;
}

function shootRival(world, tank) {
  const offsets = tank.boss ? [-19, 19] : [0];
  for (const offset of offsets) {
    addShot(world, {
      team: "rival", x: tank.x + offset, y: tank.y + tank.radius + 8, angle: rivalFacing,
      speed: tank.boss ? 145 : 103 + world.wave * 20,
      radius: tank.boss ? 6 : 4.6, color: "#fd947d",
    });
  }
}

function moveRivals(world, dt) {
  world.rivalCooldown -= dt;
  if (world.bossAppeared) {
    const [boss] = world.enemies;
    const [left, right] = laneBound(world, boss.radius + 8);
    boss.x += boss.drift * dt * 102;
    if (boss.x < left || boss.x > right) {
      boss.x = clamp(boss.x, left, right);
      boss.drift *= -1;
    }
    if (world.rivalCooldown <= 0) {
      shootRival(world, boss);
      world.rivalCooldown = 1.35;
    }
    return;
  }

  const squad = world.formation;
  squad.wait -= dt;
  if (squad.wait <= 0) {
    const speed = (.10 + world.wave * .036 + (1 - world.enemies.length / (WAVES[world.wave] * COLUMNS)) * .05);
    squad.offset += squad.direction * dt * speed;
    if (Math.abs(squad.offset) > .16) {
      squad.offset = clamp(squad.offset, -.16, .16);
      squad.direction *= -1;
      squad.depth = Math.min(.13, squad.depth + .026);
    }
    placeFormation(world);
  }

  if (world.rivalCooldown <= 0) {
    const front = new Map();
    for (const tank of world.enemies) {
      if (!front.has(tank.column) || front.get(tank.column).row < tank.row) front.set(tank.column, tank);
    }
    const tanks = [...front.values()];
    shootRival(world, tanks[world.shooterCursor % tanks.length]);
    world.shooterCursor += 1;
    world.rivalCooldown = world.wave === 0 ? 2 : 1.55;
  }
}

function puff(world, x, y, large = false) {
  world.puffs.push({ x, y, life: large ? .44 : .24, large });
}

function moveShots(world, dt, signals) {
  world.bullets = world.bullets.filter((shot) => {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || shot.x < 0 || shot.y < 0 || shot.x > world.width || shot.y > world.height) return false;
    const targets = shot.team === "player" ? world.enemies : [world.player];
    const hit = targets.find((tank) => tank.hp > 0 && Math.hypot(tank.x - shot.x, tank.y - shot.y) < tank.radius + shot.radius);
    if (!hit) return true;
    if (hit === world.player) {
      if (hit.invincible === 0) {
        hit.hp -= 1;
        hit.invincible = 1.35;
        signals.playerHit = true;
        puff(world, hit.x, hit.y);
      }
    } else {
      hit.hp -= 1;
      signals.rivalHit = true;
      puff(world, hit.hp ? shot.x : hit.x, hit.hp ? shot.y : hit.y, hit.hp === 0);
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
      world.weapon = drop.weapon;
      player.cooldown = 0;
      signals.picked = drop.weapon;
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
    if (world.defeated % 2 === 1) {
      const weapon = bonuses[world.bonusIndex % bonuses.length];
      world.bonusIndex += 1;
      world.drops.push({ x: tank.x, y: tank.y, radius: 14, weapon });
    }
  }
  return down.some(({ boss }) => boss);
}

export function stepWorld(world, input, seconds) {
  const signals = { fired: false, playerHit: false, rivalHit: false, bossArrived: false, picked: null };
  if (world.phase !== "playing") return signals;
  const dt = clamp(seconds, 0, .04);
  world.elapsed += dt;
  movePlayer(world, input, dt, signals);
  moveRivals(world, dt);
  moveShots(world, dt, signals);
  moveDrops(world, dt, signals);
  world.puffs = world.puffs.filter((effect) => (effect.life -= dt) > 0);

  const defeatedBoss = removeDefeated(world);
  if (world.player.hp === 0) world.phase = "lost";
  else if (defeatedBoss) world.phase = "won";
  else if (world.enemies.length === 0) {
    if (world.wave < WAVES.length - 1) {
      world.wave += 1;
      spawnWave(world);
    } else {
      world.bossAppeared = true;
      world.enemies.push({
        x: world.width * .35, y: world.height * .20, angle: rivalFacing, aim: rivalFacing,
        radius: 33, hp: BOSS_HEALTH, boss: true, drift: 1,
      });
      world.rivalCooldown = 1.55;
      signals.bossArrived = true;
    }
  }
  return signals;
}

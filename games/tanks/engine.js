export const SMALL_TOTAL = 4;
export const BOSS_HEALTH = 8;
export const PLAYER_HEALTH = 3;

const startPositions = [[.50, .20], [.24, .26], [.80, .18], [.72, .29]];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function turnTowards(current, target, amount) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + clamp(delta, -amount, amount);
}

function inArena(world, tank) {
  const margin = tank.radius + 9;
  tank.x = clamp(tank.x, margin, world.width - margin);
  tank.y = clamp(tank.y, margin, world.height - margin);
}

function makeEnemy(world, boss) {
  const index = world.spawned;
  const [x, y] = boss ? [world.player.x > world.width / 2 ? .27 : .73, .17] : startPositions[index];
  return {
    x: x * world.width, y: y * world.height,
    angle: Math.PI / 2, aim: Math.PI / 2,
    radius: boss ? 33 : 17, hp: boss ? BOSS_HEALTH : 1,
    cooldown: boss ? 1.15 : 1.05 + index % 2 * .7,
    boss, drift: index % 2 ? -1 : 1, entry: boss ? .7 : .22,
  };
}

function fillWave(world) {
  while (world.enemies.length < 2 && world.spawned < SMALL_TOTAL) {
    world.enemies.push(makeEnemy(world, false));
    world.spawned += 1;
  }
}

export function createWorld(width, height) {
  const world = {
    width, height,
    player: { x: width * .50, y: height * .77, radius: 19, angle: -Math.PI / 2, targetAngle: -Math.PI / 2, hp: PLAYER_HEALTH, invincible: 0, cooldown: 0 },
    enemies: [], bullets: [], puffs: [],
    elapsed: 0, spawned: 0, defeated: 0, bossAppeared: false, phase: "playing",
  };
  fillWave(world);
  return world;
}

export function resizeWorld(world, width, height) {
  const scaleX = width / world.width;
  const scaleY = height / world.height;
  world.width = width;
  world.height = height;
  for (const entity of [world.player, ...world.enemies, ...world.bullets, ...world.puffs]) {
    entity.x *= scaleX;
    entity.y *= scaleY;
  }
  for (const tank of [world.player, ...world.enemies]) inArena(world, tank);
}

function fire(world, tank, team) {
  const angle = tank.aim ?? tank.angle;
  const speed = team === "player" ? 335 : (tank.boss ? 152 : 130);
  const reach = tank.radius + (tank.boss ? 14 : 9);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  world.bullets.push({
    team, x: tank.x + dx * reach, y: tank.y + dy * reach,
    vx: dx * speed, vy: dy * speed, radius: tank.boss ? 6 : 4.6, life: 3.2,
  });
}

function movePlayer(world, input, dt, signals) {
  const player = world.player;
  const magnitude = Math.hypot(input.x, input.y);
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.invincible = Math.max(0, player.invincible - dt);
  if (magnitude > .12) {
    const limit = Math.max(1, magnitude);
    player.targetAngle = Math.atan2(input.y, input.x);
    player.x += input.x / limit * 169 * dt;
    player.y += input.y / limit * 169 * dt;
    inArena(world, player);
  }
  player.angle = turnTowards(player.angle, player.targetAngle, 18 * dt);
  if (input.fire && player.cooldown === 0) {
    fire(world, player, "player");
    player.cooldown = .23;
    signals.fired = true;
  }
}

function moveEnemies(world, dt) {
  const player = world.player;
  for (const tank of world.enemies) {
    tank.entry = Math.max(0, tank.entry - dt);
    const dx = player.x - tank.x;
    const dy = player.y - tank.y;
    const towardsPlayer = Math.atan2(dy, dx);
    const distance = Math.hypot(dx, dy);
    const speed = tank.boss ? 36 : 52;
    const orbit = distance > (tank.boss ? 218 : 188) ? .58 : 1.82;
    const direction = towardsPlayer + tank.drift * (orbit + Math.sin(world.elapsed * 1.4) * .22);
    tank.angle = turnTowards(tank.angle, direction, 4.2 * dt);
    tank.aim = turnTowards(tank.aim, towardsPlayer, (tank.boss ? 4.6 : 3.1) * dt);
    tank.x += Math.cos(tank.angle) * speed * dt;
    tank.y += Math.sin(tank.angle) * speed * dt;
    inArena(world, tank);
    tank.cooldown -= dt;
    const aligned = Math.cos(towardsPlayer - tank.aim) > .91;
    if (tank.cooldown <= 0 && aligned && tank.entry === 0) {
      fire(world, tank, "rival");
      tank.cooldown = tank.boss ? 1.1 : 1.85;
    }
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
        hit.invincible = 1.1;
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

export function stepWorld(world, input, seconds) {
  const signals = { fired: false, playerHit: false, rivalHit: false, bossArrived: false };
  if (world.phase !== "playing") return signals;
  const dt = clamp(seconds, 0, .04);
  world.elapsed += dt;
  movePlayer(world, input, dt, signals);
  moveEnemies(world, dt);
  moveShots(world, dt, signals);
  world.puffs = world.puffs.filter((effect) => (effect.life -= dt) > 0);

  const down = world.enemies.filter(({ hp }) => hp === 0);
  world.enemies = world.enemies.filter(({ hp }) => hp > 0);
  world.defeated += down.filter(({ boss }) => !boss).length;
  if (world.player.hp === 0) world.phase = "lost";
  else if (down.some(({ boss }) => boss)) world.phase = "won";
  else if (world.defeated === SMALL_TOTAL && !world.bossAppeared) {
    world.bossAppeared = true;
    world.enemies.push(makeEnemy(world, true));
    signals.bossArrived = true;
  } else fillWave(world);
  return signals;
}

import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLevel, BOSSES, createWorld, LEVEL_COUNT, levelEnemyCount, PLAYER_HEALTH, resizeWorld, stepWorld, WEAPONS,
} from "../games/tanks/engine.js";

const idle = { direction: 0 };

function hit(world, target, team) {
  world.bullets.push({ team, x: target.x, y: target.y, vx: 0, vy: 0, radius: 5, life: 1 });
  return stepWorld(world, idle, .016);
}

function catchBonus(world, kind) {
  world.drops.push({ x: world.player.x, y: world.player.y - 27, radius: 14, kind });
  assert.equal(stepWorld(world, idle, .024).picked, kind);
}

test("the player fires without any input and stays in the same row when dragged or nudged", () => {
  const world = createWorld(650, 420);
  const start = { ...world.player };
  assert.equal(stepWorld(world, idle, .016).fired, true);
  assert.ok(world.bullets.some(({ team, vy }) => team === "player" && vy < 0));
  stepWorld(world, { targetX: 440 }, .016);
  assert.equal(world.player.x, 440);
  assert.equal(world.player.y, start.y);
  stepWorld(world, { direction: -1 }, .016);
  assert.ok(world.player.x < 440);
  stepWorld(world, { targetX: -500 }, .016);
  assert.ok(world.player.x > world.player.radius);
  assert.equal(world.player.y, start.y);
  assert.equal(world.player.angle, start.angle);
});

test("difficulty adds more enemies and makes them move and fire faster", () => {
  const modes = ["easy", "medium", "hard"];
  const worlds = modes.map((mode) => createWorld(650, 420, mode));
  assert.deepEqual(modes.map((mode) => levelEnemyCount(mode, 0)), [20, 30, 42]);
  assert.deepEqual(worlds.map((world) => world.enemies.length), [10, 12, 21]);
  assert.ok(worlds[2].rivalCooldown < worlds[1].rivalCooldown && worlds[1].rivalCooldown < worlds[0].rivalCooldown);
  for (const world of worlds) {
    world.player.cooldown = 10;
    for (let i = 0; i < 80; i += 1) stepWorld(world, idle, .016);
  }
  const [easy, medium, hard] = worlds.map((world) => world.formation.offset);
  assert.ok(easy > 0 && hard > medium && medium > easy);
});

test("each of the three levels ends with its own boss and the next level is faster", () => {
  const world = createWorld(650, 420);
  assert.equal(advanceLevel(world), false);
  let priorOffset = 0;
  let priorSpeed = 0;
  let priorCooldown = Infinity;
  for (let level = 0; level < LEVEL_COUNT; level += 1) {
    world.player.cooldown = 20;
    world.rivalCooldown = 0;
    world.formation.wait = 0;
    stepWorld(world, idle, .04);
    assert.ok(world.formation.offset > priorOffset);
    const [shot] = world.bullets;
    assert.equal(shot.team, "rival");
    assert.ok(shot.vy > priorSpeed);
    assert.ok(world.rivalCooldown < priorCooldown);
    priorOffset = world.formation.offset;
    priorSpeed = shot.vy;
    priorCooldown = world.rivalCooldown;

    const total = levelEnemyCount("easy", level);
    const firstWave = world.enemies.length;
    for (let i = 1; i <= total; i += 1) {
      assert.equal(hit(world, world.enemies[0], "player").bossArrived, i === total);
      assert.equal(world.levelDefeated, i);
      if (i === firstWave) assert.equal(world.enemies.length, total - firstWave);
    }

    const [boss] = world.enemies;
    assert.equal(boss.hp, BOSSES[level].hp);
    assert.equal(boss.model, level);
    world.bullets = [];
    world.rivalCooldown = 0;
    stepWorld(world, idle, .016);
    if (level === 0) {
      assert.equal(world.bullets.length, 2);
      assert.ok(world.bullets.every(({ vx }) => Math.abs(vx) < .001));
      const gap = world.bullets[1].x - world.bullets[0].x;
      world.bullets = [];
      world.rivalCooldown = 0;
      stepWorld(world, idle, .016);
      assert.ok(world.bullets[1].x - world.bullets[0].x > gap);
    } else if (level === 1) {
      assert.equal(world.bullets.length, 5);
      assert.ok(world.bullets[0].vx > 0 && world.bullets[4].vx < 0);
    } else {
      assert.equal(world.bullets.length, 0);
      const lanes = world.warning.lanes;
      assert.equal(lanes.length, 3);
      for (let i = 0; i < 24; i += 1) stepWorld(world, idle, .04);
      assert.equal(world.warning, null);
      assert.deepEqual(world.bullets.map(({ x }) => Math.round(x)), lanes.map((lane) => Math.round(lane * world.width)));
      world.rivalCooldown = 0;
      stepWorld(world, idle, .016);
      assert.equal(world.warning.lanes.length, 4);
    }

    world.bullets = [];
    for (let hp = BOSSES[level].hp - 1; hp >= 0; hp -= 1) {
      hit(world, boss, "player");
      assert.equal(boss.hp, hp);
      if (hp > 0) assert.equal(world.phase, "playing");
    }
    if (level + 1 < LEVEL_COUNT) {
      assert.equal(world.phase, "level-clear");
      world.player.hp = 1;
      world.weapon = "twin";
      world.shield = 4;
      assert.equal(advanceLevel(world), true);
      assert.equal(world.level, level + 1);
      assert.equal(world.player.hp, PLAYER_HEALTH);
      assert.equal(world.weapon, "twin");
      assert.equal(world.shield, 4);
      world.shield = 0;
    }
  }
  assert.equal(world.phase, "won");
  assert.equal(world.warning, null);
  assert.equal(world.defeated, 75);
  assert.equal(advanceLevel(world), false);
});

test("knocked-out enemies can drop a bonus, and catching one changes the next volley", () => {
  const world = createWorld(650, 420);
  hit(world, world.enemies[1], "player");
  const [bonus] = world.drops;
  assert.equal(bonus.kind, "twin");
  assert.equal(world.weapon, "basic");
  const before = bonus.y;
  stepWorld(world, idle, .02);
  assert.ok(bonus.y > before);
  bonus.y = world.player.y - 27;
  assert.equal(stepWorld(world, { targetX: bonus.x }, .024).picked, "twin");
  assert.equal(world.drops.length, 0);
  assert.equal(world.weapon, "twin");
  world.bullets = [];
  stepWorld(world, idle, .016);
  assert.equal(world.bullets.filter(({ team }) => team === "player").length, 2);
});

test("bonuses that fall past the lane disappear without changing the gun", () => {
  const world = createWorld(650, 420);
  world.drops.push({ x: world.player.x + 120, y: world.height + 13, radius: 14, kind: "fan" });
  assert.equal(stepWorld(world, idle, .04).picked, null);
  assert.equal(world.drops.length, 0);
  assert.equal(world.weapon, "basic");
});

test("a hit briefly prevents repeated damage, and losing three hearts ends the game", () => {
  const world = createWorld(650, 420);
  const player = world.player;
  hit(world, player, "rival");
  hit(world, player, "rival");
  assert.equal(player.hp, PLAYER_HEALTH - 1);
  for (let i = 0; i < 2; i += 1) {
    player.invincible = 0;
    hit(world, player, "rival");
  }
  assert.equal(world.phase, "lost");
  assert.equal(createWorld(650, 420).player.hp, PLAYER_HEALTH);
});

test("the falling shield protects for ten seconds and then expires", () => {
  const world = createWorld(650, 420);
  world.player.cooldown = world.rivalCooldown = 20;
  for (let i = 0; i < 3; i += 1) hit(world, world.enemies[0], "player");
  const shield = world.drops.find(({ kind }) => kind === "shield");
  assert.ok(shield);
  shield.y = world.player.y - 27;
  assert.equal(stepWorld(world, { targetX: shield.x }, .024).picked, "shield");
  assert.equal(world.shield, 10);
  hit(world, world.player, "rival");
  for (let i = 0; i < 249; i += 1) stepWorld(world, idle, .04);
  assert.ok(world.shield > 0);
  assert.equal(world.player.hp, PLAYER_HEALTH);
  stepWorld(world, idle, .04);
  assert.equal(world.shield, 0);
  assert.equal(hit(world, world.player, "rival").playerHit, true);
});

test("time slowdown affects rivals and their shots for eight seconds while the player still fires", () => {
  const normal = createWorld(650, 420);
  const slowed = createWorld(650, 420);
  slowed.weapon = "rapid";
  catchBonus(slowed, "slow");
  assert.equal(slowed.slow, 8);
  assert.equal(slowed.weapon, "rapid");
  for (const world of [normal, slowed]) {
    world.formation.wait = 0;
    world.rivalCooldown = 1;
    world.player.cooldown = 0;
    world.bullets = [{ team: "rival", x: 10, y: 120, vx: 0, vy: 100, life: 4, radius: 4 }];
    assert.equal(stepWorld(world, idle, .04).fired, true);
  }
  assert.ok(slowed.formation.offset < normal.formation.offset);
  assert.ok(slowed.bullets[0].y < normal.bullets[0].y);
  assert.ok(slowed.rivalCooldown > normal.rivalCooldown);
  slowed.player.cooldown = slowed.rivalCooldown = 20;
  for (let i = 0; i < 200; i += 1) stepWorld(slowed, idle, .04);
  assert.equal(slowed.slow, 0);
});

test("the laser pierces a column and the spark shot damages nearby tanks", () => {
  const laser = createWorld(650, 420);
  catchBonus(laser, "laser");
  const startingCount = laser.enemies.length;
  assert.equal(stepWorld(laser, idle, .016).fired, true);
  assert.equal(laser.beams.length, 1);
  assert.equal(laser.enemies.length, startingCount - 2);

  const spark = createWorld(650, 420);
  catchBonus(spark, "spark");
  const target = spark.enemies[2];
  spark.player.cooldown = 10;
  spark.bullets.push({ team: "player", x: target.x, y: target.y, vx: 0, vy: 0, life: 1, radius: 7, splash: WEAPONS.spark.splash });
  stepWorld(spark, idle, .016);
  assert.equal(spark.enemies.length, startingCount - 2);
});

test("rotating the viewport keeps the player and formation in the resized arena", () => {
  const world = createWorld(800, 420);
  resizeWorld(world, 420, 800);
  for (const tank of [world.player, ...world.enemies]) {
    assert.ok(tank.x >= tank.radius && tank.x <= world.width - tank.radius);
    assert.ok(tank.y >= tank.radius && tank.y <= world.height - tank.radius);
  }
  assert.equal(world.player.x, world.width / 2);
  assert.equal(world.player.y, world.height * .87);
});

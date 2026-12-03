import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_HEALTH, createWorld, PLAYER_HEALTH, resizeWorld, SMALL_TOTAL, stepWorld } from "../games/tanks/engine.js";

const idle = { direction: 0 };

function hit(world, target, team) {
  world.bullets.push({ team, x: target.x, y: target.y, vx: 0, vy: 0, radius: 5, life: 1 });
  return stepWorld(world, idle, .016);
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

test("two dropping formations move and fire before the boss arrives", () => {
  const world = createWorld(650, 420);
  world.player.cooldown = 10;
  assert.equal(world.enemies.length, 6);
  const first = world.enemies[0];
  const startX = first.x;
  for (let i = 0; i < 118; i += 1) stepWorld(world, idle, .016);
  assert.notEqual(first.x, startX);
  assert.ok(world.bullets.some(({ team }) => team === "rival"));
  for (let i = 1; i <= SMALL_TOTAL; i += 1) {
    assert.equal(hit(world, world.enemies[0], "player").bossArrived, i === SMALL_TOTAL);
    assert.equal(world.defeated, i);
    if (i === 6) assert.equal(world.enemies.length, 9);
  }
  const boss = world.enemies[0];
  assert.equal(boss.hp, BOSS_HEALTH);
  world.bullets = [];
  for (let i = 0; i < 100; i += 1) stepWorld(world, idle, .016);
  assert.ok(world.bullets.some(({ team, radius }) => team === "rival" && radius === 6));
  for (let hp = BOSS_HEALTH - 1; hp >= 0; hp -= 1) {
    hit(world, boss, "player");
    assert.equal(boss.hp, hp);
    assert.equal(world.phase, hp ? "playing" : "won");
  }
});

test("knocked-out enemies can drop a bonus, and catching one changes the next volley", () => {
  const world = createWorld(650, 420);
  hit(world, world.enemies[1], "player");
  const [bonus] = world.drops;
  assert.equal(bonus.weapon, "twin");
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
  world.drops.push({ x: world.player.x + 120, y: world.height + 13, radius: 14, weapon: "fan" });
  assert.equal(stepWorld(world, idle, .04).picked, null);
  assert.equal(world.drops.length, 0);
  assert.equal(world.weapon, "basic");
});

test("rival shots can end a round, but the shield prevents repeated hits at once", () => {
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

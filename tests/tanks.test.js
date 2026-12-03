import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_HEALTH, createWorld, PLAYER_HEALTH, resizeWorld, SMALL_TOTAL, stepWorld, turnTowards } from "../games/tanks/engine.js";

const idle = { x: 0, y: 0, fire: false };

function hit(world, target, team) {
  world.bullets.push({ team, x: target.x, y: target.y, vx: 0, vy: 0, radius: 5, life: 1 });
  return stepWorld(world, idle, .016);
}

test("the joystick moves and turns in all directions, and a shot leaves in the aimed direction", () => {
  const world = createWorld(650, 420);
  const { player } = world;
  const initialX = player.x;
  for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    for (let frame = 0; frame < 10; frame += 1) stepWorld(world, { x, y, fire: false }, .016);
    assert.ok(Math.abs(Math.cos(player.angle) - x) < .02);
    assert.ok(Math.abs(Math.sin(player.angle) - y) < .02);
  }
  assert.ok(Math.abs(player.x - initialX) < 1e-6);
  assert.equal(stepWorld(world, { ...idle, fire: true }, .016).fired, true);
  assert.ok(world.bullets.find(({ team }) => team === "player").vy < 0);
  assert.ok(turnTowards(Math.PI - .04, -Math.PI + .04, .1) > Math.PI);
});

test("opponents move and shoot, and the boss arrives only after all four small tanks", () => {
  const world = createWorld(650, 420);
  const first = world.enemies[0];
  const before = { x: first.x, y: first.y };
  for (let i = 0; i < 80; i += 1) stepWorld(world, idle, .016);
  assert.ok(Math.hypot(first.x - before.x, first.y - before.y) > 10);
  assert.ok(world.bullets.some(({ team }) => team === "rival"));
  for (let i = 1; i <= SMALL_TOTAL; i += 1) {
    assert.equal(hit(world, world.enemies[0], "player").bossArrived, i === SMALL_TOTAL);
    assert.equal(world.defeated, i);
  }
  const boss = world.enemies[0];
  assert.equal(boss.hp, BOSS_HEALTH);
  world.bullets = [];
  for (let i = 0; i < 84; i += 1) stepWorld(world, idle, .016);
  assert.ok(world.bullets.some(({ team, radius }) => team === "rival" && radius === 6));
  for (let hp = BOSS_HEALTH - 1; hp >= 0; hp -= 1) {
    hit(world, boss, "player");
    assert.equal(boss.hp, hp);
    assert.equal(world.phase, hp ? "playing" : "won");
  }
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

test("rotating the viewport keeps tanks inside the resized playfield", () => {
  const world = createWorld(800, 420);
  resizeWorld(world, 420, 800);
  for (const tank of [world.player, ...world.enemies]) {
    assert.ok(tank.x >= tank.radius && tank.x <= world.width - tank.radius);
    assert.ok(tank.y >= tank.radius && tank.y <= world.height - tank.radius);
  }
  assert.equal(world.player.x, world.width / 2);
});

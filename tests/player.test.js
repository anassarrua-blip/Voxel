import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlayer, playerIntersectsBlock, updatePlayer } from '../src/player.js';
import { BLOCK, World } from '../src/world.js';

function createFloorWorld() {
  const world = new World(6, 6);
  for (let x = 0; x < world.size; x += 1) {
    for (let z = 0; z < world.size; z += 1) {
      world.setBlock(x, 0, z, BLOCK.BEDROCK);
      world.setBlock(x, 1, z, BLOCK.STONE);
    }
  }
  return world;
}

function settlePlayer(world, player) {
  for (let frame = 0; frame < 120; frame += 1) {
    updatePlayer(world, player, {}, 1 / 60);
  }
}

test('gravity lands the player on a solid floor', () => {
  const world = createFloorWorld();
  const player = createPlayer({ x: 2.5, y: 4, z: 2.5 });
  settlePlayer(world, player);
  assert.equal(player.onGround, true);
  assert.ok(Math.abs(player.y - 2) < 0.05);
});

test('jumping lifts the player from the ground', () => {
  const world = createFloorWorld();
  const player = createPlayer({ x: 2.5, y: 2, z: 2.5 });
  settlePlayer(world, player);
  const previousY = player.y;
  updatePlayer(world, player, { jump: true }, 1 / 60);
  assert.equal(player.onGround, false);
  assert.ok(player.y > previousY);
  assert.ok(player.vy > 0);
});

test('solid blocks stop horizontal movement', () => {
  const world = createFloorWorld();
  world.setBlock(3, 2, 2, BLOCK.STONE);
  const player = createPlayer({ x: 2.5, y: 2, z: 2.5 });
  settlePlayer(world, player);

  for (let frame = 0; frame < 60; frame += 1) {
    updatePlayer(world, player, { backward: true, right: true }, 1 / 60);
  }

  assert.ok(player.x > 2.5);
  assert.ok(player.x <= 2.700001);
});

test('placement collision detects overlap with the player', () => {
  const player = createPlayer({ x: 2.5, y: 2, z: 2.5 });
  assert.equal(playerIntersectsBlock(player, 2, 2, 2), true);
  assert.equal(playerIntersectsBlock(player, 3, 2, 2), false);
});

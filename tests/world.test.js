import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, World, createWorld } from '../src/world.js';

test('blocks can be stored, read and removed within bounds', () => {
  const world = new World(4, 4);
  assert.equal(world.setBlock(1, 1, 1, BLOCK.STONE), true);
  assert.equal(world.getBlock(1, 1, 1), BLOCK.STONE);
  assert.equal(world.removeBlock(1, 1, 1), true);
  assert.equal(world.getBlock(1, 1, 1), BLOCK.AIR);
  assert.equal(world.removeBlock(1, 1, 1), false);
  assert.equal(world.setBlock(-1, 1, 1, BLOCK.STONE), false);
});

test('bedrock cannot be removed', () => {
  const world = new World(4, 4);
  world.setBlock(0, 0, 0, BLOCK.BEDROCK);
  assert.equal(world.removeBlock(0, 0, 0), false);
  assert.equal(world.getBlock(0, 0, 0), BLOCK.BEDROCK);
});

test('generated worlds are deterministic and provide a solid spawn', () => {
  const first = createWorld(7, 12);
  const second = createWorld(7, 12);
  assert.deepEqual([...first.blocks.entries()], [...second.blocks.entries()]);

  const spawn = first.spawn();
  const below = first.getBlock(Math.floor(spawn.x), Math.floor(spawn.y) - 1, Math.floor(spawn.z));
  assert.notEqual(below, BLOCK.AIR);
});

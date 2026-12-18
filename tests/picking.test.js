import assert from 'node:assert/strict';
import test from 'node:test';
import { pickBlock, pointInPolygon } from '../src/picking.js';
import { cubeFaces, visibleCubeFaces } from '../src/renderer.js';
import { BLOCK, World } from '../src/world.js';

const view = {
  offsetX: 400,
  offsetY: 300,
  tileWidth: 48,
  tileHeight: 24,
  blockHeight: 32,
};

test('pointInPolygon detects points inside and outside a polygon', () => {
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  assert.equal(pointInPolygon({ x: 5, y: 5 }, square), true);
  assert.equal(pointInPolygon({ x: 15, y: 5 }, square), false);
});

test('pickBlock returns the clicked face and placement normal', () => {
  const world = new World(2, 2);
  world.setBlock(0, 0, 0, BLOCK.STONE);
  const top = cubeFaces(0, 0, 0, view).find((face) => face.name === 'top');
  const point = top.points.reduce(
    (sum, corner) => ({ x: sum.x + corner.x / 4, y: sum.y + corner.y / 4 }),
    { x: 0, y: 0 },
  );

  const picked = pickBlock(world, view, point, 800, 600);
  assert.equal(picked.face, 'top');
  assert.deepEqual(picked.normal, [0, 1, 0]);
});

test('visibleCubeFaces hides faces against solid neighbors', () => {
  const world = new World(3, 3);
  world.setBlock(0, 0, 0, BLOCK.STONE);
  world.setBlock(1, 0, 0, BLOCK.STONE);

  const faces = visibleCubeFaces(world, 0, 0, 0, view);
  assert.deepEqual(faces.map((face) => face.name).sort(), ['left', 'top']);
});

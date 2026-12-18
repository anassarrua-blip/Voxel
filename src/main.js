import { createPlayer, playerIntersectsBlock, respawnPlayer, updatePlayer } from './player.js';
import { pickBlock } from './picking.js';
import { Renderer } from './renderer.js';
import { BLOCK, BLOCKS, PLACEABLE_BLOCKS, createWorld } from './world.js';

const canvas = document.querySelector('#game');
const renderer = new Renderer(canvas);
const world = createWorld(20250308);
const player = createPlayer(world.spawn());
const keys = new Set();
const mouse = { x: 0, y: 0, inside: false };
const elements = {
  coordinates: document.querySelector('#coordinates'),
  fps: document.querySelector('#fps'),
  palette: document.querySelector('#palette'),
  selectedBlock: document.querySelector('#selected-block'),
  status: document.querySelector('#status'),
};

let selectedIndex = 0;
let highlight = null;
let statusTimeout;

function currentBlock() {
  return PLACEABLE_BLOCKS[selectedIndex];
}

function updatePalette() {
  elements.selectedBlock.textContent = `${selectedIndex + 1}. ${BLOCKS[currentBlock()].name}`;
  for (const button of elements.palette.querySelectorAll('button')) {
    const active = Number(button.dataset.index) === selectedIndex;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

for (const [index, type] of PLACEABLE_BLOCKS.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.index = String(index);
  button.textContent = `${index + 1} ${BLOCKS[type].name}`;
  button.addEventListener('click', () => {
    selectedIndex = index;
    updatePalette();
  });
  elements.palette.append(button);
}

function showStatus(message) {
  window.clearTimeout(statusTimeout);
  elements.status.textContent = message;
  elements.status.classList.add('visible');
  statusTimeout = window.setTimeout(() => elements.status.classList.remove('visible'), 1400);
}

function getInput() {
  return {
    forward: keys.has('KeyW') || keys.has('ArrowUp'),
    backward: keys.has('KeyS') || keys.has('ArrowDown'),
    left: keys.has('KeyA') || keys.has('ArrowLeft'),
    right: keys.has('KeyD') || keys.has('ArrowRight'),
    jump: keys.has('Space'),
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
}

function updateHighlight() {
  highlight = mouse.inside
    ? pickBlock(world, renderer.view, mouse, renderer.width, renderer.height)
    : null;
}

function placeBlock() {
  if (!highlight) {
    return;
  }
  const [dx, dy, dz] = highlight.normal;
  const x = highlight.x + dx;
  const y = highlight.y + dy;
  const z = highlight.z + dz;
  if (!world.inBounds(x, y, z) || world.getBlock(x, y, z) !== BLOCK.AIR) {
    return;
  }
  if (playerIntersectsBlock(player, x, y, z)) {
    showStatus('Platzierung blockiert');
    return;
  }
  if (world.setBlock(x, y, z, currentBlock())) {
    showStatus(`${BLOCKS[currentBlock()].name} platziert`);
  }
}

canvas.addEventListener('mousemove', (event) => {
  const bounds = canvas.getBoundingClientRect();
  mouse.x = event.clientX - bounds.left;
  mouse.y = event.clientY - bounds.top;
  mouse.inside = true;
  updateHighlight();
});

canvas.addEventListener('mouseleave', () => {
  mouse.inside = false;
  highlight = null;
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0 && event.button !== 2) {
    return;
  }
  event.preventDefault();
  updateHighlight();

  if (event.button === 0 && highlight) {
    const type = world.getBlock(highlight.x, highlight.y, highlight.z);
    if (world.removeBlock(highlight.x, highlight.y, highlight.z)) {
      showStatus(`${BLOCKS[type].name} abgebaut`);
    } else {
      showStatus('Dieser Block ist unverwüstlich');
    }
  }

  if (event.button === 2) {
    placeBlock();
  }
  updateHighlight();
});

window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
    event.preventDefault();
  }
  keys.add(event.code);

  if (!event.repeat && event.code === 'KeyR') {
    respawnPlayer(world, player);
    showStatus('Zurück zur Spawn');
  }

  const digit = /^Digit([1-8])$/.exec(event.code);
  if (digit) {
    selectedIndex = Number(digit[1]) - 1;
    updatePalette();
  }
});

window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', () => {
  renderer.resize();
  renderer.updateCamera(player, 0, true);
});

let previousTime = performance.now();
let accumulator = 0;
let fpsElapsed = 0;
let fpsFrames = 0;
let hudElapsed = 0;

function frame(now) {
  const delta = Math.min((now - previousTime) / 1000, 0.1);
  previousTime = now;
  accumulator += delta;

  while (accumulator >= 1 / 60) {
    updatePlayer(world, player, getInput(), 1 / 60);
    accumulator -= 1 / 60;
  }

  renderer.updateCamera(player, delta);
  updateHighlight();
  renderer.render(world, highlight);

  fpsElapsed += delta;
  fpsFrames += 1;
  hudElapsed += delta;
  if (fpsElapsed >= 0.5) {
    elements.fps.textContent = `${Math.round(fpsFrames / fpsElapsed)} FPS`;
    fpsElapsed = 0;
    fpsFrames = 0;
  }
  if (hudElapsed >= 0.15) {
    elements.coordinates.textContent = `X ${player.x.toFixed(1)} · Y ${player.y.toFixed(1)} · Z ${player.z.toFixed(1)}`;
    hudElapsed = 0;
  }

  requestAnimationFrame(frame);
}

updatePalette();
renderer.updateCamera(player, 0, true);
renderer.render(world);
requestAnimationFrame(frame);

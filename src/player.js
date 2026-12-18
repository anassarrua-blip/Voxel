export const PLAYER_RADIUS = 0.3;
export const PLAYER_HEIGHT = 1.8;

const GRAVITY = 20;
const JUMP_SPEED = 7.2;
const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.5;
const EPSILON = 0.000001;

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    z: spawn.z,
    vx: 0,
    vy: 0,
    vz: 0,
    onGround: false,
  };
}

function collidesAt(world, x, y, z) {
  const minX = Math.floor(x - PLAYER_RADIUS + EPSILON);
  const maxX = Math.floor(x + PLAYER_RADIUS - EPSILON);
  const minY = Math.floor(y + EPSILON);
  const maxY = Math.floor(y + PLAYER_HEIGHT - EPSILON);
  const minZ = Math.floor(z - PLAYER_RADIUS + EPSILON);
  const maxZ = Math.floor(z + PLAYER_RADIUS - EPSILON);

  for (let blockX = minX; blockX <= maxX; blockX += 1) {
    for (let blockY = minY; blockY <= maxY; blockY += 1) {
      for (let blockZ = minZ; blockZ <= maxZ; blockZ += 1) {
        if (world.isSolid(blockX, blockY, blockZ)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function collides(world, position) {
  return collidesAt(world, position.x, position.y, position.z);
}

export function playerIntersectsBlock(player, blockX, blockY, blockZ) {
  return player.x + PLAYER_RADIUS > blockX
    && player.x - PLAYER_RADIUS < blockX + 1
    && player.y + PLAYER_HEIGHT > blockY
    && player.y < blockY + 1
    && player.z + PLAYER_RADIUS > blockZ
    && player.z - PLAYER_RADIUS < blockZ + 1;
}

export function respawnPlayer(world, player) {
  const spawn = world.spawn();
  player.x = spawn.x;
  player.y = spawn.y;
  player.z = spawn.z;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.onGround = false;
}

export function updatePlayer(world, player, input = {}, dt = 1 / 60) {
  const step = Math.min(Math.max(dt, 0), 0.05);
  if (step === 0) {
    return;
  }

  const forward = Number(Boolean(input.forward)) - Number(Boolean(input.backward));
  const right = Number(Boolean(input.right)) - Number(Boolean(input.left));
  let dx = right - forward;
  let dz = -right - forward;
  const length = Math.hypot(dx, dz);
  if (length > 0) {
    dx /= length;
    dz /= length;
  }

  const speed = input.sprint ? SPRINT_SPEED : WALK_SPEED;
  player.vx = dx * speed;
  player.vz = dz * speed;

  if (input.jump && player.onGround) {
    player.vy = JUMP_SPEED;
    player.onGround = false;
  }
  player.vy = Math.max(player.vy - GRAVITY * step, -25);

  const nextX = player.x + player.vx * step;
  if (!collidesAt(world, nextX, player.y, player.z)) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }

  const nextZ = player.z + player.vz * step;
  if (!collidesAt(world, player.x, player.y, nextZ)) {
    player.z = nextZ;
  } else {
    player.vz = 0;
  }

  const nextY = player.y + player.vy * step;
  if (!collidesAt(world, player.x, nextY, player.z)) {
    player.y = nextY;
    player.onGround = false;
  } else {
    if (player.vy < 0) {
      player.onGround = true;
    }
    player.vy = 0;
  }

  const min = PLAYER_RADIUS + 0.001;
  const max = world.size - PLAYER_RADIUS - 0.001;
  player.x = Math.min(max, Math.max(min, player.x));
  player.z = Math.min(max, Math.max(min, player.z));

  if (player.y < -5) {
    respawnPlayer(world, player);
  }
}

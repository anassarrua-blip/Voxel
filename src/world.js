export const BLOCK = Object.freeze({
  AIR: 0,
  BEDROCK: 1,
  GRASS: 2,
  DIRT: 3,
  STONE: 4,
  SAND: 5,
  WOOD: 6,
  LEAVES: 7,
  PLANKS: 8,
  GLASS: 9,
});

export const BLOCKS = Object.freeze({
  [BLOCK.AIR]: { name: 'Luft', color: '#000000', solid: false, breakable: false },
  [BLOCK.BEDROCK]: { name: 'Bettrock', color: '#484852', solid: true, breakable: false },
  [BLOCK.GRASS]: { name: 'Gras', color: '#6fa843', topColor: '#83c654', sideColor: '#8a5a33', solid: true, breakable: true },
  [BLOCK.DIRT]: { name: 'Erde', color: '#8a5a33', solid: true, breakable: true },
  [BLOCK.STONE]: { name: 'Stein', color: '#92929c', solid: true, breakable: true },
  [BLOCK.SAND]: { name: 'Sand', color: '#e2d29a', solid: true, breakable: true },
  [BLOCK.WOOD]: { name: 'Baumstamm', color: '#6b4226', topColor: '#b07a45', sideColor: '#6b4226', solid: true, breakable: true },
  [BLOCK.LEAVES]: { name: 'Blätter', color: '#2f7d32', solid: true, breakable: true },
  [BLOCK.PLANKS]: { name: 'Holzplanken', color: '#b07a45', solid: true, breakable: true },
  [BLOCK.GLASS]: { name: 'Glas', color: '#a8dce8', solid: true, breakable: true },
});

export const PLACEABLE_BLOCKS = Object.freeze([
  BLOCK.GRASS,
  BLOCK.DIRT,
  BLOCK.STONE,
  BLOCK.SAND,
  BLOCK.WOOD,
  BLOCK.LEAVES,
  BLOCK.PLANKS,
  BLOCK.GLASS,
]);

const NEIGHBORS = Object.freeze([
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]);

export function blockKey(x, y, z) {
  return `${x},${y},${z}`;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(size = 24, height = 16) {
    this.size = size;
    this.height = height;
    this.blocks = new Map();
  }

  inBounds(x, y, z) {
    return Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z)
      && x >= 0 && x < this.size
      && y >= 0 && y < this.height
      && z >= 0 && z < this.size;
  }

  getBlock(x, y, z) {
    if (y < 0) {
      return BLOCK.BEDROCK;
    }
    if (!this.inBounds(x, y, z)) {
      return BLOCK.AIR;
    }
    return this.blocks.get(blockKey(x, y, z)) ?? BLOCK.AIR;
  }

  setBlock(x, y, z, type = BLOCK.DIRT) {
    if (!this.inBounds(x, y, z) || !BLOCKS[type]) {
      return false;
    }
    const key = blockKey(x, y, z);
    if (type === BLOCK.AIR) {
      this.blocks.delete(key);
    } else {
      this.blocks.set(key, type);
    }
    return true;
  }

  removeBlock(x, y, z) {
    const type = this.getBlock(x, y, z);
    if (type === BLOCK.AIR || !BLOCKS[type].breakable) {
      return false;
    }
    return this.setBlock(x, y, z, BLOCK.AIR);
  }

  isSolid(x, y, z) {
    return BLOCKS[this.getBlock(x, y, z)]?.solid ?? false;
  }

  isVisible(x, y, z) {
    if (this.getBlock(x, y, z) === BLOCK.AIR) {
      return false;
    }
    return NEIGHBORS.some(([dx, dy, dz]) => this.getBlock(x + dx, y + dy, z + dz) === BLOCK.AIR);
  }

  highestSolidY(x, z) {
    for (let y = this.height - 1; y >= 0; y -= 1) {
      if (this.isSolid(x, y, z)) {
        return y;
      }
    }
    return -1;
  }

  spawn() {
    const x = Math.floor(this.size / 2);
    const z = Math.floor(this.size / 2);
    return {
      x: x + 0.5,
      y: this.highestSolidY(x, z) + 1,
      z: z + 0.5,
    };
  }
}

export function createWorld(seed = 1337, size = 24) {
  const world = new World(size);
  const random = mulberry32(seed);

  for (let x = 0; x < size; x += 1) {
    for (let z = 0; z < size; z += 1) {
      const elevation = Math.sin(x * 0.35) * 1.3
        + Math.cos(z * 0.3) * 1.1
        + Math.sin((x + z) * 0.18) * 0.7;
      const height = Math.max(2, Math.min(6, Math.round(3 + elevation + (random() - 0.5) * 0.6)));

      for (let y = 0; y <= height; y += 1) {
        let type = BLOCK.STONE;
        if (y === 0) {
          type = BLOCK.BEDROCK;
        } else if (y === height) {
          type = height <= 2 ? BLOCK.SAND : BLOCK.GRASS;
        } else if (y >= height - 2) {
          type = BLOCK.DIRT;
        }
        world.setBlock(x, y, z, type);
      }
    }
  }

  const trees = [];
  let attempts = 0;
  while (trees.length < 14 && attempts < 240) {
    attempts += 1;
    const x = 2 + Math.floor(random() * Math.max(1, size - 4));
    const z = 2 + Math.floor(random() * Math.max(1, size - 4));
    if (Math.abs(x - size / 2) < 3 && Math.abs(z - size / 2) < 3) {
      continue;
    }
    if (trees.some((tree) => Math.abs(tree.x - x) < 4 && Math.abs(tree.z - z) < 4)) {
      continue;
    }
    const base = world.highestSolidY(x, z);
    if (base < 2 || world.getBlock(x, base, z) !== BLOCK.GRASS) {
      continue;
    }

    const trunkHeight = 3 + Math.floor(random() * 2);
    for (let y = 0; y < trunkHeight; y += 1) {
      world.setBlock(x, base + 1 + y, z, BLOCK.WOOD);
    }

    const top = base + trunkHeight;
    for (let dy = -1; dy <= 1; dy += 1) {
      const radius = dy === 1 ? 1 : 2;
      for (let dx = -radius; dx <= radius; dx += 1) {
        for (let dz = -radius; dz <= radius; dz += 1) {
          if (Math.abs(dx) === radius && Math.abs(dz) === radius && random() < 0.65) {
            continue;
          }
          const leafX = x + dx;
          const leafY = top + dy;
          const leafZ = z + dz;
          if (world.inBounds(leafX, leafY, leafZ) && world.getBlock(leafX, leafY, leafZ) === BLOCK.AIR) {
            world.setBlock(leafX, leafY, leafZ, BLOCK.LEAVES);
          }
        }
      }
    }
    trees.push({ x, z });
  }

  return world;
}

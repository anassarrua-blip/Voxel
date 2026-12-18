import { BLOCK, BLOCKS } from './world.js';

const colorCache = new Map();

export function project(x, y, z, view) {
  return {
    x: view.offsetX + (x - z) * view.tileWidth / 2,
    y: view.offsetY + (x + z) * view.tileHeight / 2 - y * view.blockHeight,
  };
}

export function cubeFaces(x, y, z, view) {
  const point = (dx, dy, dz) => project(x + dx, y + dy, z + dz, view);
  return [
    {
      name: 'left',
      normal: [0, 0, 1],
      shade: 0.72,
      points: [point(0, 0, 1), point(1, 0, 1), point(1, 1, 1), point(0, 1, 1)],
    },
    {
      name: 'right',
      normal: [1, 0, 0],
      shade: 0.55,
      points: [point(1, 0, 0), point(1, 0, 1), point(1, 1, 1), point(1, 1, 0)],
    },
    {
      name: 'top',
      normal: [0, 1, 0],
      shade: 1.12,
      points: [point(0, 1, 0), point(1, 1, 0), point(1, 1, 1), point(0, 1, 1)],
    },
  ];
}

export function visibleCubeFaces(world, x, y, z, view) {
  return cubeFaces(x, y, z, view).filter((face) => {
    const [dx, dy, dz] = face.normal;
    return world.getBlock(x + dx, y + dy, z + dz) === BLOCK.AIR;
  });
}

export function shadeColor(color, factor) {
  const cacheKey = `${color}:${factor}`;
  if (colorCache.has(cacheKey)) {
    return colorCache.get(cacheKey);
  }

  const hex = color.replace('#', '');
  const fullHex = hex.length === 3
    ? hex.split('').map((channel) => channel + channel).join('')
    : hex;
  const value = Number.parseInt(fullHex, 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const shaded = channels.map((channel) => factor <= 1
    ? Math.round(channel * factor)
    : Math.round(channel + (255 - channel) * (factor - 1)));
  const result = `rgb(${shaded.join(', ')})`;
  colorCache.set(cacheKey, result);
  return result;
}

function drawPolygon(context, points, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x, points[index].y);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawBlock(context, world, block, view) {
  const metadata = BLOCKS[block.type];
  for (const face of visibleCubeFaces(world, block.x, block.y, block.z, view)) {
    const baseColor = face.name === 'top'
      ? metadata.topColor ?? metadata.color
      : metadata.sideColor ?? metadata.color;
    drawPolygon(
      context,
      face.points,
      shadeColor(baseColor, face.shade),
      'rgba(15, 23, 42, 0.28)',
    );
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.view = {
      offsetX: 0,
      offsetY: 0,
      tileWidth: 48,
      tileHeight: 24,
      blockHeight: 32,
    };
    this.resize();
  }

  resize() {
    const ratio = window.devicePixelRatio || 1;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  updateCamera(player, dt, immediate = false) {
    const rawView = { ...this.view, offsetX: 0, offsetY: 0 };
    const center = project(player.x, player.y + 1, player.z, rawView);
    const targetX = this.width / 2 - center.x;
    const targetY = this.height / 2 - center.y + 60;

    if (immediate || dt <= 0) {
      this.view.offsetX = targetX;
      this.view.offsetY = targetY;
      return;
    }

    const smoothing = 1 - Math.exp(-dt * 8);
    this.view.offsetX += (targetX - this.view.offsetX) * smoothing;
    this.view.offsetY += (targetY - this.view.offsetY) * smoothing;
  }

  render(world, highlight = null) {
    const context = this.context;
    const background = context.createLinearGradient(0, 0, 0, this.height);
    background.addColorStop(0, '#111827');
    background.addColorStop(1, '#243247');
    context.fillStyle = background;
    context.fillRect(0, 0, this.width, this.height);

    const blocks = [];
    for (const [key, type] of world.blocks) {
      const [x, y, z] = key.split(',').map(Number);
      if (!world.isVisible(x, y, z)) {
        continue;
      }
      const center = project(x + 0.5, y + 0.5, z + 0.5, this.view);
      if (center.x < -120 || center.x > this.width + 120 || center.y < -160 || center.y > this.height + 160) {
        continue;
      }
      blocks.push({ x, y, z, type, depth: x + y + z });
    }

    blocks.sort((a, b) => a.depth - b.depth
      || (a.x - a.z) - (b.x - b.z)
      || a.y - b.y);

    for (const block of blocks) {
      drawBlock(context, world, block, this.view);
    }

    if (highlight) {
      const face = visibleCubeFaces(world, highlight.x, highlight.y, highlight.z, this.view)
        .find((candidate) => candidate.name === highlight.face);
      if (face) {
        drawPolygon(context, face.points, 'rgba(255, 255, 255, 0.18)', '#f8fafc', 2);
      }
    }
  }
}

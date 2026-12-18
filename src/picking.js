import { project, visibleCubeFaces } from './renderer.js';

export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const currentPoint = polygon[index];
    const previousPoint = polygon[previous];
    const crosses = (currentPoint.y > point.y) !== (previousPoint.y > point.y)
      && point.x < (previousPoint.x - currentPoint.x) * (point.y - currentPoint.y)
        / (previousPoint.y - currentPoint.y) + currentPoint.x;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside;
}

export function pickBlock(world, view, point, width, height) {
  let best = null;

  for (const [key, type] of world.blocks) {
    const [x, y, z] = key.split(',').map(Number);
    if (!world.isVisible(x, y, z)) {
      continue;
    }

    const center = project(x + 0.5, y + 0.5, z + 0.5, view);
    if (center.x < -80 || center.x > width + 80 || center.y < -120 || center.y > height + 120) {
      continue;
    }

    for (const face of visibleCubeFaces(world, x, y, z, view)) {
      if (!pointInPolygon(point, face.points)) {
        continue;
      }
      const depth = x + y + z;
      if (!best || depth > best.depth || (depth === best.depth && center.y > best.screenY)) {
        best = {
          x,
          y,
          z,
          type,
          normal: face.normal,
          face: face.name,
          depth,
          screenY: center.y,
        };
      }
      break;
    }
  }

  if (!best) {
    return null;
  }
  return {
    x: best.x,
    y: best.y,
    z: best.z,
    type: best.type,
    normal: best.normal,
    face: best.face,
  };
}

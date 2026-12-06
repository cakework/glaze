export type Point = readonly [x: number, y: number];

export interface RectLike {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const EDGE_EPSILON = 1e-6;

function cross(origin: Point, a: Point, b: Point): number {
  return (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);
}

function isPointOnSegment(point: Point, a: Point, b: Point, tolerance: number): boolean {
  const [px, py] = point;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    const distX = px - a[0];
    const distY = py - a[1];
    return distX * distX + distY * distY <= tolerance * tolerance;
  }

  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / lenSq));
  const closestX = a[0] + t * dx;
  const closestY = a[1] + t * dy;
  const distX = px - closestX;
  const distY = py - closestY;
  return distX * distX + distY * distY <= tolerance * tolerance;
}

/**
 * Computes the exact 2D convex hull of `origin` and all 4 corners of `rect`
 * expanded outward by `buffer` using Andrew's monotone chain algorithm.
 */
export function computeSafePolygon(origin: Point, rect: RectLike, buffer = 2): Point[] {
  const rawPoints: Point[] = [
    origin,
    [rect.left - buffer, rect.top - buffer],
    [rect.right + buffer, rect.top - buffer],
    [rect.right + buffer, rect.bottom + buffer],
    [rect.left - buffer, rect.bottom + buffer],
  ];

  const sorted = rawPoints.slice().sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const unique: Point[] = [];
  for (const point of sorted) {
    const prev = unique[unique.length - 1];
    if (!prev || prev[0] !== point[0] || prev[1] !== point[1]) {
      unique.push(point);
    }
  }

  if (unique.length <= 2) {
    return unique;
  }

  const lower: Point[] = [];
  for (const point of unique) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: Point[] = [];
  for (let i = unique.length - 1; i >= 0; i -= 1) {
    const point = unique[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

export function isPointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  const count = polygon.length;
  if (count === 0) {
    return false;
  }
  if (count === 1) {
    return isPointOnSegment(point, polygon[0], polygon[0], EDGE_EPSILON);
  }
  if (count === 2) {
    return isPointOnSegment(point, polygon[0], polygon[1], EDGE_EPSILON);
  }

  const [px, py] = point;
  let inside = false;

  for (let i = 0, j = count - 1; i < count; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];

    if (isPointOnSegment(point, a, b, EDGE_EPSILON)) {
      return true;
    }

    const intersects =
      a[1] > py !== b[1] > py && px < ((b[0] - a[0]) * (py - a[1])) / (b[1] - a[1]) + a[0];
    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

export function isPointInRect(point: Point, rect: RectLike, buffer = 0): boolean {
  const [x, y] = point;
  return (
    x >= rect.left - buffer &&
    x <= rect.right + buffer &&
    y >= rect.top - buffer &&
    y <= rect.bottom + buffer
  );
}

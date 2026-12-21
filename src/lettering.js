import * as THREE from 'three';
import { DEVANAGARI } from './textures.js';

/**
 * Raised 3D lettering without a bundled font: the browser shapes the text on a canvas (so Devanagari
 * conjuncts and matras are correct), the glyph outlines are traced with marching squares, and the
 * resulting contours are extruded.
 *
 * Returns a geometry centred on X, sitting on y = 0, with its back face at z = 0.
 */
export function raisedText(text, { height, depth, weight = 900 }) {
  const PX = 150;
  const PAD = 24;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const font = `${weight} ${PX}px ${DEVANAGARI}`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + PAD * 2;
  canvas.height = PX * 2;
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, PAD, PX * 1.4);

  const { width: W, height: H } = canvas;
  const rgba = ctx.getImageData(0, 0, W, H).data;
  const at = (x, y) => rgba[(y * W + x) * 4 + 3] / 255;

  const loops = traceContours(at, W, H).map((l) => simplify(l, 0.45)).filter((l) => l.length > 3 && Math.abs(area(l)) > 12);
  if (!loops.length) return new THREE.BufferGeometry();

  // Glyph outlines and counters wind in opposite directions; the largest loop is always an outline
  const outerSign = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))));
  const outers = loops.filter((l) => Math.sign(area(l)) === outerSign);
  const holes = loops.filter((l) => Math.sign(area(l)) !== outerSign);
  const shapes = outers.map((points) => ({ points, size: Math.abs(area(points)), shape: new THREE.Shape(points) }));
  for (const hole of holes) {
    const owner = shapes.filter((s) => contains(s.points, hole[0])).sort((a, b) => a.size - b.size)[0];
    if (owner) owner.shape.holes.push(new THREE.Path(hole));
  }

  const geo = new THREE.ExtrudeGeometry(shapes.map((s) => s.shape), { depth: 1, bevelEnabled: false });
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const s = height / (max.y - min.y);
  geo.translate(-(min.x + max.x) / 2, -min.y, 0);
  geo.scale(s, s, depth);
  return geo;
}

/** Marching squares at the 0.5 iso-level; returns closed loops of Vector2 with y pointing up. */
function traceContours(at, W, H) {
  const next = new Map(); // edge key -> [edge key, point]
  const ISO = 0.5;
  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const a = at(x, y);
      const b = at(x + 1, y);
      const c = at(x + 1, y + 1);
      const d = at(x, y + 1);
      const code = (a > ISO) | ((b > ISO) << 1) | ((c > ISO) << 2) | ((d > ISO) << 3);
      if (code === 0 || code === 15) continue;
      const lerp = (p, q) => (ISO - p) / (q - p);
      // Edges: 0 top, 1 right, 2 bottom, 3 left. Horizontal edges get even keys, vertical odd.
      const edge = [
        () => [(y * W + x) * 2, x + lerp(a, b), y],
        () => [(y * W + x + 1) * 2 + 1, x + 1, y + lerp(b, c)],
        () => [((y + 1) * W + x) * 2, x + lerp(d, c), y + 1],
        () => [(y * W + x) * 2 + 1, x, y + lerp(a, d)],
      ];
      for (const [from, to] of SEGMENTS[code]) {
        const [k0, px, py] = edge[from]();
        next.set(k0, [edge[to]()[0], new THREE.Vector2(px, -py)]);
      }
    }
  }
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value;
    const loop = [];
    let key = start;
    while (next.has(key)) {
      const [to, p] = next.get(key);
      next.delete(key);
      loop.push(p);
      key = to;
    }
    if (key === start) loops.push(loop);
  }
  return loops;
}

// Directed segments keeping the filled side on a consistent hand (bit 0 = TL, 1 = TR, 2 = BR, 3 = BL)
const SEGMENTS = [
  [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]],
  [[2, 3]], [[2, 0]], [[0, 1], [2, 3]], [[2, 1]], [[1, 3]], [[1, 0]], [[0, 3]], [],
];

function area(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j].x * p[i].y - p[i].x * p[j].y;
  return s / 2;
}

function contains(poly, pt) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Douglas-Peucker on a closed loop, split at the point farthest from the start. */
function simplify(loop, eps) {
  let far = 0;
  loop.forEach((p, i) => { if (p.distanceToSquared(loop[0]) > loop[far].distanceToSquared(loop[0])) far = i; });
  const reduce = (pts) => {
    if (pts.length < 3) return pts;
    const a = pts[0];
    const b = pts[pts.length - 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    let worst = 0;
    let at = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs((pts[i].x - a.x) * dy - (pts[i].y - a.y) * dx) / len;
      if (d > worst) { worst = d; at = i; }
    }
    if (worst <= eps) return [a, b];
    return [...reduce(pts.slice(0, at + 1)).slice(0, -1), ...reduce(pts.slice(at))];
  };
  return [...reduce(loop.slice(0, far + 1)).slice(0, -1), ...reduce([...loop.slice(far), loop[0]]).slice(0, -1)];
}

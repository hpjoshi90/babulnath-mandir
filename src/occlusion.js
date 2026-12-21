import * as THREE from 'three';

/**
 * Coarse line-of-sight test for the heritage markers. The solid geometry is rasterised once into a bit
 * grid, after which a sight line is a walk through a few hundred bits, cheap enough to run for every
 * marker on every frame (a mesh raycast over the whole scene costs milliseconds each).
 */

const CELL = 0.6;
const HALF = 144;
const TOP = 78;
const NX = Math.ceil((HALF * 2) / CELL);
const NY = Math.ceil(TOP / CELL);

// Cut-outs and slender things do not hide a marker
const THIN = new Set([
  'toran', 'leaf', 'steel', 'steelFrame', 'paint', 'bronze', 'clearGlass', 'brass', 'bellInner', 'flame', 'lamp', 'inlay', 'dhvaja', 'tulsiFlower',
]);

export function createOcclusion(roots) {
  let bits = null;

  const mark = (x, y, z) => {
    const i = Math.floor((x + HALF) / CELL);
    const j = Math.floor(y / CELL);
    const k = Math.floor((z + HALF) / CELL);
    if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NX) return;
    const n = (k * NY + j) * NX + i;
    bits[n >> 3] |= 1 << (n & 7);
  };

  function build() {
    bits = new Uint8Array(Math.ceil((NX * NX * NY) / 8));
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const root of roots) {
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || THIN.has(o.material.name)) return;
        const { index, attributes: { position } } = o.geometry;
        const count = index ? index.count : position.count;
        const at = (n, v) => v.fromBufferAttribute(position, index ? index.getX(n) : n).applyMatrix4(o.matrixWorld);
        for (let t = 0; t < count; t += 3) {
          at(t, a);
          at(t + 1, b);
          at(t + 2, c);
          const steps = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.7)));
          for (let u = 0; u <= steps; u++) {
            for (let v = 0; v <= steps - u; v++) {
              const fu = u / steps;
              const fv = v / steps;
              const fw = 1 - fu - fv;
              mark(a.x * fw + b.x * fu + c.x * fv, a.y * fw + b.y * fu + c.y * fv, a.z * fw + b.z * fu + c.z * fv);
            }
          }
        }
      });
    }
  }

  /** True when masonry or hillside stands between `from` and `to`; both ends get some clearance. */
  function blocked(from, to, clearance = 1.1) {
    if (!bits) build();
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dy, dz);
    const step = CELL * 0.5;
    for (let s = 0.7; s < len - clearance; s += step) {
      const f = s / len;
      const i = Math.floor((from.x + dx * f + HALF) / CELL);
      const j = Math.floor((from.y + dy * f) / CELL);
      const k = Math.floor((from.z + dz * f + HALF) / CELL);
      if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NX) continue;
      const n = (k * NY + j) * NX + i;
      if (bits[n >> 3] & (1 << (n & 7))) return true;
    }
    return false;
  }

  return { blocked, prepare: () => { if (!bits) build(); } };
}

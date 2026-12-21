import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Reusable inner-core architectural props & sculptures.
 *
 * Conventions:
 *  - All builders return a THREE.Group positioned at { x, y, z } in world axes (+Z = South / road, -Z = North).
 *  - Geometry UVs are in metres; textures carry `repeat = 1 / tileSize`.
 *  - Builders emit many small meshes for readability. temple.js calls bakeStatic() per zone, which
 *    merges everything by material, so prop count does not translate into draw calls.
 */

// =============================================================================================
// Geometry & placement helpers (shared with temple.js)
// =============================================================================================

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

export function box(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) {
    const [su, sv] = dims[i >> 2];
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  return g;
}

export function cyl(rTop, rBottom, h, seg = 12, open = false) {
  return scaleUV(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open), Math.PI * 2 * Math.max(rTop, rBottom), h);
}

/** Lathe from [[radius, y], ...] ordered bottom -> top. */
export function lathe(points, seg = 16) {
  let rMax = 0;
  let len = 0;
  points.forEach(([r, y], i) => {
    rMax = Math.max(rMax, r);
    if (i) len += Math.hypot(r - points[i - 1][0], y - points[i - 1][1]);
  });
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return scaleUV(g, Math.PI * 2 * rMax, len);
}

/** Star-section fluted shaft with crisp arrises. */
export function fluted(rTop, rBottom, h, flutes = 12) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, flutes * 2, 1, true);
  const p = g.attributes.position;
  const stride = flutes * 2 + 1;
  for (let i = 0; i < p.count; i++) {
    if ((i % stride) % 2 === 1) {
      p.setX(i, p.getX(i) * 0.88);
      p.setZ(i, p.getZ(i) * 0.88);
    }
  }
  scaleUV(g, Math.PI * 2 * rBottom, h);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Colours a geometry for the shared vertex-colour `paint` material. */
export function tint(geo, hex) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function add(parent, geo, mat, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) m.scale.set(s[0], s[1], s[2]);
  else m.scale.setScalar(s);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function ellipsoid(parent, mat, r, pos, rot = {}, seg = 14) {
  return add(parent, new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))), mat, ...pos, { ...rot, s: r });
}

export function groupAt(x, y, z, name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (name) g.name = name;
  return g;
}

/**
 * Merges every static mesh below `root` into one mesh per (material, castShadow) pair.
 * Subtrees flagged `userData.dynamic` and non-mesh objects (lights) are left untouched.
 */
export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const baked = [];
  (function visit(o) {
    if (o.userData.dynamic) return;
    if (o.isMesh) {
      const key = `${o.material.uuid}|${o.castShadow}`;
      if (!buckets.has(key)) buckets.set(key, { material: o.material, cast: o.castShadow, geos: [] });
      const g = o.geometry.clone();
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      for (const name of Object.keys(g.attributes)) {
        const keep = ['position', 'normal', 'uv'].includes(name) || (name === 'color' && o.material.vertexColors);
        if (!keep) g.deleteAttribute(name);
      }
      g.morphAttributes = {};
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld));
      buckets.get(key).geos.push(g);
      baked.push(o);
    }
    o.children.forEach(visit);
  })(root);

  for (const o of baked) {
    o.geometry.dispose();
    o.removeFromParent();
  }
  for (const { material, cast, geos } of buckets.values()) {
    const m = new THREE.Mesh(mergeGeometries(geos, false), material);
    geos.forEach((g) => g.dispose());
    m.castShadow = cast;
    m.receiveShadow = true;
    m.name = `${root.name}:${material.name}`;
    root.add(m);
  }
  // Drop the now-empty placement groups
  (function prune(o) {
    [...o.children].forEach(prune);
    if (o !== root && o.isGroup && !o.userData.dynamic && o.children.length === 0) o.removeFromParent();
  })(root);
  return root;
}

// --- Nagara vocabulary -----------------------------------------------------------------------

// One side of a pancharatha plan (karna -> pratiratha -> bhadra -> pratiratha), unit half-width
const RATHA_SIDE = [
  [-0.8, 0.8], [-0.55, 0.8], [-0.55, 0.9], [-0.27, 0.9], [-0.27, 1],
  [0.27, 1], [0.27, 0.9], [0.55, 0.9], [0.55, 0.8],
];
const TRIRATHA_SIDE = [[-0.84, 0.84], [-0.42, 0.84], [-0.42, 1], [0.42, 1], [0.42, 0.84]];

/** Extrudes a stepped ratha plan through a [y, halfX, halfZ?] profile with flat, crisp faces. */
export function rathaTower(profile, { simple = false, cap = true } = {}) {
  const side = simple ? TRIRATHA_SIDE : RATHA_SIDE;
  const plan = [
    ...side.map(([a, b]) => [a, b]),
    ...side.map(([a, b]) => [b, -a]),
    ...side.map(([a, b]) => [-a, -b]),
    ...side.map(([a, b]) => [-b, a]),
  ];
  const pos = [];
  const uv = [];
  const at = ([y, hx, hz = hx], [px, pz]) => [px * hx, y, pz * hz];
  let v = 0;
  for (let i = 0; i < profile.length - 1; i++) {
    const A = profile[i];
    const B = profile[i + 1];
    const dv = Math.hypot(B[0] - A[0], B[1] - A[1]);
    let u = 0;
    for (let k = 0; k < plan.length; k++) {
      const p = plan[k];
      const q = plan[(k + 1) % plan.length];
      const a = at(A, p);
      const b = at(A, q);
      const c = at(B, q);
      const d = at(B, p);
      const du = Math.hypot((q[0] - p[0]) * A[1], (q[1] - p[1]) * (A[2] ?? A[1]));
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      uv.push(u, v, u + du, v, u + du, v + dv, u, v, u + du, v + dv, u, v + dv);
      u += du;
    }
    v += dv;
  }
  if (cap) {
    const T = profile[profile.length - 1];
    for (let k = 0; k < plan.length; k++) {
      const b = at(T, plan[k]);
      const c = at(T, plan[(k + 1) % plan.length]);
      pos.push(0, T[0], 0, ...b, ...c);
      uv.push(0, 0, b[0], b[2], c[0], c[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Curvilinear (latina) spire profile with recessed horizontal bhumi mouldings. */
export function spireProfile(h, half, topRatio, bands) {
  const w = (t) => half * (1 - (1 - topRatio) * Math.pow(t, 1.55));
  const out = [];
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 0.66) / bands;
    const t2 = (i + 1) / bands;
    out.push([t0 * h, w(t0)], [t1 * h, w(t1)], [t1 * h, w(t1) * 0.925], [t2 * h, w(t2) * 0.925]);
  }
  out.push([h, w(1)]);
  return out;
}

export function amalaka(r, h, ribs = 20, detail = 4) {
  const g = new THREE.SphereGeometry(1, ribs * detail, detail > 2 ? 10 : 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const k = r * (0.92 + 0.08 * Math.cos(Math.atan2(z, x) * ribs));
    p.setXYZ(i, x * k, p.getY(i) * h * 0.5, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const KALASH = [
  [0, 0], [0.3, 0], [0.34, 0.05], [0.16, 0.12], [0.16, 0.16], [0.4, 0.28], [0.46, 0.4], [0.36, 0.53],
  [0.14, 0.6], [0.23, 0.65], [0.1, 0.7], [0.14, 0.79], [0.08, 0.88], [0, 1],
];
export const kalash = (h, seg = 14) => lathe(KALASH.map(([r, y]) => [r * h, y * h]), seg);

const DOME = [[1, 0], [1.05, 0.1], [1.0, 0.28], [0.85, 0.5], [0.58, 0.73], [0.26, 0.9], [0.1, 1]];
export const dome = (r, h, seg = 20) => lathe(DOME.map(([a, y]) => [a * r, y * h]), seg);

/**
 * Cusped (scalloped) arch panel. Origin = springing line, centred; panel spans y 0..h, thickness t.
 */
export function scallopedArch({ w, h, t, openW, rise, foils = 7 }) {
  const a = openW * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h);
  s.lineTo(w / 2, h);
  s.lineTo(w / 2, 0);
  s.lineTo(a, 0);
  const n = foils * 5;
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI;
    const k = 0.86 + 0.14 * Math.abs(Math.sin(th * foils));
    s.lineTo(Math.cos(th) * a * k, Math.max(0.001, Math.sin(th) * rise * k));
  }
  s.lineTo(-a, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  return g;
}

/** Carved column: moulded square base, fluted shaft with ring bands, bell capital & corbel brackets. */
export function column(parent, x, y, z, { h, r = 0.34, mats, shaft = mats.cream }) {
  const g = groupAt(x, y, z);
  add(g, box(r * 3.1, 0.22, r * 3.1), mats.sandstone, 0, 0.11, 0);
  add(g, box(r * 2.7, 0.4, r * 2.7), mats.cream, 0, 0.42, 0);
  add(g, box(r * 2.95, 0.1, r * 2.95), mats.sandstone, 0, 0.67, 0);
  add(g, lathe([[r * 1.3, 0], [r * 1.42, 0.07], [r * 1.2, 0.14], [r * 1.05, 0.2]], 16), shaft, 0, 0.72, 0, { cast: false });
  const capH = 0.75;
  const shaftH = h - 0.9 - capH;
  add(g, fluted(r * 0.86, r, shaftH), shaft, 0, 0.9 + shaftH / 2, 0);
  for (const f of [0.36, 0.42, 0.92]) {
    add(g, cyl(r * 1.06, r * 1.06, 0.07, 14), mats.sandstone, 0, 0.9 + shaftH * f, 0, { cast: false });
  }
  add(g, lathe([[r * 0.86, 0], [r * 1.25, 0.1], [r * 1.3, 0.17], [r * 0.95, 0.24], [r * 1.35, 0.36]], 16), shaft, 0, h - capH, 0);
  add(g, box(r * 2.7, 0.14, r * 2.7), mats.sandstone, 0, h - 0.33, 0);
  // Corbel cross-brackets
  add(g, box(r * 4.6, 0.13, r * 1.5), mats.cream, 0, h - 0.195, 0);
  add(g, box(r * 1.5, 0.13, r * 4.6), mats.cream, 0, h - 0.195, 0);
  add(g, box(r * 5.6, 0.13, r * 1.7), mats.sandstone, 0, h - 0.065, 0);
  add(g, box(r * 1.7, 0.13, r * 5.6), mats.sandstone, 0, h - 0.065, 0);
  parent.add(g);
  return g;
}

/** Small four-pillar domed kiosk with golden finial. `w` = eave half-width-ish footprint. */
export function chhatri(parent, x, y, z, { w, h, mats }) {
  const g = groupAt(x, y, z);
  const p = w * 0.36;
  add(g, box(w, h * 0.08, w), mats.sandstone, 0, h * 0.04, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) add(g, cyl(w * 0.055, w * 0.07, h * 0.36, 8), mats.cream, sx * p, h * 0.26, sz * p);
  }
  add(g, box(w * 0.92, h * 0.05, w * 0.92), mats.cream, 0, h * 0.455, 0);
  add(g, box(w * 1.2, h * 0.045, w * 1.2), mats.sandstone, 0, h * 0.5, 0);
  add(g, dome(w * 0.45, h * 0.32), mats.cream, 0, h * 0.52, 0);
  add(g, kalash(h * 0.24, 10), mats.brass, 0, h * 0.83, 0);
  parent.add(g);
  return g;
}

/** Alpha-textured marigold + mango-leaf garland strip, hung from y = 0 at each end. */
export function toran(w, drop, { bays = 1, sag = 0 } = {}) {
  const seg = bays * (sag ? 8 : 1);
  const g = new THREE.PlaneGeometry(w, drop, seg, 1);
  g.translate(0, -drop / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (((p.getX(i) + w / 2) / w) * bays) % 1;
    p.setY(i, p.getY(i) - sag * 4 * t * (1 - t));
  }
  return scaleUV(g, Math.max(1, Math.round(w / (drop * 2))), 1);
}

const blob = (r, hex) => tint(new THREE.IcosahedronGeometry(r, 0), hex);
const ORANGE = 0xff8a0f;
const YELLOW = 0xffc414;

/** Hanging string of marigold blossoms. */
export function strand(parent, mats, x, y, z, len, r = 0.055) {
  const n = Math.max(2, Math.round(len / (r * 1.7)));
  for (let i = 0; i < n; i++) {
    add(parent, blob(r, i % 3 === 2 ? YELLOW : ORANGE), mats.paint, x, y - (i + 0.5) * (len / n), z, { ry: i, cast: false });
  }
}

/** Closed ring of marigolds, tilted via rotation options. */
export function garlandRing(parent, mats, x, y, z, rx, ry, count, r = 0.07, rot = {}) {
  const g = groupAt(x, y, z);
  g.rotation.set(rot.rx || 0, rot.ry || 0, rot.rz || 0);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    add(g, blob(r, i % 3 === 2 ? YELLOW : ORANGE), mats.paint, Math.cos(a) * rx, 0, Math.sin(a) * ry, { ry: i, cast: false });
  }
  parent.add(g);
}

/** Small clay/brass diya bowl with teardrop flame. */
export function diya(parent, x, y, z, mats, s = 1, flameMat = mats.flame) {
  add(parent, lathe([[0.03 * s, 0], [0.1 * s, 0.03 * s], [0.12 * s, 0.07 * s], [0.09 * s, 0.07 * s]], 8), mats.brass, x, y, z, { cast: false });
  add(parent, lathe([[0, 0], [0.035 * s, 0.04 * s], [0.03 * s, 0.09 * s], [0, 0.18 * s]], 6), flameMat, x, y + 0.06 * s, z, { cast: false });
}

// =============================================================================================
// 1. Babulnath Road torana gateway
// =============================================================================================
export function buildEntranceGateway({ x, y, z, textures, mats, lighting }) {
  const g = groupAt(x, y, z, 'EntranceGateway');
  const shaftH = 4.5;

  for (const side of [-1, 1]) {
    // Twin stepped pilasters: inner pair-member taller and further forward
    for (const [px, w, d, top] of [[3.55, 1.05, 1.5, shaftH], [4.62, 0.85, 1.2, shaftH - 0.25]]) {
      const cx = side * px;
      add(g, box(w + 0.35, 0.95, d + 0.35), mats.basalt, cx, 0.2, 0); // sinks below grade
      add(g, box(w + 0.2, 0.18, d + 0.2), mats.sandstone, cx, 0.76, 0);
      add(g, box(w + 0.08, 0.14, d + 0.08), mats.cream, cx, 0.92, 0);
      add(g, box(w - 0.12, top, d - 0.12), mats.sandstone, cx, 0.95 + top / 2, 0);
      for (const fz of [-1, 1]) {
        add(g, box(w * 0.52, top - 1.3, 0.1), mats.cream, cx, 0.95 + top / 2, fz * (d / 2 - 0.03), { cast: false });
        add(g, box(w * 0.2, w * 0.2, 0.08), mats.brass, cx, 0.95 + top * 0.5, fz * (d / 2 + 0.03), { rz: Math.PI / 4, cast: false });
      }
      for (const by of [0.42, top * 0.5 - 0.6, top * 0.5 + 0.6, top - 0.32]) {
        add(g, box(w + 0.06, 0.13, d + 0.06), mats.cream, cx, 0.95 + by, 0);
      }
      add(g, box(w + 0.22, 0.16, d + 0.22), mats.sandstone, cx, 0.95 + top - 0.1, 0);
    }
    chhatri(g, side * 4.1, 6.75, 0, { w: 1.7, h: 2.5, mats });
    strand(g, mats, side * 3.02, 5.3, 0.82, 2.2, 0.075);
    strand(g, mats, side * 4.08, 5.3, 0.82, 1.7, 0.075);

    // Brass bracket lantern
    add(g, box(0.07, 0.07, 0.7), mats.brass, side * 3.55, 4.55, 1.05, { cast: false });
    add(g, cyl(0.012, 0.012, 0.35, 4), mats.brass, side * 3.55, 4.36, 1.34, { cast: false });
    add(g, lathe([[0.2, 0], [0.13, 0.1], [0.04, 0.18]], 8), mats.brass, side * 3.55, 4.02, 1.34, { cast: false });
    add(g, cyl(0.15, 0.11, 0.36, 8), mats.lamp, side * 3.55, 3.84, 1.34, { cast: false });
    add(g, cyl(0.13, 0.07, 0.08, 8), mats.brass, side * 3.55, 3.63, 1.34, { cast: false });
  }

  // Scalloped central archway between pilasters
  add(g, scallopedArch({ w: 6.1, h: 2.35, t: 0.9, openW: 5.9, rise: 1.95, foils: 9 }), mats.sandstone, 0, 3.5, 0);
  add(g, scallopedArch({ w: 6.1, h: 2.35, t: 1.06, openW: 6.08, rise: 2.12, foils: 9 }), mats.cream, 0, 3.5, 0, { cast: false });
  for (const side of [-1, 1]) {
    add(g, new THREE.TorusGeometry(0.24, 0.05, 6, 18), mats.brass, side * 2.45, 5.35, 0.56, { cast: false });
    ellipsoid(g, mats.brass, [0.12, 0.12, 0.05], [side * 2.45, 5.35, 0.56], {}, 10);
  }

  // Entablature: stacked mouldings + dentil brackets
  add(g, box(10.5, 0.24, 1.6), mats.cream, 0, 5.95, 0);
  add(g, box(10.2, 0.34, 1.4), mats.sandstone, 0, 6.22, 0);
  add(g, box(10.9, 0.18, 1.95), mats.cream, 0, 6.48, 0);
  add(g, box(10.6, 0.18, 1.75), mats.sandstone, 0, 6.66, 0);
  for (let i = 0; i < 21; i++) {
    for (const fz of [-1, 1]) add(g, box(0.16, 0.2, 0.18), mats.cream, -5 + i * 0.5, 6.29, fz * 0.78, { cast: false });
  }

  // Attic with Devanagari plaque and curved shoulders
  add(g, box(5.7, 1.65, 1.1), mats.sandstone, 0, 7.55, 0);
  add(g, box(6.0, 0.16, 1.35), mats.cream, 0, 8.42, 0);
  for (const side of [-1, 1]) add(g, box(0.4, 1.75, 1.25), mats.cream, side * 2.75, 7.6, 0);
  add(g, box(5.02, 1.38, 0.1), mats.brass, 0, 7.55, 0.57, { cast: false });
  add(g, new THREE.PlaneGeometry(4.86, 1.215), mats.signboard, 0, 7.55, 0.63, { cast: false });

  chhatri(g, 0, 8.5, 0, { w: 2.5, h: 3.2, mats });
  for (const side of [-1, 1]) add(g, kalash(0.75, 10), mats.brass, side * 2.6, 8.5, 0);

  // Marigold torans: straight over the arch, swagged under the entablature
  add(g, toran(5.9, 1.0), mats.toran, 0, 5.72, 0.62, { cast: false });
  add(g, toran(10.2, 0.62, { bays: 4, sag: 0.24 }), mats.toran, 0, 6.42, 1.0, { cast: false });

  const light = new THREE.PointLight(0xff9e3d, 0, 26, 1.5);
  light.position.set(0, 4.4, 3.2);
  g.add(light);
  lighting.registerAartiLight(light, 42);
  return g;
}

// =============================================================================================
// 2. Flower / bilva-patra bazaar
// =============================================================================================
// Eight stalls inside the z = 24..54 bazaar strip. Spacing dodges the gateway (z ~ 47.6) and the
// OSM apartment footprints that overlap parts of the strip (353761103 to the west, 353761011 to the east).
const STALLS = [
  { x: -3.6, z: 53.8, side: 1 }, { x: -3.6, z: 50.2, side: 1 },
  { x: -3.3, z: 44.4, side: 1 }, { x: -3.0, z: 40.4, side: 1 },
  { x: 7.5, z: 44.4, side: -1 }, { x: 7.5, z: 40.4, side: -1 },
  { x: 7.4, z: 36.4, side: -1 }, { x: 7.4, z: 32.4, side: -1 },
];
const AWNINGS = [0xe8621d, 0xc62c22, 0xf2a21b, 0x2f8048];

function flowerHeap(parent, mats, x, y, z, r, colors, count, br) {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const a = i * 2.39996;
    const rr = Math.sqrt(t) * r;
    add(parent, blob(br, colors[i % colors.length]), mats.paint, x + Math.cos(a) * rr, y + (1 - t) * r * 0.55, z + Math.sin(a) * rr, { rx: i, ry: i * 2, cast: false });
  }
}

function basket(parent, mats, x, y, z, kind) {
  const r = 0.25;
  add(parent, tint(lathe([[0, 0], [r * 0.72, 0], [r * 0.98, 0.17], [r * 1.08, 0.18], [r * 1.0, 0.21], [r * 0.88, 0.17]], 12), 0xa8743a), mats.paint, x, y, z, { cast: false });
  add(parent, tint(cyl(r * 0.93, r * 0.87, 0.035, 12), 0x7d5226), mats.paint, x, y + 0.09, z, { cast: false });
  const top = y + 0.18;
  if (kind === 'marigold') flowerHeap(parent, mats, x, top, z, r, [ORANGE, ORANGE, YELLOW], 16, 0.075);
  else if (kind === 'yellow') flowerHeap(parent, mats, x, top, z, r, [YELLOW, 0xffd84a], 16, 0.075);
  else if (kind === 'hibiscus') flowerHeap(parent, mats, x, top, z, r, [0xd3122a, 0xe8283c, 0xb30d22], 15, 0.075);
  else if (kind === 'coconut') flowerHeap(parent, mats, x, top + 0.02, z, r * 0.78, [0x6b4526, 0x7d5430], 6, 0.13);
  else {
    // Bilva-patra: layered trifoliate leaves
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const rr = Math.sqrt((i + 0.5) / 26) * r * 0.95;
      const leaf = tint(new THREE.CircleGeometry(0.095, 5), i % 3 ? 0x2f8a3d : 0x57a845);
      add(parent, leaf, mats.paint, x + Math.cos(a) * rr, top + 0.02 + (1 - rr / r) * 0.12, z + Math.sin(a) * rr, { rx: -1.25 + (i % 3) * 0.25, rz: a, s: [0.6, 1, 1], cast: false });
    }
  }
}

export function buildFlowerStalls({ getTerrainHeight, textures, mats, lighting }) {
  const g = groupAt(0, 0, 0, 'FlowerStalls');
  const wood = 0x6e472b;
  const woodDark = 0x4b2e1b;
  const kinds = ['marigold', 'hibiscus', 'yellow', 'bilva', 'coconut'];

  STALLS.forEach((s, i) => {
    // Seat on the lowest footprint corner so nothing floats on the slope
    let sy = Infinity;
    for (const dx of [-0.8, 0.8]) for (const dz of [-1.7, 1.7]) sy = Math.min(sy, getTerrainHeight(s.x + dx, s.z + dz));
    const st = groupAt(s.x, sy + 0.12, s.z);
    st.rotation.y = (s.side * Math.PI) / 2; // local +Z faces the approach

    // Three-tier display counter
    for (const [h, d, z] of [[0.82, 0.56, 0.5], [1.1, 0.5, -0.03], [1.38, 0.45, -0.5]]) {
      add(st, tint(box(3.3, h + 0.4, d), wood), mats.paint, 0, h / 2 - 0.2, z);
      add(st, tint(box(3.4, 0.05, d + 0.06), woodDark), mats.paint, 0, h, z, { cast: false });
    }
    for (let k = 0; k < 7; k++) add(st, tint(box(0.05, 0.7, 0.03), woodDark), mats.paint, -1.5 + k * 0.5, 0.42, 0.795, { cast: false });
    add(st, tint(box(3.3, 0.42, 0.02), AWNINGS[(i + 2) % 4]), mats.paint, 0, 0.6, 0.82, { cast: false });

    for (let k = 0; k < 5; k++) {
      basket(st, mats, -1.32 + k * 0.66, 0.84, 0.5, kinds[(k + i) % 5]);
      if (k < 4) basket(st, mats, -1.0 + k * 0.66, 1.12, -0.03, kinds[(k * 2 + i + 1) % 5]);
    }
    // Back shelf: brass kalash vessels, steel milk cans, coconuts
    for (let k = 0; k < 6; k++) {
      const kx = -1.35 + k * 0.54;
      if ((k + i) % 3 === 0) {
        add(st, lathe([[0, 0], [0.13, 0], [0.14, 0.26], [0.07, 0.34], [0.08, 0.4], [0, 0.42]], 12), mats.silver, kx, 1.4, -0.5, { cast: false });
      } else {
        add(st, lathe([[0, 0], [0.08, 0], [0.16, 0.1], [0.16, 0.18], [0.07, 0.25], [0.12, 0.3], [0.03, 0.31]], 12), mats.brass, kx, 1.4, -0.5, { cast: false });
        add(st, blob(0.09, (k + i) % 3 === 1 ? 0x6b4526 : 0x2f8a3d), mats.paint, kx, 1.76, -0.5, { cast: false });
      }
    }

    // Posts and striped cloth awning with scalloped valance
    for (const px of [-1.68, 1.68]) {
      add(st, tint(cyl(0.05, 0.055, 3.1, 6), woodDark), mats.paint, px, 1.15, 0.85);
      add(st, tint(cyl(0.05, 0.055, 3.4, 6), woodDark), mats.paint, px, 1.3, -0.72);
    }
    const cloth = AWNINGS[i % 4];
    const strips = 8;
    const sw = 3.8 / strips;
    for (let k = 0; k < strips; k++) {
      const hex = k % 2 ? 0xfbe9c6 : cloth;
      const kx = -1.9 + (k + 0.5) * sw;
      add(st, tint(box(sw, 0.04, 2.25), hex), mats.paint, kx, 2.85, 0.12, { rx: 0.17 });
      const flap = new THREE.CylinderGeometry(sw / 2, sw / 2, 0.03, 10, 1, false, 0, Math.PI);
      flap.rotateX(Math.PI / 2);
      flap.rotateZ(-Math.PI / 2);
      add(st, tint(flap, hex), mats.paint, kx, 2.64, 1.24, { cast: false });
    }

    // Garlands for sale + evening bulbs
    for (let k = 0; k < 9; k++) strand(st, mats, -1.5 + k * 0.375, 2.55, 0.92, k % 2 ? 0.55 : 0.85, 0.05);
    for (const bx of [-0.85, 0.85]) {
      add(st, tint(cyl(0.01, 0.01, 0.4, 4), 0x222222), mats.paint, bx, 2.62, 0.3, { cast: false });
      add(st, new THREE.SphereGeometry(0.1, 10, 8), mats.lamp, bx, 2.38, 0.3, { cast: false });
    }
    g.add(st);
  });

  // One shared light per side keeps the forward-lighting cost flat
  const light = new THREE.PointLight(0xffa748, 0, 24, 1.5);
  light.position.set(2, getTerrainHeight(2, 41) + 4.6, 41);
  g.add(light);
  lighting.registerAartiLight(light, 34);
  return g;
}

// =============================================================================================
// 3. Nandi pavilion + kurma
// =============================================================================================
function sculptNandi(mats) {
  const n = new THREE.Group();
  const S = mats.blackStone;
  const E = (r, p, rot, seg) => ellipsoid(n, S, r, p, rot, seg);
  // Faces -Z. y = 0 is the pedestal top.
  E([0.56, 0.52, 0.95], [0, 0.55, 0.22], {}, 20); // barrel
  E([0.6, 0.5, 0.5], [0, 0.5, 0.78]); // haunch
  E([0.5, 0.56, 0.5], [0, 0.62, -0.45]); // chest
  E([0.27, 0.3, 0.34], [0, 1.13, -0.22], { rx: -0.2 }); // hump
  add(n, cyl(0.25, 0.42, 0.8, 14), S, 0, 1.05, -0.72, { rx: -0.62 }); // neck
  E([0.1, 0.34, 0.32], [0, 0.68, -0.98], { rx: 0.25 }); // dewlap
  E([0.27, 0.28, 0.34], [0, 1.42, -1.05], { rx: 0.35 }); // skull
  add(n, cyl(0.15, 0.24, 0.42, 12), S, 0, 1.33, -1.3, { rx: -Math.PI / 2 - 0.4 }); // face
  E([0.18, 0.14, 0.13], [0, 1.23, -1.52]); // muzzle
  for (const s of [-1, 1]) {
    E([0.05, 0.05, 0.03], [s * 0.21, 1.46, -1.24], {}, 8); // eye socket
    ellipsoid(n, mats.silver, [0.035, 0.035, 0.03], [s * 0.225, 1.465, -1.262], {}, 8);
    E([0.2, 0.07, 0.1], [s * 0.42, 1.42, -0.96], { rz: s * -0.3, ry: s * 0.3 }, 10); // ear
    // Silver-plated curved horns
    const horn = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.14, 1.62, -0.98), new THREE.Vector3(s * 0.33, 1.76, -0.98),
      new THREE.Vector3(s * 0.38, 1.95, -1.02), new THREE.Vector3(s * 0.27, 2.12, -1.08),
    ]);
    add(n, new THREE.TubeGeometry(horn, 10, 0.05, 8), mats.silver);
    add(n, new THREE.ConeGeometry(0.05, 0.14, 8), mats.silver, s * 0.235, 2.17, -1.1, { rz: s * 0.6 });
    // Tucked fore and hind legs
    add(n, new THREE.CapsuleGeometry(0.13, 0.55, 4, 10), S, s * 0.44, 0.15, -0.66, { rx: Math.PI / 2, ry: s * -0.12 });
    E([0.15, 0.13, 0.15], [s * 0.42, 0.13, -1.05], {}, 10); // folded knee / hoof
    E([0.2, 0.34, 0.42], [s * 0.52, 0.38, 0.7], { rx: 0.3 }); // thigh
    add(n, new THREE.CapsuleGeometry(0.11, 0.6, 4, 10), S, s * 0.62, 0.12, 0.5, { rx: Math.PI / 2 });
  }
  const tail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.85, 1.18), new THREE.Vector3(0.22, 0.6, 1.34),
    new THREE.Vector3(0.5, 0.25, 1.2), new THREE.Vector3(0.68, 0.14, 0.92),
  ]);
  add(n, new THREE.TubeGeometry(tail, 12, 0.04, 6), S);
  // Ornament: brow plate, collar bell, garlands
  ellipsoid(n, mats.brass, [0.09, 0.12, 0.04], [0, 1.6, -1.27], { rx: 0.7 }, 10);
  garlandRing(n, mats, 0, 0.98, -0.72, 0.47, 0.5, 22, 0.075, { rx: 0.62 });
  garlandRing(n, mats, 0, 0.82, -0.66, 0.6, 0.62, 26, 0.075, { rx: 0.9 });
  add(n, lathe([[0.12, 0], [0.09, 0.06], [0.07, 0.14], [0, 0.17]], 10), mats.brass, 0, 0.5, -1.33);
  return n;
}

function sculptKurma(mats) {
  const k = new THREE.Group();
  ellipsoid(k, mats.blackStone, [0.27, 0.17, 0.33], [0, 0.07, 0], {}, 16);
  add(k, cyl(0.29, 0.31, 0.05, 16), mats.blackStone, 0, 0.05, 0, { s: [1, 1, 1.18] });
  ellipsoid(k, mats.blackStone, [0.09, 0.08, 0.13], [0, 0.1, -0.43], {}, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) ellipsoid(k, mats.blackStone, [0.08, 0.05, 0.13], [sx * 0.27, 0.05, sz * 0.27], { ry: sx * sz * -0.7 }, 8);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(k, cyl(0.05, 0.06, 0.02, 6), mats.brass, Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.17, { cast: false, rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5 });
  }
  add(k, cyl(0.06, 0.07, 0.02, 6), mats.brass, 0, 0.245, 0, { cast: false });
  return k;
}

export function buildNandiPavilion({ x, y, z, textures, mats, lighting }) {
  const g = groupAt(x, y, z, 'NandiPavilion');
  const W = 5.6;
  const P = 2.15;
  // White-marble plinth with moulded sandstone courses
  add(g, box(W, 0.22, W), mats.sandstone, 0, 0.11, 0);
  add(g, box(W - 0.35, 0.3, W - 0.35), mats.cream, 0, 0.37, 0);
  add(g, box(W - 0.1, 0.16, W - 0.1), mats.marble, 0, 0.6, 0);
  const floor = 0.68;

  for (const px of [-P, P]) for (const pz of [-P, P]) column(g, px, floor, pz, { h: 3.5, r: 0.24, mats, shaft: mats.sandstone });

  const top = floor + 3.5;
  for (let i = 0; i < 4; i++) {
    const a = groupAt(0, 0, 0);
    a.rotation.y = (i * Math.PI) / 2;
    add(a, scallopedArch({ w: 2 * P - 0.4, h: 1.3, t: 0.22, openW: 2 * P - 0.55, rise: 1.08, foils: 7 }), mats.cream, 0, top - 1.3, P);
    add(a, toran(2 * P, 0.55, { bays: 2, sag: 0.14 }), mats.toran, 0, top + 0.05, P + 0.34, { cast: false });
    for (let k = 0; k < 9; k++) add(a, box(0.13, 0.2, 0.4), mats.cream, -2.4 + k * 0.6, top + 0.28, P + 0.42, { cast: false });
    g.add(a);
  }
  // Beam, sloping chhajja, stepped neck, ribbed dome
  add(g, box(2 * P + 0.7, 0.36, 2 * P + 0.7), mats.sandstone, 0, top + 0.18, 0);
  add(g, rathaTower([[0, 3.05], [0.1, 3.1], [0.34, 2.5], [0.34, 2.3], [0.62, 2.25], [0.62, 2.45], [0.74, 2.45], [0.9, 2.05]], { simple: true }), mats.sandstone, 0, top + 0.36, 0);
  add(g, cyl(1.8, 1.95, 0.22, 24), mats.cream, 0, top + 1.34, 0);
  add(g, dome(1.72, 1.45, 28), mats.cream, 0, top + 1.44, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ellipsoid(g, mats.sandstone, [0.16, 0.22, 0.16], [Math.cos(a) * 1.85, top + 1.52, Math.sin(a) * 1.85], {}, 8);
  }
  add(g, amalaka(0.5, 0.26, 12, 2), mats.sandstone, 0, top + 2.95, 0);
  add(g, kalash(0.95), mats.brass, 0, top + 3.02, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, kalash(0.6, 8), mats.brass, sx * 2.35, top + 0.72, sz * 2.35);

  // Nandi on a marble pedestal, gaze (-Z / North) locked on the garbhagriha
  add(g, box(1.75, 0.14, 3.05), mats.sandstone, 0, floor + 0.07, 0.45);
  add(g, box(1.6, 0.3, 2.9), mats.marble, 0, floor + 0.29, 0.45);
  add(g, box(1.72, 0.08, 3.02), mats.brass, 0, floor + 0.47, 0.45, { cast: false });
  const nandi = sculptNandi(mats);
  nandi.position.set(0, floor + 0.5, 0.45);
  g.add(nandi);

  const kurma = sculptKurma(mats);
  kurma.position.set(0, floor, -1.95);
  g.add(kurma);
  for (const sx of [-1, 1]) diya(g, sx * 0.62, floor, -1.75, mats, 1.3);

  const light = new THREE.PointLight(0xffa940, 0, 22, 1.6);
  light.position.set(0, 3.5, -1.2);
  g.add(light);
  lighting.registerAartiLight(light, 24);
  return g;
}

// =============================================================================================
// 4. Garbhagriha interior — origin = sanctum floor centre, doorway plane at local z = +5
// =============================================================================================
export function buildGarbhagrihaInterior({ x, y, z, textures, mats, lighting }) {
  const g = groupAt(x, y, z, 'GarbhagrihaInterior');

  // --- Doorway: three receding shakhas in brass / silver / brass ---
  const doorZ = 5.62;
  const OW = 1.62; // clear half-opening
  const OH = 3.55;
  const frames = [[mats.silver, 0, 0.17, 0.2], [mats.brass, 0.17, 0.2, 0.3], [mats.silver, 0.37, 0.24, 0.42]];
  for (const [mat, off, w, d] of frames) {
    for (const s of [-1, 1]) add(g, box(w, OH + off + w, d), mat, s * (OW + off + w / 2), (OH + off + w) / 2, doorZ);
    add(g, box((OW + off) * 2, w, d), mat, 0, OH + off + w / 2, doorZ);
  }
  for (const s of [-1, 1]) {
    // Repoussé bosses and jamb-foot kumbhas
    for (let i = 0; i < 9; i++) {
      ellipsoid(g, mats.brass, [0.075, 0.075, 0.05], [s * (OW + 0.49), 0.85 + i * 0.36, doorZ + 0.22], {}, 8);
      add(g, box(0.09, 0.09, 0.04), mats.silver, s * (OW + 0.27), 0.7 + i * 0.36, doorZ + 0.16, { rz: Math.PI / 4, cast: false });
    }
    add(g, box(0.72, 0.5, 0.5), mats.brass, s * (OW + 0.34), 0.25, doorZ + 0.05);
    add(g, kalash(0.6, 12), mats.silver, s * (OW + 0.34), 0.5, doorZ + 0.32);
  }
  add(g, box(OW * 2, 0.09, 0.6), mats.brass, 0, 0.045, doorZ, { cast: false }); // threshold (umbaro)
  // Cusped brass toran arch, lintel cornice, crowning trefoil with lalata-bimba
  add(g, scallopedArch({ w: OW * 2, h: 1.02, t: 0.1, openW: OW * 2 - 0.08, rise: 0.92, foils: 9 }), mats.brass, 0, OH - 1.02, doorZ - 0.02);
  add(g, box(4.95, 0.2, 0.62), mats.brass, 0, OH + 0.71, doorZ);
  add(g, box(5.2, 0.1, 0.72), mats.silver, 0, OH + 0.86, doorZ);
  add(g, scallopedArch({ w: 2.3, h: 0.95, t: 0.14, openW: 1.4, rise: 0.6, foils: 5 }), mats.brass, 0, OH + 0.9, doorZ + 0.08);
  ellipsoid(g, mats.sindoor, [0.18, 0.22, 0.12], [0, OH + 1.12, doorZ + 0.14], {}, 10);
  ellipsoid(g, mats.sindoor, [0.12, 0.12, 0.1], [0, OH + 1.38, doorZ + 0.17], {}, 10);
  for (const s of [-1, 0, 1]) add(g, kalash(s ? 0.4 : 0.55, 10), mats.brass, s * 1.05, OH + 1.85, doorZ + 0.08);
  add(g, toran(3.9, 0.55, { bays: 3, sag: 0.1 }), mats.toran, 0, OH + 0.68, doorZ + 0.38, { cast: false });
  for (const s of [-1, 1]) strand(g, mats, s * (OW + 0.7), OH + 0.5, doorZ + 0.32, 2.3, 0.065);

  // Tall brass samai lamps flanking the doorway
  for (const s of [-1, 1]) {
    const lx = s * 2.72;
    add(g, lathe([[0.3, 0], [0.3, 0.06], [0.14, 0.14], [0.06, 0.24], [0.1, 0.42], [0.045, 0.52], [0.045, 1.0], [0.09, 1.08], [0.045, 1.16], [0.05, 1.45], [0.3, 1.54], [0.32, 1.6], [0.05, 1.58], [0.03, 1.85], [0, 1.95]], 14), mats.brass, lx, -0.2, doorZ + 0.55);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      diya(g, lx + Math.cos(a) * 0.26, 1.36, doorZ + 0.55 + Math.sin(a) * 0.26, mats, 0.9);
    }
  }

  // --- Yoni / jaladhari pedestal: lotus-moulded, spout (pranala) draining North ---
  const cz = 1.1;
  add(g, box(3.6, 0.14, 3.6), mats.marble, 0, 0.07, cz, { cast: false });
  add(g, lathe([[1.3, 0], [1.3, 0.12], [1.12, 0.2], [0.92, 0.32], [0.86, 0.46], [0.98, 0.6], [1.2, 0.68], [1.28, 0.76], [1.28, 0.9], [1.16, 0.94], [1.1, 0.86], [0.4, 0.84]], 32), mats.blackStone, 0, 0.14, cz);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ellipsoid(g, mats.blackStone, [0.13, 0.1, 0.06], [Math.sin(a) * 1.0, 0.74, cz + Math.cos(a) * 1.0], { ry: a }, 8);
  }
  add(g, cyl(1.295, 1.295, 0.045, 32, true), mats.silver, 0, 0.97, cz, { cast: false });
  add(g, box(0.42, 0.16, 1.1), mats.blackStone, 0, 0.98, cz - 1.6);

  // --- Shiva Lingam ---
  const R = 0.47;
  const base = 0.98;
  const cylH = 0.92;
  add(g, lathe([[R + 0.12, 0], [R + 0.1, 0.08], [R, 0.12]], 28), mats.silver, 0, base, cz);
  add(g, cyl(R, R, cylH, 32, true), mats.lingam, 0, base + cylH / 2, cz);
  add(g, new THREE.SphereGeometry(R, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.lingam, 0, base + cylH, cz);
  // Tripundra: three ash bands + vermilion bindu on the South (devotee-facing) side
  for (let i = 0; i < 3; i++) {
    const band = new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.05, 18, 1, true, -0.82, 1.64);
    add(g, band, mats.ash, 0, base + cylH - 0.3 + i * 0.095, cz, { cast: false });
  }
  ellipsoid(g, mats.sindoor, [0.05, 0.065, 0.015], [0, base + cylH - 0.205, cz + R + 0.012], {}, 12);
  garlandRing(g, mats, 0, base + 0.2, cz, R + 0.1, R + 0.1, 30, 0.06);
  // Bilva leaves and blossoms offered on the crown and pedestal
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    const leaf = tint(new THREE.CircleGeometry(0.09, 6), 0x3f9a45);
    add(g, leaf, mats.paint, Math.cos(a) * 0.09, base + cylH + R + 0.012, cz + Math.sin(a) * 0.09, { rx: -Math.PI / 2, rz: a, s: [1, 0.55, 1], cast: false });
  }
  flowerHeap(g, mats, 0.75, base + 0.04, cz + 0.62, 0.15, [0xf6f2e4, ORANGE], 9, 0.055);
  flowerHeap(g, mats, -0.75, base + 0.04, cz + 0.62, 0.15, [0xd3122a, YELLOW], 9, 0.055);

  // --- Coiled hooded Nag rising behind and arching over the lingam ---
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const a = Math.PI * 0.75 + t * Math.PI * 4.25; // ends directly behind (-Z)
    const rr = R + 0.33 - t * 0.09;
    pts.push(new THREE.Vector3(Math.sin(a) * rr, base + 0.1 + t * 0.34, cz + Math.cos(a) * rr));
  }
  pts.push(
    new THREE.Vector3(0, base + 0.85, cz - 0.86),
    new THREE.Vector3(0, base + 1.35, cz - 0.84),
    new THREE.Vector3(0, base + 1.62, cz - 0.6),
  );
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.082, 8), mats.copper);
  // Flared cobra hood with five heads fanned above the crown, facing South
  const hood = groupAt(0, base + 1.72, cz - 0.42);
  hood.rotation.x = 0.3;
  const flare = new THREE.Shape();
  flare.moveTo(-0.08, -0.32);
  flare.bezierCurveTo(-0.14, -0.05, -0.52, 0.02, -0.55, 0.36);
  flare.bezierCurveTo(-0.55, 0.62, -0.25, 0.74, 0, 0.76);
  flare.bezierCurveTo(0.25, 0.74, 0.55, 0.62, 0.55, 0.36);
  flare.bezierCurveTo(0.52, 0.02, 0.14, -0.05, 0.08, -0.32);
  flare.closePath();
  add(hood, new THREE.ExtrudeGeometry(flare, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }), mats.copper, 0, 0, -0.03);
  // Belly scutes up the central throat
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    add(hood, box(0.11 + t * 0.15, 0.035, 0.03), mats.brass, 0, -0.2 + t * 0.62, 0.065, { cast: false });
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.5;
    const hx = Math.sin(a) * 0.56;
    const hy = 0.22 + Math.cos(a) * 0.52;
    if (i) ellipsoid(hood, mats.brass, [0.055, 0.15, 0.02], [hx * 0.72, hy - 0.2, 0.055], { rz: -a * 0.8 }, 10);
    ellipsoid(hood, mats.copper, [0.07, 0.15, 0.06], [hx * 0.95, hy - 0.03, 0.03], { rz: -a }, 10); // neck
    ellipsoid(hood, mats.copper, [0.068, 0.05, 0.12], [hx, hy + 0.08, 0.11], {}, 12); // head
    for (const s of [-1, 1]) ellipsoid(hood, mats.sindoor, [0.014, 0.014, 0.014], [hx + s * 0.045, hy + 0.1, 0.17], {}, 6);
  }
  g.add(hood);

  // --- Suspended abhishek kalash (galantika) on three chains ---
  const ky = 3.72;
  add(g, lathe([[0.02, -0.12], [0.035, 0], [0.16, 0.06], [0.31, 0.22], [0.33, 0.34], [0.22, 0.48], [0.17, 0.53], [0.27, 0.6], [0.25, 0.6], [0.15, 0.54]], 20), mats.brass, 0, ky, cz);
  add(g, new THREE.TorusGeometry(0.335, 0.018, 6, 24), mats.copper, 0, ky + 0.32, cz, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const from = new THREE.Vector3(Math.cos(a) * 0.25, ky + 0.6, cz + Math.sin(a) * 0.25);
    const to = new THREE.Vector3(0, ky + 1.5, cz);
    chain(g, mats, from, to);
  }
  chain(g, mats, new THREE.Vector3(0, ky + 1.5, cz), new THREE.Vector3(0, 6.0, cz));
  add(g, cyl(0.006, 0.006, 0.75, 4), mats.ash, 0, ky - 0.45, cz, { cast: false }); // abhishek dhara

  // Trishul with damaru beside the pedestal
  trishul(g, mats, 1.75, 0, cz - 0.6, 2.7);

  // Oil lamps on the floor and wall niches
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) diya(g, s * (1.55 + i * 0.16), 0.14, cz + 1.55 - i * 0.42, mats, 1.35);
    add(g, box(0.5, 0.08, 1.4), mats.brass, s * 4.2, 1.7, 0.4, { cast: false });
    for (let i = 0; i < 3; i++) diya(g, s * 4.15, 1.74, 0 + i * 0.4, mats, 1.5);
  }
  return g;
}

/** Alternating-link chain between two points. */
function chain(parent, mats, a, b) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const n = Math.max(2, Math.round(len / 0.11));
  const g = groupAt(a.x, a.y, a.z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  for (let i = 0; i < n; i++) {
    add(g, new THREE.TorusGeometry(0.04, 0.011, 4, 8), mats.brass, 0, ((i + 0.5) / n) * len, 0, { ry: (i % 2) * Math.PI / 2, s: [0.7, 1.55, 1], cast: false });
  }
  parent.add(g);
}

/** Brass trident; h = full height from its foot. */
export function trishul(parent, mats, x, y, z, h) {
  const g = groupAt(x, y, z);
  const w = h * 0.12;
  const yb = h * 0.76;
  add(g, cyl(h * 0.011, h * 0.014, h * 0.84, 8), mats.brass, 0, h * 0.42, 0);
  add(g, new THREE.TorusGeometry(w, h * 0.012, 6, 16, Math.PI), mats.brass, 0, yb + w, 0, { rz: Math.PI });
  for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(h * 0.02, h * 0.13, 6), mats.brass, s * w, yb + w + h * 0.06, 0);
  add(g, new THREE.ConeGeometry(h * 0.026, h * 0.17, 6), mats.brass, 0, h * 0.915, 0);
  for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(h * 0.035, h * 0.05, 8), mats.brass, 0, h * 0.68 + s * h * 0.022, 0, { rx: s > 0 ? Math.PI : 0 });
  parent.add(g);
  return g;
}

// =============================================================================================
// 5. Deepstambh
// =============================================================================================
export function buildDeepstambh({ x, y, z, mats, diyaMat }) {
  const g = groupAt(x, y, z, 'Deepstambh');
  add(g, box(1.1, 0.3, 1.1), mats.sandstone, 0, 0.15, 0);
  add(g, cyl(0.42, 0.48, 0.14, 8), mats.cream, 0, 0.37, 0);
  add(g, lathe([[0.4, 0], [0.4, 0.07], [0.2, 0.18], [0.1, 0.32], [0.17, 0.5], [0.075, 0.66], [0.075, 3.0], [0.12, 3.06], [0.05, 3.14]], 14), mats.brass, 0, 0.44, 0);
  const tiers = [[1.35, 0.62, 10], [1.85, 0.52, 8], [2.3, 0.42, 7], [2.7, 0.33, 6], [3.05, 0.24, 5]];
  for (const [ty, r, n] of tiers) {
    add(g, lathe([[0.07, 0], [r * 0.6, 0.03], [r, 0.08], [r, 0.12], [0.07, 0.09]], 16), mats.brass, 0, ty, 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ty;
      diya(g, Math.cos(a) * r, ty + 0.1, Math.sin(a) * r, mats, 0.85, diyaMat);
    }
  }
  add(g, kalash(0.42, 10), mats.brass, 0, 3.55, 0);
  return g;
}

// =============================================================================================
// 6. Hanging bell — { x, y, z } is the suspension point
// =============================================================================================
export function buildHangingBell({ x, y, z, mats }) {
  const g = groupAt(x, y, z, 'Ghanta');
  chain(g, mats, new THREE.Vector3(0, -0.75, 0), new THREE.Vector3(0, 0, 0));
  add(g, new THREE.TorusGeometry(0.055, 0.018, 6, 10), mats.brass, 0, -0.78, 0, { cast: false });
  add(g, lathe([[0.21, 0], [0.235, 0.015], [0.225, 0.05], [0.17, 0.12], [0.145, 0.24], [0.13, 0.33], [0.075, 0.4], [0, 0.42]], 18), mats.brass, 0, -1.24, 0);
  add(g, lathe([[0, 0.38], [0.12, 0.31], [0.2, 0.02], [0.21, 0]].reverse().map(([r, yy]) => [r * 0.97, yy]), 14), mats.bellInner, 0, -1.24, 0, { cast: false });
  add(g, cyl(0.012, 0.012, 0.32, 5), mats.brass, 0, -1.14, 0, { cast: false });
  ellipsoid(g, mats.brass, [0.045, 0.055, 0.045], [0, -1.31, 0], {}, 8);
  return g;
}

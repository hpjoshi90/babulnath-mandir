import * as THREE from 'three';
import {
  add, amalaka, box, column, cyl, diya, dome, foliage, framed, garlandRing, glowMark, groupAt, kalash, lathe, rathaTower,
  scallopedArch, spireProfile, strand, tint, toran, trishul,
} from './details.js';
import { raisedText } from './lettering.js';
import { SHRINES } from './textures.js';

/**
 * Site-specific Babulnath structures documented in docs/phase2b-visual-audit.md: the double-arched
 * road gate, the ₹1 lift with its gallery, Deepstambhs, crenellated parapets and the compound
 * buildings. Same conventions as details.js (+Z = South / road, metres, baked per zone by temple.js).
 */

const TULSI = [0x4f9a3c, 0x3b7f34, 0x6db04a];

const ball = (r, seg = 8) => new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2));

// =============================================================================================
// 1. Heritage double-arched Babulnath Road gate
// =============================================================================================
export function buildEntryGate({ x, y, z, mats, lighting }) {
  const g = groupAt(x, y, z, 'EntryGate');
  const S = mats.gateStone;
  const D = 1.4; // wall thickness
  const F = D / 2; // street face
  const SPRING = 2.9;
  const WALL_TOP = 5.8;
  const ARCH_X = 3.3;
  const OPEN = 4.4;
  const END_X = 6.15;

  // Masonry: end piers, central pier, two cusped arch panels
  for (const s of [-1, 1]) {
    add(g, box(1.3, WALL_TOP + 1.6, D + 0.3), S, s * END_X, (WALL_TOP - 1.6) / 2, 0);
    add(g, box(1.55, 1.9, D + 0.55), S, s * END_X, -0.35, 0);
    for (const py of [0.72, 2.8, 5.0]) add(g, box(1.45, 0.16, D + 0.45), S, s * END_X, py, 0);
    add(g, box(0.8, 1.5, 0.1), S, s * END_X, 3.9, F + 0.17, { cast: false });
    add(g, scallopedArch({ w: OPEN + 0.02, h: WALL_TOP - SPRING, t: D, openW: OPEN, rise: 2.05, foils: 11 }), S, s * ARCH_X, SPRING, 0);
    add(g, scallopedArch({ w: OPEN + 0.5, h: 2.62, t: D + 0.22, openW: OPEN + 0.42, rise: 2.4, foils: 11 }), S, s * ARCH_X, SPRING, 0, { cast: false });
    // Spandrel roundels and keystone finial over each arch
    for (const t of [-1, 1]) {
      add(g, new THREE.TorusGeometry(0.2, 0.05, 6, 16), S, s * ARCH_X + t * 1.8, 5.2, F + 0.14, { cast: false });
      add(g, ball(0.1), S, s * ARCH_X + t * 1.8, 5.2, F + 0.14, { cast: false });
    }
    add(g, kalash(0.42, 8), S, s * ARCH_X, 5.28, F + 0.16, { cast: false });
  }
  add(g, box(2.2, WALL_TOP + 1.6, D), S, 0, (WALL_TOP - 1.6) / 2, 0);
  add(g, box(2.45, 1.9, D + 0.3), S, 0, -0.35, 0);
  add(g, box(2.35, 0.16, D + 0.22), S, 0, SPRING, 0);

  // Pier niche: sindoor murti under a little chhajja, with the ॐ नमः शिवाय board above
  add(g, box(1.0, 1.35, 0.06), mats.blackStone, 0, 1.75, F + 0.01, { cast: false });
  add(g, scallopedArch({ w: 1.0, h: 0.6, t: 0.16, openW: 0.94, rise: 0.46, foils: 7 }), S, 0, 1.85, F + 0.08);
  for (const s of [-1, 1]) add(g, box(0.18, 1.45, 0.26), S, s * 0.59, 1.75, F + 0.1);
  add(g, box(1.6, 0.14, 0.5), S, 0, 0.98, F + 0.2);
  add(g, box(1.7, 0.1, 0.62), S, 0, 2.55, F + 0.26, { rx: 0.16 });
  add(g, rathaTower([[0, 0.6, 0.2], [0.12, 0.6, 0.2], [0.34, 0.32, 0.14], [0.5, 0.06, 0.05]], { simple: true }), S, 0, 2.62, F + 0.16);
  add(g, ball(1, 10), mats.sindoor, 0, 1.28, F + 0.14, { s: [0.24, 0.22, 0.13] });
  add(g, ball(1, 10), mats.sindoor, 0, 1.58, F + 0.15, { s: [0.14, 0.15, 0.11] });
  add(g, kalash(0.22, 8), mats.brass, 0, 1.68, F + 0.15, { cast: false });
  for (const s of [-1, 1]) diya(g, s * 0.36, 1.05, F + 0.34, mats, 1.1);
  strand(g, mats, -0.44, 2.4, F + 0.24, 0.8, 0.05);
  strand(g, mats, 0.44, 2.4, F + 0.24, 0.8, 0.05);
  add(g, box(1.86, 0.62, 0.06), mats.timber, 0, 3.92, F + 0.05, { cast: false });
  add(g, new THREE.PlaneGeometry(1.76, 0.55), mats.gatePlaque, 0, 3.92, F + 0.09, { cast: false });

  // Bracketed cornice, then the entablature wall that carries the lettering
  const W = END_X * 2 + 1.3;
  add(g, box(W + 0.2, 0.2, D + 0.45), S, 0, WALL_TOP + 0.1, 0);
  for (let i = 0; i <= 24; i++) {
    const bx = -W / 2 + 0.25 + (i / 24) * (W - 0.5);
    for (const f of [-1, 1]) {
      add(g, box(0.17, 0.3, 0.5), S, bx, WALL_TOP + 0.36, f * (F + 0.24), { cast: false });
      add(g, box(0.17, 0.2, 0.26), S, bx, WALL_TOP + 0.12, f * (F + 0.18), { cast: false });
    }
  }
  add(g, box(W + 0.5, 0.18, D + 1.2), S, 0, WALL_TOP + 0.6, 0);
  add(g, box(W + 0.2, 0.14, D + 0.7), S, 0, WALL_TOP + 0.76, 0);
  const EY = WALL_TOP + 0.83;
  add(g, box(W, 1.3, D - 0.2), S, 0, EY + 0.65, 0);
  add(g, box(W + 0.2, 0.18, D + 0.15), S, 0, EY + 1.38, 0);
  add(g, box(3.4, 0.4, D - 0.2), S, 0, EY + 1.65, 0);
  add(g, box(3.6, 0.12, D), S, 0, EY + 1.9, 0);

  // Bold vermilion raised lettering, proud of the entablature
  const letters = raisedText('श्री बाबुलनाथ मंदिर', { height: 1.32, depth: 0.16 });
  letters.computeBoundingBox();
  const lw = letters.boundingBox ? letters.boundingBox.max.x - letters.boundingBox.min.x : 0;
  if (lw > 10.6) letters.scale(10.6 / lw, 1, 1);
  add(g, letters, mats.vermilion, 0, EY + 0.02, F - 0.06);

  // Pointed stone shikhara finials on the end piers
  for (const s of [-1, 1]) {
    add(g, box(1.45, 1.5, D + 0.4), S, s * END_X, EY + 0.7, 0);
    add(g, box(1.6, 0.16, D + 0.55), S, s * END_X, EY + 1.5, 0);
    add(g, rathaTower(spireProfile(1.7, 0.66, 0.36, 6)), S, s * END_X, EY + 1.58, 0);
    add(g, amalaka(0.34, 0.24, 12, 2), S, s * END_X, EY + 3.36, 0);
    add(g, kalash(0.4, 8), S, s * END_X, EY + 3.44, 0);
  }

  for (const s of [-1, 1]) add(g, toran(OPEN, 0.5, { bays: 2, sag: 0.2 }), mats.toran, s * ARCH_X, WALL_TOP + 0.02, F + 0.3, { cast: false });

  const light = new THREE.PointLight(0xff9e3d, 0, 26, 1.5);
  light.position.set(0, 4.6, 4.2);
  g.add(light);
  lighting.registerAartiLight(light, 26);
  return g;
}

/** Weathered stone sub-shrine standing against the right-hand end of the gate. */
export function buildGateShrine({ x, y, z, mats }) {
  const g = groupAt(x, y, z, 'GateShrine');
  const S = mats.gateStone;
  add(g, box(2.7, 2.0, 2.5), S, 0, -0.55, 0);
  add(g, box(2.85, 0.14, 2.65), S, 0, 0.5, 0);
  add(g, box(2.3, 2.5, 0.3), S, 0, 1.7, -0.95);
  add(g, box(1.7, 2.4, 0.05), mats.blackStone, 0, 1.7, -0.77, { cast: false });
  for (const s of [-1, 1]) {
    add(g, box(0.3, 2.5, 2.0), S, s * 1.02, 1.7, 0);
    add(g, cyl(0.13, 0.16, 1.6, 8), S, s * 0.8, 1.3, 1.02);
    add(g, box(0.36, 0.16, 0.36), S, s * 0.8, 2.15, 1.02);
  }
  add(g, scallopedArch({ w: 2.0, h: 1.0, t: 0.22, openW: 1.5, rise: 0.78, foils: 9 }), S, 0, 1.98, 0.98);
  add(g, box(2.9, 0.14, 2.8), S, 0, 3.02, 0);
  add(g, box(2.5, 0.3, 2.4), S, 0, 3.22, 0);
  add(g, rathaTower(spireProfile(3.6, 1.15, 0.3, 9)), S, 0, 3.36, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, rathaTower(spireProfile(1.3, 0.34, 0.34, 4), { simple: true }), S, sx * 0.95, 3.36, sz * 0.95);
  add(g, amalaka(0.52, 0.34, 14, 2), S, 0, 7.1, 0);
  add(g, kalash(0.7, 10), mats.brass, 0, 7.24, 0);
  add(g, cyl(0.42, 0.5, 0.2, 14), mats.blackStone, 0, 0.66, 0.1);
  add(g, new THREE.CapsuleGeometry(0.17, 0.3, 4, 12), mats.lingam, 0, 0.98, 0.1);
  add(g, toran(1.9, 0.4, { bays: 2, sag: 0.12 }), mats.toran, 0, 2.95, 1.15, { cast: false });
  for (const s of [-1, 1]) diya(g, s * 0.45, 0.58, 0.85, mats, 1.3);
  return g;
}

// =============================================================================================
// 2. ₹1 lift: street booth + queue shed, shaft tower, upper gallery corridor
// =============================================================================================

/** Lift landing: granite-clad reveal round an open doorway (lift.js hangs the moving grille). Faces local +Z. */
function liftDoor(parent, mats, x, y, z, ry) {
  const g = groupAt(x, y, z);
  g.rotation.y = ry;
  const W = LIFT_DOOR.w;
  const H = LIFT_DOOR.h;
  for (const s of [-1, 1]) add(g, box(0.24, H + 0.24, 0.22), mats.granite, s * (W / 2 + 0.12), (H + 0.24) / 2, 0.08, { cast: false });
  add(g, box(W, 0.24, 0.22), mats.granite, 0, H + 0.12, 0.08, { cast: false });
  parent.add(g);
}

const LIFT_DOOR = { w: 1.7, h: 2.3 };

/**
 * Wall in the XY plane at depth z with rectangular holes [x0, x1, y0, y1]. Tile UVs run from the
 * wall's own corner, so the cladding stays continuous across the pieces.
 */
function piercedWall(parent, mat, x0, x1, y0, y1, z, t, holes) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const [ya, yb] = [cuts[i], cuts[i + 1]];
    let xa = x0;
    const open = holes.filter((h) => h[2] <= ya && h[3] >= yb).sort((a, b) => a[0] - b[0]);
    for (const [ha, hb] of [...open, [x1, x1]]) {
      if (ha - xa > 0.001) {
        const geo = box(ha - xa, yb - ya, t);
        const uv = geo.attributes.uv;
        for (let k = 16; k < 24; k++) uv.setXY(k, uv.getX(k) + (k < 20 ? xa - x0 : x1 - ha), uv.getY(k) + ya - y0);
        add(parent, geo, mat, (xa + ha) / 2, (ya + yb) / 2, z);
      }
      xa = hb;
    }
  }
}

/** Hollow rectangular band (outer size w x d) round (x, z); `gap` = [x0, x1] left open on the South side. */
function hollowBand(parent, mat, x, y, z, w, h, d, t, gap = null, cast = true) {
  for (const s of [-1, 1]) add(parent, box(t, h, d), mat, x + s * (w - t) / 2, y, z, { cast });
  const x0 = x - w / 2 + t;
  const x1 = x + w / 2 - t;
  add(parent, box(x1 - x0, h, t), mat, x, y, z - (d - t) / 2, { cast });
  for (const [a, b] of gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]]) {
    add(parent, box(b - a, h, t), mat, (a + b) / 2, y, z + (d - t) / 2, { cast });
  }
}

/**
 * x / zS / zN: tower centre line, street face and rear face. The gallery runs north from the rear face
 * to `bridge.zEnd` between bridge.x0 and bridge.x1 at courtyard level. The shaft is hollow, with a real
 * doorway at each landing; `g.userData.lift` hands their openings to lift.js, which runs the car.
 */
export function buildLiftComplex({ x, zS, zN, baseY, courtY, bridge, getTerrainHeight, mats, lighting }) {
  const g = groupAt(0, 0, 0, 'LiftComplex');
  const W = 4.4;
  const zc = (zS + zN) / 2;
  const D = zS - zN;
  const topY = courtY + 5.2;

  // --- Shaft tower ---
  const shaftH = topY - baseY;
  const T = 0.14;
  const bx = (bridge.x0 + bridge.x1) / 2;
  const half = LIFT_DOOR.w / 2;
  const lower = { x0: x - half, x1: x + half, y: baseY + 0.1, h: LIFT_DOOR.h, z: zS + 0.28 };
  // The corner post trims the East edge of the upper doorway
  const upper = { x0: bx - half, x1: x + W / 2 - 0.27, y: courtY, h: LIFT_DOOR.h, z: zN - 0.15 };
  const windows = [];
  for (let y = baseY + 5.2; y < courtY - 1.5; y += 3.3) windows.push(y);
  for (const s of [-1, 1]) add(g, box(T, shaftH, D), mats.peachTile, x + s * (W - T) / 2, baseY + shaftH / 2, zc);
  const inX = W / 2 - T;
  piercedWall(g, mats.peachTile, x - inX, x + inX, baseY, topY, zS - T / 2, T, [
    [lower.x0, lower.x1, baseY, lower.y + lower.h], ...windows.map((y) => [x - 0.53, x + 0.53, y + 0.12, y + 1.38]),
  ]);
  piercedWall(g, mats.peachTile, x - inX, x + inX, baseY, topY, zN + T / 2, T, [[upper.x0, upper.x1, upper.y, upper.y + upper.h]]);
  const jambs = [lower.x0 - 0.12, lower.x1 + 0.12];
  hollowBand(g, mats.basalt, x, baseY - 0.55, zc, W + 0.3, 2.6, D + 0.3, 0.29, jambs);
  hollowBand(g, mats.cream, x, baseY + 0.8, zc, W + 0.4, 0.14, D + 0.4, 0.2, jambs);
  for (let y = baseY + 4.2; y < topY - 3; y += 3.3) hollowBand(g, mats.cream, x, y, zc, W + 0.16, 0.22, D + 0.16, 0.2, null, false);
  // Pit floor and door sills
  add(g, box(W, 0.2, D), mats.basalt, x, baseY - 0.2, zc, { cast: false });
  add(g, box(LIFT_DOOR.w, 0.4, 0.5), mats.steel, x, lower.y - 0.2, zS - 0.04, { cast: false });
  add(g, box(upper.x1 - upper.x0, 0.12, 0.36), mats.steel, (upper.x0 + upper.x1) / 2, courtY - 0.062, zN + 0.12, { cast: false });
  for (const sx of [-1, 1]) for (const zz of [zS, zN]) add(g, box(0.34, shaftH, 0.34), mats.cream, x + sx * (W / 2 - 0.1), baseY + shaftH / 2, zz - Math.sign(zz - zc) * 0.1);
  // Landing windows on the street face
  for (const y of windows) {
    for (const s of [-1, 1]) {
      add(g, box(0.12, 1.5, 0.1), mats.cream, x + s * 0.59, y + 0.75, zS + 0.04, { cast: false });
      add(g, box(1.06, 0.12, 0.1), mats.cream, x, y + 0.75 + s * 0.69, zS + 0.04, { cast: false });
    }
    add(g, new THREE.PlaneGeometry(1.06, 1.26), mats.clearGlass, x, y + 0.75, zS + 0.07, { cast: false });
    for (const dx of [-0.27, 0.27]) add(g, box(0.04, 1.26, 0.04), mats.bronze, x + dx, y + 0.75, zS + 0.13, { cast: false });
    add(g, box(1.6, 0.1, 0.5), mats.cream, x, y + 1.62, zS + 0.22, { cast: false });
  }
  // Roof slab, machine room
  add(g, box(W + 0.9, 0.24, D + 0.9), mats.cream, x, topY + 0.12, zc);
  add(g, box(2.6, 1.7, 2.6), mats.cream, x, topY + 1.05, zc - 0.4);
  add(g, box(3.0, 0.16, 3.0), mats.roof, x, topY + 1.98, zc - 0.4);
  // High-level sign, legible over the gate from the road
  add(g, box(4.3, 1.7, 0.12), mats.steel, x, courtY + 3.7, zS + 0.1);
  add(g, new THREE.PlaneGeometry(4.16, 1.56), mats.liftSign, x, courtY + 3.7, zS + 0.17, { cast: false });

  liftDoor(g, mats, x, baseY + 0.1, zS + 0.15, 0);
  liftDoor(g, mats, bx, courtY, zN - 0.02, Math.PI);

  // --- Queue shed and ticket booth ---
  const s0 = zS + 0.2;
  const s1 = zS + 4.6;
  const hw = 2.7;
  add(g, box(hw * 2, 0.7, s1 - s0), mats.floorTile, x, baseY - 0.25, (s0 + s1) / 2, { cast: false });
  for (const sx of [-1, 1]) {
    for (const zz of [s0 + 0.5, (s0 + s1) / 2, s1 - 0.15]) {
      add(g, box(0.1, 3.0, 0.1), mats.steelFrame, x + sx * (hw - 0.1), baseY + 1.5, zz);
    }
    add(g, box(0.08, 0.16, s1 - s0), mats.steelFrame, x + sx * (hw - 0.1), baseY + 2.98, (s0 + s1) / 2, { cast: false });
  }
  for (const zz of [s0 + 0.5, (s0 + s1) / 2, s1 - 0.15]) add(g, box(hw * 2, 0.14, 0.08), mats.steelFrame, x, baseY + 3.02, zz, { cast: false });
  add(g, box(hw * 2 + 0.6, 0.05, s1 - s0 + 0.5), mats.corrugated, x, baseY + 3.22, (s0 + s1) / 2 + 0.1, { rx: 0.05 });
  add(g, box(3.1, 0.98, 0.08), mats.steel, x, baseY + 3.66, s1 + 0.12);
  add(g, new THREE.PlaneGeometry(3.0, 0.9), mats.liftSign, x, baseY + 3.66, s1 + 0.17, { cast: false });
  // Booth on the west side, serving hatch towards the queue
  add(g, box(1.3, 2.3, 1.7), mats.peachTile, x - 1.95, baseY + 1.2, s1 - 1.2);
  add(g, box(0.04, 0.8, 1.0), mats.glass, x - 1.28, baseY + 1.55, s1 - 1.2, { cast: false });
  add(g, box(0.3, 0.05, 1.2), mats.steel, x - 1.18, baseY + 1.1, s1 - 1.2, { cast: false });
  add(g, box(0.8, 0.8, 0.04), mats.glass, x - 1.95, baseY + 1.6, s1 - 0.34, { cast: false });
  // Stainless queue rails
  for (const dx of [-0.75, 0.35, 1.45]) {
    for (const h of [0.55, 1.0]) add(g, cyl(0.028, 0.028, 3.2, 8), mats.steel, x + dx, baseY + h + 0.1, s1 - 1.9, { rx: Math.PI / 2, cast: false });
    for (const dz of [-1.5, 0, 1.5]) add(g, cyl(0.03, 0.03, 1.0, 8), mats.steel, x + dx, baseY + 0.6, s1 - 1.9 + dz, { cast: false });
  }

  // --- Upper gallery corridor ---
  const bw = bridge.x1 - bridge.x0;
  const len = zN - bridge.zEnd;
  const mid = (zN + bridge.zEnd) / 2;
  add(g, box(bw, 0.06, len), mats.floorTile, bx, courtY - 0.03, mid, { cast: false });
  add(g, box(bw, 0.3, len), mats.cream, bx, courtY - 0.21, mid);
  const inner = bw / 2 - 0.14;
  const BAYS = Math.round(len / 2.8);
  const bay = len / BAYS;
  for (const s of [-1, 1]) {
    add(g, box(0.14, 1.15, len), mats.plaster, bx + s * (bw / 2 - 0.07), courtY + 0.575, mid);
    add(g, box(0.24, 0.07, len), mats.cream, bx + s * (bw / 2 - 0.07), courtY + 1.18, mid, { cast: false });
    add(g, box(0.12, 0.42, len), mats.plaster, bx + s * (bw / 2 - 0.07), courtY + 2.5, mid); // clerestory lintel
    add(g, box(0.1, 0.3, len), mats.steelFrame, bx + s * (bw / 2 - 0.1), courtY - 0.5, mid); // edge girder
    for (let i = 0; i <= BAYS; i++) {
      const pz = zN - i * bay;
      add(g, box(0.14, 1.15, 0.14), mats.plaster, bx + s * (bw / 2 - 0.07), courtY + 1.75, pz, { cast: false });
      if (i === BAYS) break;
      // Heritage temple painting on the white knee wall (the artwork includes its gilt frame)
      framed(g, bx + s * inner, courtY + 0.62, pz - bay / 2, -s * Math.PI / 2, 0.86, 0.86, mats.painting, mats.timber, { border: 0.03 });
    }
  }
  // Mono-pitch corrugated roof falling west, over a plastered ceiling
  add(g, box(bw - 0.1, 0.05, len), mats.ceiling, bx, courtY + 2.73, mid, { cast: false });
  add(g, box(bw + 0.45, 0.05, len + 0.3), mats.corrugated, bx - 0.05, courtY + 2.92, mid, { rz: 0.1 });
  // Lattice trestles down to grade
  for (let i = 1; i <= 5; i++) {
    const pz = zN - (i / 5.4) * len;
    const lo = Math.min(getTerrainHeight(bridge.x0, pz), getTerrainHeight(bridge.x1, pz)) - 0.4;
    const h = courtY - 0.36 - lo;
    for (const s of [-1, 1]) add(g, box(0.2, h, 0.2), mats.steelFrame, bx + s * (bw / 2 - 0.2), lo + h / 2, pz);
    const span = bw - 0.4;
    const n = Math.max(1, Math.round(h / 2.4));
    for (let k = 0; k < n; k++) {
      const seg = h / n;
      const y = lo + (k + 0.5) * seg;
      add(g, box(0.07, Math.hypot(span, seg), 0.07), mats.steelFrame, bx, y, pz, { rz: (k % 2 ? 1 : -1) * Math.atan2(span, seg), cast: false });
      add(g, box(span, 0.09, 0.09), mats.steelFrame, bx, lo + (k + 1) * seg - 0.05, pz, { cast: false });
    }
  }

  const light = new THREE.PointLight(0xffd9a0, 0, 16, 1.5);
  light.position.set(x + 0.6, baseY + 2.6, s1 - 0.8);
  g.add(light);
  lighting.registerAartiLight(light, 22);
  g.userData.lift = {
    x, zS, zN, zc, lower, upper,
    shed: { x0: x - hw, x1: x + hw, z0: zS, z1: s1, y: baseY + 0.1 },
  };
  return g;
}

// =============================================================================================
// 3. Twin carved Deepstambhs (~8.7 m)
// =============================================================================================
export function buildDeepstambh({ x, y, z, mats }) {
  const g = groupAt(x, y, z, 'Deepstambh');
  add(g, box(2.1, 0.3, 2.1), mats.basalt, 0, 0.15, 0);
  add(g, box(1.8, 0.2, 1.8), mats.ivory, 0, 0.4, 0);
  add(g, box(1.5, 0.75, 1.5), mats.ivory, 0, 0.87, 0);
  add(g, box(1.72, 0.14, 1.72), mats.cream, 0, 1.3, 0);
  const TIERS = 10;
  const y0 = 1.37;
  const H = 6.2;
  const tierH = H / TIERS;
  for (let t = 0; t < TIERS; t++) {
    const r = 0.62 - 0.27 * (t / (TIERS - 1));
    const ty = y0 + t * tierH;
    const mat = t % 2 ? mats.blush : mats.cream;
    // Waisted drum with a flaring, moulded lip
    add(g, lathe([[r * 1.06, 0], [r * 1.06, 0.06], [r * 0.84, 0.12], [r * 0.8, tierH * 0.55], [r * 0.98, tierH * 0.72], [r * 1.24, tierH * 0.84], [r * 1.24, tierH * 0.95], [r, tierH]], 16), mat, 0, ty, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (t % 2) * (Math.PI / 8);
      const b = groupAt(0, ty, 0);
      b.rotation.y = a;
      // Corbelled diya bracket
      add(b, box(0.12, 0.2, r * 0.5), mats.cream, 0, tierH * 0.66, r * 1.05, { rx: -0.5, cast: false });
      add(b, box(0.17, 0.06, 0.24), mats.cream, 0, tierH * 0.94, r * 1.36);
      if (t % 2 === 0 || i % 2 === 0) add(b, lathe([[0, 0], [0.04, 0.05], [0.03, 0.1], [0, 0.18]], 5), mats.flame, 0, tierH * 0.94 + 0.05, r * 1.38, { cast: false });
      g.add(b);
    }
  }
  for (const t of [1, 4, 7]) for (const a of [0.8, 2.4, 3.9, 5.5]) glowMark(g, Math.cos(a) * 0.75, y0 + t * tierH, Math.sin(a) * 0.75, 0.9);

  // Tulsi vrindavan crown (1908): lotus neck, octagonal carved stone planter, holy-basil bush
  const top = y0 + H;
  add(g, lathe([[0.34, 0], [0.5, 0.12], [0.5, 0.18], [0.3, 0.26], [0.28, 0.4], [0.52, 0.54]], 16), mats.cream, 0, top, 0);
  const py = top + 0.54;
  add(g, cyl(0.7, 0.62, 0.12, 8), mats.ivory, 0, py + 0.06, 0);
  add(g, cyl(0.6, 0.54, 0.5, 8), mats.relief, 0, py + 0.36, 0);
  add(g, cyl(0.72, 0.64, 0.13, 8), mats.ivory, 0, py + 0.67, 0);
  add(g, cyl(0.55, 0.55, 0.03, 8), mats.timber, 0, py + 0.74, 0, { cast: false });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    diya(g, Math.sin(a) * 0.63, py + 0.73, Math.cos(a) * 0.63, mats, 0.8);
  }
  for (let i = 0; i < 5; i++) add(g, cyl(0.012, 0.02, 0.6, 4), mats.timber, Math.cos(i * 1.26) * 0.12, py + 1.0, Math.sin(i * 1.26) * 0.12, { rz: -Math.cos(i * 1.26) * 0.3, rx: Math.sin(i * 1.26) * 0.3, cast: false });
  foliage(g, mats.leaf, [0, py + 1.18, 0], [0.5, 0.52, 0.5], 60, 0.42, TULSI);
  for (let i = 0; i < 7; i++) add(g, new THREE.ConeGeometry(0.022, 0.2, 5), mats.tulsiFlower, Math.cos(i * 2.4) * 0.05 * i, py + 1.76 - i * 0.035, Math.sin(i * 2.4) * 0.05 * i, { cast: false });
  for (const a of [0, 2.1, 4.2]) glowMark(g, Math.cos(a) * 0.7, py + 0.85, Math.sin(a) * 0.7, 1.2);
  return g;
}

// =============================================================================================
// 4. Crenellated parapet with roof statuettes, jharokha balconies
// =============================================================================================
function merlonGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0);
  s.lineTo(-0.2, 0.2);
  s.quadraticCurveTo(-0.18, 0.36, 0, 0.46);
  s.quadraticCurveTo(0.18, 0.36, 0.2, 0.2);
  s.lineTo(0.2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 3 });
  g.translate(0, 0, -0.08);
  return g;
}

/** Seated devta or recumbent Nandi on a small pedestal; faces local +Z. */
function roofStatue(parent, mats, x, y, z, ry, kind) {
  const g = groupAt(x, y, z);
  g.rotation.y = ry;
  const M = mats.cream;
  add(g, box(0.62, 0.5, 0.62), mats.ivory, 0, 0.25, 0);
  add(g, box(0.76, 0.1, 0.76), M, 0, 0.55, 0);
  const E = (r, p, rx = 0) => add(g, ball(1, 9), M, ...p, { s: r, rx });
  if (kind === 'nandi') {
    E([0.2, 0.2, 0.4], [0, 0.8, -0.05]);
    E([0.11, 0.14, 0.13], [0, 1.02, 0.04]);
    E([0.12, 0.2, 0.13], [0, 0.98, 0.28], 0.4);
    E([0.1, 0.1, 0.17], [0, 1.14, 0.42], 0.3);
    for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(0.03, 0.17, 5), M, s * 0.08, 1.28, 0.34, { rz: -s * 0.4 });
  } else {
    E([0.34, 0.12, 0.24], [0, 0.7, 0.04]);
    E([0.19, 0.27, 0.15], [0, 0.98, 0]);
    for (const s of [-1, 1]) E([0.06, 0.2, 0.07], [s * 0.24, 0.98, 0.06]);
    E([0.12, 0.14, 0.12], [0, 1.35, 0.01]);
    add(g, new THREE.ConeGeometry(0.11, 0.24, 8), M, 0, 1.56, 0);
  }
  parent.add(g);
}

/** Straight parapet run from (x0, z0) to (x1, z1); outward is to the right of travel (local +Z). */
export function parapet(parent, mats, x0, z0, x1, z1, y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = groupAt(x0, y, z0);
  g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  add(g, box(len + 0.3, 0.1, 0.42), mats.cream, len / 2, 0.05, 0);
  add(g, box(len + 0.24, 0.5, 0.26), mats.ivory, len / 2, 0.33, 0);
  add(g, box(len + 0.3, 0.1, 0.4), mats.cream, len / 2, 0.61, 0);
  const posts = Math.max(1, Math.round(len / 3.3));
  const span = len / posts;
  for (let p = 0; p <= posts; p++) {
    add(g, box(0.5, 0.95, 0.46), mats.cream, p * span, 0.47, 0);
    if (p < posts) roofStatue(g, mats, p * span, 0.92, 0, 0, p % 2 ? 'nandi' : 'devta');
    if (p === posts) break;
    const n = Math.floor((span - 0.6) / 0.46);
    for (let i = 0; i < n; i++) add(g, merlonGeometry(), mats.cream, (p + 0.5) * span + (i - (n - 1) / 2) * 0.46, 0.64, 0, { cast: i % 2 === 0 });
  }
  parent.add(g);
}

/** Closed rectangular parapet around a flat roof of half-size hx, hz. */
export function parapetRing(parent, mats, hx, hz, y, skipNorth = false, cz = 0) {
  parapet(parent, mats, -hx, cz + hz, hx, cz + hz, y);
  parapet(parent, mats, hx, cz + hz, hx, cz - hz, y);
  if (!skipNorth) parapet(parent, mats, hx, cz - hz, -hx, cz - hz, y);
  parapet(parent, mats, -hx, cz - hz, -hx, cz + hz, y);
}

/** Miniature projecting balcony for the shikhara faces. Local +Z points outward; w = width. */
export function jharokha(parent, mats, x, y, z, ry, w) {
  const g = groupAt(x, y, z);
  g.rotation.y = ry;
  const d = w * 0.55;
  const h = w * 0.78;
  add(g, rathaTower([[0, w * 0.16, d * 0.2], [w * 0.28, w * 0.5, d * 0.5]], { simple: true }), mats.blush, 0, -w * 0.28, d * 0.4);
  add(g, box(w * 1.08, w * 0.08, d * 1.1), mats.cream, 0, w * 0.04, d * 0.42);
  add(g, box(w * 0.96, w * 0.2, w * 0.05), mats.blush, 0, w * 0.17, d * 0.9, { cast: false });
  add(g, box(w * 0.74, h, 0.05), mats.shadowStone, 0, w * 0.06 + h / 2, d * 0.12, { cast: false });
  for (const s of [-1, 1]) {
    add(g, cyl(w * 0.05, w * 0.06, h, 6), mats.cream, s * w * 0.43, w * 0.08 + h / 2, d * 0.84);
    add(g, box(w * 0.09, h, d * 0.5), mats.blush, s * w * 0.43, w * 0.08 + h / 2, d * 0.2, { cast: false });
  }
  add(g, scallopedArch({ w: w * 0.8, h: w * 0.3, t: w * 0.05, openW: w * 0.74, rise: w * 0.24, foils: 5 }), mats.cream, 0, h * 0.72, d * 0.84, { cast: false });
  add(g, box(w * 1.26, w * 0.07, d * 1.4), mats.cream, 0, h + w * 0.12, d * 0.45);
  add(g, dome(w * 0.36, w * 0.36, 10), mats.blush, 0, h + w * 0.15, d * 0.42, { cast: false });
  parent.add(g);
}

// =============================================================================================
// 5. Compound buildings
// =============================================================================================

/** Yellow-gold carved double door in a stone frame; faces local +Z, origin at the sill. */
export function goldDoor(parent, mats, x, y, z, w = 1.7, h = 2.4) {
  const g = groupAt(x, y, z);
  const G = mats.goldPaint;
  for (const s of [-1, 1]) {
    add(g, box(0.16, h + 0.16, 0.16), mats.cream, s * (w / 2 + 0.08), (h + 0.16) / 2, 0.06, { cast: false });
    add(g, box(w / 2 - 0.02, h, 0.08), G, s * w / 4, h / 2, 0.04, { cast: false });
    for (let r = 0; r < 4; r++) {
      const py = (r + 0.5) * (h / 4);
      add(g, box(w / 2 - 0.2, h / 4 - 0.12, 0.05), G, s * w / 4, py, 0.09, { cast: false });
      add(g, box(0.18, 0.18, 0.04), mats.brass, s * w / 4, py, 0.125, { rz: Math.PI / 4, cast: false });
    }
    add(g, new THREE.TorusGeometry(0.07, 0.015, 5, 12), mats.brass, s * 0.12, h * 0.48, 0.14, { cast: false });
  }
  add(g, box(w + 0.4, 0.2, 0.22), mats.cream, 0, h + 0.18, 0.08, { cast: false });
  add(g, scallopedArch({ w: w + 0.2, h: 0.62, t: 0.1, openW: w * 0.7, rise: 0.36, foils: 5 }), G, 0, h + 0.28, 0.06, { cast: false });
  parent.add(g);
}

/** Two-slope Mangalore tile roof with ridge along local X, centred at the origin's eave height. */
function gableRoof(parent, mats, len, depth, rise, y) {
  const hd = depth / 2;
  const a = Math.atan2(rise, hd);
  const sl = Math.hypot(rise, hd);
  for (const s of [-1, 1]) {
    add(parent, box(len, 0.1, sl + 0.05), mats.roof, 0, y + rise / 2, s * hd / 2, { rx: s * a });
    add(parent, box(len, 0.16, 0.06), mats.timber, 0, y - 0.02, s * hd, { cast: false });
  }
  add(parent, cyl(0.13, 0.13, len + 0.1, 8), mats.roof, 0, y + rise + 0.06, 0, { rz: Math.PI / 2, cast: false });
}

/** Open timber-post verandah against a plastered wall with gold double doors. Faces local +Z. */
export function buildVerandah({ x, y, z, ry, len, depth = 3.8, doors = 2, mats }) {
  const g = groupAt(x, y, z, 'Verandah');
  g.rotation.y = ry;
  const EAVE = 3.0;
  add(g, box(len, 0.36, depth), mats.basalt, 0, 0.18, 0);
  add(g, box(len, 0.06, depth - 0.1), mats.floorTile, 0, 0.37, 0, { cast: false });
  add(g, box(len, EAVE + 0.5, 0.3), mats.plaster, 0, (EAVE + 0.5) / 2, -depth / 2 + 0.15);
  add(g, box(len, 0.7, 0.05), mats.terracotta, 0, 0.75, -depth / 2 + 0.32, { cast: false });
  const bays = Math.round(len / 2.8);
  const zf = depth / 2 - 0.25;
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + 0.15 + (i / bays) * (len - 0.3);
    add(g, box(0.42, 0.55, 0.42), mats.ivory, px, 0.62, zf);
    add(g, box(0.18, EAVE - 0.8, 0.18), mats.timber, px, 0.88 + (EAVE - 0.8) / 2, zf);
    add(g, box(1.1, 0.12, 0.14), mats.timber, px, EAVE - 0.12, zf, { cast: false });
    for (const s of [-1, 1]) add(g, box(0.09, 0.7, 0.09), mats.timber, px + s * 0.27, EAVE - 0.42, zf, { rz: s * 0.8 * -1, cast: false });
    add(g, box(0.1, 0.14, depth), mats.timber, px, EAVE + 0.06, 0, { cast: false });
  }
  add(g, box(len, 0.2, 0.18), mats.timber, 0, EAVE + 0.04, zf);
  gableRoof(g, mats, len + 0.5, depth + 0.9, 1.35, EAVE + 0.16);
  for (const s of [-1, 1]) {
    // Plastered gable ends
    const t = new THREE.Shape([new THREE.Vector2(-depth / 2, 0), new THREE.Vector2(depth / 2, 0), new THREE.Vector2(0, 1.08)]);
    add(g, new THREE.ExtrudeGeometry(t, { depth: 0.12, bevelEnabled: false }), mats.plaster, s * (len / 2 - 0.1) - 0.06, EAVE + 0.14, 0, { ry: Math.PI / 2, cast: false });
  }
  for (let d = 0; d < doors; d++) goldDoor(g, mats, ((d + 0.5) / doors - 0.5) * len, 0.4, -depth / 2 + 0.34);
  return g;
}

/** White two-storey heritage dharamshala / trust hall. Faces local +Z. */
export function buildDharamshala({ x, y, z, ry, len, depth = 3.8, mats }) {
  const g = groupAt(x, y, z, 'Dharamshala');
  g.rotation.y = ry;
  const F1 = 3.5;
  const H = 6.7;
  const zf = depth / 2;
  const zw = zf - 1.0; // recessed wall behind the arcade / gallery
  add(g, box(len, H, depth - 1.0), mats.plaster, 0, H / 2, -0.5);
  add(g, box(len + 0.1, 0.34, depth + 0.1), mats.basalt, 0, 0.17, 0);
  add(g, box(len, 0.24, depth + 0.3), mats.cream, 0, F1, 0.05);
  add(g, box(len + 0.4, 0.22, depth + 0.7), mats.cream, 0, H + 0.05, 0);
  const bays = Math.round(len / 3);
  const bay = len / bays;
  for (let i = 0; i <= bays; i++) {
    const px = Math.max(-len / 2 + 0.2, Math.min(len / 2 - 0.2, -len / 2 + i * bay));
    add(g, box(0.4, F1, 0.4), mats.plaster, px, F1 / 2, zf - 0.2);
    add(g, box(0.52, 0.16, 0.52), mats.cream, px, 2.1, zf - 0.2, { cast: false });
    add(g, box(0.22, H - F1, 0.22), mats.plaster, px, (F1 + H) / 2, zf - 0.15);
    if (i === bays) break;
    const cx = -len / 2 + (i + 0.5) * bay;
    add(g, scallopedArch({ w: bay - 0.3, h: 1.3, t: 0.26, openW: bay - 0.42, rise: 1.0, foils: 9 }), mats.plaster, cx, F1 - 1.36, zf - 0.2);
    // Ground floor: gold doors alternate with shuttered windows; louvred doors above
    if (i % 2) goldDoor(g, mats, cx, 0.34, zw + 0.02, 1.5, 2.2);
    else {
      add(g, box(1.2, 1.4, 0.08), mats.cream, cx, 1.75, zw + 0.03, { cast: false });
      add(g, box(1.0, 1.2, 0.08), mats.shutter, cx, 1.75, zw + 0.07, { cast: false });
    }
    add(g, box(1.16, 2.2, 0.08), mats.cream, cx, F1 + 1.25, zw + 0.03, { cast: false });
    for (const s of [-1, 1]) {
      add(g, box(0.46, 2.0, 0.08), mats.shutter, cx + s * 0.25, F1 + 1.2, zw + 0.07, { cast: false });
    }
    // Balcony rail
    add(g, box(bay - 0.2, 0.08, 0.1), mats.cream, cx, F1 + 1.05, zf - 0.12, { cast: false });
    for (let k = 0; k < 9; k++) add(g, box(0.05, 0.9, 0.05), mats.shutter, cx + (k - 4) * (bay - 0.4) / 9, F1 + 0.58, zf - 0.12, { cast: false });
  }
  gableRoof(g, mats, len + 0.8, depth + 1.2, 1.7, H + 0.18);
  for (const s of [-1, 1]) {
    const t = new THREE.Shape([new THREE.Vector2(-depth / 2 - 0.1, 0), new THREE.Vector2(depth / 2 + 0.1, 0), new THREE.Vector2(0, 1.42)]);
    add(g, new THREE.ExtrudeGeometry(t, { depth: 0.2, bevelEnabled: false }), mats.plaster, s * (len / 2 - 0.1) - 0.1, H + 0.15, 0, { ry: Math.PI / 2 });
  }
  return g;
}

/** White-plastered compound wall with pilasters and moulded coping. */
export function compoundWall(parent, mats, x0, z0, x1, z1, y, h = 2.7) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = groupAt(x0, y, z0);
  g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  add(g, box(len, 0.5, 0.52), mats.basalt, len / 2, 0.25, 0);
  add(g, box(len, h, 0.36), mats.plaster, len / 2, h / 2, 0);
  add(g, box(len + 0.1, 0.14, 0.58), mats.cream, len / 2, h + 0.05, 0);
  add(g, box(len, 0.16, 0.3), mats.terracotta, len / 2, h + 0.19, 0, { cast: false });
  const n = Math.max(1, Math.round(len / 3.4));
  for (let i = 0; i <= n; i++) {
    add(g, box(0.5, h + 0.2, 0.54), mats.plaster, (i / n) * len, (h + 0.2) / 2, 0);
    add(g, box(0.62, 0.12, 0.66), mats.cream, (i / n) * len, h + 0.26, 0, { cast: false });
    add(g, dome(0.2, 0.28, 8), mats.cream, (i / n) * len, h + 0.32, 0, { cast: false });
  }
  parent.add(g);
}

/** White marble arrival portal at the head of the 108 steps, with the maroon / gold plaque. */
export function buildArrivalPortal({ x, y, z, openW, mats }) {
  const g = groupAt(x, y, z, 'ArrivalPortal');
  const px = openW / 2 + 0.42;
  for (const s of [-1, 1]) {
    for (const dz of [-0.62, 0.62]) column(g, s * px, 0, dz, { h: 4.3, r: 0.22, mats });
    add(g, box(0.5, 4.0, 0.9), mats.cream, s * px, 2.0, 0);
    strand(g, mats, s * (openW / 2 - 0.05), 4.0, 0.75, 1.5, 0.065);
  }
  for (const dz of [-0.62, 0.62]) {
    add(g, scallopedArch({ w: openW + 1.3, h: 2.3, t: 0.3, openW, rise: 1.75, foils: 13 }), mats.cream, 0, 3.0, dz);
    for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(0.2, 0.05, 6, 16), mats.ivory, s * (openW / 2 - 0.2), 4.85, dz + Math.sign(dz) * 0.17, { cast: false });
  }
  add(g, box(openW + 2.0, 0.24, 2.2), mats.ivory, 0, 5.4, 0);
  add(g, box(openW + 2.5, 0.14, 2.8), mats.cream, 0, 5.6, 0);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) add(g, box(0.14, 0.24, 0.4), mats.cream, (i - 5) * 0.55, 5.4, s * 1.18, { cast: false });
  add(g, box(openW + 1.8, 0.2, 2.0), mats.ivory, 0, 5.76, 0);
  for (const s of [-1, 1]) parapet(g, mats, s > 0 ? -openW / 2 - 0.7 : openW / 2 + 0.7, s * 0.85, s > 0 ? openW / 2 + 0.7 : -openW / 2 - 0.7, s * 0.85, 5.84);
  add(g, dome(0.75, 0.75, 18), mats.cream, 0, 5.86, 0);
  add(g, kalash(0.7, 10), mats.brass, 0, 6.58, 0);
  // ॐ नमः शिवाय board hanging below the arch crown, readable from both sides
  for (const s of [-1, 1]) add(g, cyl(0.012, 0.012, 1.0, 4), mats.brass, s * 0.72, 4.45, 0.3, { cast: false });
  add(g, box(1.92, 0.86, 0.08), mats.brass, 0, 3.62, 0.3);
  add(g, new THREE.PlaneGeometry(1.84, 0.77), mats.omPlaque, 0, 3.62, 0.35, { cast: false });
  add(g, new THREE.PlaneGeometry(1.84, 0.77), mats.omPlaque, 0, 3.62, 0.25, { ry: Math.PI, cast: false });
  add(g, toran(openW - 0.3, 0.42, { bays: 2, sag: 0.22 }), mats.toran, 0, 3.18, 0.36, { cast: false });
  return g;
}

/** Lower flat-roofed colonnaded portico hugging the hall; terracotta pediment accents. Faces +Z. */
export function buildSidePortico({ x, y, z, ry, len, depth, mats }) {
  const g = groupAt(x, y, z, 'SidePortico');
  g.rotation.y = ry;
  const H = 3.3;
  add(g, box(len, 0.45, depth), mats.marble, 0, 0.225, 0);
  add(g, box(len + 0.1, 0.12, depth + 0.1), mats.cream, 0, 0.4, 0, { cast: false });
  const bays = Math.round(len / 2.6);
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + 0.25 + (i / bays) * (len - 0.5);
    add(g, box(0.36, H - 0.45, 0.36), mats.cream, px, 0.45 + (H - 0.45) / 2, depth / 2 - 0.25);
    add(g, box(0.5, 0.5, 0.5), mats.cream, px, 0.7, depth / 2 - 0.25);
    add(g, box(0.95, 0.18, 0.42), mats.cream, px, H - 0.12, depth / 2 - 0.25, { cast: false });
    // Elephant-bracket plinth: head, ear flaps and trunk on the outer face
    add(g, ball(0.2), mats.cream, px, 0.55, depth / 2 + 0.06, { cast: false });
    for (const s of [-1, 1]) add(g, ball(1), mats.cream, px + s * 0.17, 0.57, depth / 2 + 0.04, { s: [0.1, 0.15, 0.04], cast: false });
    add(g, cyl(0.045, 0.075, 0.45, 6), mats.cream, px, 0.28, depth / 2 + 0.2, { cast: false });
    if (i < bays) add(g, box(len / bays - 0.4, 0.55, 0.1), mats.ivory, px + (len - 0.5) / bays / 2, 0.75, depth / 2 - 0.25, { cast: false });
  }
  add(g, box(len + 0.4, 0.2, depth + 0.5), mats.cream, 0, H + 0.1, 0.1);
  add(g, box(len + 0.42, 0.09, 0.06), mats.terracotta, 0, H + 0.1, depth / 2 + 0.37, { cast: false });
  add(g, box(len + 0.2, 0.42, depth + 0.2), mats.cream, 0, H + 0.4, 0.05);
  add(g, box(len + 0.5, 0.12, depth + 0.6), mats.cream, 0, H + 0.66, 0.1);
  add(g, box(len + 0.22, 0.07, 0.05), mats.terracotta, 0, H + 0.5, depth / 2 + 0.17, { cast: false });
  for (let i = 0; i < bays; i++) {
    // Little stepped terracotta pediments along the cornice
    const px = -len / 2 + (i + 0.5) * (len / bays);
    add(g, rathaTower([[0, 0.42, 0.12], [0.12, 0.42, 0.12], [0.12, 0.28, 0.1], [0.26, 0.24, 0.09], [0.44, 0.03, 0.05]], { simple: true }), mats.terracotta, px, H + 0.7, depth / 2 + 0.22);
  }
  return g;
}

// =============================================================================================
// 6. The six named subsidiary shrines
// =============================================================================================

/** Lotus of outward-leaning petals, sitting on y = 0. */
function lotus(parent, mats, x, y, z, r, hex, petals = 10) {
  const g = groupAt(x, y, z);
  for (const [n, k, lean] of [[petals, 1, 1.0], [petals - 3, 0.7, 0.55]]) {
    for (let i = 0; i < n; i++) {
      const p = groupAt(0, 0, 0);
      p.rotation.y = (i / n) * Math.PI * 2;
      add(p, tint(ball(1, 6), hex), mats.paint, 0, r * 0.28, r * 0.5 * k, { rx: lean, s: [r * 0.24, r * 0.5, r * 0.07], cast: false });
      g.add(p);
    }
  }
  parent.add(g);
}

/** Seated, garlanded miniature murti with gilt crown(s); `heads` are fanned about the centre. */
function miniMurti(parent, mats, x, y, z, { skin, cloth, heads = 1, arms = 1, s = 1 }) {
  const g = groupAt(x, y, z);
  g.scale.setScalar(s);
  const E = (hex, r, p, rot = {}) => add(g, tint(ball(1, 9), hex), mats.paint, ...p, { ...rot, s: r, cast: false });
  E(cloth, [0.27, 0.09, 0.19], [0, 0.09, 0.03]);
  E(cloth, [0.15, 0.15, 0.13], [0, 0.2, 0]);
  E(skin, [0.13, 0.18, 0.1], [0, 0.36, 0]);
  for (const t of [-1, 1]) for (let k = 0; k < arms; k++) E(skin, [0.035, 0.14, 0.04], [t * (0.18 + k * 0.03), 0.38 + k * 0.09, 0.04], { rz: t * (0.5 + k * 1.1) });
  for (let h = 0; h < heads; h++) {
    const k = h - (heads - 1) / 2;
    const hx = k * 0.125;
    const hz = -Math.abs(k) * 0.045;
    E(skin, [0.075, 0.09, 0.075], [hx, 0.6, hz + 0.02]);
    add(g, lathe([[0.075, 0], [0.085, 0.03], [0.06, 0.09], [0.03, 0.14], [0, 0.2]], 8), mats.brass, hx, 0.655, hz, { cast: false });
  }
  garlandRing(g, mats, 0, 0.4, 0.07, 0.13, 0.17, 12, 0.024, { rx: 1.0 });
  parent.add(g);
}

/** Vertical wheel / sunburst facing +Z. */
function sunburst(parent, mats, x, y, z, r, rays) {
  add(parent, cyl(r * 0.52, r * 0.52, 0.04, 20), mats.goldPaint, x, y, z, { rx: Math.PI / 2, cast: false });
  add(parent, new THREE.TorusGeometry(r * 0.54, 0.02, 5, 20), mats.brass, x, y, z + 0.02, { cast: false });
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const len = r * (i % 2 ? 0.34 : 0.48);
    add(parent, new THREE.ConeGeometry(r * 0.09, len, 4), mats.goldPaint, x + Math.sin(a) * (r * 0.52 + len / 2), y + Math.cos(a) * (r * 0.52 + len / 2), z, { rz: -a, cast: false });
  }
}

// Emblem builders: origin on the altar top, about 1.1 m of headroom, facing +Z
const EMBLEMS = {
  'lakshmi-narayan'(g, mats) {
    lotus(g, mats, 0, 0, 0.02, 0.42, 0xf08db0, 12);
    miniMurti(g, mats, -0.17, 0.2, 0, { skin: 0x3f6fae, cloth: 0xf2b322, arms: 2, s: 0.9 });
    miniMurti(g, mats, 0.2, 0.2, 0.04, { skin: 0xf0c08a, cloth: 0xc21f3e, arms: 2, s: 0.8 });
    // Sudarshana chakra on the left, white shankh on the right
    add(g, new THREE.TorusGeometry(0.13, 0.022, 5, 18), mats.goldPaint, -0.55, 0.62, 0, { cast: false });
    add(g, cyl(0.035, 0.035, 0.05, 8), mats.goldPaint, -0.55, 0.62, 0, { rx: Math.PI / 2, cast: false });
    for (let i = 0; i < 4; i++) add(g, box(0.25, 0.02, 0.02), mats.goldPaint, -0.55, 0.62, 0, { rz: (i * Math.PI) / 4, cast: false });
    add(g, cyl(0.015, 0.02, 0.5, 6), mats.brass, -0.55, 0.25, 0, { cast: false });
    add(g, lathe([[0, 0], [0.03, 0.05], [0.1, 0.17], [0.115, 0.24], [0.075, 0.31], [0.055, 0.33], [0.045, 0.37], [0, 0.41]], 10), mats.ash, 0.56, 0.12, 0.05, { rz: -0.25, cast: false });
    add(g, cyl(0.09, 0.12, 0.12, 8), mats.brass, 0.56, 0.06, 0.05, { cast: false });
  },
  'kashi-vishwanath'(g, mats) {
    add(g, lathe([[0.4, 0], [0.4, 0.06], [0.24, 0.14], [0.26, 0.2], [0.42, 0.27], [0.42, 0.34], [0.36, 0.33], [0, 0.32]], 20), mats.silver, 0, 0, 0);
    add(g, box(0.16, 0.06, 0.24), mats.silver, 0.45, 0.31, 0.1, { ry: 1.2, cast: false });
    add(g, new THREE.CapsuleGeometry(0.15, 0.3, 5, 16), mats.lingam, 0, 0.5, 0);
    for (let i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(0.154, 0.154, 0.02, 10, 1, true, -0.7, 1.4), mats.ash, 0, 0.52 + i * 0.038, 0, { cast: false });
    add(g, new THREE.TorusGeometry(0.2, 0.028, 6, 20), mats.brass, 0, 0.36, 0, { rx: Math.PI / 2, cast: false });
    add(g, ball(1, 8), mats.brass, 0, 0.86, -0.12, { s: [0.13, 0.16, 0.03], rx: 0.35, cast: false });
    add(g, cyl(0.025, 0.03, 0.5, 6), mats.brass, 0, 0.6, -0.19, { cast: false });
    trishul(g, mats, -0.5, 0, 0, 1.0);
    garlandRing(g, mats, 0, 0.4, 0, 0.21, 0.21, 16, 0.03);
  },
  'virat-swaroop'(g, mats) {
    sunburst(g, mats, 0, 0.62, -0.16, 0.6, 20);
    miniMurti(g, mats, 0, 0.02, 0.04, { skin: 0x3a5f9c, cloth: 0xf2a21b, heads: 5, arms: 4, s: 1.12 });
    // Great mukut above the central face
    add(g, lathe([[0.1, 0], [0.12, 0.05], [0.09, 0.14], [0.05, 0.22], [0, 0.3]], 10), mats.brass, 0, 0.76, 0.05, { cast: false });
  },
  hanuman(g, mats) {
    const E = (hex, r, p, rot = {}) => add(g, tint(ball(1, 9), hex), mats.paint, ...p, { ...rot, s: r, cast: false });
    const skin = 0xe2481a;
    for (const s of [-1, 1]) {
      E(skin, [0.07, 0.22, 0.075], [s * 0.1, 0.2, 0], { rz: s * 0.12 });
      E(skin, [0.055, 0.055, 0.1], [s * 0.13, 0.03, 0.05]);
      E(skin, [0.05, 0.16, 0.055], [s * 0.23, 0.6, 0.03], { rz: s * 0.55 });
    }
    E(0xf2a21b, [0.17, 0.13, 0.13], [0, 0.4, 0]);
    E(skin, [0.17, 0.2, 0.125], [0, 0.6, 0]);
    E(skin, [0.105, 0.115, 0.105], [0, 0.87, 0.01]);
    E(0xf08a50, [0.065, 0.048, 0.065], [0, 0.84, 0.09]);
    for (const s of [-1, 1]) {
      E(0xf08a50, [0.03, 0.04, 0.015], [s * 0.11, 0.88, 0]);
      E(0x1a1208, [0.013, 0.015, 0.01], [s * 0.04, 0.9, 0.1]);
    }
    add(g, lathe([[0.1, 0], [0.11, 0.03], [0.08, 0.09], [0.04, 0.15], [0, 0.2]], 10), mats.brass, 0, 0.94, 0, { cast: false });
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.4, -0.1), new THREE.Vector3(-0.3, 0.5, -0.14), new THREE.Vector3(-0.34, 0.85, -0.12), new THREE.Vector3(-0.22, 1.05, -0.1)]), 12, 0.025, 6), mats.sindoor, 0, 0, 0, { cast: false });
    // Gada (mace)
    add(g, lathe([[0.03, 0], [0.022, 0.05], [0.022, 0.5], [0.1, 0.56], [0.14, 0.68], [0.12, 0.8], [0.04, 0.87], [0, 0.95]], 12), mats.goldPaint, 0.42, 0, 0.08);
    garlandRing(g, mats, 0, 0.62, 0.05, 0.16, 0.22, 16, 0.028, { rx: 1.05 });
  },
  'gayatri-mata'(g, mats) {
    sunburst(g, mats, 0, 0.68, -0.18, 0.48, 16);
    lotus(g, mats, 0, 0, 0.02, 0.42, 0xf0b428, 12);
    miniMurti(g, mats, 0, 0.18, 0.02, { skin: 0xf3cf9c, cloth: 0xd9343f, heads: 5, arms: 3, s: 0.98 });
  },
  datta(g, mats) {
    miniMurti(g, mats, 0, 0.02, 0, { skin: 0xd9a87c, cloth: 0xe8741e, heads: 3, arms: 3, s: 1.2 });
    trishul(g, mats, -0.5, 0, 0, 1.08);
    // Kamandalu: spouted water pot with a loop handle
    add(g, lathe([[0, 0], [0.09, 0], [0.14, 0.08], [0.14, 0.16], [0.07, 0.23], [0.09, 0.27], [0.05, 0.31], [0, 0.33]], 12), mats.copper, 0.5, 0, 0.08);
    add(g, new THREE.TorusGeometry(0.1, 0.014, 5, 12, Math.PI), mats.copper, 0.5, 0.26, 0.08, { cast: false });
    add(g, cyl(0.014, 0.024, 0.13, 6), mats.copper, 0.65, 0.18, 0.08, { rz: -0.8, cast: false });
  },
};

/** Carved white-marble devakulika with altar, emblem, diyas and bilingual plaque. Faces local +Z. */
export function buildNamedShrine({ x, y, z, ry, id, mats }) {
  const index = SHRINES.findIndex((s) => s.id === id);
  const g = groupAt(x, y, z, `Shrine:${id}`);
  g.rotation.y = ry;
  const F = 0.7;
  const H = 2.05;
  add(g, box(2.4, 0.26, 2.0), mats.ivory, 0, 0.13, 0);
  add(g, box(2.2, 0.36, 1.8), mats.relief, 0, 0.42, 0);
  add(g, box(2.3, 0.1, 1.9), mats.marble, 0, F - 0.05, 0, { cast: false });
  add(g, box(2.05, H, 0.14), mats.ivory, 0, F + H / 2, -0.76);
  for (const s of [-1, 1]) {
    add(g, box(0.14, H, 1.0), mats.ivory, s * 0.95, F + H / 2, -0.28);
    add(g, box(0.03, 1.3, 0.7), mats.relief, s * 1.03, F + 1.05, -0.28, { cast: false });
    add(g, box(0.27, 0.24, 0.27), mats.cream, s * 0.92, F + 0.12, 0.7);
    add(g, cyl(0.085, 0.1, H - 0.4, 10), mats.cream, s * 0.92, F + H / 2, 0.7);
    add(g, box(0.27, 0.16, 0.27), mats.cream, s * 0.92, F + H - 0.08, 0.7);
  }
  add(g, scallopedArch({ w: 1.96, h: 0.62, t: 0.14, openW: 1.66, rise: 0.48, foils: 5 }), mats.cream, 0, F + H - 0.62, 0.7);
  add(g, toran(1.7, 0.3, { bays: 2, sag: 0.1 }), mats.toran, 0, F + H - 0.04, 0.8, { cast: false });

  // Eave, plaque, stepped roof and miniature shikhara
  const R = F + H;
  add(g, box(2.7, 0.1, 2.2), mats.cream, 0, R + 0.05, 0);
  add(g, box(2.74, 0.05, 2.24), mats.terracotta, 0, R - 0.02, 0, { cast: false });
  add(g, box(2.2, 0.56, 1.7), mats.ivory, 0, R + 0.38, 0);
  const [cu, cv] = [index % 2, 2 - Math.floor(index / 2)];
  framed(g, 0, R + 0.44, 0.86, 0, 1.95, 0.65, mats.shrinePlaque, mats.brass, { border: 0.05, uv: [cu / 2, cv / 3, (cu + 1) / 2, (cv + 1) / 3] });
  add(g, box(2.4, 0.1, 1.95), mats.cream, 0, R + 0.71, -0.05);
  add(g, rathaTower(spireProfile(1.6, 0.8, 0.3, 4), { simple: true }), mats.blush, 0, R + 0.76, -0.08);
  add(g, amalaka(0.34, 0.2, 10, 2), mats.cream, 0, R + 2.42, -0.08);
  add(g, kalash(0.5, 9), mats.brass, 0, R + 2.5, -0.08);

  // Gilded altar backdrop, throne, emblem, lamps
  const altar = new THREE.PlaneGeometry(1.74, 1.96);
  add(g, altar, mats.altar, 0, F + 1.0, -0.68, { cast: false });
  add(g, box(1.5, 0.3, 0.72), mats.marble, 0, F + 0.15, -0.28);
  add(g, box(1.54, 0.04, 0.76), mats.brass, 0, F + 0.31, -0.28, { cast: false });
  const e = groupAt(0, F + 0.33, -0.28);
  EMBLEMS[id](e, mats);
  g.add(e);
  for (const s of [-1, 1]) {
    diya(g, s * 0.6, F, 0.4, mats, 1.5);
    glowMark(g, s * 0.6, F + 0.16, 0.42, 1.1);
    strand(g, mats, s * 0.74, F + H - 0.3, 0.76, 0.9, 0.04);
  }
  diya(g, 0, F, 0.5, mats, 1.8);
  glowMark(g, 0, F + 0.2, 0.52, 1.5);
  return g;
}

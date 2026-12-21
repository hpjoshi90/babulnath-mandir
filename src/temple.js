import * as THREE from 'three';
import { createTextures } from './textures.js';
import {
  add, amalaka, bakeStatic, box, buildDeepstambh, buildEntranceGateway, buildFlowerStalls,
  buildGarbhagrihaInterior, buildHangingBell, buildNandiPavilion, chhatri, column, cyl, diya, dome,
  garlandRing, groupAt, kalash, lathe, rathaTower, scallopedArch, spireProfile, strand, tint, toran, trishul,
} from './details.js';

function createMaterials(textures, lighting) {
  const std = (name, opts) => Object.assign(new THREE.MeshStandardMaterial(opts), { name });
  const pbr = (name, set, bumpScale, opts = {}) => std(name, {
    map: set.map, bumpMap: set.bumpMap, bumpScale, roughnessMap: set.roughnessMap, roughness: 1, ...opts,
  });
  const envMap = textures.environment;
  const weathered = new THREE.Color().setRGB(1.75, 1.66, 1.52);

  const mats = {
    marble: pbr('marble', textures.marble, 0.8, { envMap }),
    sandstone: pbr('sandstone', textures.sandstone, 2.2),
    cream: pbr('cream', textures.creamStone, 1.0),
    basalt: pbr('basalt', textures.basalt, 2.4),
    step: pbr('step', textures.basalt, 1.2, { color: weathered }),
    roof: pbr('roof', textures.roofTile, 2.5),
    brass: pbr('brass', textures.brass, 0.5, { metalness: 0.85, envMap }),
    copper: std('copper', { color: 0xb9743a, roughness: 0.36, metalness: 0.8, envMap }),
    silver: std('silver', { color: 0xdfe0e2, roughness: 0.3, metalness: 0.85, envMap }),
    blackStone: std('blackStone', { color: 0x2b2a2c, roughness: 0.42, metalness: 0.1, envMap }),
    lingam: std('lingam', { color: 0x141315, roughness: 0.16, metalness: 0.15, envMap }),
    ash: std('ash', { color: 0xf4f0e6, roughness: 0.9 }),
    sindoor: std('sindoor', { color: 0xd8391a, roughness: 0.6 }),
    bellInner: std('bellInner', { color: 0x5a4218, roughness: 0.6, metalness: 0.5, side: THREE.BackSide }),
    paint: std('paint', { vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }),
    toran: std('toran', { map: textures.toran.map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }),
    signboard: std('signboard', {
      map: textures.signboard.map, emissiveMap: textures.signboard.map, emissive: 0xffffff, roughness: 0.55,
    }),
    inlay: std('inlay', { map: textures.inlay.map, roughness: 0.32, envMap, polygonOffset: true, polygonOffsetFactor: -1 }),
    medallion: std('medallion', { map: textures.medallion.map, roughness: 0.32, envMap, polygonOffset: true, polygonOffsetFactor: -2 }),
    lamp: std('lamp', { color: 0xffe4a0, emissive: 0xff9a2e, roughness: 0.35 }),
    flame: std('flame', { color: 0xffd98a, emissive: 0xff7d12, roughness: 0.5 }),
  };
  lighting.registerAartiEmissive(mats.lamp, 2.6, 0.25);
  lighting.registerAartiEmissive(mats.flame, 3.4, 1.3);
  lighting.registerAartiEmissive(mats.signboard, 0.55, 0.04);
  return mats;
}

/**
 * Shree Babulnath Mandir — Gujarat-Nagara hero architecture on the Malabar Hill spur.
 *
 * Built as four zones (approach, courtyard, sabhamandap, garbhagriha), each baked to roughly one
 * mesh per material so the carving density stays cheap in draw calls and zones still frustum-cull.
 */
export function createBabulnathTemple(terrain, lighting) {
  const group = new THREE.Group();
  group.name = 'BabulnathMandir';

  const { getTerrainHeight, registerWalkableSurface } = terrain;

  // Real OSM temple centroid (x=1.9, z=-44.3)
  const CX = 2.0;
  const CZ = -44.0;
  const COURT_W = 38.0;
  const COURT_D = 46.0;
  const COURT_SOUTH_Z = CZ + COURT_D * 0.5; // -21.0
  const COURT_NORTH_Z = CZ - COURT_D * 0.5; // -67.0
  const COURT_Y = getTerrainHeight(CX, CZ) + 4.0;

  // Grand staircase runs due North from Babulnath Road up to the South Gate
  const STAIR_START = { x: 2.0, z: 48.0 };
  const STAIR_END = { x: CX, z: COURT_SOUTH_Z };
  const STAIR_BASE_Y = getTerrainHeight(STAIR_START.x, STAIR_START.z) + 0.15;
  const STAIR_TOP_Y = COURT_Y;
  const STAIR_WIDTH = 5.6;
  const dxS = STAIR_END.x - STAIR_START.x;
  const dzS = STAIR_END.z - STAIR_START.z;
  const stairLen = Math.hypot(dxS, dzS);
  const totalRise = STAIR_TOP_Y - STAIR_BASE_Y;

  const NANDI_Z = CZ + 13.5; // -30.5
  const SABHA_Z = CZ + 2.5; // -41.5
  const SANCTUM_Z = CZ - 10.5; // -54.5
  const SABHA_FLOOR = 0.9; // above the courtyard
  const SANCTUM_FLOOR = 1.1;

  const textures = createTextures();
  const mats = createMaterials(textures, lighting);

  const approach = groupAt(0, 0, 0, 'Approach');
  const courtyard = groupAt(0, 0, 0, 'Courtyard');
  const sabha = groupAt(CX, COURT_Y, SABHA_Z, 'Sabhamandap');
  const sanctum = groupAt(CX, COURT_Y, SANCTUM_Z, 'Garbhagriha');
  group.add(approach, courtyard, sabha, sanctum);

  // =========================================================================
  // 1. APPROACH — gateway, bazaar, covered 108-step staircase
  // =========================================================================
  approach.add(buildEntranceGateway({
    x: STAIR_START.x, y: STAIR_BASE_Y, z: STAIR_START.z - 0.4, textures, mats, lighting,
  }));
  approach.add(buildFlowerStalls({ getTerrainHeight, textures, mats, lighting }));
  buildStaircase();

  function buildStaircase() {
    const slope = totalRise / stairLen;

    // Level treads: 4 flights x 27 = 108 steps with 3 landings centred on the ramp line
    const FLIGHTS = 4;
    const PER_FLIGHT = 27;
    const LANDING = 1.6;
    const steps = groupAt(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z);
    for (let f = 0; f < FLIGHTS; f++) {
      const sA = (f / FLIGHTS) * stairLen + (f ? LANDING / 2 : 0);
      const sB = ((f + 1) / FLIGHTS) * stairLen - (f < FLIGHTS - 1 ? LANDING / 2 : 0);
      const hA = (f / FLIGHTS) * totalRise;
      const run = (sB - sA) / PER_FLIGHT;
      const riser = totalRise / (FLIGHTS * PER_FLIGHT);
      for (let j = 0; j < PER_FLIGHT; j++) {
        const y = hA + (j + 1) * riser;
        const s = sA + (j + 0.5) * run;
        add(steps, box(STAIR_WIDTH, 0.7, run + 0.02), mats.step, 0, y - 0.35, -s, { cast: false });
        add(steps, box(STAIR_WIDTH, 0.045, 0.09), mats.cream, 0, y - 0.018, -(s - run / 2) + 0.012, { cast: false }); // nosing
      }
      if (f < FLIGHTS - 1) {
        const y = hA + PER_FLIGHT * riser;
        add(steps, box(STAIR_WIDTH, 0.7, LANDING + 0.02), mats.step, 0, y - 0.35, -(sB + LANDING / 2), { cast: false });
        add(steps, box(STAIR_WIDTH - 1, 0.02, LANDING - 0.5), mats.sandstone, 0, y + 0.005, -(sB + LANDING / 2), { cast: false });
      }
    }
    approach.add(steps);

    // Everything that follows the slope is authored flat, then sheared: y' = y - slope * z
    const ramp = new THREE.Group();
    ramp.matrixAutoUpdate = false;
    ramp.matrix.makeTranslation(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z)
      .multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -slope, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    const midZ = -stairLen / 2;

    add(ramp, box(STAIR_WIDTH + 0.9, 8, stairLen), mats.basalt, 0, -4.5, midZ);
    const wood = 0x5a3822;
    const RAIL_X = STAIR_WIDTH / 2 + 0.25;
    for (const side of [-1, 1]) {
      add(ramp, box(0.5, 0.9, stairLen), mats.sandstone, side * RAIL_X, -0.12, midZ);
      add(ramp, box(0.6, 0.09, stairLen), mats.cream, side * RAIL_X, 0.37, midZ, { cast: false });
    }
    // Brass handrails (both sides + centre) on vertical balusters; centre rail opens at landings
    const railRun = (x, s0, s1, foot) => {
      const len = s1 - s0;
      const zc = -(s0 + s1) / 2;
      add(ramp, box(0.075, 0.075, len), mats.brass, x, 1.05, zc);
      add(ramp, box(0.04, 0.04, len), mats.brass, x, 0.72, zc, { cast: false });
      const n = Math.max(1, Math.round(len / 1.25));
      for (let i = 0; i <= n; i++) {
        const z = -(s0 + (i / n) * len);
        add(ramp, cyl(0.026, 0.03, 1.05 - foot, 6), mats.brass, x, (1.05 + foot) / 2, z, { cast: false });
        if (i === 0 || i === n) add(ramp, new THREE.SphereGeometry(0.07, 8, 6), mats.brass, x, 1.12, z, { cast: false });
      }
    };
    for (const side of [-1, 1]) railRun(side * RAIL_X, 1.4, stairLen - 0.8, 0.38);
    for (let f = 0; f < FLIGHTS; f++) {
      railRun(0, (f / FLIGHTS) * stairLen + 1.5, ((f + 1) / FLIGHTS) * stairLen - 1.5, -0.3);
    }

    // Pilgrim canopy: timber trusses on steel posts under a pitched tile roof
    const s0 = 2.4;
    const s1 = 66.0;
    const BAYS = 12;
    const EAVE_X = 3.95;
    const EAVE_Y = 3.3;
    const RIDGE_Y = 4.6;
    const pitch = Math.atan2(RIDGE_Y - EAVE_Y, EAVE_X);
    const gable = (lift, th, ex) => {
      const ey = RIDGE_Y - (RIDGE_Y - EAVE_Y) * (ex / EAVE_X);
      const s = new THREE.Shape();
      s.moveTo(-ex, ey + lift);
      s.lineTo(0, RIDGE_Y + lift);
      s.lineTo(ex, ey + lift);
      s.lineTo(ex, ey + lift + th);
      s.lineTo(0, RIDGE_Y + lift + th);
      s.lineTo(-ex, ey + lift + th);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: s1 - s0, bevelEnabled: false });
      const uv = g.attributes.uv; // tile courses run across the slope, not along it
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), -Math.abs(uv.getX(i)));
      return g;
    };
    add(ramp, gable(0.12, 0.1, EAVE_X), mats.roof, 0, 0, -s1);
    add(ramp, tint(gable(0.06, 0.05, EAVE_X - 0.08), 0x8a5c38), mats.paint, 0, 0, -s1, { cast: false });
    add(ramp, cyl(0.13, 0.13, s1 - s0, 8), mats.roof, 0, RIDGE_Y + 0.2, -(s0 + s1) / 2, { rx: Math.PI / 2, cast: false });
    for (const side of [-1, 1]) {
      add(ramp, tint(box(0.12, 0.2, s1 - s0), wood), mats.paint, side * RAIL_X, 3.28, -(s0 + s1) / 2, { cast: false });
      add(ramp, tint(box(0.05, 0.24, s1 - s0), 0xb5482a), mats.paint, side * (EAVE_X - 0.02), EAVE_Y + 0.08, -(s0 + s1) / 2, { cast: false });
      for (const f of [0.35, 0.7]) {
        add(ramp, tint(box(0.09, 0.09, s1 - s0), wood), mats.paint, side * EAVE_X * f, RIDGE_Y - (RIDGE_Y - EAVE_Y) * f - 0.02, -(s0 + s1) / 2, { cast: false });
      }
    }
    for (let i = 0; i <= BAYS; i++) {
      const z = -(s0 + (i / BAYS) * (s1 - s0));
      for (const side of [-1, 1]) {
        add(ramp, tint(cyl(0.065, 0.08, 2.9, 8), 0x3d4a44), mats.paint, side * RAIL_X, 1.85, z);
        add(ramp, tint(box(0.07, 0.8, 0.07), wood), mats.paint, side * (RAIL_X - 0.27), 2.98, z, { rz: side * -0.78, cast: false });
        add(ramp, tint(box(Math.hypot(EAVE_X, RIDGE_Y - EAVE_Y), 0.14, 0.12), wood), mats.paint, side * EAVE_X / 2, (EAVE_Y + RIDGE_Y) / 2 - 0.04, z, { rz: -side * pitch, cast: false });
        add(ramp, tint(box(0.08, 0.95, 0.08), wood), mats.paint, side * 0.75, 3.85, z, { rz: side * 0.95, cast: false });
      }
      add(ramp, tint(box(RAIL_X * 2, 0.16, 0.14), wood), mats.paint, 0, 3.36, z, { cast: false });
      add(ramp, tint(box(0.12, 1.15, 0.12), wood), mats.paint, 0, 3.95, z, { cast: false });
      add(ramp, toran(STAIR_WIDTH + 0.4, 0.5, { bays: 3, sag: 0.13 }), mats.toran, 0, 3.32, z + 0.1, { cast: false });
      // Warm stair lights
      for (const side of [-1, 1]) {
        add(ramp, lathe([[0.17, 0], [0.12, 0.08], [0.03, 0.14]], 8), mats.brass, side * 1.7, 3.12, z - 0.12, { cast: false });
        add(ramp, new THREE.SphereGeometry(0.11, 8, 6), mats.lamp, side * 1.7, 3.08, z - 0.12, { cast: false });
      }
    }
    approach.add(ramp);
  }

  // =========================================================================
  // 2. PLINTH, MARBLE COURTYARD, BALUSTRADE, SOUTH GATE
  // =========================================================================
  const GATE_HALF = STAIR_WIDTH * 0.5 + 0.8;
  buildPlinth();
  buildBalustrade();
  buildSouthGate();

  function buildPlinth() {
    const H = 14.0;
    const hw = COURT_W / 2;
    const hd = COURT_D / 2;
    const g = groupAt(CX, COURT_Y, CZ);
    // Core stops at the South Gate line so the last treads are not buried; flanks project past it
    add(g, box(COURT_W + 2.4, H, COURT_D + 1.2), mats.basalt, 0, -H / 2 - 0.2, -0.6);
    const flankW = hw + 1.2 - GATE_HALF;
    const flankX = GATE_HALF + flankW / 2;
    for (const s of [-1, 1]) add(g, box(flankW, H, 1.2), mats.basalt, s * flankX, -H / 2 - 0.2, hd + 0.6);

    // Cornice courses: [height, y-centre, projection beyond plinth face, material]
    const bands = [
      [0.2, -0.14, 0.42, mats.cream], [0.42, -0.45, 0.26, mats.sandstone], [0.14, -0.73, 0.36, mats.cream],
      [0.4, -2.2, 0.16, mats.sandstone], [0.14, -2.48, 0.24, mats.cream], [0.3, -5.4, 0.16, mats.sandstone],
    ];
    for (const [h, y, out, mat] of bands) {
      const px = hw + 1.2 + out;
      const pz = hd + 1.2 + out;
      const t = 0.6 + out;
      for (const s of [-1, 1]) {
        add(g, box(t, h, pz * 2), mat, s * (px - t / 2), y, 0);
        const w = px - GATE_HALF;
        add(g, box(w, h, t), mat, s * (GATE_HALF + w / 2), y, pz - t / 2);
      }
      add(g, box(px * 2, h, t), mat, 0, y, -(pz - t / 2));
    }
    // Pilaster buttresses with moulded caps + dentils below the cornice
    const buttress = (x, z, ry) => {
      const b = groupAt(x, 0, z);
      b.rotation.y = ry;
      add(b, box(1.0, H - 0.9, 0.5), mats.basalt, 0, -H / 2 - 0.45, 0.2);
      add(b, box(1.2, 0.24, 0.62), mats.sandstone, 0, -0.92, 0.24);
      add(b, box(0.56, 1.0, 0.1), mats.sandstone, 0, -1.55, 0.47, { cast: false });
      add(b, box(0.26, 0.26, 0.08), mats.cream, 0, -1.55, 0.54, { rz: Math.PI / 4, cast: false });
      g.add(b);
    };
    for (let i = 0; i <= 8; i++) {
      const z = -hd + (i / 8) * COURT_D;
      buttress(hw + 1.2, z, Math.PI / 2);
      buttress(-hw - 1.2, z, -Math.PI / 2);
      const x = -hw + (i / 8) * COURT_W;
      buttress(x, -hd - 1.2, Math.PI);
      if (Math.abs(x) > GATE_HALF + 0.6) buttress(x, hd + 1.2, 0);
    }

    // Makrana marble floor + ledge strip outside the parapet
    add(g, box(COURT_W + 0.02, 0.3, COURT_D), mats.marble, 0, -0.15, 0, { cast: false });
    // Inlaid pradakshina border
    for (const [inset, w, mat] of [[1.35, 0.26, mats.sandstone], [1.75, 0.1, mats.brass]]) {
      const bx = hw - inset;
      const bz = hd - inset;
      for (const s of [-1, 1]) {
        add(g, box(w, 0.012, bz * 2), mat, s * bx, 0.004, 0, { cast: false });
        add(g, box(bx * 2, 0.012, w), mat, 0, 0.004, s * bz, { cast: false });
      }
    }
    courtyard.add(g);

    // Central axis carpet: South Gate -> Nandi -> Sabhamandap steps, with medallion
    addCarpet(courtyard, CX, COURT_Y + 0.014, COURT_SOUTH_Z - 0.3, NANDI_Z + 2.8, 4.2);
    const disc = new THREE.CircleGeometry(2.45, 48);
    add(courtyard, disc, mats.medallion, CX, COURT_Y + 0.024, COURT_SOUTH_Z - 3.5, { rx: -Math.PI / 2, cast: false });
  }

  function addCarpet(parent, x, y, zSouth, zNorth, width) {
    const len = zSouth - zNorth;
    const g = new THREE.PlaneGeometry(width, len);
    const uv = g.attributes.uv;
    const reps = Math.max(1, Math.round(len / width));
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * reps);
    add(parent, g, mats.inlay, x, y, (zSouth + zNorth) / 2, { rx: -Math.PI / 2, cast: false });
  }

  function buildBalustrade() {
    const run = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const g = groupAt(x0, COURT_Y, z0);
      g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); // local +X runs along the wall
      const n = Math.max(1, Math.round(len / 2.1));
      const bay = len / n;
      add(g, box(len, 0.24, 0.5), mats.sandstone, len / 2, 0.12, 0);
      add(g, box(len, 0.72, 0.2), mats.cream, len / 2, 0.6, 0);
      add(g, box(len, 0.1, 0.42), mats.cream, len / 2, 1.0, 0, { cast: false });
      add(g, box(len, 0.11, 0.56), mats.sandstone, len / 2, 1.1, 0);
      for (let i = 0; i <= n; i++) {
        add(g, box(0.36, 1.3, 0.46), mats.sandstone, i * bay, 0.65, 0);
        add(g, new THREE.ConeGeometry(0.3, 0.26, 4), mats.cream, i * bay, 1.42, 0, { ry: Math.PI / 4, cast: false });
        if (i === n) break;
        const cx = (i + 0.5) * bay;
        const pw = bay - 0.62;
        for (const f of [-1, 1]) {
          for (const dy of [-0.27, 0.27]) add(g, box(pw, 0.07, 0.07), mats.sandstone, cx, 0.6 + dy, f * 0.12, { cast: false });
          for (const dx of [-0.5, 0.5]) add(g, box(0.07, 0.6, 0.07), mats.sandstone, cx + dx * pw, 0.6, f * 0.12, { cast: false });
          for (const dx of [-0.3, 0, 0.3]) add(g, box(0.24, 0.24, 0.07), mats.sandstone, cx + dx * pw, 0.6, f * 0.115, { rz: Math.PI / 4, cast: false });
        }
      }
      courtyard.add(g);
    };
    const xW = CX - COURT_W / 2 + 0.33;
    const xE = CX + COURT_W / 2 - 0.33;
    const zN = COURT_NORTH_Z + 0.33;
    const zS = COURT_SOUTH_Z - 0.33;
    run(xW, zN, xE, zN);
    run(xW, zS, xW, zN);
    run(xE, zN, xE, zS);
    run(xW, zS, CX - GATE_HALF - 0.4, zS);
    run(CX + GATE_HALF + 0.4, zS, xE, zS);
    for (const x of [xW, xE]) {
      for (const z of [zN, zS]) {
        add(courtyard, box(1.35, 1.5, 1.35), mats.sandstone, x, COURT_Y + 0.75, z);
        add(courtyard, box(1.55, 0.14, 1.55), mats.cream, x, COURT_Y + 1.55, z);
        chhatri(courtyard, x, COURT_Y + 1.62, z, { w: 1.55, h: 2.5, mats });
      }
    }
  }

  function buildSouthGate() {
    const g = groupAt(CX, COURT_Y, COURT_SOUTH_Z);
    for (const s of [-1, 1]) {
      const x = s * (GATE_HALF - 0.2);
      add(g, box(1.35, 0.6, 1.35), mats.sandstone, x, 0.3, 0);
      add(g, box(1.0, 4.6, 1.0), mats.sandstone, x, 2.8, 0);
      add(g, box(0.5, 3.0, 1.12), mats.cream, x, 2.7, 0, { cast: false });
      for (const y of [0.72, 2.2, 3.2, 4.7]) add(g, box(1.16, 0.13, 1.16), mats.cream, x, y, 0);
      chhatri(g, x, 6.02, 0, { w: 1.4, h: 2.1, mats });
      strand(g, mats, x - s * 0.56, 4.6, 0.4, 2.0, 0.07);
      strand(g, mats, x - s * 0.56, 4.6, -0.4, 2.0, 0.07);
    }
    const inner = (GATE_HALF - 0.7) * 2;
    add(g, scallopedArch({ w: inner, h: 1.95, t: 0.7, openW: inner - 0.1, rise: 1.6, foils: 9 }), mats.cream, 0, 3.35, 0);
    add(g, box(8.4, 0.3, 1.2), mats.sandstone, 0, 5.4, 0);
    add(g, box(8.8, 0.16, 1.5), mats.cream, 0, 5.63, 0);
    add(g, box(8.3, 0.3, 1.1), mats.sandstone, 0, 5.86, 0);
    add(g, box(2.9, 0.9, 0.8), mats.sandstone, 0, 6.4, 0);
    add(g, box(3.2, 0.14, 1.0), mats.cream, 0, 6.9, 0);
    for (const x of [-1.15, 0, 1.15]) add(g, kalash(x ? 0.6 : 0.95, 10), mats.brass, x, 6.96, 0);
    add(g, toran(inner, 0.7, { bays: 2, sag: 0.12 }), mats.toran, 0, 5.3, 0.62, { cast: false });
    add(g, toran(inner, 0.7, { bays: 2, sag: 0.12 }), mats.toran, 0, 5.3, -0.62, { cast: false });
    g.add(buildHangingBell({ x: 0, y: 5.1, z: 0, mats }));
    courtyard.add(g);
  }

  // =========================================================================
  // 3. NANDI PAVILION, DEEPSTAMBHS, SUBSIDIARY SHRINES
  // =========================================================================
  courtyard.add(buildNandiPavilion({ x: CX, y: COURT_Y, z: NANDI_Z, textures, mats, lighting }));

  for (const [dx, dz] of [[-10, COURT_SOUTH_Z - 4.5], [10, COURT_SOUTH_Z - 4.5], [-10.3, CZ + 3], [10.3, CZ + 3]]) {
    courtyard.add(buildDeepstambh({ x: CX + dx, y: COURT_Y, z: dz, mats, diyaMat: mats.flame }));
  }

  buildShrine({ x: CX - 13.5, z: CZ - 11, ry: 0, scale: 1, deity: 'ganesha' });
  buildShrine({ x: CX + 13.5, z: CZ - 11, ry: 0, scale: 1, deity: 'parvati' });
  buildShrine({ x: CX + 15.2, z: CZ + 3, ry: -Math.PI / 2, scale: 0.72, deity: 'hanuman' });
  buildTulsi(CX - 15.2, CZ + 3);

  function buildShrine({ x, z, ry, scale, deity }) {
    const g = groupAt(x, COURT_Y, z);
    g.rotation.y = ry;
    g.scale.setScalar(scale);
    add(g, rathaTower([[0, 2.9], [0.2, 2.9], [0.3, 2.7], [0.45, 2.7], [0.55, 2.85], [0.7, 2.85]], { simple: true }), mats.sandstone);
    add(g, box(2.2, 0.35, 0.7), mats.marble, 0, 0.175, 3.1);
    const f = 0.7;
    const H = 3.6;
    add(g, box(4.4, H, 0.4), mats.sandstone, 0, f + H / 2, -2.0);
    for (const s of [-1, 1]) {
      add(g, box(0.4, H, 3.2), mats.sandstone, s * 2.0, f + H / 2, -0.6);
      add(g, box(0.16, H * 0.62, 1.7), mats.cream, s * 2.24, f + H * 0.5, -0.6, { cast: false });
      column(g, s * 1.95, f, 1.85, { h: H, r: 0.2, mats });
      strand(g, mats, s * 1.5, f + H - 0.25, 2.1, 1.7, 0.065);
    }
    add(g, scallopedArch({ w: 3.7, h: 1.25, t: 0.22, openW: 3.5, rise: 1.0, foils: 7 }), mats.cream, 0, f + H - 1.25, 1.9);
    add(g, toran(3.7, 0.55, { bays: 2, sag: 0.12 }), mats.toran, 0, f + H, 2.22, { cast: false });
    add(g, box(4.7, 0.3, 4.7), mats.cream, 0, f + H + 0.15, 0);
    add(g, rathaTower([[0, 2.95], [0.12, 2.95], [0.38, 2.4], [0.38, 2.2], [0.6, 2.2]], { simple: true }), mats.sandstone, 0, f + H + 0.28, 0);
    const y0 = f + H + 0.88;
    add(g, rathaTower(spireProfile(4.4, 2.15, 0.3, 7)), mats.sandstone, 0, y0, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) turret(g, sx * 1.75, y0, sz * 1.75, 0.55, 1.7);
    add(g, cyl(0.5, 0.55, 0.3, 14), mats.cream, 0, y0 + 4.5, 0);
    add(g, amalaka(0.9, 0.5, 14, 3), mats.cream, 0, y0 + 4.85, 0);
    add(g, kalash(1.15), mats.brass, 0, y0 + 5.05, 0);

    // Deity on a marble & brass throne
    add(g, box(2.0, 0.7, 1.2), mats.marble, 0, f + 0.35, -1.1);
    add(g, box(2.1, 0.08, 1.3), mats.brass, 0, f + 0.72, -1.1, { cast: false });
    add(g, scallopedArch({ w: 2.3, h: 1.5, t: 0.1, openW: 1.9, rise: 1.15, foils: 9 }), mats.brass, 0, f + 1.75, -1.72, { cast: false });
    for (const s of [-1, 1]) add(g, box(0.2, 1.05, 0.12), mats.brass, s * 1.05, f + 1.25, -1.72, { cast: false });
    const idol = buildIdol(deity);
    idol.position.set(0, f + 0.76, -1.1);
    g.add(idol);
    for (const s of [-1, 1]) for (const k of [0, 1]) diya(g, s * (0.75 + k * 0.22), f + 0.76, -0.62, mats, 1.3);
    courtyard.add(g);
  }

  /** Stylised seated / standing murtis built from ellipsoids. */
  function buildIdol(deity) {
    const g = new THREE.Group();
    const skin = { ganesha: 0xe2581d, parvati: 0xd9a066, hanuman: 0xd8441c }[deity];
    const cloth = { ganesha: 0xf0b323, parvati: 0xb5173a, hanuman: 0xf2a21b }[deity];
    const E = (hex, r, p, rot = {}, seg = 14) => add(g, tint(new THREE.SphereGeometry(1, seg, 10), hex), mats.paint, ...p, { ...rot, s: r });
    if (deity === 'hanuman') {
      for (const s of [-1, 1]) {
        E(skin, [0.13, 0.42, 0.14], [s * 0.2, 0.42, 0], { rz: s * 0.12 });
        E(skin, [0.1, 0.3, 0.1], [s * 0.42, 1.18, 0.02], { rz: s * 0.6 });
      }
      E(cloth, [0.33, 0.26, 0.24], [0, 0.78, 0]);
      E(skin, [0.33, 0.4, 0.24], [0, 1.16, 0]);
      E(skin, [0.2, 0.22, 0.2], [0, 1.68, 0.02]);
      E(0xe8713c, [0.12, 0.09, 0.12], [0, 1.62, 0.17]);
      add(g, lathe([[0.03, 0], [0.03, 0.62], [0.17, 0.72], [0.19, 0.86], [0.08, 1.0], [0, 1.05]], 12), mats.brass, 0.62, 0.35, 0.1);
    } else {
      E(cloth, [0.62, 0.2, 0.42], [0, 0.18, 0.08]); // crossed legs
      E(cloth, [0.34, 0.36, 0.3], [0, 0.42, 0]);
      E(skin, deity === 'ganesha' ? [0.42, 0.42, 0.36] : [0.27, 0.38, 0.22], [0, 0.72, 0.02]);
      for (const s of [-1, 1]) {
        E(skin, [0.09, 0.3, 0.1], [s * 0.42, 0.84, 0.08], { rz: s * 0.55 });
        E(skin, [0.08, 0.25, 0.08], [s * 0.46, 1.06, -0.02], { rz: s * -0.7 });
      }
      if (deity === 'ganesha') {
        E(skin, [0.29, 0.28, 0.27], [0, 1.3, 0.05]);
        for (const s of [-1, 1]) {
          E(skin, [0.2, 0.24, 0.05], [s * 0.4, 1.32, 0], { ry: s * -0.3 });
          E(0xfff4dc, [0.03, 0.03, 0.11], [s * 0.14, 1.14, 0.32], { rx: 0.2 }, 8);
          E(0x1a1208, [0.025, 0.03, 0.02], [s * 0.12, 1.36, 0.29], {}, 8);
        }
        const trunk = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.24, 0.27), new THREE.Vector3(0, 1.0, 0.42),
          new THREE.Vector3(-0.04, 0.78, 0.44), new THREE.Vector3(-0.17, 0.68, 0.42), new THREE.Vector3(-0.24, 0.76, 0.42),
        ]);
        add(g, tint(new THREE.TubeGeometry(trunk, 18, 0.075, 8), skin), mats.paint);
      } else {
        E(skin, [0.19, 0.23, 0.19], [0, 1.28, 0.03]);
        E(0x1a1208, [0.21, 0.22, 0.17], [0, 1.33, -0.05]);
        E(cloth, [0.4, 0.55, 0.12], [0, 0.95, -0.16]);
        E(0xd3122a, [0.02, 0.025, 0.01], [0, 1.35, 0.22], {}, 8);
      }
    }
    const headY = deity === 'hanuman' ? 1.82 : 1.46;
    add(g, lathe([[0.2, 0], [0.22, 0.06], [0.17, 0.16], [0.11, 0.26], [0.04, 0.34], [0, 0.42]], 14), mats.brass, 0, headY, 0.02);
    garlandRing(g, mats, 0, headY - 0.62, 0.14, 0.3, 0.42, 20, 0.05, { rx: 1.0 });
    return g;
  }

  /** Tulsi vrindavan: marble pedestal planter that balances the Hanuman shrine to the West. */
  function buildTulsi(x, z) {
    const g = groupAt(x, COURT_Y, z);
    add(g, box(1.9, 0.25, 1.9), mats.sandstone, 0, 0.125, 0);
    add(g, box(1.1, 1.15, 1.1), mats.marble, 0, 0.8, 0);
    add(g, box(1.35, 0.14, 1.35), mats.cream, 0, 1.42, 0);
    add(g, box(1.1, 0.24, 1.1), mats.sandstone, 0, 1.6, 0);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.42 * Math.sqrt(i / 22);
      add(g, tint(new THREE.IcosahedronGeometry(0.2, 0), i % 3 ? 0x2f7a38 : 0x4d9444), mats.paint, Math.cos(a) * r, 2.5 - r * 1.2 + (i % 4) * 0.08, Math.sin(a) * r, { ry: i, rx: i });
    }
    for (const s of [-1, 1]) diya(g, s * 0.75, 0.25, 0.75, mats, 1.3);
    courtyard.add(g);
  }

  /** Miniature latina spire (urushringa) with its own amalaka and gold kalash. */
  function turret(parent, x, y, z, half, h) {
    const g = groupAt(x, y, z);
    add(g, rathaTower(spireProfile(h, half, 0.34, 5), { simple: true }), mats.cream);
    add(g, amalaka(half * 0.46, half * 0.32, 10, 2), mats.sandstone, 0, h + half * 0.12, 0, { cast: false });
    add(g, kalash(half * 0.75, 8), mats.brass, 0, h + half * 0.24, 0, { cast: false });
    parent.add(g);
  }

  // =========================================================================
  // 4. OPEN 16-PILLAR SABHAMANDAP
  // =========================================================================
  buildSabhamandap();

  function buildSabhamandap() {
    const F = SABHA_FLOOR;
    const CEIL = 6.7;
    const colX = [-6.6, -2.4, 2.4, 6.6];
    const colZ = [-5.6, -1.9, 1.9, 5.6];

    // Moulded plinth, marble floor, aisle carpet, front steps
    add(sabha, box(15.9, 0.25, 13.9), mats.sandstone, 0, 0.125, 0);
    add(sabha, box(15.4, 0.4, 13.4), mats.sandstone, 0, 0.45, 0);
    add(sabha, box(15.7, 0.12, 13.72), mats.cream, 0, 0.68, 0);
    add(sabha, box(15.6, 0.18, 13.62), mats.marble, 0, F - 0.09, 0);
    addCarpet(sabha, 0, F + 0.014, 6.3, -6.75, 3.4);
    for (let i = 0; i < 3; i++) add(sabha, box(5.2, F * (1 - i / 3) - 0.02, 0.4), mats.marble, 0, (F * (1 - i / 3) - 0.02) / 2, 6.98 + i * 0.4);

    for (const x of colX) for (const z of colZ) column(sabha, x, F, z, { h: CEIL - F, r: 0.35, mats, shaft: Math.abs(x) < 3 ? mats.cream : mats.sandstone });

    // Scalloped arches in all 12 perimeter bays + kakshasana seat-backs in the side bays
    const archH = 1.7;
    const bays = (c) => [[c[0], c[1]], [c[1], c[2]], [c[2], c[3]]];
    for (const [cols, fixed, ry] of [[colX, 5.6, 0], [colZ, 6.6, Math.PI / 2]]) {
      for (const side of [-1, 1]) {
        bays(cols).forEach(([a, b], bi) => {
          const span = b - a - 0.5;
          const g = groupAt(ry ? side * fixed : (a + b) / 2, 0, ry ? (a + b) / 2 : side * fixed);
          g.rotation.y = ry;
          add(g, scallopedArch({ w: span, h: archH, t: 0.3, openW: span - 0.1, rise: 1.4, foils: 9 }), mats.cream, 0, CEIL - archH, 0);
          add(g, scallopedArch({ w: span, h: archH, t: 0.4, openW: span, rise: 1.52, foils: 9 }), mats.sandstone, 0, CEIL - archH, 0, { cast: false });
          const open = !ry && bi === 1; // entrance and sanctum bays stay clear
          if (!open) {
            add(g, box(span, 0.62, 0.24), mats.sandstone, 0, F + 0.31, 0);
            add(g, box(span + 0.1, 0.1, 0.5), mats.cream, 0, F + 0.67, 0);
            const n = Math.floor(span / 0.6);
            for (let k = 0; k < n; k++) {
              for (const f of [-1, 1]) add(g, box(0.26, 0.26, 0.06), mats.cream, (k - (n - 1) / 2) * 0.58, F + 0.32, f * 0.125, { rz: Math.PI / 4, cast: false });
            }
          }
          const outward = side;
          add(g, toran(span, 0.5, { bays: 2, sag: 0.12 }), mats.toran, 0, CEIL - 0.02, outward * 0.55, { cast: false });
          sabha.add(g);
        });
      }
    }

    // Coffered ceiling: main beams, secondary ribs, concentric lotus boss
    add(sabha, box(14.6, 0.3, 12.6), mats.cream, 0, CEIL + 0.15, 0);
    for (const x of colX) add(sabha, box(0.5, 0.3, 11.6), mats.sandstone, x, CEIL - 0.14, 0, { cast: false });
    for (const z of colZ) add(sabha, box(13.6, 0.3, 0.5), mats.sandstone, 0, CEIL - 0.15, z, { cast: false });
    for (let i = -8; i <= 8; i++) add(sabha, box(0.14, 0.14, 11.2), mats.cream, i * 0.8, CEIL - 0.06, 0, { cast: false });
    for (let i = -6; i <= 6; i++) add(sabha, box(13.2, 0.14, 0.14), mats.cream, 0, CEIL - 0.065, i * 0.88, { cast: false });
    for (const [r, t, dy, mat] of [[1.5, 0.12, 0.1, mats.sandstone], [1.15, 0.1, 0.18, mats.cream], [0.8, 0.09, 0.26, mats.sandstone], [0.45, 0.08, 0.34, mats.brass]]) {
      add(sabha, new THREE.TorusGeometry(r, t, 6, 32), mat, 0, CEIL - dy, 0, { rx: Math.PI / 2, cast: false });
    }
    add(sabha, cyl(1.5, 1.1, 0.16, 32), mats.cream, 0, CEIL - 0.1, 0, { cast: false });
    add(sabha, new THREE.ConeGeometry(0.3, 0.5, 12), mats.brass, 0, CEIL - 0.5, 0, { rx: Math.PI, cast: false });

    // Brass ghantas along the entrance bay and aisle
    for (const [bx, bz] of [[-1.25, 5.0], [0, 5.0], [1.25, 5.0], [-1.7, 0], [1.7, 0], [0, -4.6]]) {
      sabha.add(buildHangingBell({ x: bx, y: CEIL - 0.25, z: bz, mats }));
    }

    // Eave, then samvarana roof: receding tiers studded with bell finials
    add(sabha, box(16.4, 0.16, 14.4), mats.cream, 0, CEIL + 0.38, 0);
    add(sabha, box(15.8, 0.24, 13.8), mats.sandstone, 0, CEIL + 0.56, 0);
    for (let i = 0; i < 27; i++) for (const s of [-1, 1]) add(sabha, box(0.18, 0.2, 0.3), mats.sandstone, -7.8 + i * 0.6, CEIL + 0.2, s * 6.75, { cast: false });
    for (let i = 0; i < 23; i++) for (const s of [-1, 1]) add(sabha, box(0.3, 0.2, 0.18), mats.sandstone, s * 7.75, CEIL + 0.2, -6.6 + i * 0.6, { cast: false });
    const TIERS = 8;
    const y0 = CEIL + 0.68;
    const tierH = 0.6;
    const profile = [];
    const tierHalf = (i) => {
      const k = 1 - (i / TIERS) * 0.76;
      return [8.1 * k, 7.1 * k];
    };
    for (let i = 0; i < TIERS; i++) {
      const [hx, hz] = tierHalf(i);
      const y = i * tierH;
      profile.push([y, hx, hz], [y + 0.13, hx, hz], [y + 0.3, hx - 0.38, hz - 0.36], [y + 0.3, hx - 0.52, hz - 0.5], [y + tierH, hx - 0.52, hz - 0.5]);
    }
    add(sabha, rathaTower(profile), mats.sandstone, 0, y0, 0);
    for (let i = 0; i < TIERS - 1; i++) {
      const [hx, hz] = tierHalf(i);
      const spots = [];
      for (const s of [-1, 1]) {
        spots.push([0, s * (hz - 0.2)], [s * (hx - 0.2), 0]);
        if (i > 1) for (const t of [-1, 1]) spots.push([s * hx * 0.76, t * hz * 0.76]);
      }
      for (const [x, z] of spots) {
        add(sabha, dome(0.24, 0.34, 10), mats.cream, x, y0 + i * tierH + 0.16, z, { cast: false });
        add(sabha, kalash(0.26, 6), mats.brass, x, y0 + i * tierH + 0.48, z, { cast: false });
      }
    }
    const topY = y0 + TIERS * tierH;
    add(sabha, cyl(1.35, 1.5, 0.3, 24), mats.cream, 0, topY + 0.1, 0);
    add(sabha, dome(1.4, 1.2, 28), mats.cream, 0, topY + 0.24, 0);
    add(sabha, amalaka(0.62, 0.34, 14, 3), mats.sandstone, 0, topY + 1.52, 0);
    add(sabha, kalash(1.5), mats.brass, 0, topY + 1.64, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) chhatri(sabha, sx * 6.95, y0, sz * 5.95, { w: 1.7, h: 2.6, mats });

    const light = new THREE.PointLight(0xffb454, 0, 30, 1.5);
    light.position.set(0, 5.0, 0.6);
    sabha.add(light);
    lighting.registerAartiLight(light, 40);
  }

  // =========================================================================
  // 5. GARBHAGRIHA & GUJARAT-NAGARA SHIKHARA
  // =========================================================================
  const sanctumLight = new THREE.PointLight(0xff9a33, 0, 18, 1.5);
  buildGarbhagriha();

  function buildGarbhagriha() {
    const F = SANCTUM_FLOOR;
    const WALL_TOP = 8.3;
    const wallH = WALL_TOP - F;
    const wy = F + wallH / 2;

    // Adhishthana mouldings; its cap doubles as the sanctum sub-floor
    add(sanctum, rathaTower([[0, 6.6], [0.25, 6.6], [0.36, 6.35], [0.52, 6.35], [0.66, 6.55], [0.78, 6.55], [0.92, 6.1], [F - 0.02, 6.1]]), mats.sandstone);
    add(sanctum, box(9.0, 0.06, 10.6), mats.marble, 0, F - 0.02, 0.3, { cast: false });

    // Cella walls with a clear South doorway
    add(sanctum, box(10.8, wallH, 1.1), mats.sandstone, 0, wy, -5.0);
    for (const s of [-1, 1]) {
      add(sanctum, box(1.1, wallH, 10.8), mats.sandstone, s * 5.0, wy, 0);
      add(sanctum, box(3.7, wallH, 1.1), mats.sandstone, s * 3.6, wy, 5.0);
    }
    add(sanctum, box(3.6, WALL_TOP - F - 3.6, 1.1), mats.sandstone, 0, F + 3.6 + (wallH - 3.6) / 2, 5.0);
    add(sanctum, box(9.2, 0.3, 9.2), mats.cream, 0, F + 6.15, 0, { cast: false });
    // Interior dado and frieze
    for (const [y, h, mat] of [[0.5, 1.0, mats.marble], [1.05, 0.1, mats.brass], [5.2, 0.35, mats.cream]]) {
      add(sanctum, box(8.9, h, 0.12), mat, 0, F + y, -4.42, { cast: false });
      for (const s of [-1, 1]) add(sanctum, box(0.12, h, 8.9), mat, s * 4.42, F + y, 0, { cast: false });
    }

    // Jangha: projecting bhadra niches, corner pilasters and carved bands on W / N / E
    for (const ry of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = groupAt(0, 0, 0);
      g.rotation.y = ry;
      add(g, box(4.4, wallH, 0.5), mats.sandstone, 0, wy, 5.7);
      for (const s of [-1, 1]) {
        add(g, box(0.8, wallH, 0.28), mats.cream, s * 4.6, wy, 5.62);
        add(g, box(0.62, wallH, 0.24), mats.cream, s * 3.0, wy, 5.6);
        add(g, box(0.34, 2.9, 0.3), mats.cream, s * 1.25, 4.1, 6.02);
      }
      for (const y of [2.2, 6.3, 7.4]) add(g, box(4.7, 0.2, 0.75), mats.cream, 0, y, 5.72);
      for (const y of [1.9, 5.9, 7.0]) for (const s of [-1, 1]) add(g, box(3.0, 0.16, 0.36), mats.cream, s * 3.7, y, 5.66, { cast: false });
      // Devakoshta niche: dark recess, cusped arch, pediment, black-stone kumbha
      add(g, box(2.2, 2.9, 0.06), mats.blackStone, 0, 4.1, 5.96, { cast: false });
      add(g, scallopedArch({ w: 2.2, h: 1.0, t: 0.24, openW: 2.1, rise: 0.8, foils: 7 }), mats.cream, 0, 4.6, 6.04);
      add(g, rathaTower([[0, 1.6, 0.3], [0.12, 1.6, 0.3], [0.5, 0.9, 0.24], [0.62, 0.9, 0.24], [1.0, 0.2, 0.12]], { simple: true }), mats.cream, 0, 5.6, 6.0);
      add(g, lathe([[0.4, 0], [0.4, 0.2], [0.22, 0.35], [0.42, 0.75], [0.34, 1.1], [0.16, 1.25], [0.26, 1.4], [0, 1.85]], 14), mats.sandstone, 0, 2.7, 6.1);
      sanctum.add(g);
    }

    // Varandika cornice between wall and spire
    const VY = WALL_TOP - 0.35;
    add(sanctum, rathaTower([
      [0, 5.4], [0, 6.15], [0.14, 6.15], [0.3, 5.75], [0.42, 5.75], [0.42, 6.35], [0.56, 6.35], [0.78, 5.6],
    ]), mats.cream, 0, VY, 0);

    // Main curvilinear spire
    const SY = VY + 0.78;
    const SH = 14.0;
    const HALF = 5.35;
    add(sanctum, rathaTower(spireProfile(SH, HALF, 0.3, 14)), mats.sandstone, 0, SY, 0);
    const halfAt = (y) => HALF * (1 - 0.7 * Math.pow(y / SH, 1.55));

    // Clustered urushringas: nested pair on each bhadra face, three corner tiers
    for (let q = 0; q < 4; q++) {
      const a = (q * Math.PI) / 2;
      const place = (off, side, y, half, h) => turret(
        sanctum, Math.sin(a) * off + Math.cos(a) * side, SY + y, Math.cos(a) * off - Math.sin(a) * side, half, h,
      );
      place(4.15, 0, 0, 2.15, 8.2);
      place(4.95, 0, 0, 1.45, 4.6);
      for (const s of [-1, 1]) {
        place(4.75, s * 2.35, 0, 0.85, 2.9);
        place(halfAt(3.4) * 0.92, s * 2.1, 3.4, 0.7, 2.6);
      }
      for (const [y, half, h] of [[0, 1.15, 3.3], [3.2, 0.95, 3.0], [6.2, 0.75, 2.6]]) {
        const r = halfAt(y) * 0.8;
        place(r, r, y, half, h);
      }
    }

    // Gold gavaksha medallion on the South (sukanasa) face
    for (const [r, t] of [[0.85, 0.09], [0.6, 0.05]]) add(sanctum, new THREE.TorusGeometry(r, t, 8, 28), mats.brass, 0, SY + 9.4, halfAt(9.4) + 0.05, { rx: -0.2 });
    add(sanctum, new THREE.SphereGeometry(1, 14, 8), mats.brass, 0, SY + 9.4, halfAt(9.4) + 0.05, { rx: -0.2, s: [0.36, 0.36, 0.12] });

    // Griva, amalaka, kalash, trishul mast
    const top = SY + SH;
    add(sanctum, cyl(1.15, 1.3, 0.6, 20), mats.cream, 0, top + 0.25, 0);
    add(sanctum, amalaka(2.05, 1.15, 24, 4), mats.sandstone, 0, top + 0.95, 0);
    add(sanctum, amalaka(1.05, 0.5, 18, 3), mats.cream, 0, top + 1.65, 0);
    add(sanctum, kalash(2.5, 20), mats.brass, 0, top + 1.8, 0);
    trishul(sanctum, mats, 1.1, top + 0.9, 0, 6.4);

    sanctum.add(buildGarbhagrihaInterior({ x: 0, y: F, z: 0, textures, mats, lighting }));

    sanctumLight.position.set(0, F + 3.0, 3.0);
    sanctum.add(sanctumLight);
    lighting.registerAartiLight(sanctumLight, 26);

    const glow = new THREE.PointLight(0xffa84c, 0, 46, 1.3);
    glow.position.set(0, 15.5, 11.5);
    sanctum.add(glow);
    lighting.registerAartiLight(glow, 60);
  }

  // Animated saffron dhvaja: swallow-tailed cloth, rippled per frame
  const FLAG_L = 3.2;
  const FLAG_H = 1.35;
  const flagGeo = new THREE.PlaneGeometry(FLAG_L, FLAG_H, 14, 4);
  flagGeo.translate(FLAG_L / 2, 0, 0);
  const flagPos = flagGeo.attributes.position;
  for (let i = 0; i < flagPos.count; i++) {
    const t = flagPos.getX(i) / FLAG_L;
    const v = flagPos.getY(i) / (FLAG_H / 2);
    flagPos.setX(i, flagPos.getX(i) * (1 - 0.38 * t * (1 - Math.abs(v))));
    flagPos.setY(i, flagPos.getY(i) * (1 - 0.25 * t));
  }
  const flagRest = flagPos.array.slice();
  const dhvaja = new THREE.Mesh(flagGeo, Object.assign(
    new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.75, side: THREE.DoubleSide }), { name: 'dhvaja' },
  ));
  dhvaja.name = 'Dhvaja';
  dhvaja.userData.dynamic = true;
  dhvaja.position.set(1.15, 26.8, 0);
  dhvaja.castShadow = true;
  sanctum.add(dhvaja);

  for (const zone of [approach, courtyard, sabha, sanctum]) bakeStatic(zone);

  // =========================================================================
  // 6. WALKABLE SURFACES
  // =========================================================================
  // Courtyard deck
  registerWalkableSurface((x, z) => {
    if (
      x >= CX - COURT_W * 0.5 &&
      x <= CX + COURT_W * 0.5 &&
      z >= COURT_NORTH_Z &&
      z <= COURT_SOUTH_Z
    ) {
      return COURT_Y;
    }
    return null;
  });

  // Grand staircase smooth ramp
  const ux = dxS / stairLen;
  const uz = dzS / stairLen;
  registerWalkableSurface((x, z) => {
    const rx = x - STAIR_START.x;
    const rz = z - STAIR_START.z;
    const along = rx * ux + rz * uz;
    if (along < -1.5 || along > stairLen + 1.5) return null;
    const perp = Math.abs(rx * -uz + rz * ux);
    if (perp > STAIR_WIDTH * 0.55) return null;
    const t = Math.max(0, Math.min(1, along / stairLen));
    return STAIR_BASE_Y + t * totalRise;
  });

  // Additive: raised Sabhamandap floor (with its front steps) and sanctum floor
  registerWalkableSurface((x, z) => {
    const lx = Math.abs(x - CX);
    const lz = z - SABHA_Z;
    if (lx <= 7.8 && lz >= -6.9 && lz <= 6.8) return COURT_Y + SABHA_FLOOR;
    if (lx <= 2.6 && lz > 6.8 && lz <= 8.0) return COURT_Y + SABHA_FLOOR * (1 - (lz - 6.8) / 1.2);
    if (lx <= 4.4 && z < SABHA_Z - 6.9 && z >= SANCTUM_Z - 4.4) return COURT_Y + SANCTUM_FLOOR;
    return null;
  });

  // =========================================================================
  // 7. ANIMATION
  // =========================================================================
  const reflective = Object.values(mats).filter((m) => m.envMap);
  let lastMode = null;

  function update(elapsed) {
    // Sea-breeze ripple travelling along the dhvaja, pinned at the mast
    dhvaja.rotation.y = 0.35 + Math.sin(elapsed * 0.7) * 0.25;
    for (let i = 0; i < flagPos.count; i++) {
      const x = flagRest[i * 3];
      const y = flagRest[i * 3 + 1];
      const amp = 0.24 * (x / FLAG_L);
      flagPos.setZ(i, Math.sin(x * 2.6 - elapsed * 6.2 + y * 0.8) * amp);
      flagPos.setY(i, y + Math.sin(x * 1.7 - elapsed * 4.1) * amp * 0.35);
    }
    flagPos.needsUpdate = true;
    flagGeo.computeVertexNormals();

    const evening = lighting.getMode() === 'evening';
    if (evening !== lastMode) {
      lastMode = evening;
      for (const m of reflective) m.envMapIntensity = evening ? 0.22 : 0.85;
    }
    const flicker = 0.88 + 0.08 * Math.sin(elapsed * 9.1) + 0.06 * Math.sin(elapsed * 17.3 + 1.3);
    mats.flame.emissiveIntensity = (evening ? 3.4 : 1.6) * flicker;
    // The cella has no daylight, so its oil lamps keep it legible during Morning Darshan too
    if (!evening) sanctumLight.intensity = 14 * flicker;
  }

  return {
    group,
    update,
    textures,
    landmarks: {
      courtyardCenter: new THREE.Vector3(CX, COURT_Y, CZ + 8),
      courtyardY: COURT_Y,
      stairStart: new THREE.Vector3(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z),
      stairEnd: new THREE.Vector3(STAIR_END.x, STAIR_TOP_Y, STAIR_END.z),
      sanctumPos: new THREE.Vector3(CX, COURT_Y + 6, SANCTUM_Z),
      // Preset 4: eye height at the North edge of the Sabhamandap, looking through the doorway
      sanctumViewPos: new THREE.Vector3(CX, COURT_Y + SABHA_FLOOR + 1.75, SABHA_Z - 4.0),
      sanctumTarget: new THREE.Vector3(CX, COURT_Y + SANCTUM_FLOOR + 1.95, SANCTUM_Z + 1.1),
    },
  };
}

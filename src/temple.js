import * as THREE from 'three';
import { createTextures } from './textures.js';
import {
  add, amalaka, bakeStatic, box, buildFlowerStalls, buildGarbhagrihaInterior, buildHangingBell, buildNandiPavilion,
  column, cyl, diya, dome, garlandRing, groupAt, kalash, lathe, rathaTower, scallopedArch, spireProfile, strand, tint,
  toran, trishul,
} from './details.js';
import {
  buildArrivalPortal, buildDeepstambh, buildDharamshala, buildEntryGate, buildGateShrine, buildLiftComplex,
  buildSidePortico, buildVerandah, compoundWall, jharokha, parapetRing,
} from './compound.js';

function createMaterials(textures, lighting) {
  const std = (name, opts) => Object.assign(new THREE.MeshStandardMaterial(opts), { name });
  const pbr = (name, set, bumpScale, opts = {}) => std(name, {
    map: set.map, bumpMap: set.bumpMap, bumpScale, roughnessMap: set.roughnessMap, roughness: 1, ...opts,
  });
  const envMap = textures.environment;
  const sign = (name, map) => std(name, { map, emissiveMap: map, emissive: 0xffffff, roughness: 0.55 });

  const mats = {
    marble: pbr('marble', textures.marble, 0.8, { envMap }),
    ivory: pbr('ivory', textures.ivoryStone, 1.6), // lime-washed temple ashlar
    blush: pbr('blush', textures.ivoryStone, 1.8, { color: 0xf6e4d8 }), // upper shikhara stone
    shadowStone: std('shadowStone', { color: 0x4a3f38, roughness: 0.95 }), // openings on the spire
    gateStone: pbr('gateStone', textures.gateStone, 2.0, { color: new THREE.Color().setRGB(1.28, 1.34, 1.46) }),
    terracotta: std('terracotta', { color: 0xc4664a, roughness: 0.85 }),
    paving: pbr('paving', textures.paving, 1.4),
    asphalt: pbr('asphalt', textures.asphalt, 1.0),
    ceiling: std('ceiling', { color: 0xf3efe7, emissive: 0x8a8376, roughness: 0.9 }), // offsets green ground bounce
    liftCar: std('liftCar', { color: 0xc9b491, emissive: 0x5a4a30, roughness: 0.6 }),
    plaster: std('plaster', { color: 0xf3efe7, roughness: 0.9 }),
    peachTile: pbr('peachTile', textures.peachTile, 0.8),
    floorTile: pbr('floorTile', textures.floorTile, 0.6),
    corrugated: pbr('corrugated', textures.corrugated, 3, { metalness: 0.25, side: THREE.DoubleSide }),
    steel: std('steel', { color: 0xd4d8db, roughness: 0.28, metalness: 0.85, envMap }),
    steelFrame: std('steelFrame', { color: 0x7f8f97, roughness: 0.55, metalness: 0.35 }),
    bronze: std('bronze', { color: 0x3e2c1f, roughness: 0.45, metalness: 0.6, envMap }),
    granite: std('granite', { color: 0x8c5141, roughness: 0.35, envMap }),
    glass: std('glass', { color: 0x33454f, roughness: 0.15, metalness: 0.2, envMap }),
    timber: std('timber', { color: 0x4e3222, roughness: 0.85 }),
    shutter: std('shutter', { color: 0x8db5ab, roughness: 0.8 }),
    goldPaint: std('goldPaint', { color: 0xe3ae2c, roughness: 0.42, metalness: 0.35, envMap }),
    vermilion: std('vermilion', { color: 0xe84a1c, emissive: 0xe84a1c, roughness: 0.5 }),
    cream: pbr('cream', textures.creamStone, 1.0),
    basalt: pbr('basalt', textures.basalt, 2.4),
    step: pbr('step', textures.basalt, 1.4, { color: new THREE.Color().setRGB(1.35, 1.33, 1.3) }),
    stepEdge: std('stepEdge', { color: 0x8d897f, roughness: 0.9 }), // foot-worn nosings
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
    omPlaque: sign('omPlaque', textures.omPlaque.map),
    gatePlaque: sign('gatePlaque', textures.gatePlaque.map),
    liftSign: sign('liftSign', textures.liftSign.map),
    pictures: std('pictures', { map: textures.pictures.map, roughness: 0.5 }),
    inlay: std('inlay', { map: textures.inlay.map, roughness: 0.32, envMap, polygonOffset: true, polygonOffsetFactor: -1 }),
    lamp: std('lamp', { color: 0xffe4a0, emissive: 0xff9a2e, roughness: 0.35 }),
    flame: std('flame', { color: 0xffd98a, emissive: 0xff7d12, roughness: 0.5 }),
  };
  lighting.registerAartiEmissive(mats.lamp, 2.6, 0.25);
  lighting.registerAartiEmissive(mats.flame, 3.4, 1.3);
  for (const m of [mats.omPlaque, mats.gatePlaque, mats.liftSign]) lighting.registerAartiEmissive(m, 0.6, 0.08);
  lighting.registerAartiEmissive(mats.vermilion, 0.9, 0.12);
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

  // The 108 steps climb due North in the clear corridor between OSM footprints 353761103 (west) and
  // 353408081 (east), arriving East of the temple axis as the mapped footway (#39839304) does.
  const STAIR_X = 9.5;
  const STAIR_START = { x: STAIR_X, z: 35.5 };
  const STAIR_END = { x: STAIR_X, z: COURT_SOUTH_Z };
  const STAIR_BASE_Y = getTerrainHeight(STAIR_START.x, STAIR_START.z) + 0.15;
  const STAIR_TOP_Y = COURT_Y;
  const STAIR_WIDTH = 4.2;
  const dxS = STAIR_END.x - STAIR_START.x;
  const dzS = STAIR_END.z - STAIR_START.z;
  const stairLen = Math.hypot(dxS, dzS);
  const totalRise = STAIR_TOP_Y - STAIR_BASE_Y;

  // Road gate, and the ₹1 lift immediately West of the steps with its gallery at courtyard level
  const GATE = { x: 2.2, z: 41 };
  const LIFT = { x: 4.0, zS: 33.7, zN: 29.3, bridge: { x0: 4.1, x1: 6.5, zEnd: COURT_SOUTH_Z } };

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
  // 1. APPROACH — paved street, double-arched gate, bazaar, ₹1 lift, covered 108-step staircase
  // =========================================================================
  const inStreet = (x, z) => z > 35 && z < 92 && x > -22 && x < 24;
  approach.add(terrain.buildPaving(inStreet, mats.asphalt));
  approach.add(terrain.buildPaving((x, z) => z > COURT_SOUTH_Z && z <= 35 && x > -3 && x < 14, mats.step));
  approach.add(buildEntryGate({ x: GATE.x, y: getTerrainHeight(GATE.x, GATE.z) + 0.05, z: GATE.z, mats, lighting }));
  approach.add(buildGateShrine({ x: 10.75, y: getTerrainHeight(10.75, 39.6) + 0.1, z: 39.6, mats }));
  approach.add(buildLiftComplex({
    ...LIFT, baseY: getTerrainHeight(LIFT.x, LIFT.zS) + 0.05, courtY: COURT_Y, getTerrainHeight, mats, lighting,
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
        add(steps, box(STAIR_WIDTH, 0.045, 0.09), mats.stepEdge, 0, y - 0.018, -(s - run / 2) + 0.012, { cast: false }); // nosing
      }
      if (f < FLIGHTS - 1) {
        const y = hA + PER_FLIGHT * riser;
        add(steps, box(STAIR_WIDTH, 0.7, LANDING + 0.02), mats.step, 0, y - 0.35, -(sB + LANDING / 2), { cast: false });
        add(steps, box(STAIR_WIDTH - 1, 0.02, LANDING - 0.5), mats.stepEdge, 0, y + 0.005, -(sB + LANDING / 2), { cast: false });
      }
    }
    approach.add(steps);

    // Everything that follows the slope is authored flat, then sheared: y' = y - slope * z
    const ramp = new THREE.Group();
    ramp.matrixAutoUpdate = false;
    ramp.matrix.makeTranslation(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z)
      .multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -slope, 0, 0, 0, 1, 0, 0, 0, 0, 1));
    const midZ = -stairLen / 2;

    // Heavy basalt retaining walls with a dressed coping
    add(ramp, box(STAIR_WIDTH + 0.9, 8, stairLen), mats.basalt, 0, -4.5, midZ);
    const RAIL_X = STAIR_WIDTH / 2 + 0.25;
    for (const side of [-1, 1]) {
      add(ramp, box(0.46, 1.0, stairLen), mats.basalt, side * RAIL_X, -0.05, midZ);
      add(ramp, box(0.54, 0.1, stairLen), mats.step, side * RAIL_X, 0.48, midZ, { cast: false });
    }
    // Brushed stainless handrails: both sides + centre divider, which opens at the landings
    const railRun = (x, s0, s1, foot) => {
      const len = s1 - s0;
      const zc = -(s0 + s1) / 2;
      add(ramp, cyl(0.036, 0.036, len, 10), mats.steel, x, 1.12, zc, { rx: Math.PI / 2 });
      add(ramp, cyl(0.022, 0.022, len, 8), mats.steel, x, 0.82, zc, { rx: Math.PI / 2, cast: false });
      const n = Math.max(1, Math.round(len / 1.25));
      for (let i = 0; i <= n; i++) {
        const z = -(s0 + (i / n) * len);
        add(ramp, cyl(0.026, 0.026, 1.12 - foot, 8), mats.steel, x, (1.12 + foot) / 2, z, { cast: false });
        if (i === 0 || i === n) add(ramp, new THREE.SphereGeometry(0.05, 8, 6), mats.steel, x, 1.12, z, { cast: false });
      }
    };
    for (const side of [-1, 1]) railRun(side * RAIL_X, 0.6, stairLen - 0.9, 0.5);
    for (let f = 0; f < FLIGHTS; f++) {
      railRun(0, (f / FLIGHTS) * stairLen + 1.5, ((f + 1) / FLIGHTS) * stairLen - 1.5, -0.3);
    }

    // Continuous shelter: corrugated sheet on a light steel portal frame, ending a few treads
    // short of the marble arrival arch
    const s0 = 0.4;
    const s1 = stairLen - 4.6; // leaves the arch and its plaque open to view
    const BAYS = 16;
    const EAVE_X = 2.68;
    const EAVE_Y = 3.15;
    const RIDGE_Y = 3.95;
    const pitch = Math.atan2(RIDGE_Y - EAVE_Y, EAVE_X);
    const slopeLen = Math.hypot(EAVE_X, RIDGE_Y - EAVE_Y);
    const roofMid = -(s0 + s1) / 2;
    for (const side of [-1, 1]) {
      add(ramp, box(slopeLen + 0.08, 0.04, s1 - s0 + 0.4), mats.corrugated, side * EAVE_X / 2, (EAVE_Y + RIDGE_Y) / 2 + 0.12, roofMid, { rz: -side * pitch });
      add(ramp, box(0.08, 0.14, s1 - s0), mats.steelFrame, side * RAIL_X, EAVE_Y + 0.02, roofMid, { cast: false });
      for (const f of [0.33, 0.68]) add(ramp, box(0.05, 0.08, s1 - s0), mats.steelFrame, side * EAVE_X * f, RIDGE_Y - (RIDGE_Y - EAVE_Y) * f + 0.03, roofMid, { cast: false });
    }
    add(ramp, box(0.5, 0.05, s1 - s0 + 0.4), mats.corrugated, 0, RIDGE_Y + 0.17, roofMid, { cast: false });
    for (let i = 0; i <= BAYS; i++) {
      const z = -(s0 + (i / BAYS) * (s1 - s0));
      for (const side of [-1, 1]) {
        add(ramp, box(0.09, 2.7, 0.09), mats.steelFrame, side * RAIL_X, 1.85, z);
        add(ramp, box(slopeLen, 0.09, 0.07), mats.steelFrame, side * EAVE_X / 2, (EAVE_Y + RIDGE_Y) / 2 + 0.03, z, { rz: -side * pitch, cast: false });
        add(ramp, box(0.05, 0.62, 0.05), mats.steelFrame, side * (RAIL_X - 0.2), 2.94, z, { rz: side * -0.75, cast: false });
      }
      add(ramp, box(RAIL_X * 2, 0.07, 0.07), mats.steelFrame, 0, EAVE_Y, z, { cast: false });
      add(ramp, box(0.05, 0.8, 0.05), mats.steelFrame, 0, 3.55, z, { cast: false });
      if (i % 4 === 0 && i < BAYS) add(ramp, toran(STAIR_WIDTH + 0.2, 0.42, { bays: 3, sag: 0.1 }), mats.toran, 0, 3.12, z + 0.08, { cast: false });
      // Tube lights slung under the cross-ties
      add(ramp, box(0.9, 0.05, 0.07), mats.lamp, 0, EAVE_Y - 0.08, z - 0.1, { cast: false });
    }
    approach.add(ramp);
  }

  // =========================================================================
  // 2. PLINTH, PAVED COURTYARD, COMPOUND ENCLOSURE, ARRIVAL PORTAL
  // =========================================================================
  // The South retaining wall opens where the steps arrive; offsets are from the courtyard centre
  const GAP_X = STAIR_X - CX;
  const GAP_HALF = STAIR_WIDTH * 0.5 + 0.45;
  buildPlinth();
  buildCompound();
  courtyard.add(buildArrivalPortal({ x: STAIR_X, y: COURT_Y, z: COURT_SOUTH_Z - 0.55, openW: STAIR_WIDTH, mats }));

  function buildPlinth() {
    const H = 14.0;
    const hw = COURT_W / 2;
    const hd = COURT_D / 2;
    const g = groupAt(CX, COURT_Y, CZ);
    // Core stops at the South Gate line so the last treads are not buried; flanks project past it
    add(g, box(COURT_W + 2.4, H, COURT_D + 1.2), mats.basalt, 0, -H / 2 - 0.2, -0.6);
    const southRuns = (px) => [[-px, GAP_X - GAP_HALF], [GAP_X + GAP_HALF, px]];
    for (const [a, b] of southRuns(hw + 1.2)) add(g, box(b - a, H, 1.2), mats.basalt, (a + b) / 2, -H / 2 - 0.2, hd + 0.6);

    // Cornice courses: [height, y-centre, projection beyond plinth face, material]
    const bands = [
      [0.2, -0.14, 0.42, mats.cream], [0.42, -0.45, 0.26, mats.step], [0.4, -2.2, 0.16, mats.step], [0.3, -5.4, 0.16, mats.step],
    ];
    for (const [h, y, out, mat] of bands) {
      const px = hw + 1.2 + out;
      const pz = hd + 1.2 + out;
      const t = 0.6 + out;
      for (const s of [-1, 1]) add(g, box(t, h, pz * 2), mat, s * (px - t / 2), y, 0);
      for (const [a, b] of southRuns(px)) add(g, box(b - a, h, t), mat, (a + b) / 2, y, pz - t / 2);
      add(g, box(px * 2, h, t), mat, 0, y, -(pz - t / 2));
    }
    // Pilaster buttresses with moulded caps + dentils below the cornice
    const buttress = (x, z, ry) => {
      const b = groupAt(x, 0, z);
      b.rotation.y = ry;
      add(b, box(1.0, H - 0.9, 0.5), mats.basalt, 0, -H / 2 - 0.45, 0.2);
      add(b, box(1.2, 0.24, 0.62), mats.step, 0, -0.92, 0.24);
      g.add(b);
    };
    for (let i = 0; i <= 8; i++) {
      const z = -hd + (i / 8) * COURT_D;
      buttress(hw + 1.2, z, Math.PI / 2);
      buttress(-hw - 1.2, z, -Math.PI / 2);
      const x = -hw + (i / 8) * COURT_W;
      buttress(x, -hd - 1.2, Math.PI);
      if (Math.abs(x - GAP_X) > GAP_HALF + 0.6) buttress(x, hd + 1.2, 0);
    }

    // Terracotta-red / warm-grey stone paving, with a white marble apron around the temple itself
    add(g, box(COURT_W + 0.02, 0.3, COURT_D), mats.paving, 0, -0.15, 0, { cast: false });
    add(g, box(18.4, 0.1, 31.4), mats.step, 0, 0.01, -5.1, { cast: false });
    add(g, box(17.8, 0.12, 30.8), mats.marble, 0, 0.02, -5.1, { cast: false });
    courtyard.add(g);
  }

  function addCarpet(parent, x, y, zSouth, zNorth, width) {
    const len = zSouth - zNorth;
    const g = new THREE.PlaneGeometry(width, len);
    const uv = g.attributes.uv;
    const reps = Math.max(1, Math.round(len / width));
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * reps);
    add(parent, g, mats.inlay, x, y, (zSouth + zNorth) / 2, { rx: -Math.PI / 2, cast: false });
  }

  function buildCompound() {
    const xW = CX - COURT_W / 2 + 0.3;
    const xE = CX + COURT_W / 2 - 0.3;
    const zN = COURT_NORTH_Z + 0.3;
    const zS = COURT_SOUTH_Z - 0.3;
    const wall = (...run) => compoundWall(courtyard, mats, ...run, COURT_Y);
    wall(xW, zN, xE, zN);
    wall(xW, zS, xW, zN);
    wall(xE, zN, xE, zS);
    wall(xW, zS, LIFT.bridge.x0, zS);
    wall(STAIR_X + GAP_HALF + 0.55, zS, xE, zS);

    // West: dharamshala / trust hall. East: long tiled verandah. South-west: trust rooms.
    courtyard.add(buildDharamshala({ x: xW + 2.2, y: COURT_Y, z: -37.5, ry: Math.PI / 2, len: 21, mats }));
    courtyard.add(buildVerandah({ x: xE - 2.1, y: COURT_Y, z: -40.5, ry: -Math.PI / 2, len: 17, doors: 3, mats }));
    courtyard.add(buildVerandah({ x: -5.4, y: COURT_Y, z: zS - 1.9, ry: Math.PI, len: 14, depth: 3.2, doors: 2, mats }));
  }

  // =========================================================================
  // 3. NANDI PAVILION, TWIN DEEPSTAMBHS, SUBSIDIARY SHRINES
  // =========================================================================
  courtyard.add(buildNandiPavilion({ x: CX, y: COURT_Y, z: NANDI_Z, textures, mats, lighting }));

  for (const dx of [-7.6, 7.6]) courtyard.add(buildDeepstambh({ x: CX + dx, y: COURT_Y, z: NANDI_Z - 0.6, mats }));

  buildShrine({ x: CX - 13.5, z: CZ - 14.5, ry: 0, scale: 0.95, deity: 'ganesha' });
  buildShrine({ x: CX + 13.2, z: CZ - 12.5, ry: 0, scale: 0.95, deity: 'parvati' });
  buildShrine({ x: CX + 15.4, z: CZ - 19, ry: -Math.PI / 2, scale: 0.72, deity: 'hanuman' });
  buildTulsi(CX - 11.2, CZ + 12);

  function buildShrine({ x, z, ry, scale, deity }) {
    const g = groupAt(x, COURT_Y, z);
    g.rotation.y = ry;
    g.scale.setScalar(scale);
    add(g, rathaTower([[0, 2.9], [0.2, 2.9], [0.3, 2.7], [0.45, 2.7], [0.55, 2.85], [0.7, 2.85]], { simple: true }), mats.ivory);
    add(g, box(2.2, 0.35, 0.7), mats.marble, 0, 0.175, 3.1);
    const f = 0.7;
    const H = 3.6;
    add(g, box(4.4, H, 0.4), mats.ivory, 0, f + H / 2, -2.0);
    for (const s of [-1, 1]) {
      add(g, box(0.4, H, 3.2), mats.ivory, s * 2.0, f + H / 2, -0.6);
      add(g, box(0.16, H * 0.62, 1.7), mats.cream, s * 2.24, f + H * 0.5, -0.6, { cast: false });
      column(g, s * 1.95, f, 1.85, { h: H, r: 0.2, mats });
      strand(g, mats, s * 1.5, f + H - 0.25, 2.1, 1.7, 0.065);
    }
    add(g, scallopedArch({ w: 3.7, h: 1.25, t: 0.22, openW: 3.5, rise: 1.0, foils: 7 }), mats.cream, 0, f + H - 1.25, 1.9);
    add(g, toran(3.7, 0.55, { bays: 2, sag: 0.12 }), mats.toran, 0, f + H, 2.22, { cast: false });
    add(g, box(4.7, 0.3, 4.7), mats.cream, 0, f + H + 0.15, 0);
    add(g, rathaTower([[0, 2.95], [0.12, 2.95], [0.38, 2.4], [0.38, 2.2], [0.6, 2.2]], { simple: true }), mats.ivory, 0, f + H + 0.28, 0);
    const y0 = f + H + 0.88;
    add(g, rathaTower(spireProfile(4.4, 2.15, 0.3, 7)), mats.ivory, 0, y0, 0);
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
    add(g, box(1.9, 0.25, 1.9), mats.ivory, 0, 0.125, 0);
    add(g, box(1.1, 1.15, 1.1), mats.marble, 0, 0.8, 0);
    add(g, box(1.35, 0.14, 1.35), mats.cream, 0, 1.42, 0);
    add(g, box(1.1, 0.24, 1.1), mats.ivory, 0, 1.6, 0);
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
    add(g, rathaTower(spireProfile(h, half, 0.34, 5), { simple: true }), mats.blush);
    add(g, amalaka(half * 0.46, half * 0.32, 10, 2), mats.ivory, 0, h + half * 0.12, 0, { cast: false });
    add(g, kalash(half * 0.75, 8), mats.brass, 0, h + half * 0.24, 0, { cast: false });
    parent.add(g);
  }

  // =========================================================================
  // 4. OPEN 16-PILLAR SABHAMANDAP
  // =========================================================================
  buildSabhamandap();

  function buildSabhamandap() {
    const F = SABHA_FLOOR;
    const CEIL = 5.8;
    const colX = [-6.6, -2.4, 2.4, 6.6];
    const colZ = [-5.6, -1.9, 1.9, 5.6];

    // Moulded plinth, marble floor, aisle carpet, front steps
    add(sabha, box(15.9, 0.25, 13.9), mats.ivory, 0, 0.125, 0);
    add(sabha, box(15.4, 0.4, 13.4), mats.ivory, 0, 0.45, 0);
    add(sabha, box(15.7, 0.12, 13.72), mats.cream, 0, 0.68, 0);
    add(sabha, box(15.6, 0.18, 13.62), mats.marble, 0, F - 0.09, 0);
    addCarpet(sabha, 0, F + 0.014, 6.3, -6.75, 3.4);
    for (let i = 0; i < 3; i++) add(sabha, box(5.2, F * (1 - i / 3) - 0.02, 0.4), mats.marble, 0, (F * (1 - i / 3) - 0.02) / 2, 6.98 + i * 0.4);

    for (const x of colX) for (const z of colZ) column(sabha, x, F, z, { h: CEIL - F, r: 0.35, mats, shaft: Math.abs(x) < 3 ? mats.cream : mats.ivory });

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
          add(g, scallopedArch({ w: span, h: archH, t: 0.4, openW: span, rise: 1.52, foils: 9 }), mats.ivory, 0, CEIL - archH, 0, { cast: false });
          const open = !ry && bi === 1; // entrance and sanctum bays stay clear
          if (!open) {
            add(g, box(span, 0.62, 0.24), mats.ivory, 0, F + 0.31, 0);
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
    for (const x of colX) add(sabha, box(0.5, 0.3, 11.6), mats.ivory, x, CEIL - 0.14, 0, { cast: false });
    for (const z of colZ) add(sabha, box(13.6, 0.3, 0.5), mats.ivory, 0, CEIL - 0.15, z, { cast: false });
    for (let i = -8; i <= 8; i++) add(sabha, box(0.14, 0.14, 11.2), mats.cream, i * 0.8, CEIL - 0.06, 0, { cast: false });
    for (let i = -6; i <= 6; i++) add(sabha, box(13.2, 0.14, 0.14), mats.cream, 0, CEIL - 0.065, i * 0.88, { cast: false });
    for (const [r, t, dy, mat] of [[1.5, 0.12, 0.1, mats.ivory], [1.15, 0.1, 0.18, mats.cream], [0.8, 0.09, 0.26, mats.ivory], [0.45, 0.08, 0.34, mats.brass]]) {
      add(sabha, new THREE.TorusGeometry(r, t, 6, 32), mat, 0, CEIL - dy, 0, { rx: Math.PI / 2, cast: false });
    }
    add(sabha, cyl(1.5, 1.1, 0.16, 32), mats.cream, 0, CEIL - 0.1, 0, { cast: false });
    add(sabha, new THREE.ConeGeometry(0.3, 0.5, 12), mats.brass, 0, CEIL - 0.5, 0, { rx: Math.PI, cast: false });

    // Brass ghantas along the entrance bay and aisle
    for (const [bx, bz] of [[-1.25, 5.0], [0, 5.0], [1.25, 5.0], [-1.7, 0], [1.7, 0], [0, -4.6]]) {
      sabha.add(buildHangingBell({ x: bx, y: CEIL - 0.25, z: bz, mats }));
    }

    // Deep eave with brackets, then a flat roof behind the continuous crenellated parapet
    add(sabha, box(16.4, 0.16, 14.4), mats.cream, 0, CEIL + 0.38, 0);
    add(sabha, box(16.44, 0.07, 14.44), mats.terracotta, 0, CEIL + 0.27, 0, { cast: false });
    add(sabha, box(15.4, 0.3, 14.4), mats.ivory, 0, CEIL + 0.56, -0.4);
    for (let i = 0; i < 27; i++) for (const s of [-1, 1]) add(sabha, box(0.18, 0.2, 0.3), mats.ivory, -7.8 + i * 0.6, CEIL + 0.2, s * 6.75, { cast: false });
    for (let i = 0; i < 23; i++) for (const s of [-1, 1]) add(sabha, box(0.3, 0.2, 0.18), mats.ivory, s * 7.75, CEIL + 0.2, -6.6 + i * 0.6, { cast: false });
    const ROOF = CEIL + 0.7;
    parapetRing(sabha, mats, 7.4, 6.5, ROOF, true);
    add(sabha, rathaTower([[0, 2.3], [0.2, 2.3], [0.3, 2.0], [0.7, 2.0], [0.82, 2.2], [0.95, 2.2]], { simple: true }), mats.ivory, 0, ROOF, 0.4);
    add(sabha, dome(1.75, 1.35, 28), mats.cream, 0, ROOF + 0.95, 0.4);
    add(sabha, amalaka(0.5, 0.28, 14, 3), mats.ivory, 0, ROOF + 2.36, 0.4);
    add(sabha, kalash(1.1), mats.brass, 0, ROOF + 2.46, 0.4);

    // Lower flat-roofed colonnaded porticoes along both flanks
    for (const s of [-1, 1]) sabha.add(buildSidePortico({ x: s * 9.0, y: 0, z: 0, ry: s * Math.PI / 2, len: 12.4, depth: 2.2, mats }));

    const light = new THREE.PointLight(0xffb454, 0, 30, 1.5);
    light.position.set(0, 5.0, 0.6);
    sabha.add(light);
    lighting.registerAartiLight(light, 40);
  }

  // =========================================================================
  // 5. GARBHAGRIHA & GUJARAT-NAGARA SHIKHARA
  // =========================================================================
  const sanctumLight = new THREE.PointLight(0xff9a33, 0, 18, 1.5);

  function buildGarbhagriha() {
    const F = SANCTUM_FLOOR;
    const WALL_TOP = 6.9;
    const wallH = WALL_TOP - F;
    const wy = F + wallH / 2;

    // Adhishthana mouldings; its cap doubles as the sanctum sub-floor
    add(sanctum, rathaTower([[0, 6.6], [0.25, 6.6], [0.36, 6.35], [0.52, 6.35], [0.66, 6.55], [0.78, 6.55], [0.92, 6.1], [F - 0.02, 6.1]]), mats.ivory);
    add(sanctum, box(9.0, 0.06, 10.6), mats.marble, 0, F - 0.02, 0.3, { cast: false });

    // Cella walls with a clear South doorway
    add(sanctum, box(10.8, wallH, 1.1), mats.ivory, 0, wy, -5.0);
    for (const s of [-1, 1]) {
      add(sanctum, box(1.1, wallH, 10.8), mats.ivory, s * 5.0, wy, 0);
      add(sanctum, box(3.7, wallH, 1.1), mats.ivory, s * 3.6, wy, 5.0);
    }
    add(sanctum, box(3.6, WALL_TOP - F - 3.6, 1.1), mats.ivory, 0, F + 3.6 + (wallH - 3.6) / 2, 5.0);
    add(sanctum, box(9.2, 0.3, 9.2), mats.cream, 0, F + 5.5, 0, { cast: false });
    // Interior dado and frieze
    for (const [y, h, mat] of [[0.5, 1.0, mats.marble], [1.05, 0.1, mats.brass], [4.9, 0.35, mats.cream]]) {
      add(sanctum, box(8.9, h, 0.12), mat, 0, F + y, -4.42, { cast: false });
      for (const s of [-1, 1]) add(sanctum, box(0.12, h, 8.9), mat, s * 4.42, F + y, 0, { cast: false });
    }

    // Jangha: projecting bhadra niches, corner pilasters and carved bands on W / N / E
    for (const ry of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = groupAt(0, 0, 0);
      g.rotation.y = ry;
      add(g, box(4.4, wallH, 0.5), mats.ivory, 0, wy, 5.7);
      for (const s of [-1, 1]) {
        add(g, box(0.8, wallH, 0.28), mats.cream, s * 4.6, wy, 5.62);
        add(g, box(0.62, wallH, 0.24), mats.cream, s * 3.0, wy, 5.6);
        add(g, box(0.34, 2.6, 0.3), mats.cream, s * 1.25, 3.5, 6.02);
      }
      for (const y of [1.95, 5.35, 6.3]) add(g, box(4.7, 0.2, 0.75), mats.cream, 0, y, 5.72);
      for (const y of [1.75, 5.0, 6.1]) for (const s of [-1, 1]) add(g, box(3.0, 0.16, 0.36), mats.cream, s * 3.7, y, 5.66, { cast: false });
      // Devakoshta niche: dark recess, cusped arch, pediment, stone kumbha
      add(g, box(2.2, 2.6, 0.06), mats.shadowStone, 0, 3.5, 5.96, { cast: false });
      add(g, scallopedArch({ w: 2.2, h: 1.0, t: 0.24, openW: 2.1, rise: 0.8, foils: 7 }), mats.cream, 0, 3.8, 6.04);
      add(g, rathaTower([[0, 1.6, 0.3], [0.1, 1.6, 0.3], [0.35, 0.9, 0.24], [0.45, 0.9, 0.24], [0.7, 0.2, 0.12]], { simple: true }), mats.cream, 0, 4.72, 6.0);
      add(g, lathe([[0.4, 0], [0.4, 0.2], [0.22, 0.35], [0.42, 0.75], [0.34, 1.1], [0.16, 1.25], [0.26, 1.4], [0, 1.85]], 14), mats.ivory, 0, 2.2, 6.1);
      sanctum.add(g);
    }

    // Cornice, link roof to the sabhamandap, and the parapet carrying on around the sanctum roof
    add(sanctum, box(12.6, 0.16, 12.2), mats.cream, 0, WALL_TOP - 0.24, -0.35);
    add(sanctum, box(11.9, 0.3, 12.4), mats.ivory, 0, WALL_TOP - 0.02, 0.2);
    parapetRing(sanctum, mats, 5.75, 5.6, WALL_TOP + 0.1, false, -0.25);

    // Shikhara: carved cube storey, then a steep ribbed curvilinear spire (stone ~20 m, finial ~22 m)
    const BY = WALL_TOP + 0.1;
    const HALF = 4.15;
    add(sanctum, rathaTower([
      [0, 4.35], [0.25, 4.35], [0.35, 4.05], [1.25, 4.05], [1.35, 4.25], [1.5, 4.25], [1.6, 4.0],
    ], { ribbed: true }), mats.ivory, 0, BY, 0);
    const SY = BY + 1.6;
    const SH = 11.6;
    add(sanctum, rathaTower(spireProfile(SH, HALF, 0.24, 18), { ribbed: true }), mats.blush, 0, SY, 0);
    const halfAt = (y) => HALF * (1 - 0.76 * Math.pow(Math.max(0, y) / SH, 1.55));

    // Clustered urushringas and stacked jharokha balconies climbing every cardinal face
    for (let q = 0; q < 4; q++) {
      const a = (q * Math.PI) / 2;
      const at = (off, side) => [Math.sin(a) * off + Math.cos(a) * side, Math.cos(a) * off - Math.sin(a) * side];
      const place = (off, side, y, half, h) => {
        const [x, z] = at(off, side);
        turret(sanctum, x, SY + y, z, half, h);
      };
      const balcony = (off, side, y, w) => {
        const [x, z] = at(off, side);
        jharokha(sanctum, mats, x, y, z, a, w);
      };
      place(2.75, 0, 0.2, 1.75, 6.6);
      for (const s of [-1, 1]) {
        place(3.25, s * 1.75, 0, 0.82, 4.2);
        place(3.75, s * 2.5, -0.1, 0.55, 2.3);
        place(halfAt(4.0) * 0.8, s * 1.35, 4.0, 0.6, 2.7);
      }
      for (const [y, half, h] of [[0, 0.95, 2.9], [2.5, 0.78, 2.6], [4.8, 0.6, 2.2], [6.8, 0.42, 1.7]]) {
        const r = halfAt(y) * 0.78;
        place(r, r, y, half, h);
      }
      // Centre stack rides the nested spire, then the spire itself; smaller pairs flank it
      balcony(4.1, 0, BY + 0.35, 1.5);
      for (const [y, off, w] of [[0.5, 4.3, 1.15], [1.9, 4.2, 1.05], [3.2, 4.0, 0.95], [4.45, 3.65, 0.85]]) balcony(off, 0, SY + y, w);
      for (const [y, w] of [[7.0, 0.72], [8.2, 0.6]]) balcony(halfAt(y) - 0.02, 0, SY + y, w);
      for (const s of [-1, 1]) {
        balcony(4.1, s * 2.3, BY + 0.35, 0.95);
        for (const [y, w] of [[2.7, 0.7], [4.7, 0.6]]) balcony(halfAt(y) * 0.98, s * halfAt(y) * 0.5, SY + y, w);
      }
    }

    // Griva, amalaka, golden kalash
    const top = SY + SH;
    add(sanctum, cyl(0.72, 0.85, 0.35, 20), mats.cream, 0, top + 0.1, 0);
    add(sanctum, amalaka(1.2, 0.7, 24, 4), mats.blush, 0, top + 0.5, 0);
    add(sanctum, amalaka(0.66, 0.34, 18, 3), mats.cream, 0, top + 0.92, 0);
    add(sanctum, kalash(1.5, 20), mats.brass, 0, top + 1.0, 0);
    trishul(sanctum, mats, 0.55, top + 0.5, 0, 2.6);
    // Service cage and lightning mast on the west shoulder, flying the dhvaja
    add(sanctum, cyl(0.035, 0.05, 6.4, 8), mats.steelFrame, MAST_X, top + 0.9, 0);
    add(sanctum, new THREE.ConeGeometry(0.05, 0.5, 6), mats.brass, MAST_X, top + 4.3, 0);
    for (const s of [-1, 1]) add(sanctum, cyl(0.012, 0.012, 0.6, 4), mats.steelFrame, MAST_X, top + 3.9, 0, { rz: s * 0.7, cast: false });
    for (const y of [-1.7, -0.9, -0.1]) add(sanctum, new THREE.TorusGeometry(1.5, 0.025, 4, 20), mats.steelFrame, 0, top + y, 0, { rx: Math.PI / 2, cast: false });
    for (let i = 0; i < 8; i++) add(sanctum, cyl(0.02, 0.02, 1.7, 4), mats.steelFrame, Math.cos(i * Math.PI / 4) * 1.5, top - 0.9, Math.sin(i * Math.PI / 4) * 1.5, { cast: false });
    dhvaja.position.set(MAST_X, top + 3.0, 0);

    sanctum.add(buildGarbhagrihaInterior({ x: 0, y: F, z: 0, textures, mats, lighting }));

    sanctumLight.position.set(0, F + 3.0, 3.0);
    sanctum.add(sanctumLight);
    lighting.registerAartiLight(sanctumLight, 26);

    const glow = new THREE.PointLight(0xffa84c, 0, 46, 1.3);
    glow.position.set(0, 12.5, 11.5);
    sanctum.add(glow);
    lighting.registerAartiLight(glow, 60);
  }

  // Animated saffron dhvaja: swallow-tailed cloth, rippled per frame
  const MAST_X = -0.95;
  const FLAG_L = 2.4;
  const FLAG_H = 1.1;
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
  dhvaja.castShadow = true;
  sanctum.add(dhvaja);
  buildGarbhagriha(); // positions the dhvaja on its mast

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

  // Lift gallery at courtyard level; walkers down on the approach pass underneath it
  registerWalkableSurface((x, z, eyeY) => {
    const { x0, x1, zEnd } = LIFT.bridge;
    if (x < x0 || x > x1 || z < zEnd || z > LIFT.zN) return null;
    return eyeY !== undefined && eyeY < COURT_Y + 0.6 ? null : COURT_Y;
  });

  // Additive: raised Sabhamandap floor (with its front steps) and sanctum floor
  registerWalkableSurface((x, z) => {
    const lx = Math.abs(x - CX);
    const lz = z - SABHA_Z;
    if (lx > 7.8 && lx <= 10.1 && Math.abs(lz) <= 6.2) return COURT_Y + 0.45; // side porticoes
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
      gate: new THREE.Vector3(GATE.x, getTerrainHeight(GATE.x, GATE.z), GATE.z),
      stairStart: new THREE.Vector3(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z),
      stairEnd: new THREE.Vector3(STAIR_END.x, STAIR_TOP_Y, STAIR_END.z),
      sanctumPos: new THREE.Vector3(CX, COURT_Y + 6, SANCTUM_Z),
      // Preset 4: eye height at the North edge of the Sabhamandap, looking through the doorway
      sanctumViewPos: new THREE.Vector3(CX, COURT_Y + SABHA_FLOOR + 1.75, SABHA_Z - 4.0),
      sanctumTarget: new THREE.Vector3(CX, COURT_Y + SANCTUM_FLOOR + 1.95, SANCTUM_Z + 1.1),
    },
  };
}

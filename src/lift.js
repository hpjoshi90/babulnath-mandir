import * as THREE from 'three';
import { add, bakeStatic, box, cyl, framed } from './details.js';

/**
 * The rideable ₹1 lift: a timber-panelled car inside the hollow shaft built by compound.js, bronze
 * scissor grilles that really fold, and the little state machine that carries a visitor between the
 * Babulnath Road booth ("lower") and the courtyard gallery ("upper").
 */

const EYE = 1.75;
const NEAR = 5.2; // metres from a landing at which the ride is offered
const GRILLE_TIME = 0.95;
const FOLDED = 0.2; // folded grille width as a fraction of the doorway
const FACING = { north: 0, south: Math.PI };

const smooth = (k) => k * k * (3 - 2 * k);
const smoother = (k) => k * k * k * (k * (k * 6 - 15) + 10);

/**
 * Scissor grille filling x0..x1 at depth z, folding towards x0 (`stack` -1) or x1 (+1). The diagonals keep
 * their length while the pickets close up, like the real pantograph. One instanced draw per grille.
 */
function createGrille({ x0, x1, y, z, h, stack, material, pitch = 0.155, rows = 6 }) {
  const w = x1 - x0;
  const n = Math.round(w / pitch);
  const cell = w / n;
  const rh = h / rows;
  const bar = Math.hypot(cell, rh);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, n + 1 + n * rows + 3);
  mesh.position.set(0, y, z);
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  let shown = -1;

  function set(open) {
    if (Math.abs(open - shown) < 1e-4) return;
    shown = open;
    const c = cell * (1 - (1 - FOLDED) * open);
    const at = (i) => (stack < 0 ? x0 + i * c : x1 - i * c);
    let k = 0;
    const put = (px, py, pz, sx, sy, sz, rz = 0) => {
      mesh.setMatrixAt(k++, m.compose(p.set(px, py, pz), q.setFromAxisAngle(Z, rz), s.set(sx, sy, sz)));
    };
    for (let i = 0; i <= n; i++) put(at(i), h / 2, 0, 0.032, h, 0.03);
    const lean = Math.asin(Math.min(1, c / bar));
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < rows; r++) {
        const side = (i + r) % 2 ? 1 : -1;
        put((at(i) + at(i + 1)) / 2, (r + 0.5) * rh, side * 0.02, 0.026, bar, 0.014, side * lean);
      }
    }
    // Head and foot tracks, and the pull handle on the leading picket
    put((x0 + x1) / 2, h - 0.03, 0, w, 0.06, 0.07);
    put((x0 + x1) / 2, 0.012, 0, w, 0.024, 0.07);
    put(at(n) + stack * 0.05, h * 0.45, 0.03, 0.045, 0.4, 0.05);
    mesh.instanceMatrix.needsUpdate = true;
  }

  set(0);
  mesh.computeBoundingSphere();
  return { mesh, set };
}

/** The car, authored at floor level y = 0 in world x / z. */
function buildCar({ lower, upper, zS, zN, x }, mats) {
  const g = new THREE.Group();
  g.name = 'LiftCar';
  const x0 = x - 1.05;
  const x1 = upper.x1 - 0.04;
  const zA = zN + 0.32;
  const zB = zS - 0.32;
  const H = 2.55;
  const cx = (x0 + x1) / 2;
  const cz = (zA + zB) / 2;
  const w = x1 - x0;
  const d = zB - zA;
  const o = { cast: false };
  add(g, box(w + 0.1, 0.1, d + 0.1), mats.floorTile, cx, -0.05, cz, o);
  add(g, box(w + 0.1, 0.06, d + 0.1), mats.ceiling, cx, H + 0.03, cz, o);
  for (const lx of [-0.75, 0.75]) add(g, box(0.16, 0.05, d * 0.6), mats.lamp, cx + lx, H - 0.02, cz, o);

  // Timber dado, brass rail, warm painted panels above
  const wall = (len, px, pz, ry) => {
    const s = new THREE.Group();
    s.position.set(px, 0, pz);
    s.rotation.y = ry;
    add(s, box(len, 1.0, 0.05), mats.timber, 0, 0.5, 0, o);
    add(s, box(len, H - 1.0, 0.04), mats.liftCar, 0, (H + 1.0) / 2, 0, o);
    add(s, box(len, 0.05, 0.07), mats.brass, 0, 1.02, 0.02, o);
    g.add(s);
  };
  wall(d, x0, cz, Math.PI / 2);
  wall(d, x1, cz, -Math.PI / 2);
  for (const s of [[x0, x1, zA, 0, upper], [x0, x1, zB, Math.PI, lower]]) {
    const [a, b, z, ry, door] = s;
    if (door.x0 - a > 0.02) wall(door.x0 - a, (a + door.x0) / 2, z, ry);
    if (b - door.x1 > 0.02) wall(b - door.x1, (b + door.x1) / 2, z, ry);
    const dx1 = Math.min(b, door.x1);
    add(g, box(dx1 - door.x0, H - door.h, 0.05), mats.timber, (door.x0 + dx1) / 2, (H + door.h) / 2, z, o);
  }
  // Temple painting on the blind half of the north wall; ₹1 sign over the street door; control plate
  framed(g, (x0 + upper.x0) / 2, 1.72, zA + 0.03, 0, 1.0, 1.0, mats.painting, mats.brass, { border: 0.05 });
  add(g, new THREE.PlaneGeometry(0.62, 0.23), mats.liftSign, (lower.x0 + lower.x1) / 2, (H + lower.h) / 2, zB - 0.035, { ry: Math.PI, cast: false });
  const panelX = (lower.x1 + x1) / 2;
  add(g, box(0.3, 0.62, 0.03), mats.steel, panelX, 1.45, zB - 0.04, o);
  for (const by of [1.6, 1.42]) add(g, cyl(0.045, 0.045, 0.03, 10), mats.brass, panelX, by, zB - 0.06, { rx: Math.PI / 2, cast: false });
  add(g, box(0.18, 0.05, 0.03), mats.lamp, panelX, 1.23, zB - 0.05, o);
  bakeStatic(g);
  return { group: g, x0, x1, zA, zB, stand: new THREE.Vector3(cx + 0.05, 0, cz) };

}

export function createLift({ site, mats, camera, controls, terrain, audio }) {
  const { lower, upper, zc } = site;
  const group = new THREE.Group();
  group.name = 'Rideable₹1Lift';
  const car = buildCar(site, mats);
  group.add(car.group);

  const bronze = mats.bronze;
  const doorways = { lower: { ...lower, stack: -1 }, upper: { ...upper, stack: 1 } };
  const grilles = {};
  for (const [id, d] of Object.entries(doorways)) {
    const landing = createGrille({ ...d, material: bronze });
    const inner = createGrille({
      ...d, x1: Math.min(d.x1, car.x1), y: 0, z: id === 'lower' ? car.zB + 0.05 : car.zA - 0.05, material: bronze, pitch: 0.21, rows: 5,
    });
    group.add(landing.mesh);
    car.group.add(inner.mesh);
    grilles[id] = { landing, inner, open: 0 };
  }

  // Where a visitor stands, and the clear side of each folded doorway
  const clearX = (d) => (d.stack < 0 ? d.x0 + (d.x1 - d.x0) * (1 + FOLDED) / 2 : d.x0 + (d.x1 - d.x0) * (1 - FOLDED) / 2);
  const stops = {
    lower: { y: lower.y, x: clearX(doorways.lower), front: site.zS + 0.95, sill: site.zS, inward: FACING.north, outward: FACING.south },
    upper: { y: upper.y, x: clearX(doorways.upper), front: site.zN - 1.5, sill: site.zN, inward: FACING.south, outward: FACING.north },
  };
  const other = { lower: 'upper', upper: 'lower' };

  let floor = 'lower'; // where the idle car waits, or is heading
  let carY = stops.lower.y;
  let ride = null; // { from, to, segments, index, t }
  let near = null;

  // The car floor carries anyone who walks into it
  terrain.registerWalkableSurface((x, z, eyeY) => {
    if (x < car.x0 || x > car.x1 || z < car.zA - 0.4 || z > car.zB + 0.4) return null;
    return eyeY !== undefined && eyeY < carY + 0.6 ? null : carY;
  });

  function nearestStop() {
    const p = camera.position;
    for (const id of ['lower', 'upper']) {
      const s = stops[id];
      if (Math.abs(p.y - EYE - s.y) < 2.6 && Math.hypot(p.x - s.x, p.z - s.front) < NEAR) return id;
    }
    return null;
  }

  /** Camera glide through waypoints ([x, z]); standing height follows the given floor. */
  function walk(points, floorY) {
    const start = camera.position.clone();
    const path = [[start.x, start.z], ...points];
    const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    return (k) => {
      let s = smooth(k) * total;
      let i = 0;
      while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
      const f = lens[i] ? Math.min(1, s / lens[i]) : 1;
      camera.position.set(
        path[i][0] + (path[i + 1][0] - path[i][0]) * f,
        start.y + (floorY() + EYE - start.y) * smooth(Math.min(1, k * 1.6)),
        path[i][1] + (path[i + 1][1] - path[i][1]) * f,
      );
    };
  }

  /** Each segment: { phase, dur, begin() -> step(k) | void, face } */
  function plan(from, to) {
    const a = stops[from];
    const b = stops[to];
    const rise = Math.abs(b.y - a.y);
    const callTime = Math.abs(carY - a.y) > 0.01 ? 0.8 + Math.abs(carY - a.y) / 9 : 0;
    const approach = Math.hypot(camera.position.x - a.x, camera.position.z - a.front) / 3.6;
    const swing = (id, target) => () => {
      audio?.grille(target > 0);
      const g = grilles[id];
      const start = g.open;
      return (k) => { g.open = start + (target - start) * smooth(k); };
    };
    return [
      {
        phase: 'calling', dur: Math.max(0.35, callTime, approach), face: a.inward,
        begin: () => {
          const go = walk([[a.x, a.front]], () => a.y);
          const y0 = carY;
          return (k) => { go(k); carY = y0 + (a.y - y0) * smooth(k); };
        },
      },
      { phase: 'opening', dur: GRILLE_TIME, face: a.inward, begin: swing(from, 1) },
      { phase: 'boarding', dur: 1.5, face: a.inward, begin: () => walk([[a.x, a.sill], [car.stand.x, car.stand.z]], () => carY) },
      // Going up, turn back to the street so the landing windows slide past
      { phase: 'closing', dur: GRILLE_TIME, face: FACING.south, begin: swing(from, 0) },
      {
        phase: 'riding', dur: Math.max(5.5, rise / 2.2), face: (k) => (k < 0.72 ? FACING.south : b.outward),
        begin: () => {
          const y0 = carY;
          audio?.liftHum(Math.max(5.5, rise / 2.2));
          return (k) => {
            carY = y0 + (b.y - y0) * smoother(k);
            camera.position.y = carY + EYE;
          };
        },
      },
      { phase: 'arriving', dur: GRILLE_TIME, face: b.outward, begin: () => { audio?.liftBell(); return swing(to, 1)(); } },
      { phase: 'alighting', dur: 1.6, face: b.outward, begin: () => walk([[b.x, b.sill], [b.x, b.front]], () => b.y) },
    ];
  }

  /**
   * Starts a ride. `dir` is 'up' | 'down'; by default it follows from the nearest landing. Away from both
   * landings (test hook) the visitor is first placed at the right one.
   */
  function trigger(dir) {
    if (ride) return false;
    const here = nearestStop();
    let from = dir === 'up' ? 'lower' : dir === 'down' ? 'upper' : here;
    if (!from) from = camera.position.y - EYE > (lower.y + upper.y) / 2 ? 'upper' : 'lower';
    if (from !== here) controls.lookAtPoint(
      new THREE.Vector3(stops[from].x, stops[from].y + EYE, stops[from].front),
      new THREE.Vector3(stops[from].x, stops[from].y + EYE, zc),
    );
    controls.hold();
    ride = { from, to: other[from], segments: plan(from, other[from]), index: -1, t: 0, step: null };
    floor = ride.to;
    nextSegment();
    return true;
  }

  function nextSegment() {
    ride.index++;
    ride.t = 0;
    const seg = ride.segments[ride.index];
    if (!seg) {
      ride = null;
      controls.release();
      return;
    }
    ride.step = seg.begin();
  }

  /** Abandons a ride (preset jump, debug camera); the car finds its own way and the grilles close. */
  function cancel() {
    if (!ride) return;
    ride = null;
    controls.release();
  }

  /** `dt` is real elapsed time, so the ride takes the same time at any frame rate. */
  function update(dt) {
    let left = dt;
    while (ride && left > 0) {
      const seg = ride.segments[ride.index];
      const used = Math.min(left, seg.dur - ride.t);
      ride.t += used;
      left -= used;
      const k = Math.min(1, ride.t / seg.dur);
      ride.step(k);
      controls.turnTowards(typeof seg.face === 'function' ? seg.face(k) : seg.face, 0, used);
      if (k >= 1) nextSegment();
    }
    near = ride ? null : nearestStop();
    if (!ride) {
      // Grilles close themselves, then the car glides to whichever landing the visitor walks up to
      let shut = true;
      for (const g of Object.values(grilles)) {
        g.open = Math.max(0, g.open - left / 1.3);
        if (g.open > 0) shut = false;
      }
      if (near) floor = near;
      if (shut) {
        const dy = stops[floor].y - carY;
        carY += Math.sign(dy) * Math.min(Math.abs(dy), left * 5);
      }
    }
    car.group.position.y = carY;
    for (const g of Object.values(grilles)) {
      const eased = smooth(g.open);
      g.landing.set(ride ? g.open : eased);
      g.inner.set(ride ? g.open : eased);
    }
  }

  function getState() {
    const phase = ride ? ride.segments[ride.index].phase : 'idle';
    const direction = ride ? (ride.to === 'upper' ? 'up' : 'down') : near ? (near === 'lower' ? 'up' : 'down') : null;
    return {
      phase,
      riding: !!ride,
      direction,
      near,
      canRide: !!near && !ride,
      progress: ride ? Math.min(1, ride.t / ride.segments[ride.index].dur) : 0,
      carLevel: Math.abs(carY - lower.y) < 0.02 ? 'street' : Math.abs(carY - upper.y) < 0.02 ? 'gallery' : 'between',
      carY: Number(carY.toFixed(2)),
      grilleOpen: { lower: Number(grilles.lower.open.toFixed(2)), upper: Number(grilles.upper.open.toFixed(2)) },
    };
  }

  update(0);
  return { group, update, trigger, cancel, getState, isRiding: () => !!ride };
}

import * as THREE from 'three';
import { add, bakeStatic, buildHangingBell, cyl, flameGeometry, lathe } from './details.js';
import { createLampGlow } from './temple.js';

/**
 * Things a visitor can touch: the brass ghantas of the Sabha and Gudh Mandaps, and the diyas. Bells are
 * instanced from one casting; offered diyas share one instanced bowl, one flame and one halo cloud, so the
 * whole layer costs a handful of draw calls and no extra lights.
 */

const TAP_SLOP = 8; // px of travel that turns a tap into a look-drag
const TAP_TIME = 1500; // ms; generous, because travel is what tells a tap from a drag
const TAP_RADIUS = 22; // px: every target is at least 44 px across
const REACH = 32; // m
const DIYA_SCALE = 1.7;
const FLARE_SLOTS = 6; // borrowed flames for the baked, always-lit lamps

// Pendulum of the bell on its chain: ~1.1 m to the centre of mass, light damping
const OMEGA = Math.sqrt(9.81 / 1.1);
const DAMPING = 0.32;
const OMEGA_D = Math.sqrt(OMEGA * OMEGA - DAMPING * DAMPING);
const PUSH = 0.42 * OMEGA; // rad/s, for a first swing of about 24 degrees
const BELL_NOTES = [415, 349, 466, 523, 392, 311, 294, 330, 277]; // Hz, in hanging order

// Materials a tap passes through: cut-outs, slender rails and hanging garlands
const SEE_THROUGH = new Set(['toran', 'leaf', 'steel', 'paint', 'bronze', 'clearGlass', 'brass', 'bellInner', 'flame', 'lamp']);

/** Exact damped-oscillator step for one axis, stable at any frame rate. */
function swing(state, dt) {
  const { a, v } = state;
  const e = Math.exp(-DAMPING * dt);
  const c = Math.cos(OMEGA_D * dt);
  const s = Math.sin(OMEGA_D * dt);
  const b = (v + DAMPING * a) / OMEGA_D;
  state.a = e * (a * c + b * s);
  state.v = e * ((b * OMEGA_D - DAMPING * a) * c - (a * OMEGA_D + DAMPING * b) * s);
}

/** Offered (initially unlit) diyas, as [x, y, z]. */
function diyaSites({ deepstambhs, nandi, mandapSteps, mandapFloorY }) {
  const out = [];
  for (const d of deepstambhs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push([d.x + sx * 1.32, d.y, d.z + sz * 1.32]);
  for (const s of [-1, 1]) {
    for (const dz of [0.35, 0.85]) out.push([mandapSteps.x + s * 3.05, mandapSteps.y + 0.08, mandapSteps.z + dz]); // beside the treads
    out.push([mandapSteps.x + s * 1.85, mandapFloorY, mandapSteps.z - 0.55]); // on the threshold
  }
  for (const dx of [-1.8, -0.6, 0.6, 1.8]) out.push([nandi.x + dx, nandi.y, nandi.z + 3.35]);
  // A ring of six in the open court between the arrival arch and Nandi
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    out.push([nandi.x + 4.9 + Math.cos(a) * 0.95, nandi.y, nandi.z + 4.2 + Math.sin(a) * 0.95]);
  }
  return out;
}

export function createInteractives({ sites, mats, textures, camera, canvas, occluders, lighting, audio }) {
  const group = new THREE.Group();
  group.name = 'Interactives';
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const right = new THREE.Vector3();

  // --- Bells -----------------------------------------------------------------------------------
  const bells = sites.bellHooks.map((hook, i) => ({
    kind: 'bell', id: `bell-${i + 1}`, hook, pos: hook.clone().add(new THREE.Vector3(0, -1.05, 0)), radius: 0.32,
    note: BELL_NOTES[i % BELL_NOTES.length], x: { a: 0, v: 0 }, z: { a: 0, v: 0 }, moving: true, strikes: 0,
  }));
  const casting = bakeStatic(buildHangingBell({ x: 0, y: 0, z: 0, mats }));
  const bellMeshes = casting.children.map((part) => {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, bells.length);
    mesh.name = 'Ghantas';
    mesh.castShadow = part.castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  function poseBells(dt) {
    let dirty = false;
    bells.forEach((b, i) => {
      if (!b.moving) return;
      swing(b.x, dt);
      swing(b.z, dt);
      if (Math.abs(b.x.a) + Math.abs(b.x.v) + Math.abs(b.z.a) + Math.abs(b.z.v) < 0.002) {
        b.x.a = b.x.v = b.z.a = b.z.v = 0;
        b.moving = false;
      }
      m.compose(b.hook, q.setFromEuler(e.set(b.x.a, 0, b.z.a)), s.set(1, 1, 1));
      for (const mesh of bellMeshes) mesh.setMatrixAt(i, m);
      dirty = true;
    });
    if (dirty) for (const mesh of bellMeshes) mesh.instanceMatrix.needsUpdate = true;
  }
  poseBells(0);
  for (const mesh of bellMeshes) {
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 0.8; // room to swing
  }

  // --- Diyas -----------------------------------------------------------------------------------
  const offered = diyaSites(sites).map(([x, y, z], i) => ({
    kind: 'diya', id: `diya-${i + 1}`, pos: new THREE.Vector3(x, y + 0.06 * DIYA_SCALE, z), scale: DIYA_SCALE, radius: 0.28,
    lit: false, glow: 0, flare: 0, seed: i * 1.7, slot: i,
  }));
  const burning = sites.litDiyas.map(({ pos, value }, i) => ({
    kind: 'diya', id: `lamp-${i + 1}`, pos, scale: value, radius: 0.16 * value, lit: true, baked: true, glow: 1, flare: 0, seed: i * 2.3, slot: -1,
  }));
  const diyas = [...offered, ...burning];

  const N = offered.length;
  const S = DIYA_SCALE;
  const bowlSource = new THREE.Group();
  add(bowlSource, lathe([[0.03 * S, 0], [0.1 * S, 0.03 * S], [0.12 * S, 0.07 * S], [0.09 * S, 0.055 * S], [0, 0.05 * S]], 8), mats.terracotta, 0, 0, 0, { cast: false });
  const wick = add(bowlSource, cyl(0.008, 0.012, 0.05, 4, true), mats.terracotta, 0, 0.06 * S, 0.02, { rx: 0.5, cast: false });
  wick.material = mats.shadowStone;
  bakeStatic(bowlSource);
  const bowlAt = (mesh) => offered.forEach((d, i) => mesh.setMatrixAt(i, m.makeTranslation(d.pos.x, d.pos.y - 0.06 * S, d.pos.z)));
  for (const part of bowlSource.children) {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, N);
    mesh.name = 'Diyas';
    mesh.receiveShadow = true;
    bowlAt(mesh);
    group.add(mesh);
  }

  const flames = new THREE.InstancedMesh(flameGeometry(1), mats.flame, N + FLARE_SLOTS);
  flames.name = 'DiyaFlames';
  flames.frustumCulled = false; // instances come and go
  flames.count = 0;
  group.add(flames);

  // Halo round each flame, and a warm pool of light on the stone beneath it
  const halo = createLampGlow([...offered.map((d) => ({ pos: d.pos.clone().setY(d.pos.y + 0.16), value: 0 })),
    ...Array.from({ length: FLARE_SLOTS }, () => ({ pos: new THREE.Vector3(), value: 0 }))], textures.glow);
  halo.name = 'DiyaHalos';
  group.add(halo);
  const haloPos = halo.geometry.attributes.position;
  const haloSize = halo.geometry.attributes.aSize;

  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({
    map: textures.glow, color: 0xff8a34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, N);
  pools.name = 'DiyaPools';
  pools.frustumCulled = false;
  pools.count = 0;
  group.add(pools);

  const flareSlots = Array(FLARE_SLOTS).fill(null);

  function light(diya) {
    const d = panAndDistance(diya.pos);
    if (diya.lit) {
      diya.flare = 1;
      if (diya.baked && !flareSlots.includes(diya)) {
        let i = flareSlots.indexOf(null);
        if (i < 0) i = flareSlots.reduce((best, x, k) => (x.flare < flareSlots[best].flare ? k : best), 0);
        flareSlots[i] = diya;
      }
      audio?.spark({ flare: true, ...d });
    } else {
      diya.lit = true;
      diya.flare = 0.8;
      audio?.spark(d);
    }
    return { id: diya.id, lit: true, flared: diya.flare === 1, position: diya.pos.toArray().map((v) => Number(v.toFixed(2))) };
  }

  function updateDiyas(dt, time) {
    const evening = lighting.getMode() === 'evening';
    halo.material.uniforms.uTime.value = time;
    halo.material.uniforms.uStrength.value = evening ? 1 : 0.5;
    poolMat.opacity = evening ? 0.75 : 0.3;
    let n = 0;
    let pooled = 0;
    const flame = (d, size) => {
      const f = 1 + 0.09 * Math.sin(time * 9.3 + d.seed) + 0.06 * Math.sin(time * 17.1 + d.seed * 2.1);
      const w = size * (1 + 0.25 * d.flare);
      q.setFromEuler(e.set(0.1 * Math.sin(time * 3.1 + d.seed), 0, 0.12 * Math.sin(time * 4.3 + d.seed * 1.3)));
      flames.setMatrixAt(n++, m.compose(d.pos, q, s.set(w, size * f * (1 + 0.9 * d.flare), w)));
    };
    for (const d of offered) {
      if (d.lit) {
        d.glow += (1 - d.glow) * (1 - Math.exp(-dt * 5));
        d.flare *= Math.exp(-dt * 1.9);
        flame(d, d.scale * 1.15 * d.glow);
        const spread = (1.7 + 1.1 * d.flare) * d.glow;
        pools.setMatrixAt(pooled++, m.compose(p.copy(d.pos).setY(d.pos.y - 0.06 * S + 0.025), q.identity(), s.set(spread, 1, spread)));
      }
      haloSize.setX(d.slot, d.glow * (1.1 + 1.2 * d.flare));
    }
    flareSlots.forEach((d, i) => {
      if (d) {
        d.flare *= Math.exp(-dt * 1.9);
        if (d.flare < 0.03) {
          d.flare = 0;
          flareSlots[i] = null;
        } else {
          flame(d, d.scale * (1 + 0.4 * d.flare));
          haloPos.setXYZ(N + i, d.pos.x, d.pos.y + 0.09 * d.scale, d.pos.z);
        }
      }
      haloSize.setX(N + i, d ? 1.6 * d.flare : 0);
    });
    flames.count = n;
    pools.count = pooled;
    flames.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    haloPos.needsUpdate = haloSize.needsUpdate = true;
  }

  // --- Touch -----------------------------------------------------------------------------------
  function panAndDistance(pos) {
    p.subVectors(pos, camera.position);
    const distance = p.length();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    return { distance, pan: distance > 0.5 ? (p.dot(right) / distance) * 0.8 : 0 };
  }

  function ring(bell) {
    // Push it away from the visitor, about the horizontal axis across their line of sight
    p.subVectors(bell.hook, camera.position).setY(0);
    if (p.lengthSq() < 0.01) p.set(0, 0, -1);
    p.normalize();
    bell.x.v -= p.z * PUSH;
    bell.z.v += p.x * PUSH;
    const speed = Math.hypot(bell.x.v, bell.z.v);
    const cap = Math.min(1, (PUSH * 1.5) / speed); // frantic tapping must not loop it over the beam
    bell.x.v *= cap;
    bell.z.v *= cap;
    bell.moving = true;
    bell.strikes++;
    audio?.bell({ freq: bell.note, ...panAndDistance(bell.pos) });
    return { id: bell.id, note: bell.note, strikes: bell.strikes, position: bell.pos.toArray().map((v) => Number(v.toFixed(2))) };
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let solids = null;

  function aim(clientX, clientY) {
    if (document.pointerLockElement === canvas) ndc.set(0, 0);
    else {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2);
    }
    raycaster.setFromCamera(ndc, camera);
  }

  /** The bell or diya under a screen point. `exact` also checks that no masonry stands in the way. */
  function pick(clientX, clientY, exact = true) {
    aim(clientX, clientY);
    const ray = raycaster.ray;
    const perPx = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / canvas.clientHeight;
    const hits = [];
    for (const item of [...bells, ...diyas]) {
      const dist = item.pos.distanceTo(camera.position);
      if (dist > REACH || p.subVectors(item.pos, ray.origin).dot(ray.direction) <= 0) continue;
      const score = ray.distanceToPoint(item.pos) / Math.max(item.radius, dist * perPx * TAP_RADIUS);
      if (score <= 1) hits.push({ item, dist, score });
    }
    hits.sort((a, b) => a.score - b.score);
    if (!exact) return hits[0]?.item || null;
    return hits.find(({ item, dist }) => visible(item, dist))?.item || null;
  }

  function visible(item, dist) {
    if (!solids) {
      solids = [];
      for (const root of occluders) root.traverse((o) => { if (o.isMesh && !SEE_THROUGH.has(o.material.name)) solids.push(o); });
    }
    raycaster.set(camera.position, p.subVectors(item.pos, camera.position).normalize());
    raycaster.near = 0.05;
    raycaster.far = Math.max(0.1, dist - item.radius - 0.1);
    const blocked = raycaster.intersectObjects(solids, false).length > 0;
    raycaster.near = 0;
    raycaster.far = Infinity;
    return !blocked;
  }

  function activate(item) {
    return item.kind === 'bell' ? ring(item) : light(item);
  }

  // A tap is one pointer, pressed and released in place; anything longer or wider is a look-drag
  let press = null;
  const pointers = new Set();
  canvas.addEventListener('pointerdown', (ev) => {
    pointers.add(ev.pointerId);
    press = pointers.size === 1 && (ev.button ?? 0) === 0 ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, moved: 0 } : null;
  });
  window.addEventListener('pointermove', (ev) => {
    if (press && ev.pointerId === press.id) {
      press.moved = Math.max(press.moved, Math.hypot(ev.clientX - press.x, ev.clientY - press.y));
      if (document.pointerLockElement === canvas) press.moved += Math.hypot(ev.movementX, ev.movementY);
      return;
    }
    if (ev.target === canvas && ev.pointerType === 'mouse' && !ev.buttons) {
      canvas.style.cursor = pick(ev.clientX, ev.clientY, false) ? 'pointer' : '';
    }
  });
  window.addEventListener('pointercancel', (ev) => { pointers.delete(ev.pointerId); press = null; });
  window.addEventListener('pointerup', (ev) => {
    pointers.delete(ev.pointerId);
    const tap = press;
    if (!tap || ev.pointerId !== tap.id) return;
    press = null;
    const travel = Math.max(tap.moved, Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y));
    if (travel > TAP_SLOP || ev.timeStamp - tap.t > TAP_TIME) return;
    const item = pick(ev.clientX, ev.clientY);
    if (item) activate(item);
  });

  const nearest = (list) => list.reduce((best, x) => (!best || x.pos.distanceToSquared(camera.position) < best.pos.distanceToSquared(camera.position) ? x : best), null);

  return {
    group,
    update(dt, time) {
      poseBells(dt);
      updateDiyas(dt, time);
    },
    isInteractive: (ev) => !!pick(ev.clientX, ev.clientY),
    ringNearestBell: () => ring(nearest(bells)),
    /** Lights the closest unlit diya; once all are lit, flares the closest one. */
    lightNearestDiya: () => light(nearest(offered.filter((d) => !d.lit)) || nearest(diyas)),
    getState: () => ({
      bells: bells.map((b) => ({ id: b.id, strikes: b.strikes, swinging: b.moving, angle: Number(Math.hypot(b.x.a, b.z.a).toFixed(4)), position: b.pos.toArray() })),
      diyas: offered.map((d) => ({ id: d.id, lit: d.lit, position: d.pos.toArray() })),
      litDiyas: offered.filter((d) => d.lit).length,
      alwaysLit: burning.length,
    }),
  };
}

import * as THREE from 'three';
import './style.css';
import osmData from '../data/osm-babulnath.json';
import elevData from '../data/elevation-grid.json';
import { createTerrain } from './terrain.js';
import { createLighting } from './lighting.js';
import { createNeighborhood } from './buildings.js';
import { createBabulnathTemple } from './temple.js';
import { createControls } from './controls.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createInteractives } from './interactives.js';
import { createLift } from './lift.js';
import { createOcclusion } from './occlusion.js';
import { createPlaques } from './plaques.js';

const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 900);

// 1. Lighting & Sky
const lighting = createLighting(scene);

// 2. Real Hillock Terrain
const terrain = createTerrain(elevData, osmData);
scene.add(terrain.mesh);

// 3. Babulnath Mandir Hero Architecture (owns the shared procedural texture library)
const temple = createBabulnathTemple(terrain, lighting);
scene.add(temple.group);

// 4. Real 100-yard Mumbai Neighborhood from OSM Footprints
const neighborhood = createNeighborhood(osmData, terrain, temple.textures, temple.leafMaterial);
scene.add(neighborhood);

// 5. Camera Presets (1: Road Entrance, 2: Temple Courtyard, 3: Aerial Overview, 4: Sanctum, 5: Inner Hall)
const { courtyardY, gate, sanctumViewPos, sanctumTarget, innerHallViewPos, innerHallTarget } = temple.landmarks;
const EYE = 1.75;

const presets = {
  // From the paved street: double-arched gate, stalls, steps through the right arch, ₹1 lift tower above
  '1': {
    mode: 'walk',
    pos: new THREE.Vector3(-3.6, terrain.getWalkableHeight(-3.6, 59.5) + EYE, 59.5),
    target: new THREE.Vector3(2.6, gate.y + 7.0, 40.0),
  },
  // South-east corner of the courtyard: Nandi, both Deepstambhs, parapets and the full shikhara
  '2': {
    mode: 'walk',
    pos: new THREE.Vector3(17.0, courtyardY + EYE, -22.8),
    target: new THREE.Vector3(1.0, courtyardY + 9.0, -46.0),
  },
  '3': {
    mode: 'fly',
    pos: new THREE.Vector3(20.0, 82.0, 64.0),
    target: new THREE.Vector3(3.0, courtyardY - 6.0, -7.0),
  },
  '4': {
    mode: 'walk',
    pos: sanctumViewPos,
    target: sanctumTarget,
  },
  // Inside the Gudh Mandap: murals either side, twin peacock guardians through the Antaraal
  '5': {
    mode: 'walk',
    pos: innerHallViewPos,
    target: innerHallTarget,
  },
};

let ui = null;
let lift = null;
let interactives = null;
const controls = createControls(camera, canvas, terrain, presets, {
  onModeChange: (m) => ui?.syncMode(m),
  onPresetChange: (id) => {
    lift?.cancel(); // jumping to a view steps out of the lift
    ui?.syncPreset(id);
  },
  isInteractive: (e) => !!interactives?.isInteractive(e),
  onToggleLight: () => {
    const next = lighting.toggleMode();
    ui?.syncLight(next);
  },
});

// 6. Atmosphere & interactivity: sound, bells and diyas, the rideable ₹1 lift, heritage plaques
const { sites, mats, textures } = temple;
const audio = createAudio({ onChange: (state) => ui?.syncAudio(state) });
interactives = createInteractives({
  sites, mats, textures, camera, canvas, lighting, audio, occluders: [terrain.mesh, temple.group, neighborhood],
});
scene.add(interactives.group);
lift = createLift({ site: sites.lift, mats, camera, controls, terrain, audio });
scene.add(lift.group);
const occlusion = createOcclusion([terrain.mesh, temple.group, neighborhood]);
const plaques = createPlaques({ sites, camera, occlusion, onToggle: (on) => ui?.syncPlaques(on) });

ui = createUI({ controls, lighting, audio, plaques, lift, liftSite: sites.lift });

// Start at Road Entrance looking up the grand staircase & temple shikhara
controls.goToPreset('1', true);

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Expose debug/verification API
window.__BABULNATH__ = {
  setPreset: (id) => controls.goToPreset(String(id), true),
  setLighting: (m) => {
    lighting.setMode(m);
    ui.syncLight(m);
  },
  setView: (x, y, z, tx, ty, tz) => {
    lift.cancel();
    controls.setMode('fly');
    controls.lookAtPoint(new THREE.Vector3(x, y, z), new THREE.Vector3(tx, ty, tz));
  },
  getStats: () => ({
    buildings: osmData.metadata.counts.buildings,
    roads: osmData.metadata.counts.roads,
    steps: osmData.metadata.counts.steps,
    cameraPos: camera.position.toArray().map((n) => Number(n.toFixed(2))),
    mode: controls.getMode(),
    lighting: lighting.getMode(),
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }),
};

/** Triangles held by the whole scene graph (not just the current frustum), optionally per mesh. */
function sceneTriangles() {
  const byMesh = {};
  let total = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const n = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
    const key = o.name || o.parent?.name || o.type;
    byMesh[key] = (byMesh[key] || 0) + n;
    total += n;
  });
  return { total, byMesh };
}

window.__babulnathDebug = {
  presets: Object.keys(presets),
  getTriangleCount: () => sceneTriangles().total,
  getTriangleBreakdown: () => sceneTriangles().byMesh,
  setPreset: window.__BABULNATH__.setPreset,
  setLighting: window.__BABULNATH__.setLighting,
  toggleLighting: () => {
    window.__BABULNATH__.setLighting(lighting.getMode() === 'evening' ? 'morning' : 'evening');
    return lighting.getMode();
  },
  getStats: () => ({ ...window.__BABULNATH__.getStats(), sceneTriangles: sceneTriangles().total }),
};

// Phase 4 test hook. Audio stays silent when driven from here without a user gesture (autoplay policy).
window.__babulnath = Object.freeze({
  renderer,
  scene,
  camera,
  getStats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }),
  setPreset: window.__BABULNATH__.setPreset,
  togglePlaques: (force) => plaques.toggle(force),
  openPlaque: (id, item) => plaques.open(id, item),
  closePlaque: () => plaques.close(),
  getPlaqueState: () => plaques.getState(),
  getLiftState: () => {
    const y = camera.position.y;
    return { ...lift.getState(), elevation: Number(y.toFixed(2)), zone: document.getElementById('zone-label').textContent };
  },
  triggerLift: (dir) => lift.trigger(dir),
  ringNearestBell: () => interactives.ringNearestBell(),
  lightNearestDiya: () => interactives.lightNearestDiya(),
  getInteractiveState: () => interactives.getState(),
  toggleAudio: (force) => audio.toggle(force),
  toggleAmbient: (force) => (force === undefined ? ui.toggleAmbient() : audio.toggleAmbient(force)),
  getAudioState: () => audio.getState(),
});

// Render Loop
const clock = new THREE.Clock();
const roadY = sites.lift.lower.y;
const climb = temple.landmarks.courtyardY - roadY;
function animate() {
  requestAnimationFrame(animate);
  const real = Math.min(1, clock.getDelta()); // capped so a backgrounded tab does not skip ahead
  const dt = Math.min(0.05, real);
  const elapsed = clock.elapsedTime;

  controls.update(dt);
  lift.update(real);
  camera.updateMatrixWorld();
  interactives.update(real, elapsed);
  audio.update((camera.position.y - EYE - roadY) / climb);
  plaques.update();
  lighting.update(elapsed);
  temple.update(elapsed);
  ui.update(camera);

  renderer.render(scene, camera);
}
animate();

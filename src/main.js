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
const controls = createControls(camera, canvas, terrain, presets, {
  onModeChange: (m) => ui?.syncMode(m),
  onPresetChange: (id) => ui?.syncPreset(id),
  onToggleLight: () => {
    const next = lighting.toggleMode();
    ui?.syncLight(next);
  },
});

ui = createUI({ controls, lighting });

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

// Render Loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  controls.update(dt);
  lighting.update(elapsed);
  temple.update(elapsed);
  ui.update(camera);

  renderer.render(scene, camera);
}
animate();

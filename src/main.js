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
const neighborhood = createNeighborhood(osmData, terrain, temple.textures.mumbaiFacade);
scene.add(neighborhood);

// 5. Camera Presets (1: Road Entrance, 2: Temple Courtyard, 3: Aerial Overview, 4: Sanctum)
const { courtyardY, sanctumViewPos, sanctumTarget } = temple.landmarks;
const entranceY = terrain.getWalkableHeight(2.0, 60.0) + 2.2;

const presets = {
  '1': {
    mode: 'walk',
    pos: new THREE.Vector3(2.0, entranceY, 60.0),
    target: new THREE.Vector3(2.0, courtyardY + 11.0, -54.0),
  },
  '2': {
    mode: 'walk',
    pos: new THREE.Vector3(2.0, courtyardY + 1.75, -24.5),
    target: new THREE.Vector3(2.0, courtyardY + 9.5, -54.5),
  },
  '3': {
    mode: 'fly',
    pos: new THREE.Vector3(88.0, 92.0, 86.0),
    target: new THREE.Vector3(-2.0, courtyardY + 2.0, -28.0),
  },
  '4': {
    mode: 'walk',
    pos: sanctumViewPos,
    target: sanctumTarget,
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

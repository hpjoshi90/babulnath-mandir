import * as THREE from 'three';
import { bakeStatic } from './details.js';

function hashId(id) {
  let x = (id * 2654435761) >>> 0;
  x ^= x >>> 16;
  return (x % 1000) / 1000;
}

const FACADE_PALETTE = [
  0xe7dcc8, // South Mumbai warm cream
  0xdfd0ba, // heritage sandstone
  0xd8c3b0, // muted colonial peach
  0xcfc8be, // coastal limestone
  0xd9cdb8, // Malabar ivory
  0xc8b5a0, // warm taupe
  0xd4c1a5, // ochre plaster
];

/**
 * Builds the 100-yard (~150m context) Mumbai neighborhood from real OSM footprints:
 * 47 surrounding buildings, roads, secondary stairways, and Malabar Hill tropical trees.
 * (Flower/bilva-patra stalls live in details.js, placed by temple.js.)
 *
 * `facade` is the shared low-cost mumbaiFacade texture set from textures.js.
 */
export function createNeighborhood(osmData, terrain, facade) {
  const group = new THREE.Group();
  group.name = 'Neighborhood';

  const { getTerrainHeight, halfExtent } = terrain;
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8e8377, roughness: 0.92, metalness: 0.05 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xc9bcab, roughness: 0.88 });

  // One textured wall material per palette tint, shared by all buildings
  const wallMats = FACADE_PALETTE.map((color) => new THREE.MeshStandardMaterial({
    color,
    map: facade.map,
    bumpMap: facade.bumpMap,
    bumpScale: 1.0,
    roughnessMap: facade.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  }));

  // 1. Extrude real OSM building footprints (excluding the main Babunath Temple polygon)
  const bldgGroup = new THREE.Group();
  bldgGroup.name = 'OSMBuildings';

  for (const b of osmData.buildings) {
    if (b.isTemple) continue;
    const pts = b.points;
    if (!pts || pts.length < 3) continue;

    // Filter out polygons way outside our terrain extent
    let cx = 0;
    let cz = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      cx += p.x;
      cz += p.z;
      const ty = getTerrainHeight(p.x, p.z);
      if (ty < minY) minY = ty;
      if (ty > maxY) maxY = ty;
    }
    cx /= pts.length;
    cz /= pts.length;
    if (Math.abs(cx) > halfExtent + 25 || Math.abs(cz) > halfExtent + 25) continue;
    // Keep the temple grand approach staircase corridor unobstructed
    if (cx > -2.5 && cx < 6.8 && cz > -21 && cz < 47) continue;

    const r = hashId(b.id);
    let heightM = b.height || (b.levels ? b.levels * 3.3 : null);
    if (!heightM) {
      if (b.type === 'apartments') heightM = 13 + r * 14;
      else if (b.amenity === 'school' || b.amenity === 'hospital') heightM = 11 + r * 5;
      else heightM = 8 + r * 9;
    }
    heightM = Math.max(6, Math.min(34, heightM));

    // Build 2D shape in (x, -z) plane so rotateX(-PI/2) maps (x, y) -> (x, 0, -y) -> (x, 0, z)
    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, -pts[0].z);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i].x, -pts[i].z);
    }
    shape.closePath();

    const baseElev = minY - 3.0; // sink foundation into slope so nothing floats
    const totalExtrude = (maxY - baseElev) + heightM;

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: totalExtrude,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);

    // hashId can be negative; abs() here only, since building heights above also derive from r
    const wallMat = wallMats[Math.floor(Math.abs(r) * wallMats.length)];

    const mesh = new THREE.Mesh(geo, [roofMat, wallMat]);
    mesh.position.y = baseElev;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (b.name) mesh.userData.label = b.name;
    bldgGroup.add(mesh);

    // Subtle rooftop mechanical/stairhead block on taller residential towers
    if (heightM > 14) {
      const topBox = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 2.4, 3.6),
        parapetMat
      );
      topBox.position.set(cx, baseElev + totalExtrude + 1.2, cz);
      topBox.castShadow = true;
      bldgGroup.add(topBox);
    }
  }
  group.add(bldgGroup);

  // 2. Road ribbons hugging the hillock terrain
  const roadGroup = new THREE.Group();
  roadGroup.name = 'OSMRoads';
  const primaryRoadMat = new THREE.MeshStandardMaterial({ color: 0x3f4147, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1 });
  const laneRoadMat = new THREE.MeshStandardMaterial({ color: 0x52545a, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });

  function buildRibbon(points, width, material, yOffset = 0.14) {
    // Subdivide segments every ~5m so ribbon follows hillock curvature cleanly
    const dense = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(1, Math.ceil(dist / 5));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
    }
    dense.push(points[points.length - 1]);

    const positions = [];
    const indices = [];
    const hw = width * 0.5;

    for (let i = 0; i < dense.length; i++) {
      const prev = dense[Math.max(0, i - 1)];
      const next = dense[Math.min(dense.length - 1, i + 1)];
      let dx = next.x - prev.x;
      let dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      // Perpendicular in XZ
      const px = -dz * hw;
      const pz = dx * hw;

      const lx = dense[i].x + px;
      const lz = dense[i].z + pz;
      const rx = dense[i].x - px;
      const rz = dense[i].z - pz;

      positions.push(lx, getTerrainHeight(lx, lz) + yOffset, lz);
      positions.push(rx, getTerrainHeight(rx, rz) + yOffset, rz);

      if (i > 0) {
        const v = i * 2;
        indices.push(v - 2, v - 1, v);
        indices.push(v - 1, v + 1, v);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    return m;
  }

  for (const r of osmData.roads) {
    if (!r.points || r.points.length < 2) continue;
    const isPrimary = r.highway === 'primary' || r.highway === 'secondary';
    const w = isPrimary ? 8.2 : r.highway === 'residential' ? 5.2 : 3.2;
    roadGroup.add(buildRibbon(r.points, w, isPrimary ? primaryRoadMat : laneRoadMat, 0.14));
  }
  group.add(roadGroup);

  // 3. Secondary OSM stairways (e.g., 186-step Malabar Hill western steps)
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xb9aa96, roughness: 0.9 });
  for (const st of osmData.steps) {
    // Skip main temple approach ways (#39839304, #756846509) built in hero detail by temple.js
    if (st.id === 39839304 || st.id === 756846509) continue;
    if (!st.points || st.points.length < 2) continue;
    group.add(buildRibbon(st.points, 3.0, stepMat, 0.22));
  }

  // 4. Tropical Mumbai Canopy Trees (Malabar Hill green slopes & Babulnath Road shade)
  const treeGroup = new THREE.Group();
  treeGroup.name = 'CanopyTrees';
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.95 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b6b37, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x4b7d3f, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x2f5a30, roughness: 0.90 }),
  ];

  // Deterministic tree placement along Malabar Hill slopes, around temple periphery, and Babulnath Road
  const treeCoords = [
    // Malabar Hill western lush slope
    [-38, -58, 1.3], [-46, -42, 1.4], [-35, -30, 1.15], [-52, -20, 1.5],
    [-42, -8, 1.25], [-55, 8, 1.4], [-40, 22, 1.2], [-62, -35, 1.55],
    [-70, -15, 1.45], [-68, 10, 1.35], [-50, -68, 1.4], [-32, -74, 1.25],
    [-78, -50, 1.6], [-85, -25, 1.5], [-82, 5, 1.4], [-60, 35, 1.3],
    // Dense banyan / tropical belt right behind the compound walls. The 4th value lifts the crown on a
    // taller trunk where the ground falls away below the courtyard retaining wall.
    [-23, -64, 1.6], [-24, -55, 1.8], [-23.5, -46, 1.6], [-24, -37, 1.8], [-23, -28, 1.5], [-24, -20, 1.3],
    [-16, -73, 1.6, 1.5], [-9, -73, 1.5, 4], [-2, -73.5, 1.7, 5], [5, -73, 1.5, 5], [12, -73.5, 1.7, 5],
    [27.5, -60, 1.6, 5], [27, -51, 1.7, 5], [28, -42, 1.6, 5.5], [27, -33, 1.7, 5], [27.5, -24, 1.5, 4.5],
    [19, -14, 1.3, 3], [-11, -17.5, 1.1],
    // Approach & Babulnath Road avenue shade
    [-16, 16, 1.0], [15, 18, 1.05], [-19, 38, 1.15], [16, 40, 1.1],
    [-22, 58, 1.2], [22, 62, 1.15], [34, 24, 1.1], [42, -10, 1.2],
  ];

  // Clumped crown: one core plus five offset lobes reads as banyan foliage, not a single ball
  const LOBES = [[0, 0.3, 0, 1], [1.7, -0.2, 0.5, 0.66], [-1.5, 0.1, 0.9, 0.7], [0.3, -0.1, -1.7, 0.68], [-0.8, 1.2, -0.5, 0.6], [0.9, 1.0, 0.8, 0.58]];
  treeCoords.forEach(([tx, tz, sc, lift = 0], i) => {
    const tNode = new THREE.Group();
    tNode.position.set(tx, getTerrainHeight(tx, tz), tz);
    const place = (geo, mat, x, y, z, s) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.setScalar(s);
      m.rotation.y = i + x;
      m.castShadow = true;
      tNode.add(m);
    };
    const trunkH = 3.4 * sc + lift;
    place(new THREE.CylinderGeometry(0.28 * sc, 0.45 * sc, trunkH + 1, 6), trunkMat, 0, trunkH / 2 - 0.5, 0, 1);
    LOBES.forEach(([x, y, z, r], k) => {
      place(new THREE.IcosahedronGeometry(2.1 * r, 1), canopyMats[(i + (k > 3)) % canopyMats.length], x * sc, (4.1 + y) * sc + lift, z * sc, sc);
    });
    treeGroup.add(tNode);
  });
  bakeStatic(treeGroup); // whole canopy in four draw calls
  group.add(treeGroup);

  return group;
}

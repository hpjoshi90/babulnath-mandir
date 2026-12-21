import * as THREE from 'three';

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
 * 47 surrounding buildings, roads, secondary stairways, Malabar Hill tropical trees,
 * and Babulnath Road flower/bilva-patra stall zones.
 */
export function createNeighborhood(osmData, terrain, lighting) {
  const group = new THREE.Group();
  group.name = 'Neighborhood';

  const { getTerrainHeight, halfExtent } = terrain;
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8e8377, roughness: 0.92, metalness: 0.05 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xc9bcab, roughness: 0.88 });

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

    const colorHex = FACADE_PALETTE[Math.floor(r * FACADE_PALETTE.length)];
    const wallMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.86,
      metalness: 0.04,
    });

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
    // Temple hillock flanking trees (banyan / bilva / gulmohar)
    [-25, -48, 1.25], [-24, -28, 1.1], [29, -52, 1.2], [30, -34, 1.15],
    [27, -18, 1.05], [-21, -12, 1.0], [18, -74, 1.3], [-8, -76, 1.25],
    // Approach & Babulnath Road avenue shade
    [-16, 16, 1.0], [15, 18, 1.05], [-19, 38, 1.15], [16, 40, 1.1],
    [-22, 58, 1.2], [22, 62, 1.15], [34, 24, 1.1], [42, -10, 1.2],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.2, 6);
  const crownGeo = new THREE.DodecahedronGeometry(2.6, 1);

  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, sc] = treeCoords[i];
    const ty = getTerrainHeight(tx, tz);
    const tNode = new THREE.Group();
    tNode.position.set(tx, ty, tz);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.5 * sc;
    trunk.scale.set(sc, sc, sc);
    trunk.castShadow = true;
    tNode.add(trunk);

    const crown = new THREE.Mesh(crownGeo, canopyMats[i % canopyMats.length]);
    crown.position.y = 3.8 * sc;
    crown.scale.set(sc * 1.15, sc * 0.85, sc * 1.1);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tNode.add(crown);

    treeGroup.add(tNode);
  }
  group.add(treeGroup);

  // 5. Marigold, Bilva-Patra & Prasad Flower Stalls lining the Babulnath Road entrance
  const stallGroup = new THREE.Group();
  stallGroup.name = 'FlowerStalls';

  const stallWoodMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.9 });
  const awningColors = [0xe86f2c, 0xf2a72b, 0xd94e2a, 0x3b8c52]; // saffron, marigold, vermilion, bilva-green
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xffa61a, roughness: 0.7 });
  const bilvaMat = new THREE.MeshStandardMaterial({ color: 0x2f8a3d, roughness: 0.75 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd580,
    emissive: 0xff9a2e,
    emissiveIntensity: 0.3,
    roughness: 0.4,
  });
  lighting.registerAartiEmissive(lanternMat, 2.2, 0.2);

  // Place 8 stalls along both sides of the lower approach path (z = 26..54)
  const stallSpecs = [
    { x: -3.4, z: 54, rotY: Math.PI * 0.5 },
    { x: -3.2, z: 44, rotY: Math.PI * 0.5 },
    { x: -3.0, z: 34, rotY: Math.PI * 0.5 },
    { x: -2.8, z: 24, rotY: Math.PI * 0.5 },
    { x: 7.4, z: 54, rotY: -Math.PI * 0.5 },
    { x: 7.4, z: 44, rotY: -Math.PI * 0.5 },
    { x: 7.4, z: 34, rotY: -Math.PI * 0.5 },
    { x: 7.4, z: 24, rotY: -Math.PI * 0.5 },
  ];

  for (let i = 0; i < stallSpecs.length; i++) {
    const s = stallSpecs[i];
    const sy = getTerrainHeight(s.x, s.z);
    const stall = new THREE.Group();
    stall.position.set(s.x, sy, s.z);
    stall.rotation.y = s.rotY;

    // Counter table
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 1.6), stallWoodMat);
    counter.position.y = 0.5;
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    // 4 corner bamboo/wood posts
    for (const px of [-1.55, 1.55]) {
      for (const pz of [-0.65, 0.65]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), stallWoodMat);
        post.position.set(px, 1.3, pz);
        stall.add(post);
      }
    }

    // Sloped cloth awning
    const awningMat = new THREE.MeshStandardMaterial({
      color: awningColors[i % awningColors.length],
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.1, 2.1), awningMat);
    awning.position.set(0, 2.65, 0.1);
    awning.rotation.x = 0.18;
    awning.castShadow = true;
    stall.add(awning);

    // Marigold garland baskets & bilva-patra trays on counter
    const basket1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.28, 8), marigoldMat);
    basket1.position.set(-0.85, 1.14, 0.15);
    stall.add(basket1);

    const basket2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.25, 8), bilvaMat);
    basket2.position.set(0.15, 1.12, 0.15);
    stall.add(basket2);

    const basket3 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.26, 8), marigoldMat);
    basket3.position.set(1.05, 1.13, 0.15);
    stall.add(basket3);

    // Hanging warm lantern bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), lanternMat);
    bulb.position.set(0, 2.35, 0.45);
    stall.add(bulb);

    stallGroup.add(stall);
  }
  group.add(stallGroup);

  return group;
}

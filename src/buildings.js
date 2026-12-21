import * as THREE from 'three';
import { bakeStatic } from './details.js';

function hashId(id) {
  let x = (id * 2654435761) >>> 0;
  x ^= x >>> 16;
  return (x % 1000) / 1000;
}

const FACADE_PALETTE = [
  0xf5efe6, // Malabar Hill warm cream
  0xeee2d2, // heritage pale ochre
  0xe9d9c8, // colonial muted peach
  0xe2ddd4, // coastal monsoon limestone
  0xefe7d9, // South Mumbai ivory
  0xded2c3, // warm weathered taupe
  0xe8d9be, // soft butter-ochre plaster
];

/**
 * Normalizes ExtrudeGeometry side-wall UVs into tile units for a tiled facade texture.
 * After rotateX(-PI/2), ExtrudeGeometry side walls have world X/Z along horizontal perimeter
 * and world Y along vertical height.
 */
function tileExtrudeSideUVs(geo, tileW, tileH) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.65) continue; // roof/cap
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const nz = Math.abs(norm.getZ(i));
    const horiz = nx > nz ? z : x;
    uv.setXY(i, horiz / tileW, y / tileH);
  }
  uv.needsUpdate = true;
}

/**
 * Builds the 100-yard (~150m context) Mumbai neighborhood from real OSM footprints:
 * 47 surrounding buildings with South Mumbai heritage facades, ground-floor shopfronts,
 * rooftop parapets & Sintex water tanks, roads, secondary stairways, and rich Malabar Hill
 * tropical canopy (banyan, coconut palms, and flowering gulmohar/rain trees).
 */
export function createNeighborhood(osmData, terrain, textures, _leafMaterial) {
  const group = new THREE.Group();
  group.name = 'Neighborhood';

  const { getTerrainHeight, halfExtent } = terrain;
  const heritageMap = textures?.heritageFacade || textures?.mumbaiFacade?.map || textures?.map || null;
  const shopfrontMap = textures?.shopfront || heritageMap;
  const bumpMap = textures?.mumbaiFacade?.bumpMap || null;

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7d746b, roughness: 0.93, metalness: 0.04 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xd4c8b8, roughness: 0.88 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xc5b8a7, roughness: 0.86 });
  const sintexMat = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.45, metalness: 0.15 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x6c7075, roughness: 0.65, metalness: 0.35 });

  // One textured heritage wall material per South Mumbai plaster tint
  const wallMats = FACADE_PALETTE.map((color) => new THREE.MeshStandardMaterial({
    color,
    map: heritageMap,
    bumpMap,
    bumpScale: 0.65,
    roughness: 0.88,
    metalness: 0.03,
  }));

  // Ground-floor Babulnath Road shopfront material
  const shopfrontMat = new THREE.MeshStandardMaterial({
    color: 0xf0eae0,
    map: shopfrontMap,
    roughness: 0.86,
    metalness: 0.06,
  });

  // 1. Extrude real OSM building footprints (excluding the main Babulnath Temple polygon)
  const bldgGroup = new THREE.Group();
  bldgGroup.name = 'OSMBuildings';

  for (const b of osmData.buildings) {
    if (b.isTemple) continue;
    const pts = b.points;
    if (!pts || pts.length < 3) continue;

    let cx = 0;
    let cz = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const p of pts) {
      cx += p.x;
      cz += p.z;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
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
    const r2 = hashId(b.id * 7 + 13);
    let heightM = b.height || (b.levels ? b.levels * 3.3 : null);
    if (!heightM) {
      if (b.type === 'apartments') heightM = 13 + r * 14;
      else if (b.amenity === 'school' || b.amenity === 'hospital') heightM = 11 + r * 5;
      else heightM = 8 + r * 9;
    }
    heightM = Math.max(6, Math.min(34, heightM));

    // Build 2D shape in (x, -z) plane so rotateX(-PI/2) maps (x, y) -> (x, 0, z)
    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, -pts[0].z);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i].x, -pts[i].z);
    }
    shape.closePath();

    const baseElev = minY - 3.0; // sink foundation into slope so nothing floats
    const hasShopfront = cz > 8 && cz < 92 && Math.abs(cx) < 88 && heightM >= 7.5;
    const shopH = hasShopfront ? 3.8 : 0;
    const groundTop = maxY + shopH;
    const roofY = maxY + heightM;

    if (hasShopfront) {
      // Ground-floor shopfront band along Babulnath Road & B G Kher Marg
      const shopExtrude = Math.max(2.5, groundTop - baseElev);
      const shopGeo = new THREE.ExtrudeGeometry(shape, { depth: shopExtrude, bevelEnabled: false });
      shopGeo.rotateX(-Math.PI / 2);
      tileExtrudeSideUVs(shopGeo, 4.4, 3.8);
      const shopMesh = new THREE.Mesh(shopGeo, [roofMat, shopfrontMat]);
      shopMesh.position.y = baseElev;
      shopMesh.castShadow = true;
      shopMesh.receiveShadow = true;
      bldgGroup.add(shopMesh);

      // Upper heritage apartment stories
      const upperExtrude = Math.max(3.0, roofY - groundTop);
      const upperGeo = new THREE.ExtrudeGeometry(shape, { depth: upperExtrude, bevelEnabled: false });
      upperGeo.rotateX(-Math.PI / 2);
      tileExtrudeSideUVs(upperGeo, 9.5, 11.5);
      const wallMat = wallMats[Math.floor(Math.abs(r) * wallMats.length)];
      const upperMesh = new THREE.Mesh(upperGeo, [roofMat, wallMat]);
      upperMesh.position.y = groundTop;
      upperMesh.castShadow = true;
      upperMesh.receiveShadow = true;
      if (b.name) upperMesh.userData.label = b.name;
      bldgGroup.add(upperMesh);

      // Projecting chajja / cornice ledge separating shopfront from residential floors
      const spanX = Math.min(28, Math.max(4, maxX - minX));
      const spanZ = Math.min(28, Math.max(4, maxZ - minZ));
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(spanX * 0.88, 0.28, spanZ * 0.88), corniceMat);
      ledge.position.set(cx, groundTop + 0.05, cz);
      bldgGroup.add(ledge);
    } else {
      const totalExtrude = roofY - baseElev;
      const geo = new THREE.ExtrudeGeometry(shape, { depth: totalExtrude, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      tileExtrudeSideUVs(geo, 9.5, 11.5);
      const wallMat = wallMats[Math.floor(Math.abs(r) * wallMats.length)];
      const mesh = new THREE.Mesh(geo, [roofMat, wallMat]);
      mesh.position.y = baseElev;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (b.name) mesh.userData.label = b.name;
      bldgGroup.add(mesh);
    }

    // Rooftop parapet wall trim along the footprint perimeter
    const parapetH = 0.75 + r2 * 0.45;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const next = pts[(i + 1) % pts.length];
      const dx = next.x - a.x;
      const dz = next.z - a.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1.2) continue;
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(segLen, parapetH, 0.34), parapetMat);
      pWall.position.set((a.x + next.x) * 0.5, roofY + parapetH * 0.5, (a.z + next.z) * 0.5);
      pWall.rotation.y = -Math.atan2(dz, dx);
      pWall.castShadow = true;
      bldgGroup.add(pWall);
    }

    // Rooftop stairhead / mumty & black cylindrical Sintex water tanks
    const hasMumty = heightM > 10.5;
    const mumtyH = hasMumty ? 2.2 + r * 0.8 : 0;
    if (hasMumty) {
      const topBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, mumtyH, 3.2),
        parapetMat
      );
      topBox.position.set(cx, roofY + mumtyH * 0.5, cz);
      topBox.castShadow = true;
      bldgGroup.add(topBox);
    }

    // 1 or 2 black Sintex rooftop water tanks (signature Mumbai skyline detail)
    const tankCount = heightM > 15 ? 2 : 1;
    const tankBaseY = hasMumty ? roofY + mumtyH : roofY;
    for (let t = 0; t < tankCount; t++) {
      const ox = (t === 0 ? -0.9 : 0.95) * (hasMumty ? 0.8 : 1.1);
      const oz = (r2 - 0.5) * 1.2;
      const tankR = 0.58 + (t === 0 ? r * 0.16 : 0.05);
      const tankH = 1.25 + r2 * 0.35;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(tankR, tankR, tankH, 10), sintexMat);
      tank.position.set(cx + ox, tankBaseY + tankH * 0.5, cz + oz);
      tank.castShadow = true;
      bldgGroup.add(tank);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(tankR * 0.55, tankR * 0.55, 0.14, 8), pipeMat);
      lid.position.set(cx + ox, tankBaseY + tankH + 0.07, cz + oz);
      bldgGroup.add(lid);
    }
  }
  group.add(bldgGroup);

  // 2. Road ribbons hugging the hillock terrain
  const roadGroup = new THREE.Group();
  roadGroup.name = 'OSMRoads';
  const primaryRoadMat = new THREE.MeshStandardMaterial({ color: 0x3b3d43, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1 });
  const laneRoadMat = new THREE.MeshStandardMaterial({ color: 0x4f5158, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });

  function buildRibbon(points, width, material, yOffset = 0.14) {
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
    if (st.id === 39839304 || st.id === 756846509) continue;
    if (!st.points || st.points.length < 2) continue;
    group.add(buildRibbon(st.points, 3.0, stepMat, 0.22));
  }

  // 4. Enriched Malabar Hill Tropical Canopy (Banyans, Flowering Gulmohar/Rain Trees & Coconut Palms)
  const treeGroup = new THREE.Group();
  treeGroup.name = 'CanopyTrees';
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.95 });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x725d49, roughness: 0.92 });
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x695340, roughness: 0.95 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x356432, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x46793b, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x2b542c, roughness: 0.90 }),
  ];
  const gulmoharMat = new THREE.MeshStandardMaterial({ color: 0xd94b2b, roughness: 0.85 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x3e7535, roughness: 0.84, side: THREE.DoubleSide });

  // Banyan & rain/gulmohar tree placements: [x, z, scale, lift, species] ('banyan' | 'gulmohar')
  const treeCoords = [
    // Malabar Hill western lush slope
    [-38, -58, 1.35, 0, 'banyan'], [-46, -42, 1.45, 0, 'gulmohar'], [-35, -30, 1.2, 0, 'banyan'],
    [-52, -20, 1.55, 0, 'banyan'], [-42, -8, 1.3, 0, 'gulmohar'], [-55, 8, 1.45, 0, 'banyan'],
    [-40, 22, 1.25, 0, 'banyan'], [-62, -35, 1.6, 0, 'banyan'], [-70, -15, 1.5, 0, 'gulmohar'],
    [-68, 10, 1.4, 0, 'banyan'], [-50, -68, 1.45, 0, 'banyan'], [-32, -74, 1.3, 0, 'gulmohar'],
    [-78, -50, 1.65, 0, 'banyan'], [-85, -25, 1.55, 0, 'banyan'], [-82, 5, 1.45, 0, 'banyan'],
    [-60, 35, 1.35, 0, 'gulmohar'],
    // Dense banyan / tropical belt right behind the compound walls
    [-23, -64, 1.65, 0, 'banyan'], [-24, -55, 1.85, 0, 'banyan'], [-23.5, -46, 1.65, 0, 'gulmohar'],
    [-24, -37, 1.85, 0, 'banyan'], [-23, -28, 1.55, 0, 'banyan'], [-24, -20, 1.35, 0, 'banyan'],
    [-16, -73, 1.65, 1.5, 'banyan'], [-9, -73, 1.55, 4, 'gulmohar'], [-2, -73.5, 1.75, 5, 'banyan'],
    [5, -73, 1.55, 5, 'banyan'], [12, -73.5, 1.75, 5, 'banyan'],
    [27.5, -60, 1.65, 5, 'banyan'], [27, -51, 1.75, 5, 'gulmohar'], [28, -42, 1.65, 5.5, 'banyan'],
    [27, -33, 1.75, 5, 'banyan'], [27.5, -24, 1.55, 4.5, 'banyan'],
    [19, -14, 1.35, 3, 'gulmohar'], [-11, -17.5, 1.15, 0, 'banyan'],
    // Approach & Babulnath Road avenue shade
    [-16, 16, 1.05, 0, 'banyan'], [15, 18, 1.1, 0, 'gulmohar'], [-19, 38, 1.2, 0, 'banyan'],
    [16, 40, 1.15, 0, 'banyan'], [-22, 58, 1.25, 0, 'gulmohar'], [22, 62, 1.2, 0, 'banyan'],
    [34, 24, 1.15, 0, 'banyan'], [42, -10, 1.25, 0, 'banyan'],
  ];

  const LOBES = [
    [0, 0.3, 0, 1],
    [1.75, -0.2, 0.5, 0.68],
    [-1.55, 0.1, 0.9, 0.72],
    [0.3, -0.1, -1.75, 0.70],
    [-0.85, 1.2, -0.5, 0.62],
    [0.95, 1.05, 0.85, 0.60],
  ];

  treeCoords.forEach(([tx, tz, sc, lift = 0, species = 'banyan'], i) => {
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
    place(new THREE.CylinderGeometry(0.28 * sc, 0.48 * sc, trunkH + 1, 6), trunkMat, 0, trunkH / 2 - 0.5, 0, 1);

    // Hanging aerial prop roots on larger banyans
    if (species === 'banyan' && sc >= 1.45) {
      for (let a = 0; a < 3; a++) {
        const ang = i * 1.1 + a * 2.1;
        const rx = Math.cos(ang) * 1.1 * sc;
        const rz = Math.sin(ang) * 1.1 * sc;
        const rh = trunkH * 0.85;
        place(new THREE.CylinderGeometry(0.055 * sc, 0.075 * sc, rh, 4), rootMat, rx, rh * 0.5, rz, 1);
      }
    }

    LOBES.forEach(([x, y, z, r], k) => {
      const mat = species === 'gulmohar' && (k === 4 || k === 5)
        ? gulmoharMat
        : canopyMats[(i + (k > 3 ? 1 : 0)) % canopyMats.length];
      place(new THREE.IcosahedronGeometry(2.1 * r, 1), mat, x * sc, (4.1 + y) * sc + lift, z * sc, sc);
    });
    treeGroup.add(tNode);
  });

  // Coastal Mumbai Coconut Palms along Malabar Hill ridge & Babulnath approach
  const palmCoords = [
    [-26, -68, 1.15], [-19, -76, 1.2], [18, -72, 1.25], [30, -56, 1.15],
    [31, -30, 1.1], [-30, -14, 1.15], [-26, 26, 1.05], [24, 34, 1.1],
    [-28, 52, 1.05], [28, 55, 1.15], [-44, -28, 1.25], [38, 6, 1.15],
  ];

  palmCoords.forEach(([px, pz, sc], i) => {
    const pNode = new THREE.Group();
    pNode.position.set(px, getTerrainHeight(px, pz), pz);
    const leanX = Math.sin(i * 2.3) * 0.7 * sc;
    const leanZ = Math.cos(i * 1.7) * 0.7 * sc;
    const totalH = 9.5 * sc;
    const segs = 3;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry((0.18 - t1 * 0.05) * sc, (0.24 - t0 * 0.05) * sc, totalH / segs + 0.2, 6),
        palmTrunkMat
      );
      seg.position.set(leanX * tm * tm, totalH * tm, leanZ * tm * tm);
      seg.rotation.z = -leanX * 0.08 * (s + 1);
      seg.rotation.x = leanZ * 0.08 * (s + 1);
      seg.castShadow = true;
      pNode.add(seg);
    }

    // Arching crown of 7 palm fronds
    const crownX = leanX;
    const crownY = totalH;
    const crownZ = leanZ;
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2 + i * 0.5;
      const frondLen = 3.1 * sc;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55 * sc, frondLen, 4), palmFrondMat);
      frond.scale.set(1.0, 1.0, 0.16);
      frond.position.set(
        crownX + Math.cos(ang) * frondLen * 0.42,
        crownY - 0.15 * sc,
        crownZ + Math.sin(ang) * frondLen * 0.42
      );
      frond.rotation.order = 'YXZ';
      frond.rotation.y = -ang + Math.PI * 0.5;
      frond.rotation.x = 1.15;
      frond.castShadow = true;
      pNode.add(frond);
    }
    treeGroup.add(pNode);
  });

  bakeStatic(treeGroup); // whole canopy in minimal draw calls
  group.add(treeGroup);

  return group;
}

import * as THREE from 'three';

export const BASE_ELEV_M = 12.0;

/**
 * Computes distance from point (px, pz) to line segment (ax, az)-(bx, bz).
 */
function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const dx = px - (ax + t * vx);
  const dz = pz - (az + t * vz);
  return Math.hypot(dx, dz);
}

/**
 * Builds the Malabar Hill / Babulnath hillock terrain from Open-Meteo DEM data
 * with smooth bicubic-like interpolation, road corridor tinting, and contour shading.
 */
export function createTerrain(elevData, osmData) {
  const N = elevData.metadata.gridSize;
  const HALF = elevData.metadata.halfExtentMeters;
  const vals = elevData.elevations;

  // Smooth the coarse DEM slightly with a 3x3 Gaussian pass so slopes are natural and walk-friendly
  const smooth = new Float32Array(N * N);
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      let sum = 0;
      let wSum = 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const sx = Math.max(0, Math.min(N - 1, ix + dx));
          const sz = Math.max(0, Math.min(N - 1, iz + dz));
          const w = (dx === 0 && dz === 0) ? 4 : (dx === 0 || dz === 0) ? 2 : 1;
          sum += vals[sz * N + sx] * w;
          wSum += w;
        }
      }
      smooth[iz * N + ix] = sum / wSum;
    }
  }

  function rawSample(x, z) {
    const gx = ((x + HALF) / (HALF * 2)) * (N - 1);
    const gz = ((z + HALF) / (HALF * 2)) * (N - 1);
    const ix = Math.max(0, Math.min(N - 2, Math.floor(gx)));
    const iz = Math.max(0, Math.min(N - 2, Math.floor(gz)));
    const fx = Math.max(0, Math.min(1, gx - ix));
    const fz = Math.max(0, Math.min(1, gz - iz));
    // Smoothstep blend for organic hillock contours
    const sx = fx * fx * (3 - 2 * fx);
    const sz = fz * fz * (3 - 2 * fz);
    const e00 = smooth[iz * N + ix];
    const e10 = smooth[iz * N + ix + 1];
    const e01 = smooth[(iz + 1) * N + ix];
    const e11 = smooth[(iz + 1) * N + ix + 1];
    return (e00 * (1 - sx) + e10 * sx) * (1 - sz) + (e01 * (1 - sx) + e11 * sx) * sz;
  }

  // Subtle local sculptural shaping: carve Babulnath Marg approach down slightly and accentuate
  // the real temple hillock spur so the 108-step climb reads vividly in first-person
  function getTerrainHeight(x, z) {
    let h = rawSample(x, z) - BASE_ELEV_M;

    // Gentle temple hillock spur prominence around (2, -44)
    const dTemple = Math.hypot((x - 2) / 36, (z + 44) / 36);
    if (dTemple < 1.0) {
      const k = Math.cos(dTemple * Math.PI * 0.5);
      h += 3.2 * k * k;
    }

    // Gentle road approach depression around Babulnath Road stair entrance (x=-4..18, z=48..95)
    const dRoad = Math.hypot((x - 4) / 38, (z - 68) / 34);
    if (dRoad < 1.0) {
      const k = Math.cos(dRoad * Math.PI * 0.5);
      h -= 2.4 * k * k;
    }

    return Math.max(0, h);
  }

  // Collect road segments for subtle vertex coloring on terrain
  const roadSegs = [];
  for (const r of osmData.roads) {
    const halfW = r.highway === 'primary' ? 6.0 : r.highway === 'residential' ? 3.8 : 2.6;
    for (let i = 0; i < r.points.length - 1; i++) {
      roadSegs.push({
        ax: r.points[i].x,
        az: r.points[i].z,
        bx: r.points[i + 1].x,
        bz: r.points[i + 1].z,
        halfW,
      });
    }
  }

  // Build high-res terrain geometry
  const SEG = 140;
  const SIZE = HALF * 2;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cLow = new THREE.Color('#8e8575');       // lower coastal urban earth
  const cMid = new THREE.Color('#6f8558');       // Malabar Hill lower foliage
  const cHigh = new THREE.Color('#4a6943');      // lush upper Malabar Hill canopy slope
  const cTemple = new THREE.Color('#5f7348');    // planted hillock spur around the compound walls
  const cRoad = new THREE.Color('#4c4d52');      // Mumbai asphalt corridor
  const cContour = new THREE.Color('#d6c6a8');   // subtle elevation contour line
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    // Base elevation tint
    const tElev = Math.max(0, Math.min(1, y / 46));
    if (tElev < 0.35) {
      tmp.copy(cLow).lerp(cMid, tElev / 0.35);
    } else {
      tmp.copy(cMid).lerp(cHigh, (tElev - 0.35) / 0.65);
    }

    // Warm temple hillock spur blend
    const dTemple = Math.hypot((x - 2) / 34, (z + 44) / 34);
    if (dTemple < 1.0) {
      tmp.lerp(cTemple, (1 - dTemple) * 0.65);
    }

    // Trodden stone/earth verge along the approach corridor (paved overlays sit on top)
    const verge = Math.max(Math.abs(x - 4) - 11, z - 84, -22 - z);
    if (verge < 4) tmp.lerp(cRoad, 0.75 * Math.min(1, 1 - verge / 4));

    // Subtle elevation contour lines every 4 meters
    const contourDist = Math.abs(((y % 4) + 4) % 4 - 2);
    if (contourDist > 1.86) {
      tmp.lerp(cContour, 0.14);
    }

    // Road corridor coloring
    let minRoad = 999;
    let matchedW = 4;
    for (let s = 0; s < roadSegs.length; s++) {
      const seg = roadSegs[s];
      // Quick bounding box rejection
      if (x < Math.min(seg.ax, seg.bx) - 8 || x > Math.max(seg.ax, seg.bx) + 8) continue;
      if (z < Math.min(seg.az, seg.bz) - 8 || z > Math.max(seg.az, seg.bz) + 8) continue;
      const d = distToSegment(x, z, seg.ax, seg.az, seg.bx, seg.bz);
      if (d < minRoad) {
        minRoad = d;
        matchedW = seg.halfW;
      }
    }
    if (minRoad < matchedW) {
      const blend = 1 - Math.max(0, (minRoad - matchedW * 0.55) / (matchedW * 0.45));
      tmp.lerp(cRoad, blend * 0.82);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'HillockTerrain';

  /**
   * Paved overlay for the lattice cells whose centre satisfies inside(x, z). Shares the terrain's own
   * vertices and triangulation, so a small constant lift is enough to avoid any z-fighting.
   */
  function buildPaving(inside, material, lift = 0.05) {
    const cell = SIZE / SEG;
    const position = [];
    const uv = [];
    const vert = (ix, iz) => {
      const x = -HALF + ix * cell;
      const z = -HALF + iz * cell;
      position.push(x, getTerrainHeight(x, z) + lift, z);
      uv.push(x, -z);
    };
    for (let iz = 0; iz < SEG; iz++) {
      for (let ix = 0; ix < SEG; ix++) {
        if (!inside(-HALF + (ix + 0.5) * cell, -HALF + (iz + 0.5) * cell)) continue;
        vert(ix, iz); vert(ix, iz + 1); vert(ix + 1, iz);
        vert(ix, iz + 1); vert(ix + 1, iz + 1); vert(ix + 1, iz);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    return m;
  }

  // Walkable surface registry (populated by temple courtyard + grand staircase)
  const walkableSurfaces = [];

  function registerWalkableSurface(fn) {
    walkableSurfaces.push(fn);
  }

  /** `eyeY` (optional) lets overhead surfaces such as the lift gallery ignore walkers passing below. */
  function getWalkableHeight(x, z, eyeY) {
    let h = getTerrainHeight(x, z);
    for (let i = 0; i < walkableSurfaces.length; i++) {
      const sH = walkableSurfaces[i](x, z, eyeY);
      if (sH !== null && sH > h) {
        h = sH;
      }
    }
    return h;
  }

  return {
    mesh,
    getTerrainHeight,
    getWalkableHeight,
    registerWalkableSurface,
    buildPaving,
    halfExtent: HALF,
  };
}

import * as THREE from 'three';

/**
 * Hero architectural blockout of Shree Babulnath Mandir perched on the Malabar Hill spur:
 * - Babulnath Road Entrance Torana Arch
 * - Multi-flight Grand Approach Staircase (aligned to OSM Way #39839304, 108 steps)
 * - Elevated Stone Plinth & White-Marble Courtyard (Pradakshina Path)
 * - Open Nandi Pavilion (Mandapa)
 * - Pillared Sabhamandap (Assembly Hall)
 * - Garbhagriha Sanctum (with Shiva Lingam glow) & Tiered Nagara Shikhara Spire + Dhvaja Flag
 * - Flanking Subsidiary Shrines & Evening Aarti Diya Lighting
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

  // Compute courtyard deck elevation perched prominently above the hillock
  const hillBaseY = getTerrainHeight(CX, CZ);
  const COURT_Y = hillBaseY + 4.0;

  // Staircase spans from Babulnath Road entrance (x=-2.5, z=48) up to South Gate (x=2.0, z=-21)
  const STAIR_START = { x: 2.0, z: 48.0 };
  const STAIR_END = { x: CX, z: COURT_SOUTH_Z };
  const STAIR_BASE_Y = getTerrainHeight(STAIR_START.x, STAIR_START.z) + 0.15;
  const STAIR_TOP_Y = COURT_Y;
  const STAIR_WIDTH = 5.6;

  // Materials — South Mumbai carved sandstone, white marble courtyard, warm brass, saffron
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x6b645c, roughness: 0.92 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xe6d4b8, roughness: 0.78 });
  const creamStoneMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.68 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.45, metalness: 0.05 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc96f3b, roughness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b840, roughness: 0.32, metalness: 0.78 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x353230, roughness: 0.5, metalness: 0.15 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xff6e1a, roughness: 0.7, side: THREE.DoubleSide });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.85, side: THREE.DoubleSide });

  const diyaEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xff8c1a,
    emissiveIntensity: 0.3,
    roughness: 0.35,
  });
  lighting.registerAartiEmissive(diyaEmissiveMat, 2.8, 0.25);

  // =========================================================================
  // 1. ELEVATED PLINTH & COURTYARD (PRADAKSHINA PATH)
  // =========================================================================
  const plinthHeight = 14.0;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_W + 2.4, plinthHeight, COURT_D + 2.4),
    basaltMat
  );
  plinth.position.set(CX, COURT_Y - plinthHeight * 0.5 - 0.15, CZ);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Upper sandstone cornice band around plinth
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_W + 3.0, 0.9, COURT_D + 3.0),
    sandstoneMat
  );
  cornice.position.set(CX, COURT_Y - 0.55, CZ);
  cornice.receiveShadow = true;
  group.add(cornice);

  // White-marble courtyard floor
  const courtFloor = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_W, 0.3, COURT_D),
    marbleMat
  );
  courtFloor.position.set(CX, COURT_Y - 0.15, CZ);
  courtFloor.receiveShadow = true;
  group.add(courtFloor);

  // Perimeter courtyard parapet walls (with south gate opening)
  const wallH = 1.25;
  const wallT = 0.65;
  // North wall
  const nWall = new THREE.Mesh(new THREE.BoxGeometry(COURT_W, wallH, wallT), creamStoneMat);
  nWall.position.set(CX, COURT_Y + wallH * 0.5, COURT_NORTH_Z + wallT * 0.5);
  nWall.castShadow = true;
  group.add(nWall);
  // West & East walls
  for (const side of [-1, 1]) {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, COURT_D), creamStoneMat);
    sWall.position.set(CX + side * (COURT_W * 0.5 - wallT * 0.5), COURT_Y + wallH * 0.5, CZ);
    sWall.castShadow = true;
    group.add(sWall);
  }
  // South parapet flanking the grand stair entrance
  const southSegW = (COURT_W - (STAIR_WIDTH + 1.6)) * 0.5;
  for (const side of [-1, 1]) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(southSegW, wallH, wallT), creamStoneMat);
    seg.position.set(
      CX + side * (STAIR_WIDTH * 0.5 + 0.8 + southSegW * 0.5),
      COURT_Y + wallH * 0.5,
      COURT_SOUTH_Z - wallT * 0.5
    );
    seg.castShadow = true;
    group.add(seg);
  }

  // Upper South Courtyard Gateway Arch (with hanging brass bell)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(CX, COURT_Y, COURT_SOUTH_Z);
  for (const sx of [-STAIR_WIDTH * 0.5 - 0.4, STAIR_WIDTH * 0.5 + 0.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 1.1), sandstoneMat);
    pillar.position.set(sx, 3.1, 0);
    pillar.castShadow = true;
    gateGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 4), terracottaMat);
    cap.position.set(sx, 6.8, 0);
    cap.rotation.y = Math.PI * 0.25;
    gateGroup.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(STAIR_WIDTH + 2.6, 1.1, 1.3), sandstoneMat);
  lintel.position.set(0, 5.9, 0);
  lintel.castShadow = true;
  gateGroup.add(lintel);

  const gateBell = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 10), goldMat);
  gateBell.position.set(0, 5.05, 0);
  gateGroup.add(gateBell);
  group.add(gateGroup);

  // =========================================================================
  // 2. GRAND APPROACH STAIRCASE (4 FLIGHTS + LANDINGS + ROAD TORANA ARCH)
  // =========================================================================
  const dxS = STAIR_END.x - STAIR_START.x;
  const dzS = STAIR_END.z - STAIR_START.z;
  const stairLen = Math.hypot(dxS, dzS);
  const stairYaw = Math.atan2(dxS, dzS); // points from start toward end

  const stairGroup = new THREE.Group();
  stairGroup.position.set(STAIR_START.x, 0, STAIR_START.z);
  stairGroup.rotation.y = stairYaw;

  const NUM_STEPS = 72; // clean visual step risers representing the 108-step climb
  const stepRun = stairLen / NUM_STEPS;
  const totalRise = STAIR_TOP_Y - STAIR_BASE_Y;

  for (let i = 0; i < NUM_STEPS; i++) {
    const t0 = i / NUM_STEPS;
    const t1 = (i + 1) / NUM_STEPS;
    const zMid = ((t0 + t1) * 0.5) * stairLen;
    // Slight terrace landing pauses at 25%, 50%, 75%
    const yStep = STAIR_BASE_Y + t1 * totalRise;
    const isLanding = i === 18 || i === 36 || i === 54;

    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(STAIR_WIDTH, 3.6, stepRun + (isLanding ? 0.9 : 0.12)),
      i % 2 === 0 ? sandstoneMat : creamStoneMat
    );
    stepMesh.position.set(0, yStep - 1.8, zMid);
    stepMesh.receiveShadow = true;
    stepMesh.castShadow = i % 4 === 0;
    stairGroup.add(stepMesh);
  }

  // Stepped side balustrades & warm brass pillar lamps along the grand staircase
  const segCount = 8;
  for (let s = 0; s < segCount; s++) {
    const tA = s / segCount;
    const tB = (s + 1) / segCount;
    const zMid = ((tA + tB) * 0.5) * stairLen;
    const yMid = STAIR_BASE_Y + ((tA + tB) * 0.5) * totalRise;
    const segLen = stairLen / segCount;
    const slopeAngle = Math.atan2(totalRise, stairLen);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, segLen + 0.2), creamStoneMat);
      rail.position.set(side * (STAIR_WIDTH * 0.5 + 0.25), yMid + 0.55, zMid);
      rail.rotation.x = -slopeAngle;
      rail.castShadow = true;
      stairGroup.add(rail);

      // Lamp post at segment start
      const lampPost = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), sandstoneMat);
      lampPost.position.set(side * (STAIR_WIDTH * 0.5 + 0.25), STAIR_BASE_Y + tA * totalRise + 0.95, tA * stairLen);
      stairGroup.add(lampPost);

      const lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), diyaEmissiveMat);
      lampGlobe.position.set(side * (STAIR_WIDTH * 0.5 + 0.25), STAIR_BASE_Y + tA * totalRise + 2.15, tA * stairLen);
      stairGroup.add(lampGlobe);
    }

    // Pilgrim shade canopy arches on middle flights (s = 2..5)
    if (s >= 2 && s <= 5) {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(STAIR_WIDTH + 0.4, 0.12, segLen * 0.42), canopyMat);
      canopy.position.set(0, yMid + 3.65, zMid);
      canopy.rotation.x = -slopeAngle;
      canopy.castShadow = true;
      stairGroup.add(canopy);
    }
  }

  // Ornate Babulnath Road Entrance Torana Arch at stair base (z=0 in stairGroup)
  const torana = new THREE.Group();
  torana.position.set(0, STAIR_BASE_Y, 0.4);
  for (const sx of [-STAIR_WIDTH * 0.5 - 0.6, STAIR_WIDTH * 0.5 + 0.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.8, 1.3), sandstoneMat);
    col.position.set(sx, 3.4, 0);
    col.castShadow = true;
    torana.add(col);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 4), goldMat);
    finial.position.set(sx, 7.55, 0);
    finial.rotation.y = Math.PI * 0.25;
    torana.add(finial);
  }
  const toranaBeam = new THREE.Mesh(new THREE.BoxGeometry(STAIR_WIDTH + 3.0, 1.5, 1.4), terracottaMat);
  toranaBeam.position.set(0, 6.3, 0);
  toranaBeam.castShadow = true;
  torana.add(toranaBeam);

  const toranaCrown = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.2), creamStoneMat);
  toranaCrown.position.set(0, 7.55, 0);
  torana.add(toranaCrown);

  const toranaKalash = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), goldMat);
  toranaKalash.position.set(0, 8.45, 0);
  torana.add(toranaKalash);
  stairGroup.add(torana);

  group.add(stairGroup);

  // =========================================================================
  // 3. NANDI PAVILION (OPEN 4-PILLAR MANDAPA FACING SANCTUM)
  // =========================================================================
  const nandiZ = CZ + 13.5; // -30.5
  const nandiGroup = new THREE.Group();
  nandiGroup.position.set(CX, COURT_Y, nandiZ);

  const nandiBase = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.75, 6.2), sandstoneMat);
  nandiBase.position.y = 0.375;
  nandiBase.receiveShadow = true;
  nandiGroup.add(nandiBase);

  for (const px of [-2.4, 2.4]) {
    for (const pz of [-2.4, 2.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 3.8, 8), creamStoneMat);
      p.position.set(px, 2.65, pz);
      p.castShadow = true;
      nandiGroup.add(p);
    }
  }
  // Stepped chhatri roof over Nandi
  const nRoof1 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.45, 6.6), sandstoneMat);
  nRoof1.position.y = 4.7;
  nRoof1.castShadow = true;
  nandiGroup.add(nRoof1);

  const nRoof2 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), creamStoneMat);
  nRoof2.position.y = 6.1;
  nRoof2.rotation.y = Math.PI * 0.25;
  nRoof2.castShadow = true;
  nandiGroup.add(nRoof2);

  const nKalash = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goldMat);
  nKalash.position.y = 7.5;
  nandiGroup.add(nKalash);

  // Stylized Nandi Bull blockout facing north (-Z) toward Shiva Lingam
  const nandiPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 2.5), marbleMat);
  nandiPedestal.position.y = 1.07;
  nandiGroup.add(nandiPedestal);

  const nandiBody = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 1.85), darkStoneMat);
  nandiBody.position.set(0, 1.85, 0.1);
  nandiBody.castShadow = true;
  nandiGroup.add(nandiBody);

  const nandiHump = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), darkStoneMat);
  nandiHump.position.set(0, 2.35, -0.25);
  nandiGroup.add(nandiHump);

  const nandiHead = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.78), darkStoneMat);
  nandiHead.position.set(0, 2.25, -0.95);
  nandiGroup.add(nandiHead);

  group.add(nandiGroup);

  // =========================================================================
  // 4. PILLARED SABHAMANDAP (ASSEMBLY HALL)
  // =========================================================================
  const sabhaZ = CZ + 2.5; // -41.5
  const sabhaGroup = new THREE.Group();
  sabhaGroup.position.set(CX, COURT_Y, sabhaZ);

  const sabhaPlinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.0, 13.6), sandstoneMat);
  sabhaPlinth.position.y = 0.5;
  sabhaPlinth.receiveShadow = true;
  sabhaGroup.add(sabhaPlinth);

  // 16 carved pillars in open colonnade (perimeter + inner bay)
  const colPositions = [-6.6, -2.4, 2.4, 6.6];
  const rowPositions = [-5.6, -1.9, 1.9, 5.6];
  for (const px of colPositions) {
    for (const pz of rowPositions) {
      // Leave central aisle open for darshan sightline
      if (Math.abs(px) < 3 && Math.abs(pz) < 3) continue;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 5.6, 10), creamStoneMat);
      col.position.set(px, 3.8, pz);
      col.castShadow = true;
      sabhaGroup.add(col);

      const capital = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 1.0), sandstoneMat);
      capital.position.set(px, 6.7, pz);
      sabhaGroup.add(capital);
    }
  }

  // Stepped pyramidal Phamsana roof over Sabhamandap
  const roofTiers = [
    { w: 16.4, d: 14.4, h: 0.75, y: 7.25 },
    { w: 14.0, d: 12.2, h: 0.9, y: 8.1 },
    { w: 11.4, d: 9.8, h: 0.9, y: 9.0 },
    { w: 8.6, d: 7.4, h: 0.9, y: 9.9 },
    { w: 5.6, d: 4.8, h: 0.85, y: 10.75 },
  ];
  for (let i = 0; i < roofTiers.length; i++) {
    const t = roofTiers[i];
    const tier = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), i % 2 === 0 ? sandstoneMat : creamStoneMat);
    tier.position.y = t.y;
    tier.castShadow = true;
    tier.receiveShadow = true;
    sabhaGroup.add(tier);
  }
  const sabhaKalash = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 8), goldMat);
  sabhaKalash.position.y = 12.0;
  sabhaGroup.add(sabhaKalash);

  group.add(sabhaGroup);

  // =========================================================================
  // 5. GARBHAGRIHA SANCTUM & TOWERING NAGARA SHIKHARA SPIRE
  // =========================================================================
  const sanctumZ = CZ - 10.5; // -54.5
  const sanctumGroup = new THREE.Group();
  sanctumGroup.position.set(CX, COURT_Y, sanctumZ);

  // Sanctum raised stone adhishthana base
  const sanctumBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.5, 12.2), sandstoneMat);
  sanctumBase.position.y = 0.75;
  sanctumBase.castShadow = true;
  sanctumBase.receiveShadow = true;
  sanctumGroup.add(sanctumBase);

  // Sanctum walls (3 solid carved stone walls + south entrance archway facing Sabhamandap)
  const sWallH = 6.8;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, sWallH, 1.1), creamStoneMat);
  backWall.position.set(0, 1.5 + sWallH * 0.5, -5.0);
  backWall.castShadow = true;
  sanctumGroup.add(backWall);

  for (const side of [-1, 1]) {
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.1, sWallH, 10.8), creamStoneMat);
    sideW.position.set(side * 5.0, 1.5 + sWallH * 0.5, 0);
    sideW.castShadow = true;
    sanctumGroup.add(sideW);

    const frontFlank = new THREE.Mesh(new THREE.BoxGeometry(3.4, sWallH, 1.1), creamStoneMat);
    frontFlank.position.set(side * 3.6, 1.5 + sWallH * 0.5, 5.0);
    frontFlank.castShadow = true;
    sanctumGroup.add(frontFlank);
  }
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 1.2), sandstoneMat);
  frontTop.position.set(0, 7.2, 5.0);
  sanctumGroup.add(frontTop);

  // Inner Shiva Lingam + Brass Trishul Silhouette
  const yoniBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.75, 16), darkStoneMat);
  yoniBase.position.set(0, 1.88, -0.4);
  sanctumGroup.add(yoniBase);

  const lingam = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.05, 8, 16), darkStoneMat);
  lingam.position.set(0, 2.95, -0.4);
  sanctumGroup.add(lingam);

  // Curvilinear Tiered Nagara Shikhara Spire (rising ~23m above courtyard!)
  const shikharaTiers = 9;
  let curY = 8.3;
  for (let i = 0; i < shikharaTiers; i++) {
    const t = i / (shikharaTiers - 1);
    const w = 10.4 * Math.pow(1 - t * 0.68, 0.85);
    const h = 1.45 - t * 0.25;
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      i % 2 === 0 ? creamStoneMat : sandstoneMat
    );
    tier.position.y = curY + h * 0.5;
    tier.castShadow = true;
    tier.receiveShadow = true;
    sanctumGroup.add(tier);

    // Corner Urushringa miniature turrets on lower 5 tiers
    if (i < 5) {
      const off = w * 0.5;
      for (const cx of [-1, 1]) {
        for (const cz of [-1, 1]) {
          const turret = new THREE.Mesh(new THREE.ConeGeometry(0.75 - i * 0.08, 1.6, 4), sandstoneMat);
          turret.position.set(cx * off, curY + h * 0.65, cz * off);
          turret.rotation.y = Math.PI * 0.25;
          sanctumGroup.add(turret);
        }
      }
    }
    curY += h;
  }

  // Fluted Amalaka Crown Stone & Golden Kalash Finial
  const amalaka = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 1.15, 16), sandstoneMat);
  amalaka.position.y = curY + 0.6;
  amalaka.castShadow = true;
  sanctumGroup.add(amalaka);

  const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 12), goldMat);
  kalash.position.y = curY + 2.35;
  sanctumGroup.add(kalash);

  // Saffron Temple Dhvaja (Flag) atop the Shikhara
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6), goldMat);
  flagPole.position.set(0.15, curY + 4.4, 0);
  sanctumGroup.add(flagPole);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(2.8, 0.55);
  flagShape.lineTo(0, 1.15);
  flagShape.closePath();
  const dhvajaFlag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), saffronMat);
  dhvajaFlag.position.set(0.18, curY + 5.25, 0);
  sanctumGroup.add(dhvajaFlag);

  group.add(sanctumGroup);

  // =========================================================================
  // 6. FLANKING SUBSIDIARY SHRINES (GANESH & PARVATI/HANUMAN)
  // =========================================================================
  for (const side of [-1, 1]) {
    const sub = new THREE.Group();
    sub.position.set(CX + side * 13.5, COURT_Y, CZ - 11.0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 5.2), creamStoneMat);
    body.position.y = 2.1;
    body.castShadow = true;
    sub.add(body);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.2, 4), sandstoneMat);
    spire.position.y = 6.8;
    spire.rotation.y = Math.PI * 0.25;
    spire.castShadow = true;
    sub.add(spire);

    const subKalash = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), goldMat);
    subKalash.position.y = 9.55;
    sub.add(subKalash);

    group.add(sub);
  }

  // =========================================================================
  // 7. EVENING AARTI WARM TEMPLE LIGHTING (SANCTUM, COURTYARD, SHIKHARA)
  // =========================================================================
  const sanctumLight = new THREE.PointLight(0xff9a33, 0, 26, 1.6);
  sanctumLight.position.set(CX, COURT_Y + 4.2, sanctumZ + 1.0);
  group.add(sanctumLight);
  lighting.registerAartiLight(sanctumLight, 38);

  const sabhaLight = new THREE.PointLight(0xffb454, 0, 32, 1.5);
  sabhaLight.position.set(CX, COURT_Y + 5.2, sabhaZ);
  group.add(sabhaLight);
  lighting.registerAartiLight(sabhaLight, 45);

  const nandiLight = new THREE.PointLight(0xffa940, 0, 28, 1.6);
  nandiLight.position.set(CX, COURT_Y + 4.0, nandiZ);
  group.add(nandiLight);
  lighting.registerAartiLight(nandiLight, 32);

  const shikharaGlow = new THREE.PointLight(0xffa84c, 0, 48, 1.4);
  shikharaGlow.position.set(CX, COURT_Y + 18.0, sanctumZ + 7.5);
  group.add(shikharaGlow);
  lighting.registerAartiLight(shikharaGlow, 65);

  const entranceLight = new THREE.PointLight(0xff9e3d, 0, 28, 1.5);
  entranceLight.position.set(STAIR_START.x, STAIR_BASE_Y + 5.0, STAIR_START.z + 2.0);
  group.add(entranceLight);
  lighting.registerAartiLight(entranceLight, 36);

  // Courtyard brass diya pillars
  const diyaSpots = [
    [CX - 11, COURT_SOUTH_Z - 4],
    [CX + 11, COURT_SOUTH_Z - 4],
    [CX - 13, CZ + 3],
    [CX + 13, CZ + 3],
  ];
  for (const [dx, dz] of diyaSpots) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.6, 8), goldMat);
    stand.position.set(dx, COURT_Y + 0.8, dz);
    group.add(stand);

    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), diyaEmissiveMat);
    flame.position.set(dx, COURT_Y + 1.75, dz);
    group.add(flame);
  }

  // =========================================================================
  // 8. REGISTER WALKABLE SURFACES (COURTYARD DECK + GRAND STAIRCASE RAMP)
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

  function update(elapsed) {
    // Gentle Mumbai sea-breeze sway on the saffron dhvaja flag
    dhvajaFlag.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
  }

  return {
    group,
    update,
    landmarks: {
      courtyardCenter: new THREE.Vector3(CX, COURT_Y, CZ + 8),
      courtyardY: COURT_Y,
      stairStart: new THREE.Vector3(STAIR_START.x, STAIR_BASE_Y, STAIR_START.z),
      stairEnd: new THREE.Vector3(STAIR_END.x, STAIR_TOP_Y, STAIR_END.z),
      sanctumPos: new THREE.Vector3(CX, COURT_Y + 6, sanctumZ),
    },
  };
}

import { DIM } from '../constants.js';
import { createRicohClockTexture } from '../core/materials.js';

export function buildMainBuilding(materials) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  root.name = 'SanAiDreamCenterBuilding';

  const floorCeilings = []; // 9 luminous ceiling materials (1F..9F)
  const interiorLights = [];

  // 1. Center structural core shaft (r = 2.2 m, B1 to Roof)
  const coreGeo = new THREE.CylinderGeometry(
    DIM.CORE_RADIUS,
    DIM.CORE_RADIUS,
    DIM.BUILDING_HEIGHT,
    32
  );
  const coreMesh = new THREE.Mesh(coreGeo, materials.coreWall);
  coreMesh.position.y = DIM.BUILDING_HEIGHT / 2;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  root.add(coreMesh);

  // Subtle dark elevator/service door bays on core at each floor
  const doorGeo = new THREE.BoxGeometry(1.1, 2.2, 0.12);
  for (let f = 0; f < 9; f++) {
    const fy = DIM.FLOOR_Y[f];
    for (let k = 0; k < 2; k++) {
      const a = Math.PI * 0.85 + k * Math.PI * 0.3;
      const door = new THREE.Mesh(doorGeo, materials.darkMetal);
      door.position.set(
        Math.sin(a) * (DIM.CORE_RADIUS + 0.02),
        fy + 1.15,
        Math.cos(a) * (DIM.CORE_RADIUS + 0.02)
      );
      door.rotation.y = a;
      root.add(door);
    }
  }

  // 2. Floor slabs (1F..9F + Roof), 2,000-lux Luminous Ceilings, and Interior Silhouettes
  const slabRingShape = new THREE.Shape();
  slabRingShape.absarc(0, 0, DIM.CYL_INNER_RADIUS, 0, Math.PI * 2, false);
  const coreHole = new THREE.Path();
  coreHole.absarc(0, 0, DIM.CORE_RADIUS - 0.05, 0, Math.PI * 2, true);
  slabRingShape.holes.push(coreHole);

  const slabGeo = new THREE.ExtrudeGeometry(slabRingShape, {
    depth: DIM.SLAB_THICKNESS,
    bevelEnabled: false,
    curveSegments: 48,
  });
  slabGeo.rotateX(Math.PI / 2);

  // Donut luminous ceiling geometry (2000-lux iconic feature)
  const ceilGeo = new THREE.RingGeometry(DIM.CORE_RADIUS + 0.25, DIM.CYL_INNER_RADIUS - 0.22, 48);
  ceilGeo.rotateX(Math.PI / 2); // Facing downward, double-sided for exterior glow visibility

  // Reusable silhouette geometries
  const pedestalGeo = new THREE.CylinderGeometry(0.55, 0.62, 0.92, 16);
  const partitionGeo = new THREE.BoxGeometry(1.75, 1.85, 0.14);
  const tableTopGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12);
  const tableLegGeo = new THREE.CylinderGeometry(0.06, 0.18, 0.72, 8);
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0xd8d3c8,
    roughness: 0.65,
    metalness: 0.12,
  });
  const partitionMat = new THREE.MeshStandardMaterial({
    color: 0x5c5b58,
    roughness: 0.75,
    metalness: 0.15,
  });

  for (let f = 0; f < 9; f++) {
    const yBot = DIM.FLOOR_Y[f];
    const yTop = DIM.FLOOR_Y[f + 1];

    // Floor slab
    const slab = new THREE.Mesh(slabGeo, materials.concreteFloor);
    slab.position.y = yBot + DIM.SLAB_THICKNESS;
    slab.receiveShadow = true;
    root.add(slab);

    // Exterior horizontal spandrel ring at each floor slab edge
    const spandrelGeo = new THREE.CylinderGeometry(
      DIM.CYL_RADIUS + 0.02,
      DIM.CYL_RADIUS + 0.02,
      DIM.SPANDREL_HEIGHT,
      48,
      1,
      true
    );
    const spandrel = new THREE.Mesh(spandrelGeo, materials.spandrelMat);
    spandrel.position.y = yBot + DIM.SPANDREL_HEIGHT * 0.5;
    root.add(spandrel);

    // Luminous Ceiling (光天井) — warm 1963 fluorescent white-amber glow
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0xfff6e0,
      emissive: new THREE.Color(0xffe1a8),
      emissiveIntensity: 1.65,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    floorCeilings.push(ceilMat);

    const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
    ceilMesh.position.y = yTop - 0.22;
    root.add(ceilMesh);

    // Subtle glowing ceiling edge fascia ring (visible from low street angles)
    const rimCeilGeo = new THREE.CylinderGeometry(
      DIM.CYL_INNER_RADIUS - 0.15,
      DIM.CYL_INNER_RADIUS - 0.15,
      0.24,
      48,
      1,
      true
    );
    const rimCeil = new THREE.Mesh(rimCeilGeo, ceilMat);
    rimCeil.position.y = yTop - 0.34;
    root.add(rimCeil);

    // Interior silhouettes: display stands, partitions, and 8F Sky Ring tearoom tables
    const floorGroup = new THREE.Group();
    floorGroup.position.y = yBot + DIM.SLAB_THICKNESS;

    if (f === 0) {
      // 1F: Circular cosmetics/showcase counter ring
      const counterGeo = new THREE.TorusGeometry(4.35, 0.38, 10, 32);
      counterGeo.rotateX(Math.PI / 2);
      const counter = new THREE.Mesh(counterGeo, fixtureMat);
      counter.position.y = 0.45;
      floorGroup.add(counter);
    } else if (f === 1 || f === 2) {
      // 2F-3F: San-ai fashion & Nissan showcase pedestals
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const p = new THREE.Mesh(pedestalGeo, fixtureMat);
        p.position.set(Math.sin(a) * 4.5, 0.46, Math.cos(a) * 4.5);
        floorGroup.add(p);
      }
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.8;
        const part = new THREE.Mesh(partitionGeo, partitionMat);
        part.position.set(Math.sin(a) * 3.6, 0.92, Math.cos(a) * 3.6);
        part.rotation.y = a;
        floorGroup.add(part);
      }
    } else if (f >= 3 && f <= 6) {
      // 4F-7F: Mitsubishi Electric Sky Ring exhibition stands & radial dividers
      const count = 5;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + f * 0.45;
        const part = new THREE.Mesh(partitionGeo, partitionMat);
        part.position.set(Math.sin(a) * 4.1, 0.95, Math.cos(a) * 4.1);
        part.rotation.y = a + Math.PI / 2;
        floorGroup.add(part);

        const ped = new THREE.Mesh(pedestalGeo, fixtureMat);
        ped.position.set(Math.sin(a + 0.35) * 5.2, 0.46, Math.cos(a + 0.35) * 5.2);
        floorGroup.add(ped);
      }
    } else if (f === 7) {
      // 8F: Tearoom "Sky Ring" — perimeter cafe tables
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const tx = Math.sin(a) * 5.15;
        const tz = Math.cos(a) * 5.15;
        const top = new THREE.Mesh(tableTopGeo, fixtureMat);
        top.position.set(tx, 0.74, tz);
        const leg = new THREE.Mesh(tableLegGeo, materials.darkMetal);
        leg.position.set(tx, 0.36, tz);
        floorGroup.add(top, leg);
      }
    } else if (f === 8) {
      // 9F: Observation Sky Lobby — perimeter handrail
      const railGeo = new THREE.TorusGeometry(6.15, 0.04, 8, 48);
      railGeo.rotateX(Math.PI / 2);
      const rail = new THREE.Mesh(railGeo, materials.stainless);
      rail.position.y = 1.0;
      floorGroup.add(rail);
    }

    root.add(floorGroup);
  }

  // Top roof slab at 31.0 m
  const roofSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_RADIUS + 0.05, DIM.CYL_RADIUS + 0.05, 0.45, 48),
    materials.spandrelMat
  );
  roofSlab.position.y = DIM.BUILDING_HEIGHT - 0.15;
  root.add(roofSlab);

  // 3. 24-Bay Curved Glass Curtain Wall & Stainless Steel Mullions
  const glassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    DIM.BUILDING_HEIGHT - 0.4,
    48,
    1,
    true
  );
  const glassMesh = new THREE.Mesh(glassGeo, materials.glassCurtain);
  glassMesh.position.y = DIM.BUILDING_HEIGHT / 2;
  root.add(glassMesh);

  // 24 vertical stainless mullions (15 deg pitch, matching 24-seg PC slabs)
  const mullionGeo = new THREE.BoxGeometry(0.11, DIM.BUILDING_HEIGHT, 0.18);
  for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
    const a = (i / DIM.CURTAIN_BAYS) * Math.PI * 2;
    const m = new THREE.Mesh(mullionGeo, materials.stainless);
    m.position.set(
      Math.sin(a) * DIM.CYL_RADIUS,
      DIM.BUILDING_HEIGHT / 2,
      Math.cos(a) * DIM.CYL_RADIUS
    );
    m.rotation.y = a;
    m.castShadow = true;
    root.add(m);
  }

  // Thin horizontal stainless transom rails at mid-window height on each floor
  const transomGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.01, 0.032, 6, 64);
  transomGeo.rotateX(Math.PI / 2);
  for (let f = 0; f < 9; f++) {
    const yMid = DIM.FLOOR_Y[f] + (DIM.FLOOR_Y[f + 1] - DIM.FLOOR_Y[f]) * 0.52;
    const t = new THREE.Mesh(transomGeo, materials.stainless);
    t.position.y = yMid;
    root.add(t);
  }

  // 4. 3F-4F Sky Clock (リコー時計 スカイクロック — frameless ring clock on facade sash)
  const skyClockGroup = new THREE.Group();
  const clockAngle = Math.PI * 0.25; // Facing front-right (Ginza-dori / intersection)
  skyClockGroup.position.set(
    Math.sin(clockAngle) * (DIM.CYL_RADIUS + 0.18),
    DIM.FLOOR_Y[3] + 0.15, // Between 3F and 4F
    Math.cos(clockAngle) * (DIM.CYL_RADIUS + 0.18)
  );
  skyClockGroup.rotation.y = clockAngle;

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.075, 12, 36),
    materials.stainless
  );
  skyClockGroup.add(ringMesh);

  // Subtle glowing inner ring rim
  const clockRimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1cc),
    emissiveIntensity: 1.2,
  });
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.025, 8, 36), clockRimMat);
  skyClockGroup.add(innerRim);

  // Clock hands (hour + minute)
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.04), materials.darkMetal);
  hourHand.position.set(0, 0.22, 0.04);
  const hourPivot = new THREE.Group();
  hourPivot.add(hourHand);
  skyClockGroup.add(hourPivot);

  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.78, 0.04), materials.darkMetal);
  minHand.position.set(0, 0.34, 0.06);
  const minPivot = new THREE.Group();
  minPivot.add(minHand);
  skyClockGroup.add(minPivot);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), materials.stainless);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.05;
  skyClockGroup.add(hub);
  root.add(skyClockGroup);

  // 5. Low-rise 1F-2F flanking base walls (Masayuki Nagare relief wall & Koi-korin cat plinths)
  const flankAngles = [-Math.PI * 0.62, Math.PI * 0.62];
  for (const fa of flankAngles) {
    const flank = new THREE.Group();
    flank.position.set(Math.sin(fa) * 8.2, 0, Math.cos(fa) * 8.2);
    flank.rotation.y = fa + Math.PI / 2;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 7.6, 1.4), materials.podiumStone);
    wall.position.y = 3.8;
    wall.castShadow = true;
    wall.receiveShadow = true;
    flank.add(wall);

    // Masayuki Nagare sculptural relief ribs on lower facade
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.16), materials.stainless);
      rib.position.set(-1.6 + r * 0.8, 2.0, 0.72);
      flank.add(rib);
    }

    // Small Koi-korin (コイコリン) stone cat sculpture on plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), materials.podiumStone);
    plinth.position.set(0, 0.45, 1.15);
    const catBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      materials.concreteFloor
    );
    catBody.scale.set(0.9, 1.25, 0.95);
    catBody.position.set(0, 1.2, 1.15);
    flank.add(plinth, catBody);

    root.add(flank);
  }

  // 6. Rear Utility / Ricoh Watch Clock Wing (visible behind cylinder in 1963 photos)
  const rearWing = new THREE.Group();
  rearWing.position.set(DIM.REAR_WING_OFFSET_X, 0, DIM.REAR_WING_OFFSET_Z);

  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(DIM.REAR_WING_WIDTH, DIM.REAR_WING_HEIGHT, DIM.REAR_WING_DEPTH),
    materials.rearStone
  );
  rearBody.position.y = DIM.REAR_WING_HEIGHT / 2;
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  rearWing.add(rearBody);

  // Subtle horizontal stone bands & vertical window slits
  for (let y = 4; y < DIM.REAR_WING_HEIGHT; y += 3.3) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(DIM.REAR_WING_WIDTH + 0.1, 0.18, DIM.REAR_WING_DEPTH + 0.1),
      materials.darkMetal
    );
    band.position.y = y;
    rearWing.add(band);
  }

  // Iconic "RICOH WATCH" circular wall clock on upper front face (+Z) of rear wing
  const ricohClockTex = createRicohClockTexture();
  const ricohClockMat = new THREE.MeshStandardMaterial({
    map: ricohClockTex,
    transparent: true,
    roughness: 0.5,
    emissive: new THREE.Color(0xfff0d0),
    emissiveMap: ricohClockTex,
    emissiveIntensity: 0.35,
  });
  const ricohClockPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), ricohClockMat);
  ricohClockPlane.position.set(0.6, DIM.REAR_WING_HEIGHT - 5.2, DIM.REAR_WING_DEPTH / 2 + 0.08);
  rearWing.add(ricohClockPlane);

  root.add(rearWing);

  // Warm interior point lights to softly spill glow onto mullions & ground
  const warmLightLow = new THREE.PointLight(0xffd28c, 1.4, 24, 1.6);
  warmLightLow.position.set(0, 6.0, 5.0);
  root.add(warmLightLow);
  interiorLights.push(warmLightLow);

  const warmLightHigh = new THREE.PointLight(0xffd699, 1.1, 26, 1.6);
  warmLightHigh.position.set(0, 21.0, 5.0);
  root.add(warmLightHigh);
  interiorLights.push(warmLightHigh);

  function setFloorBrightness(floorIndex, factor) {
    const m = floorCeilings[floorIndex];
    if (!m) return;
    m.emissiveIntensity = 1.75 * factor;
  }

  function setAllFloorsBrightness(factor) {
    for (let i = 0; i < floorCeilings.length; i++) {
      floorCeilings[i].emissiveIntensity = 1.75 * factor;
    }
    interiorLights.forEach((l, idx) => {
      l.intensity = (idx === 0 ? 1.4 : 1.1) * factor;
    });
    clockRimMat.emissiveIntensity = 1.1 * factor;
    ricohClockMat.emissiveIntensity = 0.45 * factor;
  }

  function updateClock(timeSec) {
    // Gentle real-time clock motion starting near 0:05 (1963.1.13 opening moment)
    const minAngle = -(Math.PI / 6 + timeSec * 0.02);
    const hrAngle = -(0.08 + timeSec * 0.0016);
    minPivot.rotation.z = minAngle;
    hourPivot.rotation.z = hrAngle;
  }

  return {
    group: root,
    setFloorBrightness,
    setAllFloorsBrightness,
    updateClock,
  };
}

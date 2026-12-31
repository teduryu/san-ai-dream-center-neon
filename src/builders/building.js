import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createRicohClockTexture } from '../core/materials.js';

function createVintageCarSilhouette(bodyColorHex, materials) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    metalness: 0.55,
    roughness: 0.30,
  });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x202b38,
    metalness: 0.7,
    roughness: 0.15,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.54, 3.85), bodyMat);
  lower.position.y = 0.56;
  car.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.46, 1.82), cabinGlassMat);
  cabin.position.set(0, 1.02, -0.10);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 1.65), bodyMat);
  roof.position.set(0, 1.26, -0.10);
  car.add(roof);

  const bumperGeo = new THREE.BoxGeometry(1.52, 0.12, 0.12);
  const fBump = new THREE.Mesh(bumperGeo, materials.stainless);
  fBump.position.set(0, 0.38, 1.94);
  const rBump = new THREE.Mesh(bumperGeo, materials.stainless);
  rBump.position.set(0, 0.38, -1.94);
  car.add(fBump, rBump);

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wy, wz] of [
    [-0.72, 0.28, 1.18],
    [0.72, 0.28, 1.18],
    [-0.72, 0.28, -1.18],
    [0.72, 0.28, -1.18],
  ]) {
    const w = new THREE.Mesh(wheelGeo, materials.darkMetal);
    w.position.set(wx, wy, wz);
    car.add(w);
  }

  return car;
}

function createCurvedInnerStair(floorHeight, startAngle, materials) {
  const stair = new THREE.Group();
  const steps = 14;
  const rMid = 3.25;
  const sweep = 0.72;

  const treadGeo = new THREE.BoxGeometry(0.95, 0.08, 0.32);
  for (let i = 0; i < steps; i++) {
    const frac = (i + 0.5) / steps;
    const a = startAngle + frac * sweep;
    const tread = new THREE.Mesh(treadGeo, materials.concreteFloor);
    tread.position.set(Math.sin(a) * rMid, frac * floorHeight, Math.cos(a) * rMid);
    tread.rotation.y = a + Math.PI / 2;
    stair.add(tread);
  }

  const railPts = [];
  for (let i = 0; i <= 10; i++) {
    const frac = i / 10;
    const a = startAngle + frac * sweep;
    railPts.push(new THREE.Vector3(Math.sin(a) * (rMid + 0.48), frac * floorHeight + 0.92, Math.cos(a) * (rMid + 0.48)));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.032, 6, false), materials.stainless);
  stair.add(railMesh);

  return stair;
}

/**
 * Masayuki Nagare's crouching dark-granite cat sculptures ("ごろべえ" & "のんき"),
 * matched to the close-up photographs in the 60th-anniversary book (7.pdf).
 */
function createKoiKorinSculpture(materials) {
  const cat = new THREE.Group();

  // Compact crouching loaf-shaped dark-granite torso (~0.82 m long x 0.42 m tall)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), materials.graniteSculpture);
  body.scale.set(0.88, 0.80, 1.55);
  body.position.set(0, 0.20, -0.04);
  cat.add(body);

  // Broad sculpted rounded cat head facing forward (+Z)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), materials.graniteSculpture);
  head.scale.set(1.06, 0.96, 0.92);
  head.position.set(0, 0.30, 0.30);
  cat.add(head);

  // Short sturdy chiseled triangular ears
  const earGeo = new THREE.ConeGeometry(0.065, 0.13, 5);
  const earL = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earL.position.set(-0.11, 0.47, 0.30);
  earL.rotation.z = 0.24;
  const earR = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earR.position.set(0.11, 0.47, 0.30);
  earR.rotation.z = -0.24;
  cat.add(earL, earR);

  // Subtle tucked paws & rear haunch
  const pawGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const pawL = new THREE.Mesh(pawGeo, materials.graniteSculpture);
  pawL.scale.set(0.9, 0.55, 1.2);
  pawL.position.set(-0.11, 0.06, 0.38);
  const pawR = new THREE.Mesh(pawGeo, materials.graniteSculpture);
  pawR.scale.set(0.9, 0.55, 1.2);
  pawR.position.set(0.11, 0.06, 0.38);
  cat.add(pawL, pawR);

  return cat;
}

/**
 * Helper: Build the crisp triangular cantilevered canopy fin projecting from the 1F-3F wing walls
 * (clearly visible on both left & right sides in the schematic and Photo 2).
 */
function createTriangularCanopy(spanX, depthZ, thicknessY, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(spanX, 0);
  shape.lineTo(0, depthZ);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessY,
    bevelEnabled: false,
  });
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

export function buildMainBuilding(materials) {
  const root = new THREE.Group();
  root.name = 'SanAiDreamCenterBuilding';

  const floorCeilings = [];
  const interiorLights = [];

  // 1. Center structural core shaft (r = 2.2 m, B1 to Roof)
  const coreGeo = new THREE.CylinderGeometry(
    DIM.CORE_RADIUS,
    DIM.CORE_RADIUS,
    DIM.BUILDING_HEIGHT,
    36
  );
  const coreMesh = new THREE.Mesh(coreGeo, materials.coreWall);
  coreMesh.position.y = DIM.BUILDING_HEIGHT / 2;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  root.add(coreMesh);

  const doorGeo = new THREE.BoxGeometry(1.15, 2.22, 0.14);
  const coreBandGeo = new THREE.TorusGeometry(DIM.CORE_RADIUS + 0.02, 0.035, 6, 36);
  coreBandGeo.rotateX(Math.PI / 2);
  for (let f = 0; f < 9; f++) {
    const fy = DIM.FLOOR_Y[f];
    const band = new THREE.Mesh(coreBandGeo, materials.stainless);
    band.position.y = fy + 0.36;
    root.add(band);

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

  // 2. Floor slabs (1F..9F), Radial 2,000-lux Luminous Ceilings, and 1963 Floor-by-Floor Interiors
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

  const ceilGeo = new THREE.RingGeometry(DIM.CORE_RADIUS + 0.22, DIM.CYL_INNER_RADIUS - 0.18, 48, 2);
  const cPos = ceilGeo.attributes.position;
  const cUv = ceilGeo.attributes.uv;
  const maxR = DIM.CYL_INNER_RADIUS - 0.18;
  for (let i = 0; i < cPos.count; i++) {
    cUv.setXY(i, (cPos.getX(i) / (maxR * 2)) + 0.5, (cPos.getY(i) / (maxR * 2)) + 0.5);
  }
  ceilGeo.rotateX(Math.PI / 2);

  const pedestalGeo = new THREE.CylinderGeometry(0.55, 0.62, 0.92, 16);
  const partitionGeo = new THREE.BoxGeometry(1.78, 1.88, 0.14);
  const tableTopGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.08, 14);
  const tableLegGeo = new THREE.CylinderGeometry(0.055, 0.18, 0.72, 8);
  const chairGeo = new THREE.BoxGeometry(0.36, 0.48, 0.36);
  const cabinetGeo = new THREE.BoxGeometry(0.92, 1.12, 0.56);
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0xdad5ca,
    roughness: 0.62,
    metalness: 0.12,
  });
  const partitionMat = new THREE.MeshStandardMaterial({
    color: 0x565552,
    roughness: 0.74,
    metalness: 0.16,
  });
  const woodCabinetMat = new THREE.MeshStandardMaterial({
    color: 0x5e3c28,
    roughness: 0.55,
    metalness: 0.10,
  });

  const ceilRibLen = (DIM.CYL_INNER_RADIUS - 0.25) - (DIM.CORE_RADIUS + 0.25);
  const ceilRibMid = (DIM.CYL_INNER_RADIUS + DIM.CORE_RADIUS) * 0.5;
  const ceilRibGeo = new THREE.BoxGeometry(0.045, 0.12, ceilRibLen);
  const ceilRibInst = new THREE.InstancedMesh(ceilRibGeo, materials.stainless, 9 * 24);
  const dummy = new THREE.Object3D();
  let ribIdx = 0;

  for (let f = 0; f < 9; f++) {
    const yBot = DIM.FLOOR_Y[f];
    const yTop = DIM.FLOOR_Y[f + 1];
    const floorH = yTop - yBot;

    const slab = new THREE.Mesh(slabGeo, materials.concreteFloor);
    slab.position.y = yBot + DIM.SLAB_THICKNESS;
    slab.receiveShadow = true;
    root.add(slab);

    const spandrelGeo = new THREE.CylinderGeometry(
      DIM.CYL_RADIUS + 0.025,
      DIM.CYL_RADIUS + 0.025,
      DIM.SPANDREL_HEIGHT,
      48,
      1,
      true
    );
    const spandrel = new THREE.Mesh(spandrelGeo, materials.spandrelMat);
    spandrel.position.y = yBot + DIM.SPANDREL_HEIGHT * 0.5;
    root.add(spandrel);

    const flashGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.055, 0.028, 6, 64);
    flashGeo.rotateX(Math.PI / 2);
    const flashTop = new THREE.Mesh(flashGeo, materials.stainless);
    flashTop.position.y = yBot + DIM.SPANDREL_HEIGHT;
    const flashBot = new THREE.Mesh(flashGeo, materials.stainless);
    flashBot.position.y = yBot + 0.03;
    root.add(flashTop, flashBot);

    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e4,
      map: materials.luminousCeilingTex,
      emissive: new THREE.Color(0xffe0a4),
      emissiveMap: materials.luminousCeilingTex,
      emissiveIntensity: 0.92,
      roughness: 0.32,
      side: THREE.DoubleSide,
    });
    floorCeilings.push(ceilMat);

    const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
    ceilMesh.position.y = yTop - 0.22;
    root.add(ceilMesh);

    const rimCeilGeo = new THREE.CylinderGeometry(
      DIM.CYL_INNER_RADIUS - 0.14,
      DIM.CYL_INNER_RADIUS - 0.14,
      0.26,
      48,
      1,
      true
    );
    const rimCeil = new THREE.Mesh(rimCeilGeo, ceilMat);
    rimCeil.position.y = yTop - 0.35;
    root.add(rimCeil);

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * ceilRibMid, yTop - 0.27, Math.cos(a) * ceilRibMid);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      ceilRibInst.setMatrixAt(ribIdx++, dummy.matrix);
    }

    const floorGroup = new THREE.Group();
    floorGroup.position.y = yBot + DIM.SLAB_THICKNESS;

    if (f === 0) {
      // Iconic custom 1F "Donut-Shaped Showcase" around center core + small circular display drums (8.pdf p.6)
      const counterBaseGeo = new THREE.TorusGeometry(3.65, 0.42, 10, 36);
      counterBaseGeo.rotateX(Math.PI / 2);
      const counterBase = new THREE.Mesh(counterBaseGeo, fixtureMat);
      counterBase.position.y = 0.42;
      floorGroup.add(counterBase);

      const showcaseGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfff8ea,
        emissive: new THREE.Color(0xffe4b0),
        emissiveIntensity: 0.48,
        roughness: 0.2,
      });
      const vitrineRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.65, 0.22, 8, 36),
        showcaseGlowMat
      );
      vitrineRing.rotation.x = Math.PI / 2;
      vitrineRing.position.y = 0.92;
      floorGroup.add(vitrineRing);

      // 4 smaller circular cosmetics/accessories showcases ringing the outer floor
      for (const ang of [-1.25, -0.55, 0.15, 2.2]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.92, 16), fixtureMat);
        drum.position.set(Math.sin(ang) * 5.25, 0.46, Math.cos(ang) * 5.25);
        const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.24, 16), showcaseGlowMat);
        drumTop.position.set(Math.sin(ang) * 5.25, 1.02, Math.cos(ang) * 5.25);
        floorGroup.add(drum, drumTop);
      }

      const turntable = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.16, 24), materials.spandrelMat);
      turntable.position.set(3.2, 0.08, 3.6);
      floorGroup.add(turntable);

      const car1F = createVintageCarSilhouette(0xd8dcd6, materials);
      car1F.position.set(3.2, 0.16, 3.6);
      car1F.rotation.y = 0.65;
      floorGroup.add(car1F);
    } else if (f === 1) {
      const carPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.18, 0.18, 24), fixtureMat);
      carPlinth.position.set(-2.9, 0.09, 3.8);
      floorGroup.add(carPlinth);

      const car2F = createVintageCarSilhouette(0x9b2c2c, materials);
      car2F.position.set(-2.9, 0.18, 3.8);
      car2F.rotation.y = -0.55;
      floorGroup.add(car2F);

      for (let i = 0; i < 4; i++) {
        const a = -0.4 + i * 1.1;
        const p = new THREE.Mesh(pedestalGeo, fixtureMat);
        p.position.set(Math.sin(a) * 4.7, 0.46, Math.cos(a) * 4.7);
        floorGroup.add(p);
      }
    } else if (f === 2) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        const p = new THREE.Mesh(pedestalGeo, fixtureMat);
        p.position.set(Math.sin(a) * 4.55, 0.46, Math.cos(a) * 4.55);
        floorGroup.add(p);
      }
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.8;
        const part = new THREE.Mesh(partitionGeo, partitionMat);
        part.position.set(Math.sin(a) * 3.7, 0.94, Math.cos(a) * 3.7);
        part.rotation.y = a;
        floorGroup.add(part);
      }
    } else if (f === 3 || f === 4) {
      if (f === 3) {
        floorGroup.add(createCurvedInnerStair(floorH, -Math.PI * 0.42, materials));
        const gen = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 20), materials.spandrelMat);
        gen.rotation.z = Math.PI / 2;
        gen.position.set(3.8, 1.1, 2.4);
        gen.rotation.y = 0.5;
        floorGroup.add(gen);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + f * 0.5;
        const part = new THREE.Mesh(partitionGeo, partitionMat);
        part.position.set(Math.sin(a) * 4.2, 0.95, Math.cos(a) * 4.2);
        part.rotation.y = a + Math.PI / 2;
        floorGroup.add(part);
      }
    } else if (f === 5 || f === 6) {
      if (f === 5) {
        floorGroup.add(createCurvedInnerStair(floorH, Math.PI * 0.12, materials));
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + f * 0.35;
        const cab = new THREE.Mesh(cabinetGeo, woodCabinetMat);
        cab.position.set(Math.sin(a) * 4.85, 0.56, Math.cos(a) * 4.85);
        cab.rotation.y = a;
        floorGroup.add(cab);
      }
    } else if (f === 7) {
      floorGroup.add(createCurvedInnerStair(floorH, -Math.PI * 0.22, materials));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tx = Math.sin(a) * 5.25;
        const tz = Math.cos(a) * 5.25;
        const top = new THREE.Mesh(tableTopGeo, fixtureMat);
        top.position.set(tx, 0.74, tz);
        const leg = new THREE.Mesh(tableLegGeo, materials.darkMetal);
        leg.position.set(tx, 0.36, tz);
        const ch = new THREE.Mesh(chairGeo, partitionMat);
        ch.position.set(Math.sin(a + 0.12) * 5.05, 0.26, Math.cos(a + 0.12) * 5.05);
        ch.rotation.y = a;
        floorGroup.add(top, leg, ch);
      }
    } else if (f === 8) {
      const railGeo = new THREE.TorusGeometry(6.18, 0.04, 8, 48);
      railGeo.rotateX(Math.PI / 2);
      const rail = new THREE.Mesh(railGeo, materials.stainless);
      rail.position.y = 1.02;
      floorGroup.add(rail);

      const strandGeo = new THREE.CylinderGeometry(0.012, 0.012, 2.55, 4);
      const strandCount = 48;
      const strandInst = new THREE.InstancedMesh(strandGeo, materials.stainless, strandCount);
      for (let i = 0; i < strandCount; i++) {
        const swag = Math.floor(i / 12);
        const local = i % 12;
        const a = swag * (Math.PI / 2) + 0.15 + local * 0.055;
        dummy.position.set(Math.sin(a) * 6.58, 1.48, Math.cos(a) * 6.58);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        strandInst.setMatrixAt(i, dummy.matrix);
      }
      strandInst.instanceMatrix.needsUpdate = true;
      floorGroup.add(strandInst);
    }

    root.add(floorGroup);
  }
  ceilRibInst.instanceMatrix.needsUpdate = true;
  root.add(ceilRibInst);

  const roofSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_RADIUS + 0.06, DIM.CYL_RADIUS + 0.06, 0.45, 64),
    materials.spandrelMat
  );
  roofSlab.position.y = DIM.BUILDING_HEIGHT - 0.15;
  root.add(roofSlab);

  // 3. 24-Bay Curved Glass Curtain Wall & Compound T-Fin Mullions
  // 24-bay aligned curved glass (18 front tempered bays + 6 rear Shinko wired bays, F-07)
  const frontGlassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    DIM.BUILDING_HEIGHT - 0.4,
    54,
    9,
    true,
    -Math.PI * 0.75,
    Math.PI * 1.5
  );
  const frontGlass = new THREE.Mesh(frontGlassGeo, materials.glassCurtain);
  frontGlass.position.y = DIM.BUILDING_HEIGHT / 2;
  frontGlass.renderOrder = 2;
  root.add(frontGlass);

  const rearGlassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    DIM.BUILDING_HEIGHT - 0.4,
    18,
    9,
    true,
    Math.PI * 0.75,
    Math.PI * 0.5
  );
  const rearGlass = new THREE.Mesh(rearGlassGeo, materials.wireGlassCurtain);
  rearGlass.position.y = DIM.BUILDING_HEIGHT / 2;
  rearGlass.renderOrder = 2;
  root.add(rearGlass);

  const mCoreGeo = new THREE.BoxGeometry(0.11, DIM.BUILDING_HEIGHT, 0.16);
  const mFinGeo = new THREE.BoxGeometry(0.042, DIM.BUILDING_HEIGHT, 0.24);
  const mGasketGeo = new THREE.BoxGeometry(0.15, DIM.BUILDING_HEIGHT, 0.06);

  for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
    const a = (i / DIM.CURTAIN_BAYS) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    const mCore = new THREE.Mesh(mCoreGeo, materials.stainless);
    mCore.position.set(sinA * (DIM.CYL_RADIUS - 0.02), DIM.BUILDING_HEIGHT / 2, cosA * (DIM.CYL_RADIUS - 0.02));
    mCore.rotation.y = a;
    mCore.castShadow = true;

    const mFin = new THREE.Mesh(mFinGeo, materials.stainless);
    mFin.position.set(sinA * (DIM.CYL_RADIUS + 0.06), DIM.BUILDING_HEIGHT / 2, cosA * (DIM.CYL_RADIUS + 0.06));
    mFin.rotation.y = a;

    const mGask = new THREE.Mesh(mGasketGeo, materials.gasketRubber);
    mGask.position.set(sinA * (DIM.CYL_GLASS_RADIUS + 0.01), DIM.BUILDING_HEIGHT / 2, cosA * (DIM.CYL_GLASS_RADIUS + 0.01));
    mGask.rotation.y = a;

    root.add(mCore, mFin, mGask);
  }

  const transomGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.02, 0.030, 6, 64);
  transomGeo.rotateX(Math.PI / 2);
  for (let f = 0; f < 9; f++) {
    const yMid = DIM.FLOOR_Y[f] + (DIM.FLOOR_Y[f + 1] - DIM.FLOOR_Y[f]) * 0.52;
    const t = new THREE.Mesh(transomGeo, materials.stainless);
    t.position.y = yMid;
    root.add(t);
  }

  // 1F Curved Entrance Portal & Stainless Door Frames
  const entranceGroup = new THREE.Group();
  entranceGroup.position.set(0, 0, DIM.CYL_RADIUS + 0.08);
  const entHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.55), materials.stainless);
  entHeader.position.set(0, 2.75, 0.15);
  const entJambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.35), materials.stainless);
  entJambL.position.set(-1.55, 1.38, 0.08);
  const entJambR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.35), materials.stainless);
  entJambR.position.set(1.55, 1.38, 0.08);
  const doorHandleL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), materials.stainless);
  doorHandleL.position.set(-0.18, 1.15, 0.12);
  const doorHandleR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), materials.stainless);
  doorHandleR.position.set(0.18, 1.15, 0.12);
  entranceGroup.add(entHeader, entJambL, entJambR, doorHandleL, doorHandleR);
  root.add(entranceGroup);

  // 4. "4"-Shaped Site Base & 4-Story Folding-Screen Wing Walls ("コイコリン" 壁面・高さ 14.4 m / 4F)
  // Grounded directly in the 60th-anniversary book (7.pdf p.5 & 4.pdf aerial):
  // - Reaches top of 4F (y = 14.4 m), half-opened backward like a folding screen (±30 deg).
  // - Sculpted bronze irregular frames (ブロンズの変形枠) inlaid with 3D glossy black convex mirrors (黒の凸面鏡).
  // - Triangular cantilevered canopy fin at 3F-4F boundary (y = 11.1 m = 4F "second ground" slab).
  const wingH = DIM.WING_HEIGHT; // 14.4 m (top of 4F!)
  const wingLen = DIM.WING_LENGTH;
  const wingThk = DIM.WING_THICKNESS;
  const wingAng = DIM.WING_ANGLE; // 0.52 rad (30 deg swept back, matching aerial 4.pdf)

  // Architectural "4"-shaped site plinth (y = 0 .. 0.14 m)
  const siteShape = new THREE.Shape();
  siteShape.moveTo(-4.6, 7.6);
  siteShape.lineTo(4.6, 7.6);
  siteShape.lineTo(12.2, -1.9);
  siteShape.lineTo(11.9, -10.8);
  siteShape.lineTo(5.8, -10.8);
  siteShape.lineTo(2.4, -8.2);
  siteShape.lineTo(-12.0, -1.8);
  siteShape.closePath();
  const siteGeo = new THREE.ExtrudeGeometry(siteShape, { depth: 0.14, bevelEnabled: false });
  siteGeo.rotateX(Math.PI / 2);
  const sitePlinth = new THREE.Mesh(siteGeo, materials.podiumStone);
  sitePlinth.position.y = 0.14;
  sitePlinth.receiveShadow = true;
  root.add(sitePlinth);

  // Anchor points on cylinder outer perimeter (theta = ±82 deg => exact r = 7.10 m tangency, zero intrusion!)
  const anchorTheta = (82 * Math.PI) / 180;
  const anchorX = Math.sin(anchorTheta) * DIM.CYL_RADIUS;
  const anchorZ = Math.cos(anchorTheta) * DIM.CYL_RADIUS;

  // Custom 3D Rectangular Convex Mirror Pane geometry:
  // Straight rectangular edges fitted tightly inside the bronze lattice, with smooth pillow convexity in Z!
  const rectMirrorGeo = new THREE.PlaneGeometry(1.0, 1.0, 8, 12);
  {
    const pos = rectMirrorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i); // -0.5 .. +0.5
      const py = pos.getY(i); // -0.5 .. +0.5
      const bulge = Math.cos(px * Math.PI) * Math.cos(py * Math.PI);
      pos.setZ(i, bulge * 0.075);
    }
    rectMirrorGeo.computeVertexNormals();
  }

  function buildFoldingScreenWing(dir) {
    const wg = new THREE.Group();
    wg.position.set(dir * anchorX, 0, anchorZ);
    wg.rotation.y = dir * wingAng;

    // Main 4-story structural backing wall (height = 14.4 m)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wingLen, wingH, wingThk), materials.rearStone);
    wall.position.set(dir * (wingLen * 0.5), wingH / 2, -wingThk * 0.5);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wg.add(wall);

    // Top bronze parapet coping at 4F roof line (y = 14.46 m)
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(wingLen + 0.14, 0.20, wingThk + 0.16),
      materials.koiKorinBronze
    );
    coping.position.set(dir * (wingLen * 0.5), wingH + 0.06, -wingThk * 0.5);
    wg.add(coping);

    // Dark recessed mirror-backing plate on front face (+Z)
    const backPlate = new THREE.Mesh(
      new THREE.BoxGeometry(wingLen - 0.04, wingH - 0.06, 0.04),
      materials.darkMetal
    );
    backPlate.position.set(dir * (wingLen * 0.5), wingH / 2, 0.02);
    wg.add(backPlate);

    // Authentic Masayuki Nagare "Koi-korin" Staggered Rectangular Bronze Lattice (ずれた格子状, 7.pdf close-up!):
    // 8 tall vertical columns; odd columns are offset vertically by half a pane height (running-bond staggered grid)
    const cols = 8;
    const rows = 8;
    const padX = 0.12;
    const padY = 0.12;
    const innerW = wingLen - padX * 2;
    const innerH = wingH - padY * 2;
    const cellW = innerW / cols;   // ~0.658 m
    const cellH = innerH / rows;   // ~1.770 m (tall slender ~1:2.7 rectangular panes!)
    const vRibW = 0.075;
    const hRibH = 0.135;           // Prominent horizontal bronze bar (carrying RICOH & Riken Optical marks)

    // Continuous vertical bronze mullions separating the 8 columns
    for (let c = 0; c <= cols; c++) {
      const rx = dir * (padX + c * cellW);
      const ribW = (c === 0 || c === cols) ? 0.12 : vRibW;
      const vRib = new THREE.Mesh(
        new THREE.BoxGeometry(ribW, wingH, 0.12),
        materials.koiKorinBronze
      );
      vRib.position.set(rx, wingH / 2, 0.06);
      wg.add(vRib);
    }

    // Top & bottom continuous bronze perimeter rails
    for (const ry of [padY * 0.5, wingH - padY * 0.5]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(wingLen, padY, 0.12),
        materials.koiKorinBronze
      );
      rail.position.set(dir * (wingLen * 0.5), ry, 0.06);
      wg.add(rail);
    }

    // Compute exact staggered rectangular cells (even cols: 8 full panes; odd cols: half + 7 full + half = 9 panes)
    const panes = [];
    for (let c = 0; c < cols; c++) {
      const cx = dir * (padX + (c + 0.5) * cellW);
      const isOdd = (c % 2 === 1);
      const yBreaks = [padY];
      if (isOdd) {
        for (let r = 0; r < rows; r++) {
          yBreaks.push(padY + (r + 0.5) * cellH);
        }
      } else {
        for (let r = 1; r < rows; r++) {
          yBreaks.push(padY + r * cellH);
        }
      }
      yBreaks.push(wingH - padY);

      // Place staggered horizontal bronze divider bars between stacked panes in this column
      for (let i = 1; i < yBreaks.length - 1; i++) {
        const hBar = new THREE.Mesh(
          new THREE.BoxGeometry(cellW - vRibW * 0.5, hRibH, 0.115),
          materials.koiKorinBronze
        );
        hBar.position.set(cx, yBreaks[i], 0.058);
        wg.add(hBar);
      }

      // Record rectangular convex mirror pane bounds inside each bronze-framed cell
      for (let i = 0; i < yBreaks.length - 1; i++) {
        const y0 = yBreaks[i] + (i === 0 ? 0.01 : hRibH * 0.5);
        const y1 = yBreaks[i + 1] - (i === yBreaks.length - 2 ? 0.01 : hRibH * 0.5);
        const ph = y1 - y0;
        if (ph > 0.12) {
          panes.push({
            cx,
            cy: (y0 + y1) * 0.5,
            pw: cellW - vRibW - 0.01,
            ph,
          });
        }
      }
    }

    // Instanced 3D Rectangular Convex Black Mirrors tightly inset into the staggered bronze lattice
    const mirrorInst = new THREE.InstancedMesh(rectMirrorGeo, materials.convexBlackMirror, panes.length);
    const mDummy = new THREE.Object3D();
    for (let i = 0; i < panes.length; i++) {
      const p = panes[i];
      mDummy.position.set(p.cx, p.cy, 0.045);
      mDummy.rotation.set(0, 0, 0);
      mDummy.scale.set(p.pw, p.ph, 1.0);
      mDummy.updateMatrix();
      mirrorInst.setMatrixAt(i, mDummy.matrix);
    }
    mirrorInst.instanceMatrix.needsUpdate = true;
    wg.add(mirrorInst);

    // Bold triangular cantilevered canopy fin at 3F-4F boundary (y = 11.1 m = 4F "second ground" slab!)
    // Matches 7.pdf opening night (3 stories below canopy, 1 story of bronze-mirror wing above to 4F!)
    const canopy = createTriangularCanopy(dir * (wingLen * 0.90), 2.55, 0.40, materials.rearStone);
    canopy.position.set(0, DIM.FLOOR_Y[3] + 0.20, 0.02);
    canopy.castShadow = true;
    wg.add(canopy);

    // Outer vertical stainless flagpole rising from outer top tip of the 4F wing wall (image_6ac159.png)
    const poleH = 3.8;
    const flagpole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.048, poleH, 8),
      materials.stainless
    );
    flagpole.position.set(dir * (wingLen - 0.32), wingH + poleH / 2, -wingThk * 0.5);
    wg.add(flagpole);

    // Low light-gray granite pedestal + crouching dark-granite Koi-korin cat ("ごろべえ" right / "のんき" left)
    // Matched to close-up photos in 7.pdf!
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 1.15), materials.rearStone);
    plinth.position.set(dir * 2.15, 0.19, 0.85);
    const nameplate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.03), materials.koiKorinBronze);
    nameplate.position.set(dir * 2.15, 0.24, 1.43);
    const cat = createKoiKorinSculpture(materials);
    cat.position.set(dir * 2.15, 0.38, 0.85);
    cat.rotation.y = -dir * 0.22;
    wg.add(plinth, nameplate, cat);

    return wg;
  }

  const rightWing = buildFoldingScreenWing(1);
  const leftWing = buildFoldingScreenWing(-1);
  root.add(rightWing, leftWing);

  // Ground-level stainless perimeter bollards flanking the front entrance plaza
  const bollardGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.78, 10);
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const a = i * 0.19;
    const bollard = new THREE.Mesh(bollardGeo, materials.stainless);
    bollard.position.set(Math.sin(a) * 8.0, 0.39, Math.cos(a) * 8.0);
    root.add(bollard);
  }

  // 5. 3F-4F Sky Clock (リコー時計 スカイクロック)
  // Perched upright ON TOP of the 3F-4F triangular canopy (y = 11.1 m, clock center y = 12.18 m),
  // backed by the 4th-floor tier (11.1..14.4 m) of the right bronze-mirror wing wall,
  // angled at +30 deg toward Harumi-dori & Wako (matching 7.pdf top-right & 4.pdf aerial!).
  const skyClockGroup = new THREE.Group();
  skyClockGroup.position.set(1.85, DIM.FLOOR_Y[3] + 1.08, 0.62);

  const clockPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 10), materials.stainless);
  clockPedestal.position.y = -0.98;
  skyClockGroup.add(clockPedestal);

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.072, 12, 42), materials.stainless);
  skyClockGroup.add(ringMesh);

  const clockRimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1cc),
    emissiveIntensity: 0.72,
  });
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.026, 8, 42), clockRimMat);
  skyClockGroup.add(innerRim);

  const tickGeo = new THREE.BoxGeometry(0.032, 0.12, 0.04);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, materials.stainless);
    tick.position.set(Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.03);
    tick.rotation.z = -a;
    skyClockGroup.add(tick);
  }

  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.56, 0.045), materials.darkMetal);
  hourHand.position.set(0, 0.22, 0.045);
  const hourPivot = new THREE.Group();
  hourPivot.add(hourHand);
  skyClockGroup.add(hourPivot);

  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.80, 0.045), materials.darkMetal);
  minHand.position.set(0, 0.35, 0.065);
  const minPivot = new THREE.Group();
  minPivot.add(minHand);
  skyClockGroup.add(minPivot);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 14), materials.stainless);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.055;
  skyClockGroup.add(hub);
  rightWing.add(skyClockGroup);

  // 6. Rear-Right Service / Staircase Tower ("後ろのサービスタワー", +X / -Z, +16 deg)
  const rearWing = new THREE.Group();
  rearWing.position.set(DIM.REAR_WING_OFFSET_X, 0, DIM.REAR_WING_OFFSET_Z);
  rearWing.rotation.y = DIM.REAR_WING_ROT_Y;

  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(DIM.REAR_WING_WIDTH, DIM.REAR_WING_HEIGHT, DIM.REAR_WING_DEPTH),
    materials.rearStone
  );
  rearBody.position.y = DIM.REAR_WING_HEIGHT / 2;
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  rearWing.add(rearBody);

  // Recessed rooftop parapet trough + small stair/mechanical penthouse bulkhead (visible in 4.pdf aerial!)
  const pH = 0.85;
  const pT = 0.42;
  const pY = DIM.REAR_WING_HEIGHT + pH / 2;
  const pFront = new THREE.Mesh(new THREE.BoxGeometry(DIM.REAR_WING_WIDTH, pH, pT), materials.rearStone);
  pFront.position.set(0, pY, DIM.REAR_WING_DEPTH / 2 - pT / 2);
  const pBack = new THREE.Mesh(new THREE.BoxGeometry(DIM.REAR_WING_WIDTH, pH, pT), materials.rearStone);
  pBack.position.set(0, pY, -DIM.REAR_WING_DEPTH / 2 + pT / 2);
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, DIM.REAR_WING_DEPTH), materials.rearStone);
  pLeft.position.set(-DIM.REAR_WING_WIDTH / 2 + pT / 2, pY, 0);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, DIM.REAR_WING_DEPTH), materials.rearStone);
  pRight.position.set(DIM.REAR_WING_WIDTH / 2 - pT / 2, pY, 0);
  const pFloor = new THREE.Mesh(
    new THREE.BoxGeometry(DIM.REAR_WING_WIDTH - pT * 2, 0.12, DIM.REAR_WING_DEPTH - pT * 2),
    materials.darkMetal
  );
  pFloor.position.y = DIM.REAR_WING_HEIGHT + 0.06;
  const roofBulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 3.2), materials.rearStone);
  roofBulkhead.position.set(0, DIM.REAR_WING_HEIGHT + 0.68, -1.2);
  rearWing.add(pFront, pBack, pLeft, pRight, pFloor, roofBulkhead);

  // Direct-mounted "RICOH WATCH" letters & 3D metallic hands high on the +Z ashlar stone facade
  const ricohClockTex = createRicohClockTexture();
  const ricohClockMat = new THREE.MeshStandardMaterial({
    map: ricohClockTex,
    transparent: true,
    roughness: 0.45,
    emissive: new THREE.Color(0xfff0d0),
    emissiveMap: ricohClockTex,
    emissiveIntensity: 0.25,
  });
  const clockLocalX = 0.10;
  const clockY = 26.3;
  const clockZ = DIM.REAR_WING_DEPTH / 2 + 0.05;
  const ricohClockPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 3.35), ricohClockMat);
  ricohClockPlane.position.set(clockLocalX, clockY, clockZ);
  rearWing.add(ricohClockPlane);

  const rwHourPivot = new THREE.Group();
  rwHourPivot.position.set(clockLocalX, clockY, clockZ + 0.05);
  const rwHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.84, 0.07), materials.darkMetal);
  rwHourHand.position.y = 0.34;
  rwHourPivot.add(rwHourHand);

  const rwMinPivot = new THREE.Group();
  rwMinPivot.position.set(clockLocalX, clockY, clockZ + 0.09);
  const rwMinHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 1.22, 0.07), materials.darkMetal);
  rwMinHand.position.y = 0.52;
  rwMinPivot.add(rwMinHand);

  const rwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), materials.stainless);
  rwHub.rotation.x = Math.PI / 2;
  rwHub.position.set(clockLocalX, clockY, clockZ + 0.07);
  rearWing.add(rwHourPivot, rwMinPivot, rwHub);

  root.add(rearWing);

  // Warm interior point lights
  const warmLightLow = new THREE.PointLight(0xffd28c, 26.0, 22, 2.0);
  warmLightLow.position.set(0, 5.5, 5.4);
  root.add(warmLightLow);
  interiorLights.push(warmLightLow);

  const warmLightHigh = new THREE.PointLight(0xffd699, 20.0, 24, 2.0);
  warmLightHigh.position.set(0, 21.0, 5.4);
  root.add(warmLightHigh);
  interiorLights.push(warmLightHigh);

  function setFloorBrightness(floorIndex, factor) {
    const m = floorCeilings[floorIndex];
    if (!m) return;
    m.emissiveIntensity = 0.92 * factor;
  }

  function setAllFloorsBrightness(factor) {
    for (let i = 0; i < floorCeilings.length; i++) {
      floorCeilings[i].emissiveIntensity = 0.92 * factor;
    }
    interiorLights.forEach((l, idx) => {
      l.intensity = (idx === 0 ? 0.38 : 0.30) * factor;
    });
    clockRimMat.emissiveIntensity = 0.72 * factor;
    ricohClockMat.emissiveIntensity = 0.18 * factor;
  }

  function updateClock(timeSec) {
    // Synchronized motion for both the Sky Clock and Rear-Right Ricoh Watch Clock (starting 0:05)
    const minAngle = -(Math.PI / 6 + timeSec * 0.02);
    const hrAngle = -(0.08 + timeSec * 0.0016);
    minPivot.rotation.z = minAngle;
    hourPivot.rotation.z = hrAngle;
    rwMinPivot.rotation.z = minAngle;
    rwHourPivot.rotation.z = hrAngle;
  }

  return {
    group: root,
    setFloorBrightness,
    setAllFloorsBrightness,
    updateClock,
  };
}

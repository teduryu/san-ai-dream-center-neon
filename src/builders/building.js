import { DIM } from '../constants.js';
import { createRicohClockTexture } from '../core/materials.js';

function createVintageCarSilhouette(bodyColorHex, materials) {
  const THREE = window.THREE;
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
  const THREE = window.THREE;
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

function createKoiKorinSculpture(materials) {
  const THREE = window.THREE;
  const cat = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 12), materials.graniteSculpture);
  body.scale.set(0.92, 1.25, 1.05);
  body.position.y = 0.32;
  cat.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), materials.graniteSculpture);
  head.scale.set(1.0, 0.95, 1.02);
  head.position.set(0, 0.72, 0.05);
  cat.add(head);

  const earGeo = new THREE.ConeGeometry(0.075, 0.16, 6);
  const earL = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earL.position.set(-0.12, 0.91, 0.04);
  earL.rotation.z = 0.22;
  const earR = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earR.position.set(0.12, 0.91, 0.04);
  earR.rotation.z = -0.22;
  cat.add(earL, earR);

  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 16, Math.PI * 1.1), materials.graniteSculpture);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.09, -0.02);
  cat.add(tail);

  return cat;
}

/**
 * Helper: Build the crisp triangular cantilevered canopy fin projecting from the 1F-3F wing walls
 * (clearly visible on both left & right sides in the schematic and Photo 2).
 */
function createTriangularCanopy(spanX, depthZ, thicknessY, mat) {
  const THREE = window.THREE;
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
  const THREE = window.THREE;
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
      emissiveIntensity: 1.72,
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
      const counterGeo = new THREE.TorusGeometry(3.85, 0.36, 10, 32);
      counterGeo.rotateX(Math.PI / 2);
      const counter = new THREE.Mesh(counterGeo, fixtureMat);
      counter.position.y = 0.45;
      floorGroup.add(counter);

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
  const frontGlassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    DIM.BUILDING_HEIGHT - 0.4,
    48,
    1,
    true,
    -Math.PI * 0.75,
    Math.PI * 1.5
  );
  const frontGlass = new THREE.Mesh(frontGlassGeo, materials.glassCurtain);
  frontGlass.position.y = DIM.BUILDING_HEIGHT / 2;
  root.add(frontGlass);

  const rearGlassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    DIM.BUILDING_HEIGHT - 0.4,
    16,
    1,
    true,
    Math.PI * 0.75,
    Math.PI * 0.5
  );
  const rearGlass = new THREE.Mesh(rearGlassGeo, materials.wireGlassCurtain);
  rearGlass.position.y = DIM.BUILDING_HEIGHT / 2;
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

  // 4. Sleek 1F-3F Architectural Wing Walls (翼壁・高さ11.1m) + Triangular Canopy Fins + Nagare Relief + Koi-korin
  // Matched directly to the schematic (image_6b26b8.png), Photo 2, and Photo 3!
  const wingH = DIM.FLOOR_Y[3]; // 11.1 m (top of 3F)

  // Right Wing Wall (+X side, tangent to cylinder outer edge x = +7.02 .. +11.35 m, zero glass intrusion)
  const rightWing = new THREE.Group();
  const rWall = new THREE.Mesh(new THREE.BoxGeometry(4.33, wingH, 0.85), materials.rearStone);
  rWall.position.set(9.185, wingH / 2, 0.65);
  rWall.castShadow = true;
  rWall.receiveShadow = true;
  rightWing.add(rWall);

  const rCoping = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.18, 0.98), materials.stainless);
  rCoping.position.set(9.185, wingH + 0.06, 0.65);
  rightWing.add(rCoping);

  // Crisp triangular cantilevered canopy fin at 2F-3F junction (y = 7.7 m, matching schematic!)
  const rCanopy = createTriangularCanopy(3.25, 2.35, 0.42, materials.rearStone);
  rCanopy.position.set(7.02, DIM.FLOOR_Y[2] + 0.35, 1.05);
  rCanopy.castShadow = true;
  rightWing.add(rCanopy);

  // Masayuki Nagare chiseled stone relief panel on lower front face of right wing
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const protrude = ((row + col) % 2 === 0) ? 0.12 : 0.05;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, protrude),
        materials.nagareReliefStone
      );
      block.position.set(7.75 + col * 0.80, 0.65 + row * 0.78, 1.08 + protrude * 0.5);
      rightWing.add(block);
    }
  }

  // Right Koi-korin ("ごろべえ") on granite plinth right in front of the Nagare relief wall
  const rPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.78), materials.podiumStone);
  rPlinth.position.set(9.05, 0.46, 1.72);
  const rCat = createKoiKorinSculpture(materials);
  rCat.position.set(9.05, 0.92, 1.72);
  rCat.rotation.y = -0.25;
  rightWing.add(rPlinth, rCat);
  root.add(rightWing);

  // Left Wing Wall (-X side, tangent to cylinder outer edge x = -11.40 .. -7.02 m, zero glass intrusion)
  const leftWing = new THREE.Group();
  const lWall = new THREE.Mesh(new THREE.BoxGeometry(4.38, wingH, 0.85), materials.rearStone);
  lWall.position.set(-9.21, wingH / 2, -0.55);
  lWall.castShadow = true;
  lWall.receiveShadow = true;
  leftWing.add(lWall);

  const lCoping = new THREE.Mesh(new THREE.BoxGeometry(4.50, 0.18, 0.98), materials.stainless);
  lCoping.position.set(-9.21, wingH + 0.06, -0.55);
  leftWing.add(lCoping);

  // Matching triangular cantilevered canopy fin on left wing (y = 7.7 m)
  const lCanopy = createTriangularCanopy(-3.25, 2.35, 0.42, materials.rearStone);
  lCanopy.position.set(-7.02, DIM.FLOOR_Y[2] + 0.35, -0.15);
  lCanopy.castShadow = true;
  leftWing.add(lCanopy);

  // Nagare stone relief on lower front face of left wing
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const protrude = ((row + col) % 2 === 0) ? 0.12 : 0.05;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, protrude),
        materials.nagareReliefStone
      );
      block.position.set(-10.15 + col * 0.80, 0.65 + row * 0.78, -0.12 + protrude * 0.5);
      leftWing.add(block);
    }
  }

  // Left Koi-korin ("のんき") on granite plinth at base of left wing
  const lPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.78), materials.podiumStone);
  lPlinth.position.set(-9.05, 0.46, 0.52);
  const lCat = createKoiKorinSculpture(materials);
  lCat.position.set(-9.05, 0.92, 0.52);
  lCat.rotation.y = 0.25;
  leftWing.add(lPlinth, lCat);
  root.add(leftWing);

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
  // Perched upright on top of the Right Wing Wall right beside the 3F-4F cylinder shoulder (Photos 2 & 3!)
  const skyClockGroup = new THREE.Group();
  skyClockGroup.position.set(9.05, wingH + 1.08, 0.68);
  skyClockGroup.rotation.y = 0.0; // Facing directly forward (+Z) toward Ginza 4-chome intersection

  // Vertical mounting pedestal post onto the top coping of the right wing wall
  const clockPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 10), materials.stainless);
  clockPedestal.position.y = -0.98;
  skyClockGroup.add(clockPedestal);

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.072, 12, 42), materials.stainless);
  skyClockGroup.add(ringMesh);

  const clockRimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1cc),
    emissiveIntensity: 1.35,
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
  root.add(skyClockGroup);

  // 6. Rear-Right Utility / Ricoh Watch Clock Slab (+X / -Z, flush behind cylinder's right shoulder)
  // Matches image_6b26b8.png, Photo 1, and Photo 2: sleek tall ashlar stone slab with recessed roof parapet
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

  // Recessed rooftop parapet walls (matching the rectangular roof trough in image_6b26b8.png!)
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
  rearWing.add(pFront, pBack, pLeft, pRight, pFloor);

  // Subtle horizontal stone architectural reveals on sides & back
  for (let y = 4.2; y < DIM.REAR_WING_HEIGHT - 8.5; y += 3.3) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(DIM.REAR_WING_WIDTH + 0.06, 0.12, DIM.REAR_WING_DEPTH + 0.06),
      materials.darkMetal
    );
    band.position.y = y;
    rearWing.add(band);
  }

  // Iconic "RICOH WATCH" circular wall clock high on the exposed +Z front face (8F-9F height)
  // Centered on the exposed +Z face (local x = 0.0 -> world x = +9.05, cleanly clear of r=7.10 cylinder!)
  const ricohClockTex = createRicohClockTexture();
  const ricohClockMat = new THREE.MeshStandardMaterial({
    map: ricohClockTex,
    transparent: true,
    roughness: 0.45,
    emissive: new THREE.Color(0xfff0d0),
    emissiveMap: ricohClockTex,
    emissiveIntensity: 0.35,
  });
  const clockLocalX = 0.0;
  const clockY = 26.2;
  const clockZ = DIM.REAR_WING_DEPTH / 2 + 0.06;
  const ricohClockPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 3.05), ricohClockMat);
  ricohClockPlane.position.set(clockLocalX, clockY, clockZ);
  rearWing.add(ricohClockPlane);

  // 3D Metallic Hands on the Ricoh Watch Wall Clock (matching image_6b26b8.png & Photo 1/2!)
  const rwHourPivot = new THREE.Group();
  rwHourPivot.position.set(clockLocalX, clockY, clockZ + 0.05);
  const rwHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.07), materials.darkMetal);
  rwHourHand.position.y = 0.32;
  rwHourPivot.add(rwHourHand);

  const rwMinPivot = new THREE.Group();
  rwMinPivot.position.set(clockLocalX, clockY, clockZ + 0.09);
  const rwMinHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 1.12, 0.07), materials.darkMetal);
  rwMinHand.position.y = 0.48;
  rwMinPivot.add(rwMinHand);

  const rwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), materials.stainless);
  rwHub.rotation.x = Math.PI / 2;
  rwHub.position.set(clockLocalX, clockY, clockZ + 0.07);
  rearWing.add(rwHourPivot, rwMinPivot, rwHub);

  root.add(rearWing);

  // Warm interior point lights
  const warmLightLow = new THREE.PointLight(0xffd28c, 1.5, 25, 1.6);
  warmLightLow.position.set(0, 5.5, 5.4);
  root.add(warmLightLow);
  interiorLights.push(warmLightLow);

  const warmLightHigh = new THREE.PointLight(0xffd699, 1.2, 28, 1.6);
  warmLightHigh.position.set(0, 21.0, 5.4);
  root.add(warmLightHigh);
  interiorLights.push(warmLightHigh);

  function setFloorBrightness(floorIndex, factor) {
    const m = floorCeilings[floorIndex];
    if (!m) return;
    m.emissiveIntensity = 1.78 * factor;
  }

  function setAllFloorsBrightness(factor) {
    for (let i = 0; i < floorCeilings.length; i++) {
      floorCeilings[i].emissiveIntensity = 1.78 * factor;
    }
    interiorLights.forEach((l, idx) => {
      l.intensity = (idx === 0 ? 1.5 : 1.2) * factor;
    });
    clockRimMat.emissiveIntensity = 1.25 * factor;
    ricohClockMat.emissiveIntensity = 0.45 * factor;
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

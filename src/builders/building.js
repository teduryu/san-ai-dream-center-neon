import { DIM } from '../constants.js';
import { createRicohClockTexture } from '../core/materials.js';

/**
 * Helper: Build a sleek 1960s vintage sedan silhouette (Nissan Bluebird 310/410 era)
 * visible inside the 1F and 2F curved glass showrooms (Photo 8).
 */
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

  // Lower body shell (~3.85 m long x 1.48 m wide)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.54, 3.85), bodyMat);
  lower.position.y = 0.56;
  car.add(lower);

  // Upper greenhouse cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.46, 1.82), cabinGlassMat);
  cabin.position.set(0, 1.02, -0.10);
  car.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 1.65), bodyMat);
  roof.position.set(0, 1.26, -0.10);
  car.add(roof);

  // Chrome bumpers
  const bumperGeo = new THREE.BoxGeometry(1.52, 0.12, 0.12);
  const fBump = new THREE.Mesh(bumperGeo, materials.stainless);
  fBump.position.set(0, 0.38, 1.94);
  const rBump = new THREE.Mesh(bumperGeo, materials.stainless);
  rBump.position.set(0, 0.38, -1.94);
  car.add(fBump, rBump);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPos = [
    [-0.72, 0.28, 1.18],
    [0.72, 0.28, 1.18],
    [-0.72, 0.28, -1.18],
    [0.72, 0.28, -1.18],
  ];
  for (const [wx, wy, wz] of wheelPos) {
    const w = new THREE.Mesh(wheelGeo, materials.darkMetal);
    w.position.set(wx, wy, wz);
    car.add(w);
  }

  return car;
}

/**
 * Helper: Build a compact 1960s curved internal mezzanine stair linking floor pairs
 * (4F-5F, 6F-7F, 8F-9F — documented architectural feature of San-ai Dream Center).
 */
function createCurvedInnerStair(floorHeight, startAngle, materials) {
  const THREE = window.THREE;
  const stair = new THREE.Group();
  const steps = 14;
  const rMid = 3.25;
  const sweep = 0.72; // radians

  const treadGeo = new THREE.BoxGeometry(0.95, 0.08, 0.32);
  for (let i = 0; i < steps; i++) {
    const frac = (i + 0.5) / steps;
    const a = startAngle + frac * sweep;
    const tread = new THREE.Mesh(treadGeo, materials.concreteFloor);
    tread.position.set(Math.sin(a) * rMid, frac * floorHeight, Math.cos(a) * rMid);
    tread.rotation.y = a + Math.PI / 2;
    stair.add(tread);
  }

  // Curved stainless handrail spine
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
 * Helper: Build a sculpted Koi-korin (コイコリン) seated stone cat by Masayuki Nagare.
 */
function createKoiKorinSculpture(materials) {
  const THREE = window.THREE;
  const cat = new THREE.Group();

  // Seated rounded body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 12), materials.graniteSculpture);
  body.scale.set(0.92, 1.25, 1.05);
  body.position.y = 0.32;
  cat.add(body);

  // Smooth rounded head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), materials.graniteSculpture);
  head.scale.set(1.0, 0.95, 1.02);
  head.position.set(0, 0.72, 0.05);
  cat.add(head);

  // Twin pointed cat ears
  const earGeo = new THREE.ConeGeometry(0.075, 0.16, 6);
  const earL = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earL.position.set(-0.12, 0.91, 0.04);
  earL.rotation.z = 0.22;
  const earR = new THREE.Mesh(earGeo, materials.graniteSculpture);
  earR.position.set(0.12, 0.91, 0.04);
  earR.rotation.z = -0.22;
  cat.add(earL, earR);

  // Curled stone tail wrapping around base
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 16, Math.PI * 1.1), materials.graniteSculpture);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.09, -0.02);
  cat.add(tail);

  return cat;
}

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
    36
  );
  const coreMesh = new THREE.Mesh(coreGeo, materials.coreWall);
  coreMesh.position.y = DIM.BUILDING_HEIGHT / 2;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  root.add(coreMesh);

  // Stainless elevator door frames & core floor trim bands at every floor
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

  // Donut luminous ceiling geometry with normalized planar UVs for the radial diffuser texture
  const ceilGeo = new THREE.RingGeometry(DIM.CORE_RADIUS + 0.22, DIM.CYL_INNER_RADIUS - 0.18, 48, 2);
  const cPos = ceilGeo.attributes.position;
  const cUv = ceilGeo.attributes.uv;
  const maxR = DIM.CYL_INNER_RADIUS - 0.18;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    cUv.setXY(i, (x / (maxR * 2)) + 0.5, (y / (maxR * 2)) + 0.5);
  }
  ceilGeo.rotateX(Math.PI / 2);

  // Reusable interior silhouette geometries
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

  // 3D radial ceiling louver fin geometry (instanced across all 9 floors)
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

    // Floor slab
    const slab = new THREE.Mesh(slabGeo, materials.concreteFloor);
    slab.position.y = yBot + DIM.SLAB_THICKNESS;
    slab.receiveShadow = true;
    root.add(slab);

    // Exterior horizontal spandrel band + stepped stainless drip flashings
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

    // 2,000-lux Radial Luminous Ceiling (光天井)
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

    // Glowing ceiling edge fascia ring (creates the iconic golden rings in Photo 2)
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

    // 24 radial 3D ceiling louver fins per floor
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * ceilRibMid, yTop - 0.27, Math.cos(a) * ceilRibMid);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      ceilRibInst.setMatrixAt(ribIdx++, dummy.matrix);
    }

    // Floor-specific 1963 interior silhouettes
    const floorGroup = new THREE.Group();
    floorGroup.position.y = yBot + DIM.SLAB_THICKNESS;

    if (f === 0) {
      // 1F: Circular cosmetics counter + 1960s Nissan sedan on turntable (Photo 8)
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
      // 2F: Nissan showroom car display + San-ai original fashion islands (Photo 8)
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
      // 3F: San-ai event & exhibition floor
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
      // 4F-5F: Mitsubishi Electric Sky Ring ("発電機からトランジスタまで") + 4F-5F curved inner stair
      if (f === 3) {
        floorGroup.add(createCurvedInnerStair(floorH, -Math.PI * 0.42, materials));
        // Scale-model turbine / generator drum silhouette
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
      // 6F-7F: Mitsubishi Electric Sky Ring ("明日の開発" — DIATONE Audio & Color TV) + 6F-7F inner stair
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
      // 8F: Tearoom "Sky Ring" — 12 perimeter cafe tables + chairs + 8F-9F curved inner stair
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
      // 9F: Observation "Sky Lobby" — perimeter handrail + delicate metallic bead curtain (金属製のスダレ式カーテン)
      const railGeo = new THREE.TorusGeometry(6.18, 0.04, 8, 48);
      railGeo.rotateX(Math.PI / 2);
      const rail = new THREE.Mesh(railGeo, materials.stainless);
      rail.position.y = 1.02;
      floorGroup.add(rail);

      // Subtle hanging metallic bead-curtain strands along portions of the 9F window arc
      const strandGeo = new THREE.CylinderGeometry(0.012, 0.012, 2.55, 4);
      const strandCount = 48;
      const strandInst = new THREE.InstancedMesh(strandGeo, materials.stainless, strandCount);
      for (let i = 0; i < strandCount; i++) {
        // Group into 4 decorative curtain swags around the cylinder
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

  // Top roof slab at 31.0 m
  const roofSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_RADIUS + 0.06, DIM.CYL_RADIUS + 0.06, 0.45, 64),
    materials.spandrelMat
  );
  roofSlab.position.y = DIM.BUILDING_HEIGHT - 0.15;
  root.add(roofSlab);

  // 3. 24-Bay Curved Glass Curtain Wall (Front Clear Glass + Rear Fire-Code Wire Glass) & T-Fin Mullions
  // Front 270 deg clear curved glass (facing Ginza 4-chome intersection)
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

  // Rear 90 deg fire-code curved wire-reinforced glass (Shinko Glass of Toyama)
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

  // 24 Compound T-Fin Stainless Steel Vertical Mullions + Recessed Dark Rubber Gaskets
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

  // Thin horizontal stainless transom rails at mid-window height on each floor
  const transomGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.02, 0.030, 6, 64);
  transomGeo.rotateX(Math.PI / 2);
  for (let f = 0; f < 9; f++) {
    const yMid = DIM.FLOOR_Y[f] + (DIM.FLOOR_Y[f + 1] - DIM.FLOOR_Y[f]) * 0.52;
    const t = new THREE.Mesh(transomGeo, materials.stainless);
    t.position.y = yMid;
    root.add(t);
  }

  // 1F Curved Entrance Portal & Stainless Door Frames (front Ginza-facing bay)
  const entranceGroup = new THREE.Group();
  const entAngle = 0.0;
  entranceGroup.position.set(Math.sin(entAngle) * (DIM.CYL_RADIUS + 0.08), 0, Math.cos(entAngle) * (DIM.CYL_RADIUS + 0.08));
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

  // 4. 3F-4F Sky Clock (リコー時計 スカイクロック — frameless ring clock on facade sash)
  const skyClockGroup = new THREE.Group();
  const clockAngle = Math.PI * 0.25;
  skyClockGroup.position.set(
    Math.sin(clockAngle) * (DIM.CYL_RADIUS + 0.26),
    DIM.FLOOR_Y[3] + 0.18,
    Math.cos(clockAngle) * (DIM.CYL_RADIUS + 0.26)
  );
  skyClockGroup.rotation.y = clockAngle;

  // Twin slender cantilever mounting struts back to the facade mullion
  const strutGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8);
  strutGeo.rotateX(Math.PI / 2);
  const strutL = new THREE.Mesh(strutGeo, materials.stainless);
  strutL.position.set(-0.68, -0.52, -0.18);
  const strutR = new THREE.Mesh(strutGeo, materials.stainless);
  strutR.position.set(0.68, -0.52, -0.18);
  skyClockGroup.add(strutL, strutR);

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.072, 12, 42), materials.stainless);
  skyClockGroup.add(ringMesh);

  const clockRimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1cc),
    emissiveIntensity: 1.35,
  });
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.026, 8, 42), clockRimMat);
  skyClockGroup.add(innerRim);

  // 12 delicate stainless hour marker pins around the frameless ring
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

  // 5. Low-rise 1F-2F Flanking Podium, Masayuki Nagare Chiseled Stone Relief Walls & Koi-korin Cats
  const flankAngles = [-Math.PI * 0.58, Math.PI * 0.58];
  for (let sideIdx = 0; sideIdx < flankAngles.length; sideIdx++) {
    const fa = flankAngles[sideIdx];
    const flank = new THREE.Group();
    flank.position.set(Math.sin(fa) * 8.15, 0, Math.cos(fa) * 8.15);
    flank.rotation.y = fa + Math.PI / 2;

    // Main low-rise stone wall mass
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 7.7, 1.45), materials.podiumStone);
    wall.position.y = 3.85;
    wall.castShadow = true;
    wall.receiveShadow = true;
    flank.add(wall);

    // Top stainless coping cap on 2F flank roof
    const coping = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.16, 1.56), materials.stainless);
    coping.position.y = 7.75;
    flank.add(coping);

    // Masayuki Nagare chiseled geometric stone relief wall panels (ground floor)
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const protrude = ((row + col) % 2 === 0) ? 0.14 : 0.06;
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.72, protrude),
          materials.nagareReliefStone
        );
        block.position.set(-1.76 + col * 0.88, 0.65 + row * 0.78, 0.72 + protrude * 0.5);
        flank.add(block);
      }
    }

    // Stepped granite plinth + Sculpted Koi-korin ("のんき" left / "ごろべえ" right)
    const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 1.05), materials.podiumStone);
    plinthBase.position.set(0, 0.09, 1.25);
    const plinthShaft = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.76), materials.nagareReliefStone);
    plinthShaft.position.set(0, 0.58, 1.25);
    const koiKorin = createKoiKorinSculpture(materials);
    koiKorin.position.set(0, 0.99, 1.25);
    koiKorin.rotation.y = sideIdx === 0 ? 0.35 : -0.35;
    flank.add(plinthBase, plinthShaft, koiKorin);

    root.add(flank);
  }

  // Ground-level stainless perimeter bollards flanking the entrance plaza
  const bollardGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.78, 10);
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue; // Keep entrance clear
    const a = i * 0.19;
    const bollard = new THREE.Mesh(bollardGeo, materials.stainless);
    bollard.position.set(Math.sin(a) * 8.0, 0.39, Math.cos(a) * 8.0);
    root.add(bollard);
  }

  // 6. Rear Utility / Ricoh Watch Clock Wing (Ashlar Stone + Recessed Window Slits + 3D Hands)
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

  // Rooftop stepped stone parapet & penthouse mechanical box
  const rearParapet = new THREE.Mesh(
    new THREE.BoxGeometry(DIM.REAR_WING_WIDTH + 0.22, 0.55, DIM.REAR_WING_DEPTH + 0.22),
    materials.spandrelMat
  );
  rearParapet.position.y = DIM.REAR_WING_HEIGHT + 0.25;
  const rearMech = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.1, 3.8), materials.darkMetal);
  rearMech.position.set(-0.8, DIM.REAR_WING_HEIGHT + 1.1, -0.6);
  rearWing.add(rearParapet, rearMech);

  // Recessed dark architectural window bands & stone horizontal reveals
  for (let y = 4.2; y < DIM.REAR_WING_HEIGHT - 8.5; y += 3.3) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(DIM.REAR_WING_WIDTH + 0.08, 0.16, DIM.REAR_WING_DEPTH + 0.08),
      materials.darkMetal
    );
    band.position.y = y;
    rearWing.add(band);

    // Side recessed window slits
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 4.2), materials.darkMetal);
    slit.position.set(-DIM.REAR_WING_WIDTH / 2 - 0.02, y + 1.35, 0);
    rearWing.add(slit);
  }

  // Iconic "RICOH WATCH" circular wall clock on upper front face (+Z) with 3D metallic hands
  const ricohClockTex = createRicohClockTexture();
  const ricohClockMat = new THREE.MeshStandardMaterial({
    map: ricohClockTex,
    transparent: true,
    roughness: 0.45,
    emissive: new THREE.Color(0xfff0d0),
    emissiveMap: ricohClockTex,
    emissiveIntensity: 0.35,
  });
  const clockY = DIM.REAR_WING_HEIGHT - 5.2;
  const clockZ = DIM.REAR_WING_DEPTH / 2 + 0.08;
  const ricohClockPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), ricohClockMat);
  ricohClockPlane.position.set(0.6, clockY, clockZ);
  rearWing.add(ricohClockPlane);

  // 3D Metallic Hands on the Ricoh Watch Wall Clock (synchronized with Sky Clock!)
  const rwHourPivot = new THREE.Group();
  rwHourPivot.position.set(0.6, clockY, clockZ + 0.06);
  const rwHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.08), materials.darkMetal);
  rwHourHand.position.y = 0.55;
  rwHourPivot.add(rwHourHand);

  const rwMinPivot = new THREE.Group();
  rwMinPivot.position.set(0.6, clockY, clockZ + 0.10);
  const rwMinHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.95, 0.08), materials.darkMetal);
  rwMinHand.position.y = 0.85;
  rwMinPivot.add(rwMinHand);

  const rwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), materials.stainless);
  rwHub.rotation.x = Math.PI / 2;
  rwHub.position.set(0.6, clockY, clockZ + 0.08);
  rearWing.add(rwHourPivot, rwMinPivot, rwHub);

  root.add(rearWing);

  // Warm interior point lights spilling golden 2,000-lux glow onto mullions & sidewalk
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
    // Synchronized motion for both the 3F-4F Sky Clock and Rear Ricoh Watch Clock (starting 0:05)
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

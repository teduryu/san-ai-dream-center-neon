import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createRicohWatch3DLetters } from '../core/geometry.js';
import {
  createTenantSignTexture,
  createCornerstonePlaqueTexture,
  createKoiKorinPlaqueTexture,
  createCompanyFlagTexture,
} from '../core/materials.js';

function createFashionMannequin(dressColorHex, materials) {
  const m = new THREE.Group();
  const dressMat = new THREE.MeshStandardMaterial({
    color: dressColorHex,
    roughness: 0.62,
    metalness: 0.06,
  });
  const formMat = new THREE.MeshStandardMaterial({
    color: 0xe8dfd2,
    roughness: 0.45,
    metalness: 0.05,
  });
  // Base stand + chrome pole
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 14), materials.stainless);
  base.position.y = 0.02;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 6), materials.stainless);
  pole.position.y = 0.44;
  // 1963 A-line flared skirt + fitted bodice + stylized head
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.64, 14), dressMat);
  skirt.position.y = 0.82;
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.42, 12), dressMat);
  bodice.position.y = 1.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), formMat);
  head.scale.set(0.88, 1.12, 0.94);
  head.position.y = 1.66;
  m.add(base, pole, skirt, bodice, head);
  return m;
}

function createCosmeticsIsland(accentHex, materials, glowMat) {
  const island = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.42, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.36, metalness: 0.22 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 0.86, 20), bodyMat);
  base.position.y = 0.43;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.032, 6, 24), accentMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.86;
  const vitrine = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.20, 20), glowMat);
  vitrine.position.y = 0.98;
  // Central branded tower / mirror riser
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.88, 12), accentMat);
  tower.position.y = 1.50;
  island.add(base, trim, vitrine, tower);
  // 4 chrome beauty-advisor stools around counter
  const seatGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10);
  const legGeo = new THREE.CylinderGeometry(0.022, 0.09, 0.56, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const sx = Math.sin(a) * 1.32;
    const sz = Math.cos(a) * 1.32;
    const leg = new THREE.Mesh(legGeo, materials.stainless);
    leg.position.set(sx, 0.28, sz);
    const seat = new THREE.Mesh(seatGeo, accentMat);
    seat.position.set(sx, 0.58, sz);
    island.add(leg, seat);
  }
  return island;
}

function createCurvedInnerStair(floorHeight, startAngle, materials, stairGlowMat) {
  const stair = new THREE.Group();
  const steps = 16;
  const rMid = 3.25;
  const halfSpan = 0.48;
  const sweep = 0.74;
  const stDummy = new THREE.Object3D();

  // Instanced treads + dark non-slip nosing strips + vertical stainless balusters (F-27)
  const treadGeo = new THREE.BoxGeometry(0.98, 0.075, 0.32);
  const nosingGeo = new THREE.BoxGeometry(0.98, 0.020, 0.05);
  const balGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.94, 5);
  const treadInst = new THREE.InstancedMesh(treadGeo, materials.concreteFloor, steps);
  const nosingInst = new THREE.InstancedMesh(nosingGeo, materials.darkMetal, steps);
  const balInst = new THREE.InstancedMesh(balGeo, materials.stainless, steps * 2);

  for (let i = 0; i < steps; i++) {
    const frac = (i + 0.5) / steps;
    const a = startAngle + frac * sweep;
    const ty = frac * floorHeight;

    stDummy.position.set(Math.sin(a) * rMid, ty, Math.cos(a) * rMid);
    stDummy.rotation.set(0, a + Math.PI / 2, 0);
    stDummy.scale.set(1, 1, 1);
    stDummy.updateMatrix();
    treadInst.setMatrixAt(i, stDummy.matrix);

    // Front non-slip tread nosing
    const na = a - 0.018;
    stDummy.position.set(Math.sin(na) * rMid, ty + 0.04, Math.cos(na) * rMid);
    stDummy.rotation.set(0, na + Math.PI / 2, 0);
    stDummy.updateMatrix();
    nosingInst.setMatrixAt(i, stDummy.matrix);

    // Inner & outer stainless balusters rising from each step to handrail
    for (let side = 0; side < 2; side++) {
      const rSide = side === 0 ? (rMid - halfSpan) : (rMid + halfSpan);
      stDummy.position.set(Math.sin(a) * rSide, ty + 0.48, Math.cos(a) * rSide);
      stDummy.rotation.set(0, 0, 0);
      stDummy.updateMatrix();
      balInst.setMatrixAt(i * 2 + side, stDummy.matrix);
    }
  }
  treadInst.instanceMatrix.needsUpdate = true;
  nosingInst.instanceMatrix.needsUpdate = true;
  balInst.instanceMatrix.needsUpdate = true;
  stair.add(treadInst, nosingInst, balInst);

  // Curved steel stringers, inner/outer handrails, and warm under-stringer step lighting
  for (const rOff of [-halfSpan, halfSpan]) {
    const r = rMid + rOff;
    const railPts = [];
    const stringerPts = [];
    for (let i = 0; i <= 12; i++) {
      const frac = i / 12;
      const a = startAngle + frac * sweep;
      railPts.push(new THREE.Vector3(Math.sin(a) * r, frac * floorHeight + 0.94, Math.cos(a) * r));
      stringerPts.push(new THREE.Vector3(Math.sin(a) * r, frac * floorHeight - 0.06, Math.cos(a) * r));
    }
    const railMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 22, 0.028, 6, false),
      materials.stainless
    );
    const stringerMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringerPts), 22, 0.055, 6, false),
      materials.darkMetal
    );
    stair.add(railMesh, stringerMesh);

    if (rOff > 0 && stairGlowMat) {
      const lightPts = stringerPts.map((p) => new THREE.Vector3(p.x, p.y - 0.055, p.z));
      const lightStrip = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lightPts), 20, 0.022, 5, false),
        stairGlowMat
      );
      stair.add(lightStrip);
    }
  }

  return stair;
}

/**
 * High-detail Masayuki Nagare crouching Norwegian dark-granite cat sculptures
 * ("ごろべえ" right / "のんき" left) with chiseled block mass, facial carving,
 * curled tail, and heart-motif collar medallion (F-23).
 */
function createKoiKorinSculpture(materials, tailSide = 1) {
  const cat = new THREE.Group();

  // Polished dark-obsidian accent material for carved eyes/nose & heart medallion
  const polishedGraniteMat = new THREE.MeshStandardMaterial({
    color: 0x1d1d21,
    roughness: 0.16,
    metalness: 0.24,
  });

  // 1. Sculpted loaf-shaped crouching granite torso with flat-seated base & subtle chiseled ridge
  const bodyGeo = new THREE.SphereGeometry(0.27, 24, 18);
  const bPos = bodyGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    let x = bPos.getX(i) * 0.90;
    let y = bPos.getY(i) * 0.84;
    let z = bPos.getZ(i) * 1.56;
    // Flatten underside cleanly onto the granite plinth
    if (y < -0.17) y = -0.17 + (y + 0.17) * 0.18;
    // Subtle organic chiseled faceting
    const facet = Math.sin(x * 26 + z * 19) * Math.cos(y * 24) * 0.005;
    bPos.setXYZ(i, x + facet, y + facet * 0.6, z);
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, materials.graniteSculpture);
  body.position.set(0, 0.19, -0.05);
  body.castShadow = true;
  cat.add(body);

  // Sculpted rear haunches flanking the torso
  const haunchGeo = new THREE.SphereGeometry(0.16, 16, 12);
  for (const sx of [-1, 1]) {
    const haunch = new THREE.Mesh(haunchGeo, materials.graniteSculpture);
    haunch.scale.set(0.75, 0.85, 1.25);
    haunch.position.set(sx * 0.15, 0.15, -0.22);
    cat.add(haunch);
  }

  // 2. Expressive chiseled cat head group (slight tilt difference between ごろべえ & のんき)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.31, 0.28);
  headGroup.rotation.z = tailSide * 0.05;
  headGroup.rotation.y = -tailSide * 0.06;

  const headGeo = new THREE.SphereGeometry(0.20, 22, 16);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i) * 1.08;
    const y = hPos.getY(i) * 0.94;
    const z = hPos.getZ(i) * 0.95;
    hPos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, materials.graniteSculpture);
  head.castShadow = true;
  headGroup.add(head);

  // Sculpted cheeks, nose bridge, nose tip, and peaceful carved eye slits
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), materials.graniteSculpture);
    cheek.scale.set(1.05, 0.78, 0.75);
    cheek.position.set(sx * 0.072, -0.045, 0.155);
    headGroup.add(cheek);

    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.020), polishedGraniteMat);
    eye.position.set(sx * 0.078, 0.032, 0.174);
    eye.rotation.z = sx * 0.14;
    headGroup.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.032, 4), polishedGraniteMat);
  nose.rotation.x = Math.PI * 0.55;
  nose.position.set(0, -0.015, 0.194);
  headGroup.add(nose);

  // Sturdy chiseled triangular ears with darker inner ear facets
  const earGeo = new THREE.ConeGeometry(0.068, 0.14, 5);
  const innerEarGeo = new THREE.ConeGeometry(0.038, 0.095, 4);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, materials.graniteSculpture);
    ear.position.set(sx * 0.115, 0.175, -0.005);
    ear.rotation.z = -sx * 0.25;
    const innerEar = new THREE.Mesh(innerEarGeo, polishedGraniteMat);
    innerEar.position.set(sx * 0.112, 0.165, 0.024);
    innerEar.rotation.z = -sx * 0.25;
    headGroup.add(ear, innerEar);
  }
  cat.add(headGroup);

  // 3. Carved Collar Band & Heart-Motif Medallion (首輪ハート模様)
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.168, 0.018, 8, 24),
    materials.koiKorinBronze
  );
  collarRing.position.set(0, 0.22, 0.20);
  collarRing.rotation.x = Math.PI * 0.36;
  cat.add(collarRing);

  const heartShape = new THREE.Shape();
  const hs = 0.038;
  heartShape.moveTo(0, -0.95 * hs);
  heartShape.bezierCurveTo(-1.15 * hs, -0.15 * hs, -1.25 * hs, 0.95 * hs, -0.45 * hs, 0.95 * hs);
  heartShape.bezierCurveTo(-0.12 * hs, 0.95 * hs, 0, 0.58 * hs, 0, 0.42 * hs);
  heartShape.bezierCurveTo(0, 0.58 * hs, 0.12 * hs, 0.95 * hs, 0.45 * hs, 0.95 * hs);
  heartShape.bezierCurveTo(1.25 * hs, 0.95 * hs, 1.15 * hs, -0.15 * hs, 0, -0.95 * hs);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  const heartMesh = new THREE.Mesh(heartGeo, materials.koiKorinBronze);
  heartMesh.position.set(0, 0.145, 0.365);
  heartMesh.rotation.x = -0.18;
  cat.add(heartMesh);

  // 4. Sculpted Curled Granite Tail wrapping around rear haunch along the flank
  const tailPts = [
    new THREE.Vector3(0, 0.12, -0.43),
    new THREE.Vector3(tailSide * 0.16, 0.10, -0.44),
    new THREE.Vector3(tailSide * 0.26, 0.08, -0.28),
    new THREE.Vector3(tailSide * 0.25, 0.07, -0.04),
    new THREE.Vector3(tailSide * 0.22, 0.065, 0.18),
  ];
  const tailCurve = new THREE.CatmullRomCurve3(tailPts);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 20, 0.052, 10, false),
    materials.graniteSculpture
  );
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), materials.graniteSculpture);
  tailTip.position.copy(tailPts[tailPts.length - 1]);
  cat.add(tailMesh, tailTip);

  // 5. Tucked Front Paws
  const pawGeo = new THREE.SphereGeometry(0.088, 12, 10);
  for (const sx of [-1, 1]) {
    const paw = new THREE.Mesh(pawGeo, materials.graniteSculpture);
    paw.scale.set(0.92, 0.54, 1.26);
    paw.position.set(sx * 0.11, 0.052, 0.38);
    cat.add(paw);
  }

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
  const animatedFlags = [];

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

  // F-27: Center Core EV Three-Sided Stainless Architraves, Floor Indicators, & Hall Light Spill
  const evIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xffeec0,
    emissive: new THREE.Color(0xffb848),
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  const evHallSpillMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffd896),
    emissiveIntensity: 0.85,
    roughness: 0.30,
  });
  const stairGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffd488),
    emissiveIntensity: 0.88,
    roughness: 0.25,
  });

  const coreDummy = new THREE.Object3D();
  const coreBandGeo = new THREE.TorusGeometry(DIM.CORE_RADIUS + 0.02, 0.035, 6, 36);
  coreBandGeo.rotateX(Math.PI / 2);
  const coreBandInst = new THREE.InstancedMesh(coreBandGeo, materials.stainless, 9);

  // EV door leaves (center-parting), 3-sided stainless architrave, floor indicator & hall light cove
  const evCount = 9 * 2;
  const evDoorLeafGeo = new THREE.BoxGeometry(0.54, 2.14, 0.08);
  const evJambGeo = new THREE.BoxGeometry(0.11, 2.28, 0.16);
  const evHeaderGeo = new THREE.BoxGeometry(1.36, 0.14, 0.18);
  const evIndBoxGeo = new THREE.BoxGeometry(0.52, 0.18, 0.09);
  const evIndGlowGeo = new THREE.BoxGeometry(0.42, 0.10, 0.04);
  const evCoveGlowGeo = new THREE.BoxGeometry(1.12, 0.055, 0.06);

  const evLeafInst = new THREE.InstancedMesh(evDoorLeafGeo, materials.darkMetal, evCount * 2);
  const evJambInst = new THREE.InstancedMesh(evJambGeo, materials.stainless, evCount * 2);
  const evHeaderInst = new THREE.InstancedMesh(evHeaderGeo, materials.stainless, evCount);
  const evIndBoxInst = new THREE.InstancedMesh(evIndBoxGeo, materials.darkMetal, evCount);
  const evIndGlowInst = new THREE.InstancedMesh(evIndGlowGeo, evIndicatorMat, evCount);
  const evCoveGlowInst = new THREE.InstancedMesh(evCoveGlowGeo, evHallSpillMat, evCount);
  const evCallBtnInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.10, 0.24, 0.05),
    evHallSpillMat,
    9
  );

  let evIdx = 0;
  for (let f = 0; f < 9; f++) {
    const fy = DIM.FLOOR_Y[f] + DIM.SLAB_THICKNESS;
    coreDummy.position.set(0, fy + 0.04, 0);
    coreDummy.rotation.set(0, 0, 0);
    coreDummy.scale.set(1, 1, 1);
    coreDummy.updateMatrix();
    coreBandInst.setMatrixAt(f, coreDummy.matrix);

    // Illuminated hall call-button plate between the two elevator shafts
    const midA = Math.PI;
    coreDummy.position.set(
      Math.sin(midA) * (DIM.CORE_RADIUS + 0.035),
      fy + 1.12,
      Math.cos(midA) * (DIM.CORE_RADIUS + 0.035)
    );
    coreDummy.rotation.set(0, midA, 0);
    coreDummy.updateMatrix();
    evCallBtnInst.setMatrixAt(f, coreDummy.matrix);

    for (let k = 0; k < 2; k++) {
      const a = Math.PI * 0.85 + k * Math.PI * 0.3;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const tanX = cosA;
      const tanZ = -sinA;
      const rDoor = DIM.CORE_RADIUS + 0.02;

      // Twin center-parting door leaves & side architrave jambs
      for (let side = 0; side < 2; side++) {
        const sgn = side === 0 ? -1 : 1;
        coreDummy.position.set(
          sinA * rDoor + tanX * (sgn * 0.285),
          fy + 1.07,
          cosA * rDoor + tanZ * (sgn * 0.285)
        );
        coreDummy.rotation.set(0, a, 0);
        coreDummy.updateMatrix();
        evLeafInst.setMatrixAt(evIdx * 2 + side, coreDummy.matrix);

        coreDummy.position.set(
          sinA * (rDoor + 0.03) + tanX * (sgn * 0.625),
          fy + 1.14,
          cosA * (rDoor + 0.03) + tanZ * (sgn * 0.625)
        );
        coreDummy.updateMatrix();
        evJambInst.setMatrixAt(evIdx * 2 + side, coreDummy.matrix);
      }

      // Top architrave header
      coreDummy.position.set(sinA * (rDoor + 0.04), fy + 2.24, cosA * (rDoor + 0.04));
      coreDummy.rotation.set(0, a, 0);
      coreDummy.updateMatrix();
      evHeaderInst.setMatrixAt(evIdx, coreDummy.matrix);

      // Floor indicator housing & glowing dial above EV header
      coreDummy.position.set(sinA * (rDoor + 0.05), fy + 2.46, cosA * (rDoor + 0.05));
      coreDummy.updateMatrix();
      evIndBoxInst.setMatrixAt(evIdx, coreDummy.matrix);

      coreDummy.position.set(sinA * (rDoor + 0.09), fy + 2.46, cosA * (rDoor + 0.09));
      coreDummy.updateMatrix();
      evIndGlowInst.setMatrixAt(evIdx, coreDummy.matrix);

      // Subtle warm hall light spill strip tucked under EV header
      coreDummy.position.set(sinA * (rDoor + 0.06), fy + 2.15, cosA * (rDoor + 0.06));
      coreDummy.updateMatrix();
      evCoveGlowInst.setMatrixAt(evIdx, coreDummy.matrix);

      evIdx++;
    }
  }
  coreBandInst.instanceMatrix.needsUpdate = true;
  evLeafInst.instanceMatrix.needsUpdate = true;
  evJambInst.instanceMatrix.needsUpdate = true;
  evHeaderInst.instanceMatrix.needsUpdate = true;
  evIndBoxInst.instanceMatrix.needsUpdate = true;
  evIndGlowInst.instanceMatrix.needsUpdate = true;
  evCoveGlowInst.instanceMatrix.needsUpdate = true;
  evCallBtnInst.instanceMatrix.needsUpdate = true;
  root.add(
    coreBandInst, evLeafInst, evJambInst, evHeaderInst,
    evIndBoxInst, evIndGlowInst, evCoveGlowInst, evCallBtnInst
  );

  // 2. Floor slabs (1F..9F), Radial 2,000-lux Luminous Ceilings, and 1963 Floor-by-Floor Interiors
  // Duplex stair opening specs: f = lower floor index (3->4, 5->6, 7->8)
  const DUPLEX_STAIRS = {
    3: { startAngle: -Math.PI * 0.42, sweep: 0.74 },
    5: { startAngle: Math.PI * 0.12, sweep: 0.74 },
    7: { startAngle: -Math.PI * 0.22, sweep: 0.74 },
  };
  const STAIR_OPEN_R_IN = 2.69;
  const STAIR_OPEN_R_OUT = 3.81;
  const STAIR_OPEN_PAD = 0.04;

  function makeStairWellHolePath(startAngle, sweep) {
    // Shape (sx, sy) maps via rotateX(+PI/2) to world (X = sx, Z = sy)
    // World angle a => X = r sin(a), Z = r cos(a) => Shape polar phi = PI/2 - a
    const phi0 = Math.PI * 0.5 - (startAngle - STAIR_OPEN_PAD);
    const phi1 = Math.PI * 0.5 - (startAngle + sweep + STAIR_OPEN_PAD);
    const hole = new THREE.Path();
    hole.moveTo(Math.cos(phi0) * STAIR_OPEN_R_OUT, Math.sin(phi0) * STAIR_OPEN_R_OUT);
    hole.absarc(0, 0, STAIR_OPEN_R_OUT, phi0, phi1, true);
    hole.lineTo(Math.cos(phi1) * STAIR_OPEN_R_IN, Math.sin(phi1) * STAIR_OPEN_R_IN);
    hole.absarc(0, 0, STAIR_OPEN_R_IN, phi1, phi0, false);
    hole.closePath();
    return hole;
  }

  function makeSlabGeoWithStairHole(stairSpec) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, DIM.CYL_INNER_RADIUS, 0, Math.PI * 2, false);
    const coreH = new THREE.Path();
    coreH.absarc(0, 0, DIM.CORE_RADIUS - 0.05, 0, Math.PI * 2, true);
    shape.holes.push(coreH);
    if (stairSpec) {
      shape.holes.push(makeStairWellHolePath(stairSpec.startAngle, stairSpec.sweep));
    }
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: DIM.SLAB_THICKNESS,
      bevelEnabled: false,
      curveSegments: 48,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  }

  function makeCeilGeoWithStairHole(stairSpec) {
    const maxR = DIM.CYL_INNER_RADIUS - 0.18;
    const minR = DIM.CORE_RADIUS + 0.22;
    let geo;
    if (!stairSpec) {
      geo = new THREE.RingGeometry(minR, maxR, 48, 2);
    } else {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, maxR, 0, Math.PI * 2, false);
      const coreH = new THREE.Path();
      coreH.absarc(0, 0, minR, 0, Math.PI * 2, true);
      shape.holes.push(coreH);
      shape.holes.push(makeStairWellHolePath(stairSpec.startAngle, stairSpec.sweep));
      geo = new THREE.ShapeGeometry(shape, 48);
    }
    const cPos = geo.attributes.position;
    const cUv = geo.attributes.uv;
    for (let i = 0; i < cPos.count; i++) {
      cUv.setXY(i, (cPos.getX(i) / (maxR * 2)) + 0.5, (cPos.getY(i) / (maxR * 2)) + 0.5);
    }
    geo.rotateX(Math.PI / 2);
    return geo;
  }

  function angleInStairOpening(a, stairSpec) {
    if (!stairSpec) return false;
    let d = a - stairSpec.startAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d >= -STAIR_OPEN_PAD && d <= stairSpec.sweep + STAIR_OPEN_PAD;
  }

  const slabGeo = makeSlabGeoWithStairHole(null);
  const ceilGeo = makeCeilGeoWithStairHole(null);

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
  const applianceEnamelMat = new THREE.MeshStandardMaterial({
    color: 0xf0f2f0,
    roughness: 0.24,
    metalness: 0.18,
  });
  const speakerGrilleMat = new THREE.MeshStandardMaterial({
    color: 0x2c2824,
    roughness: 0.86,
    metalness: 0.08,
  });
  const crtScreenMat = new THREE.MeshStandardMaterial({
    color: 0xd4eefc,
    emissive: new THREE.Color(0x9cd4f5),
    emissiveIntensity: 0.92,
    roughness: 0.18,
  });
  const showcaseGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    emissive: new THREE.Color(0xffe4b0),
    emissiveIntensity: 0.52,
    roughness: 0.22,
  });

  const ceilRibLen = (DIM.CYL_INNER_RADIUS - 0.25) - (DIM.CORE_RADIUS + 0.25);
  const ceilRibMid = (DIM.CYL_INNER_RADIUS + DIM.CORE_RADIUS) * 0.5;
  const ceilRibGeo = new THREE.BoxGeometry(0.045, 0.12, ceilRibLen);
  const ceilRibInst = new THREE.InstancedMesh(ceilRibGeo, materials.stainless, 9 * 24);
  // F-25: 4 concentric 3D aluminum louver rings per floor (36 total in 4 instanced draw calls)
  const louverRadii = [3.05, 4.15, 5.25, 6.22];
  const ceilRingInsts = louverRadii.map((lr) => new THREE.InstancedMesh(
    new THREE.CylinderGeometry(lr, lr, 0.10, 48, 1, true),
    materials.stainless,
    9
  ));
  const floorCeilTints = [
    0xffdfa0, 0xffe2a8, 0xffe0a2, // 1F-3F San-ai retail (slightly warmer)
    0xffe8ba, 0xffe6b2, 0xffead0, // 4F-6F Mitsubishi Electric showroom
    0xffe7b6, 0xffe4ae, 0xffeac4, // 7F-9F Mitsubishi Sky Ring
  ];
  const dummy = new THREE.Object3D();
  let ribIdx = 0;

  for (let f = 0; f < 9; f++) {
    const yBot = DIM.FLOOR_Y[f];
    const yTop = DIM.FLOOR_Y[f + 1];
    const floorH = yTop - yBot;

    // Upper floors of duplex pairs (5F=4, 7F=6, 9F=8) get a matching stair-well slab opening
    const upperStairSpec = DUPLEX_STAIRS[f - 1] || null;
    const floorSlabGeo = upperStairSpec ? makeSlabGeoWithStairHole(upperStairSpec) : slabGeo;
    const slab = new THREE.Mesh(floorSlabGeo, materials.concreteFloor);
    slab.position.y = yBot + DIM.SLAB_THICKNESS;
    slab.receiveShadow = true;
    root.add(slab);

    // 1F (f === 0) spandrel & flashings skip main entrance (bays 23,0: -15..+15 deg) & sub-entrance (bay 20: -60..-45 deg)
    const entSkipArcs = f === 0
      ? [
          { start: Math.PI / 12, len: (Math.PI * 19) / 12, segs: 40 },
          { start: -Math.PI / 4, len: Math.PI / 6, segs: 8 },
        ]
      : [{ start: 0, len: Math.PI * 2, segs: 48 }];

    for (const arc of entSkipArcs) {
      const spandrelGeo = new THREE.CylinderGeometry(
        DIM.CYL_RADIUS + 0.025,
        DIM.CYL_RADIUS + 0.025,
        DIM.SPANDREL_HEIGHT,
        arc.segs,
        1,
        true,
        arc.start,
        arc.len
      );
      const spandrel = new THREE.Mesh(spandrelGeo, materials.spandrelMat);
      spandrel.position.y = yBot + DIM.SPANDREL_HEIGHT * 0.5;
      root.add(spandrel);

      if (f === 0) {
        // Partial arc flashing rings for 1F
        const fPts = [];
        for (let s = 0; s <= arc.segs; s++) {
          const th = arc.start + (s / arc.segs) * arc.len;
          fPts.push(new THREE.Vector3(Math.sin(th) * (DIM.CYL_RADIUS + 0.055), 0, Math.cos(th) * (DIM.CYL_RADIUS + 0.055)));
        }
        const arcFlashGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), arc.segs, 0.028, 6, false);
        const flashTop = new THREE.Mesh(arcFlashGeo, materials.stainless);
        flashTop.position.y = yBot + DIM.SPANDREL_HEIGHT;
        const flashBot = new THREE.Mesh(arcFlashGeo, materials.stainless);
        flashBot.position.y = yBot + 0.03;
        root.add(flashTop, flashBot);
      }
    }
    if (f > 0) {
      const flashGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.055, 0.028, 6, 64);
      flashGeo.rotateX(Math.PI / 2);
      const flashTop = new THREE.Mesh(flashGeo, materials.stainless);
      flashTop.position.y = yBot + DIM.SPANDREL_HEIGHT;
      const flashBot = new THREE.Mesh(flashGeo, materials.stainless);
      flashBot.position.y = yBot + 0.03;
      root.add(flashTop, flashBot);
    }

    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e4,
      map: materials.luminousCeilingTex,
      emissive: new THREE.Color(floorCeilTints[f]),
      emissiveMap: materials.luminousCeilingTex,
      emissiveIntensity: 0.92,
      roughness: 0.32,
      side: THREE.DoubleSide,
    });
    floorCeilings.push(ceilMat);

    // Lower floors of duplex pairs (4F=3, 6F=5, 8F=7) get a matching stair-well ceiling opening
    const lowerStairSpec = DUPLEX_STAIRS[f] || null;
    const floorCeilGeo = lowerStairSpec ? makeCeilGeoWithStairHole(lowerStairSpec) : ceilGeo;
    const ceilMesh = new THREE.Mesh(floorCeilGeo, ceilMat);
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
      if (angleInStairOpening(a, lowerStairSpec)) {
        // Shorten ceiling rib to outer portion beyond stair well (r = 3.82 .. CYL_INNER_RADIUS - 0.25)
        const outerLen = (DIM.CYL_INNER_RADIUS - 0.25) - (STAIR_OPEN_R_OUT + 0.04);
        const outerMid = (DIM.CYL_INNER_RADIUS - 0.25 + STAIR_OPEN_R_OUT + 0.04) * 0.5;
        dummy.position.set(Math.sin(a) * outerMid, yTop - 0.27, Math.cos(a) * outerMid);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(1, 1, outerLen / ceilRibLen);
      } else {
        dummy.position.set(Math.sin(a) * ceilRibMid, yTop - 0.27, Math.cos(a) * ceilRibMid);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(1, 1, 1);
      }
      dummy.updateMatrix();
      ceilRibInst.setMatrixAt(ribIdx++, dummy.matrix);
    }
    for (let rIdx = 0; rIdx < ceilRingInsts.length; rIdx++) {
      const lr = louverRadii[rIdx];
      if (lowerStairSpec && lr >= STAIR_OPEN_R_IN && lr <= STAIR_OPEN_R_OUT) {
        // Hide full ring instance and place an open arc skipping the stair opening
        dummy.position.set(0, -100, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        ceilRingInsts[rIdx].setMatrixAt(f, dummy.matrix);

        const openStart = lowerStairSpec.startAngle + lowerStairSpec.sweep + STAIR_OPEN_PAD;
        const openLen = Math.PI * 2 - (lowerStairSpec.sweep + STAIR_OPEN_PAD * 2);
        const partRing = new THREE.Mesh(
          new THREE.CylinderGeometry(lr, lr, 0.10, 44, 1, true, openStart, openLen),
          materials.stainless
        );
        partRing.position.y = yTop - 0.27;
        root.add(partRing);
      } else {
        dummy.position.set(0, yTop - 0.27, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ceilRingInsts[rIdx].setMatrixAt(f, dummy.matrix);
      }
    }

    const floorGroup = new THREE.Group();
    floorGroup.position.y = yBot + DIM.SLAB_THICKNESS;

    if (f === 0) {
      // 1F (F-28): San-ai Cosmetics — Iconic central donut showcase + Shiseido & Max Factor circular counters
      const counterBaseGeo = new THREE.TorusGeometry(3.55, 0.40, 10, 36);
      counterBaseGeo.rotateX(Math.PI / 2);
      const counterBase = new THREE.Mesh(counterBaseGeo, fixtureMat);
      counterBase.position.y = 0.40;
      floorGroup.add(counterBase);

      const vitrineRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.55, 0.22, 8, 36),
        showcaseGlowMat
      );
      vitrineRing.rotation.x = Math.PI / 2;
      vitrineRing.position.y = 0.88;
      floorGroup.add(vitrineRing);

      // 36 instanced cosmetics/perfume bottle displays ringing the donut vitrine
      const bottleGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.18, 6);
      const bottleInst = new THREE.InstancedMesh(bottleGeo, materials.koiKorinBronze, 36);
      for (let b = 0; b < 36; b++) {
        const ba = (b / 36) * Math.PI * 2;
        const br = 3.55 + ((b % 3) - 1) * 0.14;
        dummy.position.set(Math.sin(ba) * br, 1.08, Math.cos(ba) * br);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 0.8 + (b % 3) * 0.22, 1);
        dummy.updateMatrix();
        bottleInst.setMatrixAt(b, dummy.matrix);
      }
      bottleInst.instanceMatrix.needsUpdate = true;
      floorGroup.add(bottleInst);

      // Shiseido (crimson) & Max Factor (gold) circular cosmetics islands flanking main entrance
      const shiseido = createCosmeticsIsland(0xb82428, materials, showcaseGlowMat);
      shiseido.position.set(Math.sin(0.55) * 5.05, 0, Math.cos(0.55) * 5.05);
      const maxFactor = createCosmeticsIsland(0xc49a3c, materials, showcaseGlowMat);
      maxFactor.position.set(Math.sin(-0.55) * 5.05, 0, Math.cos(-0.55) * 5.05);
      floorGroup.add(shiseido, maxFactor);

      // 4 smaller circular cosmetics/accessories showcases ringing rear/side quadrants
      for (const ang of [-1.62, -2.35, 1.62, 2.35]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.90, 16), fixtureMat);
        drum.position.set(Math.sin(ang) * 5.20, 0.45, Math.cos(ang) * 5.20);
        const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.22, 16), showcaseGlowMat);
        drumTop.position.set(Math.sin(ang) * 5.20, 1.00, Math.cos(ang) * 5.20);
        floorGroup.add(drum, drumTop);
      }
    } else if (f === 1) {
      // 2F (F-28): San-ai Women's Wear — 1963 Fashion Mannequins, Circular Garment Racks, & Hat Stands
      const dressPalette = [0xc22b36, 0xeadfc8, 0x243b68, 0x2c6e58, 0xd4a438, 0xb85872];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.12;
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.24, 16), fixtureMat);
        plinth.position.set(Math.sin(a) * 5.18, 0.12, Math.cos(a) * 5.18);
        const man = createFashionMannequin(dressPalette[i], materials);
        man.position.set(Math.sin(a) * 5.18, 0.24, Math.cos(a) * 5.18);
        man.rotation.y = a;
        floorGroup.add(plinth, man);
      }

      // 4 Circular Stainless Garment Racks + 40 instanced hanging garments
      const rackAngles = [0.65, 2.20, -0.65, -2.20];
      const garmentGeo = new THREE.BoxGeometry(0.06, 0.72, 0.34);
      const garmentInst = new THREE.InstancedMesh(garmentGeo, partitionMat, rackAngles.length * 10);
      let gIdx = 0;
      for (const ra of rackAngles) {
        const rx = Math.sin(ra) * 3.85;
        const rz = Math.cos(ra) * 3.85;
        const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.18, 1.38, 10), materials.stainless);
        rPost.position.set(rx, 0.69, rz);
        const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.022, 6, 20), materials.stainless);
        rRing.rotation.x = Math.PI / 2;
        rRing.position.set(rx, 1.34, rz);
        floorGroup.add(rPost, rRing);
        for (let h = 0; h < 10; h++) {
          const ha = (h / 10) * Math.PI * 2;
          dummy.position.set(rx + Math.sin(ha) * 0.56, 0.96, rz + Math.cos(ha) * 0.56);
          dummy.rotation.set(0, ha, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          garmentInst.setMatrixAt(gIdx++, dummy.matrix);
        }
      }
      garmentInst.instanceMatrix.needsUpdate = true;
      floorGroup.add(garmentInst);

      // 4 Sculpted Millinery Hat Stands (帽子スタンド)
      for (const ha of [-1.25, -0.18, 1.15, 2.65]) {
        const hx = Math.sin(ha) * 5.35;
        const hz = Math.cos(ha) * 5.35;
        const hPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.12, 1.48, 8), materials.stainless);
        hPole.position.set(hx, 0.74, hz);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.14, 12), fixtureMat);
        hat.position.set(hx, 1.50, hz);
        hat.rotation.z = 0.22;
        floorGroup.add(hPole, hat);
      }
    } else if (f === 2) {
      // 3F (F-28): San-ai Exhibition / Event Floor — Radial gallery panels, vitrine plinths & spotlight track
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        const p = new THREE.Mesh(pedestalGeo, fixtureMat);
        p.position.set(Math.sin(a) * 5.15, 0.46, Math.cos(a) * 5.15);
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.76), showcaseGlowMat);
        cube.position.set(Math.sin(a) * 5.15, 1.24, Math.cos(a) * 5.15);
        floorGroup.add(p, cube);

        const pa = a + 0.26;
        const part = new THREE.Mesh(partitionGeo, partitionMat);
        part.position.set(Math.sin(pa) * 3.85, 0.94, Math.cos(pa) * 3.85);
        part.rotation.y = pa + 0.42;
        floorGroup.add(part);
      }
      const spotTrack = new THREE.Mesh(new THREE.TorusGeometry(4.75, 0.025, 6, 48), materials.darkMetal);
      spotTrack.rotation.x = Math.PI / 2;
      spotTrack.position.y = floorH - 0.68;
      floorGroup.add(spotTrack);
    } else if (f === 3 || f === 4) {
      // 4F–5F (F-28): Mitsubishi Electric Sky Ring — Heavy Electric, Refrigerators, Washers, Fans & Air-Con
      if (f === 3) {
        floorGroup.add(createCurvedInnerStair(floorH, -Math.PI * 0.42, materials, stairGlowMat));
        // Heavy-electric turbine/generator showcase model on plinth
        const genBase = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.32, 1.45), fixtureMat);
        genBase.position.set(3.8, 0.16, 2.35);
        genBase.rotation.y = 0.5;
        const gen = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.15, 20), materials.spandrelMat);
        gen.rotation.order = 'YXZ';
        gen.rotation.set(0, 0.5, Math.PI / 2);
        gen.position.set(3.8, 1.02, 2.35);
        const statorRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.08, 8, 20), materials.koiKorinBronze);
        statorRing.position.set(3.8, 1.02, 2.35);
        statorRing.rotation.y = 0.5 + Math.PI / 2;
        floorGroup.add(genBase, gen, statorRing);

        // 1963 Mitsubishi white-enamel refrigerators, washers & retro pedestal fans
        for (let i = 0; i < 6; i++) {
          const a = -0.35 - i * 0.78;
          const ax = Math.sin(a) * 5.05;
          const az = Math.cos(a) * 5.05;
          if (i % 2 === 0) {
            // Classic 1963 rounded-top Mitsubishi refrigerator
            const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.48, 0.64), applianceEnamelMat);
            fridge.position.set(ax, 0.74, az);
            fridge.rotation.y = a;
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.06), materials.stainless);
            handle.position.set(ax + Math.sin(a) * 0.34, 1.05, az + Math.cos(a) * 0.34);
            handle.rotation.y = a;
            floorGroup.add(fridge, handle);
          } else {
            // Retro washing machine + pedestal electric fan
            const washer = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.56), applianceEnamelMat);
            washer.position.set(ax, 0.44, az);
            washer.rotation.y = a;
            const fanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.14, 0.92, 8), materials.stainless);
            fanStem.position.set(Math.sin(a + 0.16) * 5.05, 0.46, Math.cos(a + 0.16) * 5.05);
            const fanCage = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 6, 16), materials.stainless);
            fanCage.position.set(Math.sin(a + 0.16) * 5.05, 1.05, Math.cos(a + 0.16) * 5.05);
            fanCage.rotation.y = a;
            floorGroup.add(washer, fanStem, fanCage);
          }
        }
      } else {
        // 5F: Mitsubishi Air-Conditioning Consultation Floor (冷房相談室)
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          // Packaged floor-standing 1963 Daiya air conditioner unit
          const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.82, 0.54), applianceEnamelMat);
          acUnit.position.set(Math.sin(a) * 4.45, 0.91, Math.cos(a) * 4.45);
          acUnit.rotation.y = a;
          const acGrille = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.06), materials.darkMetal);
          acGrille.position.set(Math.sin(a) * 4.74, 1.54, Math.cos(a) * 4.74);
          acGrille.rotation.y = a;
          floorGroup.add(acUnit, acGrille);

          // Consultation table beside unit
          const ta = a + 0.48;
          const tbl = new THREE.Mesh(tableTopGeo, fixtureMat);
          tbl.position.set(Math.sin(ta) * 5.05, 0.74, Math.cos(ta) * 5.05);
          const leg = new THREE.Mesh(tableLegGeo, materials.darkMetal);
          leg.position.set(Math.sin(ta) * 5.05, 0.36, Math.cos(ta) * 5.05);
          floorGroup.add(tbl, leg);
        }
      }
    } else if (f === 5 || f === 6) {
      // 6F–7F (F-28): Mitsubishi Electric Sky Ring — Diatone Hi-Fi Audio (6F) & CRT TV Showroom (7F)
      if (f === 5) {
        floorGroup.add(createCurvedInnerStair(floorH, Math.PI * 0.12, materials, stairGlowMat));
        // 6F: Diatone walnut stereo consoles & floor-standing speaker pairs
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.45;
          const cx = Math.sin(a) * 4.95;
          const cz = Math.cos(a) * 4.95;
          const consoleCab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.82, 0.48), woodCabinetMat);
          consoleCab.position.set(cx, 0.54, cz);
          consoleCab.rotation.y = a;
          const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.56, 0.04), speakerGrilleMat);
          grille.position.set(Math.sin(a) * 5.19, 0.54, Math.cos(a) * 5.19);
          grille.rotation.y = a;
          floorGroup.add(consoleCab, grille);
        }
      } else {
        // 7F: 1963 Mitsubishi CRT Television & Color TV ("Carat") Showroom
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.22;
          const tx = Math.sin(a) * 4.95;
          const tz = Math.cos(a) * 4.95;
          const tvStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.56, 8), materials.darkMetal);
          tvStand.position.set(tx, 0.28, tz);
          const tvCab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 0.54), woodCabinetMat);
          tvCab.position.set(tx, 0.86, tz);
          tvCab.rotation.y = a;
          const crt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.05), crtScreenMat);
          crt.position.set(Math.sin(a) * 5.22, 0.88, Math.cos(a) * 5.22);
          crt.rotation.y = a;
          floorGroup.add(tvStand, tvCab, crt);
        }
      }
    } else if (f === 7) {
      // 8F (F-28): Mitsubishi Sky Ring Café & Lounge
      floorGroup.add(createCurvedInnerStair(floorH, -Math.PI * 0.22, materials, stairGlowMat));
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
      // 9F (F-28): Top-Floor Sky Ring Observation Gallery — Benches & Ginza Panorama Info Stands
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const loungeBench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.44, 0.56), partitionMat);
        loungeBench.position.set(Math.sin(a) * 4.75, 0.22, Math.cos(a) * 4.75);
        loungeBench.rotation.y = a;
        floorGroup.add(loungeBench);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 1.05, 8), materials.stainless);
        stand.position.set(Math.sin(a) * 5.55, 0.52, Math.cos(a) * 5.55);
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.36), showcaseGlowMat);
        plaque.position.set(Math.sin(a) * 5.55, 1.08, Math.cos(a) * 5.55);
        plaque.rotation.y = a;
        plaque.rotation.x = 0.42;
        floorGroup.add(stand, plaque);
      }
    }

    root.add(floorGroup);
  }
  ceilRibInst.instanceMatrix.needsUpdate = true;
  root.add(ceilRibInst);
  for (const ringInst of ceilRingInsts) {
    ringInst.instanceMatrix.needsUpdate = true;
    root.add(ringInst);
  }

  // F-26: Kiyoshi Ichimura's Metal-Cord "Sudare" Curtains & Perimeter Fall-Protection Guardrails (2F..9F)
  const guardR = DIM.CYL_INNER_RADIUS - 0.42;
  const guardTopGeo = new THREE.TorusGeometry(guardR, 0.028, 8, 64);
  guardTopGeo.rotateX(Math.PI / 2);
  const guardMidGeo = new THREE.TorusGeometry(guardR, 0.016, 6, 64);
  guardMidGeo.rotateX(Math.PI / 2);
  const guardPostGeo = new THREE.CylinderGeometry(0.018, 0.020, 0.96, 6);
  const guardTopInst = new THREE.InstancedMesh(guardTopGeo, materials.stainless, 8);
  const guardMidInst = new THREE.InstancedMesh(guardMidGeo, materials.stainless, 8);
  const guardPostInst = new THREE.InstancedMesh(guardPostGeo, materials.stainless, 8 * DIM.CURTAIN_BAYS);

  // Keep sudare cords clear of perimeter HVAC grilles (r = 6.53..6.75 m) & guardrails (6.40 m)
  const sudareR = DIM.CYL_INNER_RADIUS - 0.31;
  const sudareCordGeo = new THREE.CylinderGeometry(0.008, 0.008, 1.0, 4);
  const sudareTrackGeo = new THREE.TorusGeometry(sudareR, 0.018, 6, 64);
  sudareTrackGeo.rotateX(Math.PI / 2);
  const sudareTrackInst = new THREE.InstancedMesh(sudareTrackGeo, materials.stainless, 8);

  const cordsPerFloor = 6 * 12; // 6 draped bay swags x 12 metallic cords per floor
  const sudareCordInst = new THREE.InstancedMesh(sudareCordGeo, materials.stainless, 8 * cordsPerFloor);
  let gpIdx = 0;
  let scIdx = 0;

  for (let f = 1; f < 9; f++) {
    const fIdx = f - 1;
    const yBase = DIM.FLOOR_Y[f] + DIM.SLAB_THICKNESS;
    const yCeil = DIM.FLOOR_Y[f + 1] - 0.34;
    const cordH = yCeil - (yBase + 0.18);

    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(0, yBase + 0.96, 0);
    dummy.updateMatrix();
    guardTopInst.setMatrixAt(fIdx, dummy.matrix);

    dummy.position.set(0, yBase + 0.50, 0);
    dummy.updateMatrix();
    guardMidInst.setMatrixAt(fIdx, dummy.matrix);

    dummy.position.set(0, yCeil, 0);
    dummy.updateMatrix();
    sudareTrackInst.setMatrixAt(fIdx, dummy.matrix);

    for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
      const a = (i / DIM.CURTAIN_BAYS) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * guardR, yBase + 0.48, Math.cos(a) * guardR);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      guardPostInst.setMatrixAt(gpIdx++, dummy.matrix);
    }

    // 6 partially drawn metal-cord sudare curtain swags rotated naturally per floor
    const floorPhase = f * 0.42;
    for (let swag = 0; swag < 6; swag++) {
      const swagStart = floorPhase + (swag / 6) * Math.PI * 2;
      for (let c = 0; c < 12; c++) {
        const a = swagStart + c * 0.036;
        dummy.position.set(Math.sin(a) * sudareR, yBase + 0.18 + cordH * 0.5, Math.cos(a) * sudareR);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, cordH, 1);
        dummy.updateMatrix();
        sudareCordInst.setMatrixAt(scIdx++, dummy.matrix);
      }
    }
  }
  guardTopInst.instanceMatrix.needsUpdate = true;
  guardMidInst.instanceMatrix.needsUpdate = true;
  guardPostInst.instanceMatrix.needsUpdate = true;
  sudareTrackInst.instanceMatrix.needsUpdate = true;
  sudareCordInst.instanceMatrix.needsUpdate = true;
  root.add(guardTopInst, guardMidInst, guardPostInst, sudareTrackInst, sudareCordInst);

  const roofSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_RADIUS + 0.06, DIM.CYL_RADIUS + 0.06, 0.45, 64),
    materials.spandrelMat
  );
  roofSlab.position.y = DIM.BUILDING_HEIGHT - 0.15;
  root.add(roofSlab);

  // 3. 24-Bay Curved Glass Curtain Wall & Compound T-Fin Mullions
  // 24-bay aligned curved glass (18 front tempered bays + 6 rear Shinko wired bays, F-07)
  // Upper floors (2F..9F): continuous front curved glass
  const upperH = (DIM.BUILDING_HEIGHT - 0.2) - DIM.FLOOR_Y[1];
  const frontGlassGeo = new THREE.CylinderGeometry(
    DIM.CYL_GLASS_RADIUS,
    DIM.CYL_GLASS_RADIUS,
    upperH,
    54,
    8,
    true,
    -Math.PI * 0.75,
    Math.PI * 1.5
  );
  const frontGlass = new THREE.Mesh(frontGlassGeo, materials.glassCurtain);
  frontGlass.position.y = DIM.FLOOR_Y[1] + upperH * 0.5;
  frontGlass.renderOrder = 2;
  root.add(frontGlass);

  // 1F front curved glass split around main entrance (-15..+15 deg) & sub-entrance (-60..-45 deg)
  const g1fH = DIM.FLOOR_Y[1] - 0.2;
  const g1fArcs = [
    { start: -Math.PI * 0.75, len: (Math.PI * 5) / 12, segs: 15 },
    { start: -Math.PI * 0.25, len: Math.PI / 6, segs: 6 },
    { start: Math.PI / 12, len: (Math.PI * 2) / 3, segs: 24 },
  ];
  for (const ga of g1fArcs) {
    const g1f = new THREE.Mesh(
      new THREE.CylinderGeometry(DIM.CYL_GLASS_RADIUS, DIM.CYL_GLASS_RADIUS, g1fH, ga.segs, 1, true, ga.start, ga.len),
      materials.glassCurtain
    );
    g1f.position.y = 0.2 + g1fH * 0.5;
    g1f.renderOrder = 2;
    root.add(g1f);
  }
  // Transom glass above 1F main entrance header (y = 2.95..4.20) & sub-entrance header (y = 2.70..4.20)
  const mainTransomGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_GLASS_RADIUS, DIM.CYL_GLASS_RADIUS, DIM.FLOOR_Y[1] - 2.95, 6, 1, true, -Math.PI / 12, Math.PI / 6),
    materials.glassCurtain
  );
  mainTransomGlass.position.y = (2.95 + DIM.FLOOR_Y[1]) * 0.5;
  mainTransomGlass.renderOrder = 2;
  const subTransomGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.CYL_GLASS_RADIUS, DIM.CYL_GLASS_RADIUS, DIM.FLOOR_Y[1] - 2.70, 3, 1, true, -Math.PI / 3, Math.PI / 12),
    materials.glassCurtain
  );
  subTransomGlass.position.y = (2.70 + DIM.FLOOR_Y[1]) * 0.5;
  subTransomGlass.renderOrder = 2;
  root.add(mainTransomGlass, subTransomGlass);

  // 6 of 24 bays (135..225 deg) use fire-code Shinko wired glass, mating flush with the 18-bay frontGlass (-135..+135 deg)
  // while spanning the rear service wing behind the cylinder's back-right shoulder (REAR_WING_OFFSET_X/Z).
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

  // F-21a: Extruded Compound Stainless Curtain-Wall Mullions (instanced to save 68 draw calls)
  const mCoreGeo = new THREE.BoxGeometry(0.11, DIM.BUILDING_HEIGHT, 0.16);
  const mFinGeo = new THREE.BoxGeometry(0.042, DIM.BUILDING_HEIGHT, 0.24);
  const mGasketGeo = new THREE.BoxGeometry(0.15, DIM.BUILDING_HEIGHT, 0.06);
  const mNoseGeo = new THREE.BoxGeometry(0.062, DIM.BUILDING_HEIGHT, 0.036);

  const mCoreInst = new THREE.InstancedMesh(mCoreGeo, materials.stainless, DIM.CURTAIN_BAYS);
  const mFinInst = new THREE.InstancedMesh(mFinGeo, materials.stainless, DIM.CURTAIN_BAYS);
  const mGaskInst = new THREE.InstancedMesh(mGasketGeo, materials.gasketRubber, DIM.CURTAIN_BAYS);
  const mNoseInst = new THREE.InstancedMesh(mNoseGeo, materials.stainless, DIM.CURTAIN_BAYS);
  mCoreInst.castShadow = true;

  for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
    const a = (i / DIM.CURTAIN_BAYS) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    // Mullion i = 0 (a = 0 deg) starts above 1F main entrance portal (y = FLOOR_Y[1])
    const mYBot = i === 0 ? DIM.FLOOR_Y[1] : 0;
    const mScaleY = (DIM.BUILDING_HEIGHT - mYBot) / DIM.BUILDING_HEIGHT;
    const mCenterY = (DIM.BUILDING_HEIGHT + mYBot) * 0.5;

    dummy.scale.set(1, mScaleY, 1);
    dummy.rotation.set(0, a, 0);

    dummy.position.set(sinA * (DIM.CYL_RADIUS - 0.02), mCenterY, cosA * (DIM.CYL_RADIUS - 0.02));
    dummy.updateMatrix();
    mCoreInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sinA * (DIM.CYL_RADIUS + 0.06), mCenterY, cosA * (DIM.CYL_RADIUS + 0.06));
    dummy.updateMatrix();
    mFinInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sinA * (DIM.CYL_GLASS_RADIUS + 0.01), mCenterY, cosA * (DIM.CYL_GLASS_RADIUS + 0.01));
    dummy.updateMatrix();
    mGaskInst.setMatrixAt(i, dummy.matrix);

    // Outer extruded T-cap nosing lip on each vertical fin
    dummy.position.set(sinA * (DIM.CYL_RADIUS + 0.175), mCenterY, cosA * (DIM.CYL_RADIUS + 0.175));
    dummy.updateMatrix();
    mNoseInst.setMatrixAt(i, dummy.matrix);
  }
  mCoreInst.instanceMatrix.needsUpdate = true;
  mFinInst.instanceMatrix.needsUpdate = true;
  mGaskInst.instanceMatrix.needsUpdate = true;
  mNoseInst.instanceMatrix.needsUpdate = true;
  root.add(mCoreInst, mFinInst, mGaskInst, mNoseInst);

  // Horizontal mid-floor transoms & sloped stainless water-drip sill flashings (水切り, F-21a)
  const dripMat = materials.stainless.clone();
  dripMat.side = THREE.DoubleSide;
  const transomGeo = new THREE.TorusGeometry(DIM.CYL_RADIUS + 0.02, 0.030, 6, 64);
  transomGeo.rotateX(Math.PI / 2);
  const dripRingGeo = new THREE.CylinderGeometry(
    DIM.CYL_RADIUS + 0.04,
    DIM.CYL_RADIUS + 0.115,
    0.048,
    64,
    1,
    true
  );
  // Full 360-deg transoms & drips for 2F..9F (8 floors); 1F uses entrance-cleared arcs
  // Positioned at +0.056 above spandrel top so drip clears flashTop (+0.028) without interpenetration
  const transomInst = new THREE.InstancedMesh(transomGeo, materials.stainless, 8);
  const dripInst = new THREE.InstancedMesh(dripRingGeo, dripMat, 8);
  for (let f = 1; f < 9; f++) {
    const yMid = DIM.FLOOR_Y[f] + (DIM.FLOOR_Y[f + 1] - DIM.FLOOR_Y[f]) * 0.52;
    dummy.position.set(0, yMid, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    transomInst.setMatrixAt(f - 1, dummy.matrix);

    dummy.position.set(0, DIM.FLOOR_Y[f] + DIM.SPANDREL_HEIGHT + 0.056, 0);
    dummy.updateMatrix();
    dripInst.setMatrixAt(f - 1, dummy.matrix);
  }
  transomInst.instanceMatrix.needsUpdate = true;
  dripInst.instanceMatrix.needsUpdate = true;
  root.add(transomInst, dripInst);

  // 1F partial drip & transom arcs skipping main entrance (-15..+15 deg) & sub-entrance (-60..-45 deg)
  const y1fMid = DIM.FLOOR_Y[0] + (DIM.FLOOR_Y[1] - DIM.FLOOR_Y[0]) * 0.52;
  for (const arc of [
    { start: Math.PI / 12, len: (Math.PI * 19) / 12, segs: 40 },
    { start: -Math.PI / 4, len: Math.PI / 6, segs: 8 },
  ]) {
    const drip1f = new THREE.Mesh(
      new THREE.CylinderGeometry(DIM.CYL_RADIUS + 0.04, DIM.CYL_RADIUS + 0.115, 0.048, arc.segs, 1, true, arc.start, arc.len),
      dripMat
    );
    drip1f.position.y = DIM.FLOOR_Y[0] + DIM.SPANDREL_HEIGHT + 0.056;
    const tPts = [];
    for (let s = 0; s <= arc.segs; s++) {
      const th = arc.start + (s / arc.segs) * arc.len;
      tPts.push(new THREE.Vector3(Math.sin(th) * (DIM.CYL_RADIUS + 0.02), y1fMid, Math.cos(th) * (DIM.CYL_RADIUS + 0.02)));
    }
    const trans1f = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), arc.segs, 0.030, 6, false),
      materials.stainless
    );
    root.add(drip1f, trans1f);
  }

  // F-21b: 24-Segment Precast Concrete (PC) Slab Radial Joints (PC24分割スラブ目地)
  const slabJointRIn = DIM.CORE_RADIUS + 0.02;
  const slabJointROut = DIM.CYL_INNER_RADIUS - 0.04;
  const slabJointLen = slabJointROut - slabJointRIn;
  const slabJointMid = (slabJointROut + slabJointRIn) * 0.5;
  const stairClearRIn = STAIR_OPEN_R_OUT + 0.02; // 3.83 m — clears duplex stairwell opening
  const shortJointLen = slabJointROut - stairClearRIn;
  const shortJointMid = (slabJointROut + stairClearRIn) * 0.5;
  const slabJointGeo = new THREE.BoxGeometry(0.028, 0.014, slabJointLen);
  const slabJointInst = new THREE.InstancedMesh(slabJointGeo, materials.darkMetal, 9 * DIM.CURTAIN_BAYS);
  let sjIdx = 0;
  for (let f = 0; f < 9; f++) {
    const jy = DIM.FLOOR_Y[f] + DIM.SLAB_THICKNESS + 0.007;
    const stairBelow = f > 0 ? DUPLEX_STAIRS[f - 1] : null;
    for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
      const a = (i / DIM.CURTAIN_BAYS) * Math.PI * 2;
      const crossesStair = stairBelow && angleInStairOpening(a, stairBelow);
      const midR = crossesStair ? shortJointMid : slabJointMid;
      const scaleZ = crossesStair ? shortJointLen / slabJointLen : 1;
      dummy.position.set(Math.sin(a) * midR, jy, Math.cos(a) * midR);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, 1, scaleZ);
      dummy.updateMatrix();
      slabJointInst.setMatrixAt(sjIdx++, dummy.matrix);
    }
  }
  slabJointInst.instanceMatrix.needsUpdate = true;
  root.add(slabJointInst);

  // F-21c: Perimeter Floor HVAC Air-Conditioning Diffuser Grilles (ペリメーター空調吹出口, 1F..9F)
  const hvacBoxGeo = new THREE.BoxGeometry(1.24, 0.15, 0.22);
  const hvacSlotGeo = new THREE.BoxGeometry(1.16, 0.022, 0.14);
  const hvacPlacements = [];
  const hvacR = DIM.CYL_INNER_RADIUS - 0.18;
  for (let f = 0; f < 9; f++) {
    const hy = DIM.FLOOR_Y[f] + DIM.SLAB_THICKNESS + 0.075;
    for (let i = 0; i < DIM.CURTAIN_BAYS; i++) {
      // Leave 1F main entrance (bays 23, 0) & sub-entrance (bay 20) unobstructed
      if (f === 0 && (i === 0 || i === 23 || i === 20)) continue;
      const a = ((i + 0.5) / DIM.CURTAIN_BAYS) * Math.PI * 2;
      hvacPlacements.push({ a, hy });
    }
  }
  const hvacBoxInst = new THREE.InstancedMesh(hvacBoxGeo, materials.stainless, hvacPlacements.length);
  const hvacSlotInst = new THREE.InstancedMesh(hvacSlotGeo, materials.darkMetal, hvacPlacements.length);
  for (let k = 0; k < hvacPlacements.length; k++) {
    const { a, hy } = hvacPlacements[k];
    dummy.position.set(Math.sin(a) * hvacR, hy, Math.cos(a) * hvacR);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hvacBoxInst.setMatrixAt(k, dummy.matrix);

    dummy.position.set(Math.sin(a) * hvacR, hy + 0.076, Math.cos(a) * hvacR);
    dummy.updateMatrix();
    hvacSlotInst.setMatrixAt(k, dummy.matrix);
  }
  hvacBoxInst.instanceMatrix.needsUpdate = true;
  hvacSlotInst.instanceMatrix.needsUpdate = true;
  root.add(hvacBoxInst, hvacSlotInst);

  // F-20: 1F Curved Entrance Portal, Tempered Glass Sliding Doors, Floor Track/Mat,
  // Glass Vestibule (風除室), Automatic Door Mechanism, & Sub-Entrance (サブ出入口)
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4ecee,
    metalness: 0.08,
    roughness: 0.06,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const entMatFloorMat = new THREE.MeshStandardMaterial({
    color: 0x26282b,
    roughness: 0.92,
    metalness: 0.05,
  });
  const vestibuleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7e2,
    emissive: new THREE.Color(0xffe0a0),
    emissiveIntensity: 0.95,
    roughness: 0.28,
  });
  const safetyBandMat = new THREE.MeshStandardMaterial({
    color: 0xeef4f6,
    roughness: 0.55,
    metalness: 0.10,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  const entranceGroup = new THREE.Group();
  entranceGroup.position.set(0, 0, DIM.CYL_RADIUS + 0.08);

  // Automatic door header housing (自動ドア機構) with sensor bar & downlights
  const entHeader = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.34, 0.62), materials.stainless);
  entHeader.position.set(0, 2.78, 0.14);
  const autoSensorBar = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.09, 0.06), materials.darkMetal);
  autoSensorBar.position.set(0, 2.74, 0.46);
  const entJambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.38), materials.stainless);
  entJambL.position.set(-1.59, 1.375, 0.08);
  const entJambR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.38), materials.stainless);
  entJambR.position.set(1.59, 1.375, 0.08);
  // Stainless return cheeks bridging portal jambs (±1.66 m) flush to ±15 deg curtain mullions (±1.838 m)
  const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.75, 0.30), materials.stainless);
  cheekL.position.set(-1.76, 1.375, -0.02);
  const cheekR = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.75, 0.30), materials.stainless);
  cheekR.position.set(1.76, 1.375, -0.02);
  entranceGroup.add(entHeader, autoSensorBar, entJambL, entJambR, cheekL, cheekR);

  // 2 central sliding tempered glass door panels + 2 fixed sidelight panels
  const doorPanels = [
    { x: -1.16, w: 0.72, z: 0.06, isSlide: false },
    { x: -0.40, w: 0.78, z: 0.12, isSlide: true },
    { x: 0.40, w: 0.78, z: 0.12, isSlide: true },
    { x: 1.16, w: 0.72, z: 0.06, isSlide: false },
  ];
  for (const dp of doorPanels) {
    const gPane = new THREE.Mesh(new THREE.BoxGeometry(dp.w, 2.16, 0.018), doorGlassMat);
    gPane.position.set(dp.x, 1.46, dp.z);
    gPane.renderOrder = 3;
    const topShoe = new THREE.Mesh(new THREE.BoxGeometry(dp.w + 0.02, 0.08, 0.045), materials.stainless);
    topShoe.position.set(dp.x, 2.57, dp.z);
    const botKick = new THREE.Mesh(new THREE.BoxGeometry(dp.w + 0.02, 0.15, 0.045), materials.stainless);
    botKick.position.set(dp.x, 0.443, dp.z);
    const band = new THREE.Mesh(new THREE.BoxGeometry(dp.w - 0.04, 0.055, 0.024), safetyBandMat);
    band.position.set(dp.x, 1.18, dp.z);
    band.renderOrder = 4;
    entranceGroup.add(gPane, topShoe, botKick, band);
  }
  const doorHandleL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), materials.stainless);
  doorHandleL.position.set(-0.14, 1.18, 0.18);
  const doorHandleR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), materials.stainless);
  doorHandleR.position.set(0.14, 1.18, 0.18);
  entranceGroup.add(doorHandleL, doorHandleR);

  // Granitic threshold step bridging sitePlinth (0.14 m) to 1F slab (r = 6.82 m, y = 0.34 m), track & ribbed mat
  const entStep = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.20, 0.88), materials.rearStone);
  entStep.position.set(0, 0.24, 0.08);
  const floorTrack = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.024, 0.24), materials.stainless);
  floorTrack.position.set(0, 0.352, 0.10);
  const entMatFloor = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.022, 1.48), entMatFloorMat);
  entMatFloor.position.set(0, 0.354, -0.76);
  entranceGroup.add(entStep, floorTrack, entMatFloor);

  // Glass Vestibule (風除室) extending 1.55 m inward & meeting outer frame at z = +0.06 m
  const vestDepth = 1.55;
  const sideDepth = vestDepth + 0.06;
  const sideMidZ = (-vestDepth + 0.06) * 0.5;
  for (const sx of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.30, sideDepth), doorGlassMat);
    sideGlass.position.set(sx * 1.54, 1.52, sideMidZ);
    sideGlass.renderOrder = 3;
    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, sideDepth), materials.stainless);
    sideTop.position.set(sx * 1.54, 2.66, sideMidZ);
    const sideBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, sideDepth), materials.stainless);
    sideBot.position.set(sx * 1.54, 0.40, sideMidZ);
    entranceGroup.add(sideGlass, sideTop, sideBot);
  }
  const vestCeil = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.08, vestDepth), vestibuleGlowMat);
  vestCeil.position.set(0, 2.68, -vestDepth * 0.5);
  const innerHeader = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.22, 0.16), materials.stainless);
  innerHeader.position.set(0, 2.68, -vestDepth);
  for (const sx of [-1, 1]) {
    const ij = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.65, 0.14), materials.stainless);
    ij.position.set(sx * 1.52, 1.35, -vestDepth);
    const iDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.20, 0.018), doorGlassMat);
    iDoor.position.set(sx * 0.92, 1.46, -vestDepth);
    iDoor.renderOrder = 3;
    entranceGroup.add(ij, iDoor);
  }
  entranceGroup.add(vestCeil, innerHeader);

  // F-22a: Main Entrance Illuminated Fascia Sign ("三愛ドリームセンター / SAN-AI DREAM CENTER")
  const mainSignTex = createTenantSignTexture({
    title: '三愛ドリームセンター',
    subtitle: 'SAN-AI DREAM CENTER',
    bg: '#fbf5e8',
    fg: '#1b1714',
    accent: '#c62828',
  });
  const mainSignMat = new THREE.MeshStandardMaterial({
    map: mainSignTex,
    emissive: new THREE.Color(0xfff0d4),
    emissiveMap: mainSignTex,
    emissiveIntensity: 0.72,
    roughness: 0.28,
  });
  const mainSignBox = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.62, 0.16), materials.stainless);
  mainSignBox.position.set(0, 3.26, 0.26);
  const mainSignFace = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 0.54), mainSignMat);
  mainSignFace.position.set(0, 3.26, 0.345);
  for (const sx of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.26), materials.stainless);
    strut.position.set(sx * 1.10, 3.26, 0.08);
    entranceGroup.add(strut);
  }
  entranceGroup.add(mainSignBox, mainSignFace);
  root.add(entranceGroup);

  // F-20b: Sub-Entrance Portal on Chuo-dori side (centered cleanly on bay 20, theta = -52.5 deg)
  const subAng = (-52.5 * Math.PI) / 180;
  const subEntGroup = new THREE.Group();
  subEntGroup.position.set(Math.sin(subAng) * (DIM.CYL_RADIUS + 0.06), 0, Math.cos(subAng) * (DIM.CYL_RADIUS + 0.06));
  subEntGroup.rotation.y = subAng;
  const subHeader = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 0.38), materials.stainless);
  subHeader.position.set(0, 2.58, 0.06);
  for (const sx of [-1, 1]) {
    const sj = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.58, 0.28), materials.stainless);
    sj.position.set(sx * 0.84, 1.29, 0.04);
    const sd = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.08, 0.018), doorGlassMat);
    sd.position.set(sx * 0.39, 1.41, 0.06);
    sd.renderOrder = 3;
    const sk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.04), materials.stainless);
    sk.position.set(sx * 0.39, 0.43, 0.06);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 8), materials.stainless);
    sh.position.set(sx * 0.10, 1.12, 0.12);
    subEntGroup.add(sj, sd, sk, sh);
  }
  const subStep = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.20, 0.80), materials.rearStone);
  subStep.position.set(0, 0.24, 0.05);
  const subTrack = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.022, 0.22), materials.stainless);
  subTrack.position.set(0, 0.352, 0.05);
  const subMat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.02, 0.26), entMatFloorMat);
  subMat.position.set(0, 0.354, 0.30);
  subEntGroup.add(subHeader, subStep, subTrack, subMat);
  root.add(subEntGroup);

  // F-22b: 1F Interior Illuminated Tenant Window Signs ("三愛化粧品 / SHISEIDO • MAX FACTOR")
  const tenantSignSpecs = [
    { ang: 0.48, title: '三愛化粧品', subtitle: 'SHISEIDO • MAX FACTOR', accent: '#c62828' },
    { ang: -0.48, title: '三愛ドリームコーナー', subtitle: 'SAN-AI COSMETICS & GIFT', accent: '#1e4e8c' },
  ];
  const tenantSignMats = [];
  for (const ts of tenantSignSpecs) {
    const tTex = createTenantSignTexture({
      title: ts.title,
      subtitle: ts.subtitle,
      bg: '#fff9ec',
      fg: '#1a1816',
      accent: ts.accent,
    });
    const tMat = new THREE.MeshStandardMaterial({
      map: tTex,
      emissive: new THREE.Color(0xfff0cc),
      emissiveMap: tTex,
      emissiveIntensity: 0.78,
      roughness: 0.25,
    });
    tenantSignMats.push(tMat);
    const tGroup = new THREE.Group();
    const tr = DIM.CYL_INNER_RADIUS - 0.32;
    tGroup.position.set(Math.sin(ts.ang) * tr, 2.86, Math.cos(ts.ang) * tr);
    tGroup.rotation.y = ts.ang;
    const tBox = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 0.12), materials.stainless);
    const tFace = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 0.42), tMat);
    tFace.position.z = 0.065;
    // Two slim stainless ceiling hanger rods
    for (const hx of [-0.82, 0.82]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), materials.stainless);
      rod.position.set(hx, 0.68, 0);
      tGroup.add(rod);
    }
    tGroup.add(tBox, tFace);
    root.add(tGroup);
  }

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

    // Main 4-story structural backing wall (height = 14.4 m); inner end inset so rear corner stays outside CYL_GLASS_RADIUS (r_min >= 7.06 m)
    const wallInset = 0.52;
    const backingLen = wingLen - wallInset;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(backingLen, wingH, wingThk), materials.rearStone);
    wall.position.set(dir * (wallInset + backingLen * 0.5), wingH / 2, -wingThk * 0.5);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wg.add(wall);

    // Top bronze parapet coping at 4F roof line (y = 14.46 m), inset to clear curved curtain glass
    const copingInset = 0.56;
    const copingLen = (wingLen + 0.07) - copingInset;
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(copingLen, 0.20, wingThk + 0.16),
      materials.koiKorinBronze
    );
    coping.position.set(dir * (copingInset + copingLen * 0.5), wingH + 0.06, -wingThk * 0.5);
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

    // F-24: Outer vertical stainless flagpole with finial, pulley truck, halyard rope, cleat, & toggleable company flag
    const poleH = 4.05;
    const poleX = dir * (wingLen - 0.32);
    const poleZ = -wingThk * 0.5;
    const flagpole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.048, poleH, 10),
      materials.stainless
    );
    flagpole.position.set(poleX, wingH + poleH / 2, poleZ);

    const poleBaseFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.115, 0.14, 12),
      materials.koiKorinBronze
    );
    poleBaseFlange.position.set(poleX, wingH + 0.20, poleZ);

    const finialMat = new THREE.MeshStandardMaterial({
      color: 0xd9b35a,
      metalness: 0.88,
      roughness: 0.22,
    });
    const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), finialMat);
    finialBall.position.set(poleX, wingH + poleH + 0.09, poleZ);
    const pulleyTruck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 10), materials.stainless);
    pulleyTruck.position.set(poleX, wingH + poleH - 0.03, poleZ);

    // Dual halyard ropes (ロープ) & stainless tie-off cleat
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d6, roughness: 0.85, metalness: 0.05 });
    const ropeLen = poleH - 1.05;
    const ropeGeo = new THREE.CylinderGeometry(0.006, 0.006, ropeLen, 5);
    const ropeA = new THREE.Mesh(ropeGeo, ropeMat);
    ropeA.position.set(poleX + dir * 0.052, wingH + 1.02 + ropeLen * 0.5, poleZ);
    const ropeB = new THREE.Mesh(ropeGeo, ropeMat);
    ropeB.position.set(poleX + dir * 0.072, wingH + 1.02 + ropeLen * 0.5, poleZ);
    const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), materials.stainless);
    cleat.position.set(poleX + dir * 0.055, wingH + 1.05, poleZ);

    // Toggleable animated company flag (San-ai on right wing, Mitsubishi Electric on left wing)
    const flagW = 1.56;
    const flagH = 1.02;
    const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 16, 8);
    // Anchor hoist edge at x = 0 so flag extends cleanly outward in +dir X
    flagGeo.translate(dir * (flagW * 0.5), 0, 0);
    const flagTex = createCompanyFlagTexture(dir > 0 ? 'sanai' : 'mitsubishi');
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(poleX + dir * 0.065, wingH + poleH - 0.68, poleZ);
    flagMesh.castShadow = true;
    animatedFlags.push({ mesh: flagMesh, dir, flagW });

    wg.add(flagpole, poleBaseFlange, finialBall, pulleyTruck, ropeA, ropeB, cleat, flagMesh);

    // F-23: Granite pedestal + engraved bronze plaque + high-detail Koi-korin cat ("ごろべえ" right / "のんき" left)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 1.15), materials.rearStone);
    plinth.position.set(dir * 2.15, 0.19, 0.85);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 1.21), materials.podiumStone);
    plinthCap.position.set(dir * 2.15, 0.385, 0.85);

    const catTitle = dir > 0 ? 'ごろべえ' : 'のんき';
    const catRoman = dir > 0 ? 'GOROBEE' : 'NONKI';
    const plaqueTex = createKoiKorinPlaqueTexture(catTitle, catRoman);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      metalness: 0.58,
      roughness: 0.34,
    });
    const nameplate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.03), materials.koiKorinBronze);
    nameplate.position.set(dir * 2.15, 0.22, 1.43);
    const nameplateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.13), plaqueMat);
    nameplateFace.position.set(dir * 2.15, 0.22, 1.448);

    const cat = createKoiKorinSculpture(materials, dir);
    cat.position.set(dir * 2.15, 0.41, 0.85);
    cat.rotation.y = -dir * 0.22;
    wg.add(plinth, plinthCap, nameplate, nameplateFace, cat);

    return wg;
  }

  const rightWing = buildFoldingScreenWing(1);
  const leftWing = buildFoldingScreenWing(-1);

  // F-22c: Architectural Credit Plaque (建築銘板) & Cornerstone Plaque (定礎板) on right wing wall
  const archPlaqueTex = createCornerstonePlaqueTexture('architectural');
  const cornerPlaqueTex = createCornerstonePlaqueTexture('cornerstone');
  const archPlaqueMat = new THREE.MeshStandardMaterial({
    map: archPlaqueTex,
    metalness: 0.55,
    roughness: 0.35,
  });
  const cornerPlaqueMat = new THREE.MeshStandardMaterial({
    map: cornerPlaqueTex,
    metalness: 0.35,
    roughness: 0.28,
  });
  const plaqueBezelGeo = new THREE.BoxGeometry(0.68, 0.44, 0.04);
  const plaqueFaceGeo = new THREE.PlaneGeometry(0.64, 0.40);

  const archBezel = new THREE.Mesh(plaqueBezelGeo, materials.koiKorinBronze);
  archBezel.position.set(0.62, 1.38, 0.13);
  const archFace = new THREE.Mesh(plaqueFaceGeo, archPlaqueMat);
  archFace.position.set(0.62, 1.38, 0.155);

  const cornerBezel = new THREE.Mesh(plaqueBezelGeo, materials.koiKorinBronze);
  cornerBezel.position.set(0.62, 0.72, 0.13);
  const cornerFace = new THREE.Mesh(plaqueFaceGeo, cornerPlaqueMat);
  cornerFace.position.set(0.62, 0.72, 0.155);

  rightWing.add(archBezel, archFace, cornerBezel, cornerFace);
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
  // Perched upright ON TOP of the 3F-4F triangular canopy (canopy top y = 11.30 m, clock center y = 12.50 m),
  // backed by the 4th-floor tier (11.1..14.4 m) of the right bronze-mirror wing wall,
  // angled at +30 deg toward Harumi-dori & Wako (matching 7.pdf top-right & 4.pdf aerial!).
  const skyClockGroup = new THREE.Group();
  skyClockGroup.position.set(1.85, DIM.FLOOR_Y[3] + 1.40, 0.62);

  const clockPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 10), materials.stainless);
  clockPedestal.position.y = -1.09;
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

  const rwW = DIM.REAR_WING_WIDTH;
  const rwH = DIM.REAR_WING_HEIGHT;
  const rwD = DIM.REAR_WING_DEPTH;
  const halfW = rwW * 0.5;
  const halfD = rwD * 0.5;

  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(rwW, rwH, rwD),
    materials.rearStone
  );
  rearBody.position.y = rwH / 2;
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  rearWing.add(rearBody);

  // Shared materials for F-17 / F-18 / F-19 rear tower & penthouse architectural details
  const slitGlassMat = new THREE.MeshStandardMaterial({
    color: 0x182430,
    metalness: 0.72,
    roughness: 0.16,
    emissive: new THREE.Color(0x3a3222),
    emissiveIntensity: 0.22,
  });
  const fireRedMat = new THREE.MeshStandardMaterial({
    color: 0xb81d18,
    metalness: 0.35,
    roughness: 0.38,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29b42,
    metalness: 0.85,
    roughness: 0.28,
  });
  const galvSteelMat = new THREE.MeshStandardMaterial({
    color: 0x7e858c,
    metalness: 0.65,
    roughness: 0.42,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0x5c6268,
    metalness: 0.55,
    roughness: 0.48,
  });
  // Fire-code emergency signage (exit & fire-alarm lamps) intentionally stays lit in day/dusk/night
  const exitLampMat = new THREE.MeshStandardMaterial({
    color: 0xd8f8dc,
    emissive: new THREE.Color(0x66e088),
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const fireLampMat = new THREE.MeshStandardMaterial({
    color: 0xff5a4a,
    emissive: new THREE.Color(0xff2818),
    emissiveIntensity: 1.10,
    roughness: 0.22,
  });

  // F-17a: Floor-by-floor slit windows on +X (staircase landings) & -Z (service shaft), 2F..9F
  const rwDummy = new THREE.Object3D();
  const slitWinFrameGeo = new THREE.BoxGeometry(0.10, 1.48, 0.72);
  const slitWinGlassGeo = new THREE.BoxGeometry(0.06, 1.34, 0.58);
  const slitWinMulGeo = new THREE.BoxGeometry(0.09, 0.045, 0.60);
  // 8 floors on +X (2 windows per landing) + 8 floors on -Z (1 horizontal slit per floor)
  const sideWinCount = 8 * 2;
  const sideFrameInst = new THREE.InstancedMesh(slitWinFrameGeo, materials.darkMetal, sideWinCount);
  const sideGlassInst = new THREE.InstancedMesh(slitWinGlassGeo, slitGlassMat, sideWinCount);
  const sideMulInst = new THREE.InstancedMesh(slitWinMulGeo, materials.stainless, sideWinCount);
  let swIdx = 0;
  for (let f = 1; f < 9; f++) {
    const wy = DIM.FLOOR_Y[f] + (DIM.FLOOR_Y[f + 1] - DIM.FLOOR_Y[f]) * 0.54;
    for (const wz of [-1.85, 0.65]) {
      rwDummy.position.set(halfW + 0.015, wy, wz);
      rwDummy.rotation.set(0, 0, 0);
      rwDummy.scale.set(1, 1, 1);
      rwDummy.updateMatrix();
      sideFrameInst.setMatrixAt(swIdx, rwDummy.matrix);

      rwDummy.position.set(halfW + 0.032, wy, wz);
      rwDummy.updateMatrix();
      sideGlassInst.setMatrixAt(swIdx, rwDummy.matrix);

      rwDummy.position.set(halfW + 0.042, wy, wz);
      rwDummy.updateMatrix();
      sideMulInst.setMatrixAt(swIdx, rwDummy.matrix);
      swIdx++;
    }
  }
  sideFrameInst.instanceMatrix.needsUpdate = true;
  sideGlassInst.instanceMatrix.needsUpdate = true;
  sideMulInst.instanceMatrix.needsUpdate = true;
  rearWing.add(sideFrameInst, sideGlassInst, sideMulInst);

  // Rear (-Z) horizontal service slit windows (2F..9F)
  const backWinFrameGeo = new THREE.BoxGeometry(1.72, 0.72, 0.10);
  const backWinGlassGeo = new THREE.BoxGeometry(1.58, 0.58, 0.06);
  const backFrameInst = new THREE.InstancedMesh(backWinFrameGeo, materials.darkMetal, 8);
  const backGlassInst = new THREE.InstancedMesh(backWinGlassGeo, slitGlassMat, 8);
  for (let f = 1; f < 9; f++) {
    const wy = DIM.FLOOR_Y[f] + 1.65;
    rwDummy.position.set(-0.65, wy, -halfD - 0.015);
    rwDummy.rotation.set(0, 0, 0);
    rwDummy.scale.set(1, 1, 1);
    rwDummy.updateMatrix();
    backFrameInst.setMatrixAt(f - 1, rwDummy.matrix);

    rwDummy.position.set(-0.65, wy, -halfD - 0.032);
    rwDummy.updateMatrix();
    backGlassInst.setMatrixAt(f - 1, rwDummy.matrix);
  }
  backFrameInst.instanceMatrix.needsUpdate = true;
  backGlassInst.instanceMatrix.needsUpdate = true;
  rearWing.add(backFrameInst, backGlassInst);

  // F-17b: Intake/exhaust mechanical louver banks on +X, -Z, and lower +Z (instanced angled blades)
  const louverSpecs = [
    // { face: '+X'|'-Z'|'+Z', x, y, z, w, h, blades }
    { face: '+X', x: halfW + 0.03, y: DIM.FLOOR_Y[1] + 1.55, z: -0.60, w: 1.35, h: 1.05, blades: 7 },
    { face: '+X', x: halfW + 0.03, y: DIM.FLOOR_Y[4] + 1.55, z: -0.60, w: 1.35, h: 1.05, blades: 7 },
    { face: '+X', x: halfW + 0.03, y: DIM.FLOOR_Y[7] + 1.55, z: -0.60, w: 1.35, h: 1.05, blades: 7 },
    { face: '-Z', x: 1.15, y: DIM.FLOOR_Y[2] + 1.50, z: -halfD - 0.03, w: 1.30, h: 1.15, blades: 8 },
    { face: '-Z', x: 1.15, y: DIM.FLOOR_Y[6] + 1.50, z: -halfD - 0.03, w: 1.30, h: 1.15, blades: 8 },
    { face: '+Z', x: 0.05, y: DIM.FLOOR_Y[1] + 1.65, z: halfD + 0.03, w: 1.95, h: 0.92, blades: 6 },
    { face: '-X', x: -halfW - 0.025, y: DIM.FLOOR_Y[5] + 1.55, z: -1.65, w: 1.20, h: 0.95, blades: 6 },
  ];
  const totalWallBlades = louverSpecs.reduce((acc, s) => acc + s.blades, 0);
  const louverBladeGeo = new THREE.BoxGeometry(1.0, 0.032, 0.09);
  const wallBladeInst = new THREE.InstancedMesh(louverBladeGeo, galvSteelMat, totalWallBlades);
  let wbIdx = 0;
  for (const lv of louverSpecs) {
    const isX = (lv.face === '+X' || lv.face === '-X');
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? 0.08 : lv.w + 0.12, lv.h + 0.12, isX ? lv.w + 0.12 : 0.08),
      materials.darkMetal
    );
    frameMesh.position.set(lv.x, lv.y, lv.z);
    rearWing.add(frameMesh);

    const rotY = lv.face === '+X' ? Math.PI / 2 : (lv.face === '-X' ? -Math.PI / 2 : (lv.face === '-Z' ? Math.PI : 0));
    for (let b = 0; b < lv.blades; b++) {
      const frac = (b + 0.5) / lv.blades - 0.5;
      const by = lv.y + frac * (lv.h - 0.08);
      const outSign = (lv.face === '+X' || lv.face === '+Z') ? 1 : -1;
      rwDummy.position.set(
        isX ? lv.x + outSign * 0.022 : lv.x,
        by,
        isX ? lv.z : lv.z + outSign * 0.022
      );
      rwDummy.rotation.set(0.42, rotY, 0);
      rwDummy.scale.set(lv.w - 0.04, 1, 1);
      rwDummy.updateMatrix();
      wallBladeInst.setMatrixAt(wbIdx++, rwDummy.matrix);
    }
  }
  wallBladeInst.instanceMatrix.needsUpdate = true;
  rearWing.add(wallBladeInst);

  // F-17c: Ground-level Emergency Staircase Exit Door (+X) & Service Loading Bay (-Z)
  // Emergency stair exit door on +X face
  const exitDoorGroup = new THREE.Group();
  exitDoorGroup.position.set(halfW + 0.02, 0, 1.55);
  const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 1.24), materials.darkMetal);
  exitFrame.position.set(0, 1.275, 0);
  const exitLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.12, 1.04), galvSteelMat);
  exitLeaf.position.set(0.03, 1.08, 0);
  const exitTransom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 1.04), materials.darkMetal);
  exitTransom.position.set(0.03, 2.34, 0);
  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.78), materials.stainless);
  pushBar.position.set(0.09, 1.02, 0);
  const exitStep = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 1.45), materials.podiumStone);
  exitStep.position.set(0.26, 0.07, 0);
  const exitLamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.34), exitLampMat);
  exitLamp.position.set(0.08, 2.74, 0);
  exitDoorGroup.add(exitFrame, exitLeaf, exitTransom, pushBar, exitStep, exitLamp);
  rearWing.add(exitDoorGroup);

  // Service loading bay (搬入口) with slatted rolling shutter & steel rain hood on -Z face
  const dockGroup = new THREE.Group();
  dockGroup.position.set(-0.35, 0, -halfD - 0.02);
  const dockFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.78, 0.16), materials.darkMetal);
  dockFrame.position.set(0, 1.39, 0);
  const shutterPanel = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.60, 0.08), shutterMat);
  shutterPanel.position.set(0, 1.30, -0.02);
  const slatGeo = new THREE.BoxGeometry(2.32, 0.04, 0.03);
  const slatInst = new THREE.InstancedMesh(slatGeo, materials.darkMetal, 14);
  for (let s = 0; s < 14; s++) {
    rwDummy.position.set(0, 0.18 + s * 0.18, -0.07);
    rwDummy.rotation.set(0, 0, 0);
    rwDummy.scale.set(1, 1, 1);
    rwDummy.updateMatrix();
    slatInst.setMatrixAt(s, rwDummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  const dockHood = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.12, 0.95), materials.darkMetal);
  dockHood.position.set(0, 2.86, -0.46);
  const dockCurb = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.18, 0.55), materials.podiumStone);
  dockCurb.position.set(0, 0.09, -0.26);
  // Adjacent personnel service door on -Z
  const svcDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.08, 0.10), galvSteelMat);
  svcDoor.position.set(1.88, 1.04, -0.01);
  const svcDoorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), materials.stainless);
  svcDoorHandle.position.set(1.52, 1.02, -0.08);
  dockGroup.add(dockFrame, shutterPanel, slatInst, dockHood, dockCurb, svcDoor, svcDoorHandle);
  rearWing.add(dockGroup);

  // F-17d: Full-height external rainwater downspout (竪樋) + Fire Department Siamese Standpipe (連結送水管)
  const pipeX = halfW + 0.09;
  const pipeZ = -halfD + 0.28;
  const downspout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, rwH - 0.15, 10),
    materials.darkMetal
  );
  downspout.position.set(pipeX, (rwH - 0.15) * 0.5 + 0.15, pipeZ);
  const collectorHopper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.32), materials.darkMetal);
  collectorHopper.position.set(pipeX - 0.02, rwH - 0.18, pipeZ);
  const clampGeo = new THREE.BoxGeometry(0.18, 0.05, 0.16);
  const clampInst = new THREE.InstancedMesh(clampGeo, materials.stainless, 10);
  for (let c = 0; c < 10; c++) {
    rwDummy.position.set(pipeX - 0.03, 1.4 + c * 3.1, pipeZ);
    rwDummy.rotation.set(0, 0, 0);
    rwDummy.scale.set(1, 1, 1);
    rwDummy.updateMatrix();
    clampInst.setMatrixAt(c, rwDummy.matrix);
  }
  clampInst.instanceMatrix.needsUpdate = true;
  rearWing.add(downspout, collectorHopper, clampInst);

  // Fire Department Standpipe Siamese Connection (連結送水管送水口) on lower +X frontage
  const siameseGroup = new THREE.Group();
  siameseGroup.position.set(halfW + 0.04, 0.92, 2.75);
  const siamesePlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.44), fireRedMat);
  const siameseRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), fireRedMat);
  siameseRiser.position.set(0.05, -0.45, 0);
  const capGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.16, 10);
  capGeo.rotateZ(Math.PI / 2);
  const capA = new THREE.Mesh(capGeo, brassMat);
  capA.position.set(0.09, 0.04, -0.10);
  const capB = new THREE.Mesh(capGeo, brassMat);
  capB.position.set(0.09, 0.04, 0.10);
  const fireLamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), fireLampMat);
  fireLamp.position.set(0.08, 0.92, 0);
  siameseGroup.add(siamesePlate, siameseRiser, capA, capB, fireLamp);
  rearWing.add(siameseGroup);

  // F-18: Recessed rooftop parapet trough + detailed mechanical penthouse (PH) & cooling tower
  const pH = 0.85;
  const pT = 0.42;
  const pY = rwH + pH / 2;
  const pFront = new THREE.Mesh(new THREE.BoxGeometry(rwW, pH, pT), materials.rearStone);
  pFront.position.set(0, pY, halfD - pT / 2);
  const pBack = new THREE.Mesh(new THREE.BoxGeometry(rwW, pH, pT), materials.rearStone);
  pBack.position.set(0, pY, -halfD + pT / 2);
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, rwD), materials.rearStone);
  pLeft.position.set(-halfW + pT / 2, pY, 0);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, rwD), materials.rearStone);
  pRight.position.set(halfW - pT / 2, pY, 0);
  const pFloor = new THREE.Mesh(
    new THREE.BoxGeometry(rwW - pT * 2, 0.12, rwD - pT * 2),
    materials.darkMetal
  );
  pFloor.position.y = rwH + 0.06;

  // Stainless parapet coping flashings
  const copingH = 0.06;
  const copingY = rwH + pH + copingH * 0.5;
  const cFront = new THREE.Mesh(new THREE.BoxGeometry(rwW + 0.08, copingH, pT + 0.08), materials.stainless);
  cFront.position.set(0, copingY, halfD - pT / 2);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(rwW + 0.08, copingH, pT + 0.08), materials.stainless);
  cBack.position.set(0, copingY, -halfD + pT / 2);
  const cLeft = new THREE.Mesh(new THREE.BoxGeometry(pT + 0.08, copingH, rwD + 0.08), materials.stainless);
  cLeft.position.set(-halfW + pT / 2, copingY, 0);
  const cRight = new THREE.Mesh(new THREE.BoxGeometry(pT + 0.08, copingH, rwD + 0.08), materials.stainless);
  cRight.position.set(halfW - pT / 2, copingY, 0);
  rearWing.add(pFront, pBack, pLeft, pRight, pFloor, cFront, cBack, cLeft, cRight);

  // Mechanical stair/elevator Penthouse Bulkhead (PH)
  const bhW = 2.65;
  const bhH = 2.25;
  const bhD = 3.25;
  const bhZ = -1.45;
  const phGroup = new THREE.Group();
  phGroup.position.set(0, rwH + 0.12, bhZ);

  const roofBulkhead = new THREE.Mesh(new THREE.BoxGeometry(bhW, bhH, bhD), materials.rearStone);
  roofBulkhead.position.y = bhH * 0.5;
  roofBulkhead.castShadow = true;
  roofBulkhead.receiveShadow = true;
  const bhCap = new THREE.Mesh(new THREE.BoxGeometry(bhW + 0.16, 0.10, bhD + 0.16), materials.stainless);
  bhCap.position.y = bhH + 0.05;
  const bhHatch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.95), galvSteelMat);
  bhHatch.position.set(-0.35, bhH + 0.18, -0.35);

  // Penthouse inspection door (点検扉) + weather hood on +Z face
  const phDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.98, 0.12), materials.darkMetal);
  phDoorFrame.position.set(-0.35, 0.99, bhD * 0.5 + 0.01);
  const phDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.90, 1.88, 0.08), galvSteelMat);
  phDoorLeaf.position.set(-0.35, 0.96, bhD * 0.5 + 0.04);
  const phDoorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.08), materials.stainless);
  phDoorHandle.position.set(0.02, 0.96, bhD * 0.5 + 0.10);
  const phDoorHood = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.42), materials.darkMetal);
  phDoorHood.position.set(-0.35, 2.02, bhD * 0.5 + 0.20);

  // Penthouse side mechanical louvers (+X and -X)
  const phBladeInst = new THREE.InstancedMesh(louverBladeGeo, galvSteelMat, 12);
  let pbIdx = 0;
  for (const sx of [1, -1]) {
    const lvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 1.52), materials.darkMetal);
    lvFrame.position.set(sx * (bhW * 0.5 + 0.02), 1.38, -0.15);
    phGroup.add(lvFrame);
    for (let b = 0; b < 6; b++) {
      rwDummy.position.set(sx * (bhW * 0.5 + 0.04), 0.98 + b * 0.155, -0.15);
      rwDummy.rotation.set(0.40, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      rwDummy.scale.set(1.40, 1, 1);
      rwDummy.updateMatrix();
      phBladeInst.setMatrixAt(pbIdx++, rwDummy.matrix);
    }
  }
  phBladeInst.instanceMatrix.needsUpdate = true;

  // Penthouse vertical steel access ladder (タラップ) climbing +Z face up to roof hatch
  const ladX = 0.72;
  const ladZ = bhD * 0.5 + 0.18;
  const ladRailGeo = new THREE.CylinderGeometry(0.022, 0.022, bhH + 0.75, 8);
  const ladRailL = new THREE.Mesh(ladRailGeo, materials.stainless);
  ladRailL.position.set(ladX - 0.20, (bhH + 0.75) * 0.5, ladZ);
  const ladRailR = new THREE.Mesh(ladRailGeo, materials.stainless);
  ladRailR.position.set(ladX + 0.20, (bhH + 0.75) * 0.5, ladZ);
  const ladRungGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.40, 6);
  ladRungGeo.rotateZ(Math.PI / 2);
  const ladRungInst = new THREE.InstancedMesh(ladRungGeo, materials.stainless, 8);
  for (let r = 0; r < 8; r++) {
    rwDummy.position.set(ladX, 0.28 + r * 0.28, ladZ);
    rwDummy.rotation.set(0, 0, 0);
    rwDummy.scale.set(1, 1, 1);
    rwDummy.updateMatrix();
    ladRungInst.setMatrixAt(r, rwDummy.matrix);
  }
  ladRungInst.instanceMatrix.needsUpdate = true;
  phGroup.add(
    roofBulkhead, bhCap, bhHatch,
    phDoorFrame, phDoorLeaf, phDoorHandle, phDoorHood,
    phBladeInst, ladRailL, ladRailR, ladRungInst
  );
  rearWing.add(phGroup);

  // Rooftop Mechanical Cooling Tower (冷却塔) + Chilled-Water Piping + Mushroom Exhaust Fans
  const ctGroup = new THREE.Group();
  ctGroup.position.set(0.32, rwH + 0.12, 1.72);
  // Steel I-beam dunnage rails
  for (const dx of [-0.62, 0.62]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 1.78), materials.darkMetal);
    beam.position.set(dx, 0.09, 0);
    ctGroup.add(beam);
  }
  // Cooling tower main galvanized casing
  const ctBox = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.56, 1.52), galvSteelMat);
  ctBox.position.y = 0.96;
  ctBox.castShadow = true;
  // Side intake louver grille band
  const ctGrille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 1.56), materials.darkMetal);
  ctGrille.position.y = 0.62;
  // Top cylindrical exhaust fan shroud + interior fan hub & 4 blades
  const fanShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.58, 0.42, 18, 1, true),
    galvSteelMat
  );
  fanShroud.position.y = 1.94;
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), materials.darkMetal);
  fanHub.position.y = 1.82;
  for (let fb = 0; fb < 4; fb++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.11), materials.stainless);
    const a = (fb / 4) * Math.PI * 2;
    blade.position.set(Math.sin(a) * 0.25, 1.82, Math.cos(a) * 0.25);
    blade.rotation.y = a;
    blade.rotation.x = 0.25;
    ctGroup.add(blade);
  }
  // Insulated supply & return chilled-water pipes running from cooling tower into penthouse bulkhead
  for (const px of [-0.36, -0.14]) {
    const pipeRun = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.75, 8), materials.stainless);
    pipeRun.rotation.x = Math.PI / 2;
    pipeRun.position.set(px, 0.42, -1.52);
    ctGroup.add(pipeRun);
  }
  ctGroup.add(ctBox, ctGrille, fanShroud, fanHub);
  rearWing.add(ctGroup);

  // Two galvanized mushroom exhaust ventilators on the roof deck
  for (const [mx, mz] of [[-1.22, 1.35], [-1.22, 2.45]]) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.42, 10), galvSteelMat);
    neck.position.set(mx, rwH + 0.33, mz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.34, 0.20, 12), galvSteelMat);
    cap.position.set(mx, rwH + 0.62, mz);
    rearWing.add(neck, cap);
  }

  // F-19: Direct-mounted 3D extruded "RICOH WATCH" metallic letters + dial illumination fixtures
  const clockLocalX = 0.10;
  const clockY = 26.3;
  const clockZ = halfD + 0.01;
  const ricohLetterMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    metalness: 0.72,
    roughness: 0.30,
    emissive: new THREE.Color(0xffe8be),
    emissiveIntensity: 0.10,
  });
  const ricohLetters3D = createRicohWatch3DLetters({
    radius: 1.26,
    letterHeight: 0.38,
    depth: 0.075,
    standoffLen: 0.045,
    letterMat: ricohLetterMat,
    standoffMat: materials.stainless,
  });
  ricohLetters3D.position.set(clockLocalX, clockY, clockZ);
  rearWing.add(ricohLetters3D);

  // Two cantilevered gooseneck architectural floodlights illuminating the 3D RICOH WATCH dial
  const dialLampLensMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(clockLocalX + side * 0.96, clockY + 1.72, clockZ);
    const wallMount = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), materials.darkMetal);
    wallMount.rotation.x = Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.68, 8), materials.darkMetal);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, 0, 0.34);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.24, 12), materials.darkMetal);
    hood.position.set(0, -0.08, 0.66);
    hood.rotation.x = 0.55;
    hood.rotation.z = -side * 0.18;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), dialLampLensMat);
    lens.position.set(0, -0.115, 0);
    lens.rotation.x = Math.PI / 2;
    hood.add(lens);
    lampGroup.add(wallMount, arm, hood);
    rearWing.add(lampGroup);
  }
  const ricohDialWashLight = new THREE.PointLight(0xffdfb0, 14.0, 9.5, 2.0);
  ricohDialWashLight.position.set(clockLocalX, clockY + 1.35, clockZ + 0.85);
  rearWing.add(ricohDialWashLight);

  // 3D metallic clock hands & center hub standing proud of the stone wall
  const rwHourPivot = new THREE.Group();
  rwHourPivot.position.set(clockLocalX, clockY, clockZ + 0.09);
  const rwHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.84, 0.07), materials.darkMetal);
  rwHourHand.position.y = 0.34;
  rwHourPivot.add(rwHourHand);

  const rwMinPivot = new THREE.Group();
  rwMinPivot.position.set(clockLocalX, clockY, clockZ + 0.13);
  const rwMinHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 1.22, 0.07), materials.darkMetal);
  rwMinHand.position.y = 0.52;
  rwMinPivot.add(rwMinHand);

  const rwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 16), materials.stainless);
  rwHub.rotation.x = Math.PI / 2;
  rwHub.position.set(clockLocalX, clockY, clockZ + 0.10);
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
      l.intensity = (idx === 0 ? 26.0 : 20.0) * factor;
    });
    clockRimMat.emissiveIntensity = 0.72 * factor;
    ricohLetterMat.emissiveIntensity = 0.10 * factor;
    dialLampLensMat.emissiveIntensity = 1.35 * factor;
    ricohDialWashLight.intensity = 14.0 * factor;
    slitGlassMat.emissiveIntensity = 0.22 * factor;
    vestibuleGlowMat.emissiveIntensity = 0.95 * factor;
    evIndicatorMat.emissiveIntensity = 1.05 * factor;
    evHallSpillMat.emissiveIntensity = 0.85 * factor;
    stairGlowMat.emissiveIntensity = 0.88 * factor;
    crtScreenMat.emissiveIntensity = 0.92 * factor;
    showcaseGlowMat.emissiveIntensity = 0.52 * factor;
    mainSignMat.emissiveIntensity = 0.72 * factor;
    for (const tm of tenantSignMats) {
      tm.emissiveIntensity = 0.78 * factor;
    }
  }

  function setFlagsVisible(visible) {
    for (const f of animatedFlags) {
      f.mesh.visible = Boolean(visible);
    }
  }

  function updateClock(timeSec) {
    // Synchronized motion for both the Sky Clock and Rear-Right Ricoh Watch Clock (starting 0:05)
    const minAngle = -(Math.PI / 6 + timeSec * 0.02);
    const hrAngle = -(0.08 + timeSec * 0.0016);
    minPivot.rotation.z = minAngle;
    hourPivot.rotation.z = hrAngle;
    rwMinPivot.rotation.z = minAngle;
    rwHourPivot.rotation.z = hrAngle;

    // Gentle wind ripple on 4F wing-wall company flags (F-24)
    for (let idx = 0; idx < animatedFlags.length; idx++) {
      const f = animatedFlags[idx];
      if (!f.mesh.visible) continue;
      const pos = f.mesh.geometry.attributes.position;
      const phaseOffset = idx * 1.4;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const dist = Math.abs(x) / f.flagW; // 0 at hoist, 1 at fly edge
        const wave = Math.sin(dist * 5.2 - timeSec * 3.1 + phaseOffset) * 0.095 * dist
                   + Math.cos(dist * 3.0 + y * 2.2 - timeSec * 2.1 + phaseOffset) * 0.032 * dist;
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    }
  }

  return {
    group: root,
    setFloorBrightness,
    setAllFloorsBrightness,
    setFlagsVisible,
    updateClock,
  };
}

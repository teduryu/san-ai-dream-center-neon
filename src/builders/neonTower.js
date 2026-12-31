import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createCurvedThreeDiamondGroup } from '../core/geometry.js';

export function buildNeonTower(materials) {
  const root = new THREE.Group();
  root.name = 'MitsubishiNeonTower';

  const drumH = DIM.TOWER_TOP - DIM.TOWER_BOTTOM;
  const cols = DIM.TOWER_COLS; // 36
  const rows = DIM.TOWER_ROWS; // 12
  const totalCells = cols * rows; // 432
  const tubesPerCell = 3;
  const totalTubes = totalCells * tubesPerCell; // 1,296
  const rowH = drumH / rows;
  const dTheta = (Math.PI * 2) / cols;

  // 1. Inner structural opaque dark core drum
  const coreDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_INNER_RADIUS - 0.14, DIM.TOWER_INNER_RADIUS - 0.14, drumH, 64),
    materials.darkMetal
  );
  coreDrum.position.y = DIM.TOWER_BOTTOM + drumH / 2;
  root.add(coreDrum);

  // 2. Backlit Reflector Bays (432 addressable curved reflector panels)
  const cellW = 2 * DIM.TOWER_INNER_RADIUS * Math.tan(dTheta / 2) * 0.94;
  const reflectorGeo = new THREE.BoxGeometry(cellW, rowH * 0.90, 0.06);
  const reflectorMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: true,
  });
  const reflectorInst = new THREE.InstancedMesh(reflectorGeo, reflectorMat, totalCells);

  // 3. 1,296 Individual 3D Vertical Glass Neon Tubes (3 tubes per cell)
  const tubeGeo = new THREE.CylinderGeometry(0.036, 0.036, rowH * 0.84, 6);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: true,
  });
  const tubeInst = new THREE.InstancedMesh(tubeGeo, tubeMat, totalTubes);

  const dummy = new THREE.Object3D();
  const initColor = new THREE.Color(0xff2a14);

  let cellIdx = 0;
  let tubeIdx = 0;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const aCenter = (c + 0.5) * dTheta;

      dummy.position.set(
        Math.sin(aCenter) * DIM.TOWER_INNER_RADIUS,
        y,
        Math.cos(aCenter) * DIM.TOWER_INNER_RADIUS
      );
      dummy.rotation.set(0, aCenter, 0);
      dummy.updateMatrix();
      reflectorInst.setMatrixAt(cellIdx, dummy.matrix);
      reflectorInst.setColorAt(cellIdx, initColor);

      for (let t = 0; t < tubesPerCell; t++) {
        const aTube = aCenter + (t - 1) * (dTheta * 0.27);
        dummy.position.set(
          Math.sin(aTube) * DIM.TOWER_TUBE_RADIUS,
          y,
          Math.cos(aTube) * DIM.TOWER_TUBE_RADIUS
        );
        dummy.rotation.set(0, aTube, 0);
        dummy.updateMatrix();
        tubeInst.setMatrixAt(tubeIdx, dummy.matrix);
        tubeInst.setColorAt(tubeIdx, initColor);
        tubeIdx++;
      }
      cellIdx++;
    }
  }
  reflectorInst.instanceMatrix.needsUpdate = true;
  reflectorInst.instanceColor.needsUpdate = true;
  tubeInst.instanceMatrix.needsUpdate = true;
  tubeInst.instanceColor.needsUpdate = true;
  root.add(reflectorInst, tubeInst);

  // 4. Deep 3D White-Painted Aluminum X-Lattice Louver Grid (36 cols x 12 rows)
  const vRibGeo = new THREE.BoxGeometry(0.092, drumH + 0.12, 0.42);
  const vRibInst = new THREE.InstancedMesh(vRibGeo, materials.latticeAluminum, cols);
  for (let c = 0; c < cols; c++) {
    const a = c * dTheta;
    dummy.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.14),
      DIM.TOWER_BOTTOM + drumH / 2,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.14)
    );
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    vRibInst.setMatrixAt(c, dummy.matrix);
  }
  vRibInst.instanceMatrix.needsUpdate = true;
  vRibInst.castShadow = true;
  vRibInst.receiveShadow = true;
  root.add(vRibInst);

  const hRingShape = new THREE.Shape();
  hRingShape.absarc(0, 0, DIM.TOWER_LATTICE_RADIUS + 0.04, 0, Math.PI * 2, false);
  const hRingHole = new THREE.Path();
  hRingHole.absarc(0, 0, DIM.TOWER_LATTICE_RADIUS - 0.32, 0, Math.PI * 2, true);
  hRingShape.holes.push(hRingHole);
  const hRingGeo = new THREE.ExtrudeGeometry(hRingShape, {
    depth: 0.075,
    bevelEnabled: false,
    curveSegments: 72,
  });
  hRingGeo.rotateX(Math.PI / 2);

  for (let r = 0; r <= rows; r++) {
    const y = DIM.TOWER_BOTTOM + r * rowH;
    const ring = new THREE.Mesh(hRingGeo, materials.latticeAluminum);
    ring.position.y = y + 0.038;
    ring.castShadow = true;
    root.add(ring);
  }

  const outerCellW = 2 * DIM.TOWER_LATTICE_RADIUS * Math.tan(dTheta / 2);
  const diagLen = Math.hypot(outerCellW * 0.92, rowH * 0.92);
  const diagAngle = Math.atan2(rowH, outerCellW);

  const diagGeo = new THREE.BoxGeometry(diagLen, 0.040, 0.22);
  const subVGeo = new THREE.BoxGeometry(0.038, rowH * 0.94, 0.18);
  const subHGeo = new THREE.BoxGeometry(outerCellW * 0.94, 0.038, 0.18);
  const hubGeo = new THREE.CylinderGeometry(0.075, 0.11, 0.14, 4);
  hubGeo.rotateX(Math.PI / 2);

  const diagAInst = new THREE.InstancedMesh(diagGeo, materials.latticeAluminum, totalCells);
  const diagBInst = new THREE.InstancedMesh(diagGeo, materials.latticeAluminum, totalCells);
  const subVInst = new THREE.InstancedMesh(subVGeo, materials.latticeAluminum, totalCells);
  const subHInst = new THREE.InstancedMesh(subHGeo, materials.latticeAluminum, totalCells);
  const hubInst = new THREE.InstancedMesh(hubGeo, materials.latticeAluminum, totalCells);

  cellIdx = 0;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const a = (c + 0.5) * dTheta;
      const px = Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.06);
      const pz = Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.06);

      dummy.position.set(px, y, pz);
      dummy.rotation.set(0, a, diagAngle, 'YXZ');
      dummy.updateMatrix();
      diagAInst.setMatrixAt(cellIdx, dummy.matrix);

      dummy.rotation.set(0, a, -diagAngle, 'YXZ');
      dummy.updateMatrix();
      diagBInst.setMatrixAt(cellIdx, dummy.matrix);

      dummy.rotation.set(0, a, 0, 'YXZ');
      dummy.updateMatrix();
      subVInst.setMatrixAt(cellIdx, dummy.matrix);
      subHInst.setMatrixAt(cellIdx, dummy.matrix);

      dummy.position.set(
        Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.02),
        y,
        Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.02)
      );
      dummy.rotation.set(0, a, Math.PI / 4, 'YXZ');
      dummy.updateMatrix();
      hubInst.setMatrixAt(cellIdx, dummy.matrix);

      cellIdx++;
    }
  }
  [diagAInst, diagBInst, subVInst, subHInst, hubInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  });

  // 5. 3x Cylindrically-Wrapped Mitsubishi Three-Diamond at 120 deg intervals
  // Per-arm addressable backlit perforated face + 3D curved neon glass tube materials
  const armFaceMats = [0, 1, 2].map(() => materials.diamondFaceMat.clone());
  const armTubeMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: 0xffb84d,
    emissive: new THREE.Color(0xff9818),
    emissiveIntensity: 2.8,
    roughness: 0.16,
    metalness: 0.06,
  }));

  for (const angle of DIM.DIAMOND_BASE_ANGLES) {
    const dGroup = createCurvedThreeDiamondGroup({
      baseAngle: angle,
      baseRadius: DIM.DIAMOND_RADIUS,
      centerY: DIM.DIAMOND_CENTER_Y,
      length: DIM.DIAMOND_LENGTH,
      halfW: DIM.DIAMOND_HALF_W,
      depth: DIM.DIAMOND_DEPTH,
      shellMat: materials.diamondShellMat,
      bezelMat: materials.diamondBezelMat,
      faceMat: materials.diamondFaceMat,
      armFaceMats,
      armTubeMats,
    });
    root.add(dGroup);
  }

  // 6. Roof Crown Parapet & Concentric 24-Spoke Spiderweb Roof Truss (exact match to 4.pdf aerial!)
  // Recessed dark interior deck below the open truss so aerial views show authentic structural depth
  const roofSubDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_LATTICE_RADIUS - 0.38, DIM.TOWER_LATTICE_RADIUS - 0.38, 0.22, 64),
    materials.darkMetal
  );
  roofSubDeck.position.y = DIM.TOWER_CROWN_TOP - 0.78;
  root.add(roofSubDeck);

  // 4 Concentric circular steel rings: outer crown (7.38), outer purlin (5.85), mid purlin (4.15), core hub (2.20)
  for (const [rRing, tubeR, yOff] of [
    [DIM.TOWER_LATTICE_RADIUS - 0.07, 0.14, -0.08],
    [5.85, 0.095, -0.10],
    [4.15, 0.105, -0.10],
    [2.20, 0.16, -0.06],
  ]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rRing, tubeR, 8, 64),
      materials.latticeAluminum
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = DIM.TOWER_CROWN_TOP + yOff;
    root.add(ring);
  }

  // Perimeter maintenance catwalk ring just inside the crown guardrail (r = 6.72 m)
  const catwalk = new THREE.Mesh(
    new THREE.RingGeometry(6.35, 7.05, 48),
    materials.spandrelMat
  );
  catwalk.rotation.x = -Math.PI / 2;
  catwalk.position.y = DIM.TOWER_CROWN_TOP - 0.18;
  root.add(catwalk);

  // 24 Full radial steel truss beams (r = 2.20 .. 7.38 m) + 24 diagonal web braces between mid & outer purlins
  const spokeLen = (DIM.TOWER_LATTICE_RADIUS - 0.07) - 2.20;
  const spokeMid = (DIM.TOWER_LATTICE_RADIUS - 0.07 + 2.20) * 0.5;
  const spokeGeo = new THREE.BoxGeometry(0.15, 0.28, spokeLen);
  const roofDiagGeo = new THREE.BoxGeometry(0.08, 0.14, 2.05);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, materials.latticeAluminum);
    spoke.position.set(Math.sin(a) * spokeMid, DIM.TOWER_CROWN_TOP - 0.10, Math.cos(a) * spokeMid);
    spoke.rotation.y = a;
    spoke.castShadow = true;
    root.add(spoke);

    // Alternating diagonal K-brace between r=4.15 and r=5.85 rings (spiderweb pattern in 4.pdf!)
    const aMid = a + Math.PI / 24;
    const diag = new THREE.Mesh(roofDiagGeo, materials.latticeAluminum);
    diag.position.set(Math.sin(aMid) * 5.0, DIM.TOWER_CROWN_TOP - 0.11, Math.cos(aMid) * 5.0);
    diag.rotation.y = aMid + ((i % 2 === 0) ? 0.58 : -0.58);
    root.add(diag);
  }

  // Central core mechanical hatch + X & + steel cross-girders inside r = 2.20 m hub ring
  const coreHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 0.42, 20), materials.spandrelMat);
  coreHatch.position.y = DIM.TOWER_CROWN_TOP - 0.18;
  root.add(coreHatch);
  for (const ang of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4]) {
    const hubCross = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.20, 0.18), materials.latticeAluminum);
    hubCross.position.y = DIM.TOWER_CROWN_TOP - 0.08;
    hubCross.rotation.y = ang;
    root.add(hubCross);
  }

  // Perimeter maintenance railing posts & double rails
  for (const railY of [DIM.TOWER_CROWN_TOP + 0.50, DIM.TOWER_CROWN_TOP + 1.00]) {
    const railRing = new THREE.Mesh(
      new THREE.TorusGeometry(DIM.TOWER_LATTICE_RADIUS - 0.22, 0.032, 6, 48),
      materials.stainless
    );
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = railY;
    root.add(railRing);
  }

  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.00, 6);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, materials.stainless);
    post.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.22),
      DIM.TOWER_CROWN_TOP + 0.50,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.22)
    );
    root.add(post);
  }

  // 6 Perimeter gondola davit stanchions
  const davitBaseGeo = new THREE.BoxGeometry(0.24, 1.05, 0.24);
  const davitArmGeo = new THREE.BoxGeometry(0.12, 0.12, 0.85);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const davit = new THREE.Group();
    davit.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.65),
      DIM.TOWER_CROWN_TOP,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.65)
    );
    davit.rotation.y = a;

    const stand = new THREE.Mesh(davitBaseGeo, materials.spandrelMat);
    stand.position.y = 0.52;
    const arm = new THREE.Mesh(davitArmGeo, materials.stainless);
    arm.position.set(0, 1.02, 0.34);
    davit.add(stand, arm);
    root.add(davit);
  }

  // Central lightning rod / antenna mast
  const mastH = DIM.ANTENNA_TOP - DIM.TOWER_CROWN_TOP;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.10, mastH, 10),
    materials.stainless
  );
  mast.position.y = DIM.TOWER_CROWN_TOP + mastH / 2;
  root.add(mast);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2211,
    emissive: new THREE.Color(0xff1100),
    emissiveIntensity: 1.4,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
  beacon.position.y = DIM.ANTENNA_TOP + 0.05;
  root.add(beacon);

  const towerLight = new THREE.PointLight(0xff4422, 32.0, 40, 1.5);
  towerLight.position.set(0, 41.5, 9.8);
  root.add(towerLight);

  const tmpTubeColor = new THREE.Color();
  const tmpReflColor = new THREE.Color();

  function setCellColor(row, col, r, g, b, isDayOff = false) {
    const cIdx = row * cols + col;
    if (isDayOff) {
      tmpTubeColor.setRGB(0.68, 0.70, 0.73);
      tmpReflColor.setRGB(0.16, 0.17, 0.19);
    } else {
      tmpTubeColor.setRGB(r * 0.88, g * 0.88, b * 0.88);
      tmpReflColor.setRGB(r * 0.36, g * 0.36, b * 0.36);
    }
    reflectorInst.setColorAt(cIdx, tmpReflColor);
    const tBase = cIdx * tubesPerCell;
    tubeInst.setColorAt(tBase, tmpTubeColor);
    tubeInst.setColorAt(tBase + 1, tmpTubeColor);
    tubeInst.setColorAt(tBase + 2, tmpTubeColor);
  }

  function commitCells() {
    reflectorInst.instanceColor.needsUpdate = true;
    tubeInst.instanceColor.needsUpdate = true;
  }

  function setDiamondState(hexColor, emissiveIntensity, armFactors = [1, 1, 1]) {
    for (let i = 0; i < 3; i++) {
      const f = armFactors[i] ?? 1.0;
      const lit = emissiveIntensity * f;
      // Uniform high-luminance glow across both backlit face and dense parallel neon tubes
      // (clearly brighter than the surrounding red/blue drum, with zero outlier bright lines!)
      armFaceMats[i].emissive.setHex(hexColor);
      armFaceMats[i].emissiveIntensity = lit * 0.85;
      armFaceMats[i].color.setHex(lit > 0.08 ? hexColor : 0x201c1c);

      armTubeMats[i].emissive.setHex(hexColor);
      armTubeMats[i].emissiveIntensity = lit * 1.05;
      armTubeMats[i].color.setHex(lit > 0.08 ? hexColor : 0x282a30);
    }
  }

  function setTowerSpill(hexColor, intensity) {
    towerLight.color.setHex(hexColor);
    towerLight.intensity = intensity * 24.0;
  }

  function setBeacon(on) {
    beaconMat.emissiveIntensity = on ? 1.5 : 0.1;
  }

  return {
    group: root,
    cols,
    rows,
    setCellColor,
    commitCells,
    setDiamondState,
    setTowerSpill,
    setBeacon,
  };
}

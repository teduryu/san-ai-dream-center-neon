import { DIM } from '../constants.js';
import { createCurvedThreeDiamondGroup } from '../core/geometry.js';

export function buildNeonTower(materials) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  root.name = 'MitsubishiNeonTower';

  const drumH = DIM.TOWER_TOP - DIM.TOWER_BOTTOM;
  const cols = DIM.TOWER_COLS; // 36
  const rows = DIM.TOWER_ROWS; // 12
  const totalCells = cols * rows; // 432
  const tubesPerCell = 3;
  const totalTubes = totalCells * tubesPerCell; // 1,296 individual 3D vertical glass neon tubes
  const rowH = drumH / rows;
  const dTheta = (Math.PI * 2) / cols;

  // 1. Inner structural opaque dark core drum (prevents light bleed across tower)
  const coreDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_INNER_RADIUS - 0.14, DIM.TOWER_INNER_RADIUS - 0.14, drumH, 64),
    materials.darkMetal
  );
  coreDrum.position.y = DIM.TOWER_BOTTOM + drumH / 2;
  root.add(coreDrum);

  // 2. Backlit Reflector Bays (432 addressable curved reflector panels behind neon tubes)
  const cellW = 2 * DIM.TOWER_INNER_RADIUS * Math.tan(dTheta / 2) * 0.94;
  const reflectorGeo = new THREE.BoxGeometry(cellW, rowH * 0.90, 0.06);
  const reflectorMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const reflectorInst = new THREE.InstancedMesh(reflectorGeo, reflectorMat, totalCells);

  // 3. 1,296 Individual 3D Vertical Glass Neon Tubes (3 tubes per cell, matching Photo 1 & 8)
  const tubeGeo = new THREE.CylinderGeometry(0.036, 0.036, rowH * 0.84, 6);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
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

      // Reflector panel
      dummy.position.set(
        Math.sin(aCenter) * DIM.TOWER_INNER_RADIUS,
        y,
        Math.cos(aCenter) * DIM.TOWER_INNER_RADIUS
      );
      dummy.rotation.set(0, aCenter, 0);
      dummy.updateMatrix();
      reflectorInst.setMatrixAt(cellIdx, dummy.matrix);
      reflectorInst.setColorAt(cellIdx, initColor);

      // 3 parallel vertical neon glass tubes across each 10-deg cell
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
  // Deep vertical main fin ribs (36)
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

  // Deep horizontal shelf rings (13)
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

  // Per-cell 3D pyramidal 8-spoke star louver (X diagonals + cross bars + recessed center hub)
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

      // Center diamond hub boss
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

  // 5. 3x Cylindrically-Wrapped Mitsubishi Three-Diamond (スリーダイヤ) at 120 deg intervals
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
    });
    root.add(dGroup);
  }

  // 6. Roof Crown Cap (48.0 m), Maintenance Parapet, Gondola Davit Stanchions & Lightning Mast
  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_LATTICE_RADIUS + 0.08, DIM.TOWER_LATTICE_RADIUS + 0.08, 0.24, 64),
    materials.spandrelMat
  );
  crownCap.position.y = DIM.TOWER_CROWN_TOP - 0.12;
  root.add(crownCap);

  // Inner rooftop equipment penthouse box (maintenance access hatch)
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.35, 24), materials.darkMetal);
  hatch.position.y = DIM.TOWER_CROWN_TOP + 0.68;
  root.add(hatch);

  // Perimeter maintenance railing posts & double rails
  for (const railY of [DIM.TOWER_CROWN_TOP + 0.52, DIM.TOWER_CROWN_TOP + 1.02]) {
    const railRing = new THREE.Mesh(
      new THREE.TorusGeometry(DIM.TOWER_LATTICE_RADIUS - 0.42, 0.032, 6, 48),
      materials.stainless
    );
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = railY;
    root.add(railRing);
  }

  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.02, 6);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, materials.stainless);
    post.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.42),
      DIM.TOWER_CROWN_TOP + 0.51,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.42)
    );
    root.add(post);
  }

  // 6 Perimeter gondola davit / spotlight stanchions (visible along rim in Photos 1, 4, 5)
  const davitBaseGeo = new THREE.BoxGeometry(0.28, 1.15, 0.28);
  const davitArmGeo = new THREE.BoxGeometry(0.14, 0.14, 0.95);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const davit = new THREE.Group();
    davit.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.75),
      DIM.TOWER_CROWN_TOP,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.75)
    );
    davit.rotation.y = a;

    const stand = new THREE.Mesh(davitBaseGeo, materials.spandrelMat);
    stand.position.y = 0.58;
    const arm = new THREE.Mesh(davitArmGeo, materials.stainless);
    arm.position.set(0, 1.12, 0.36);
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

  // Red aviation obstruction beacon at top of mast
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2211,
    emissive: new THREE.Color(0xff1100),
    emissiveIntensity: 2.6,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
  beacon.position.y = DIM.ANTENNA_TOP + 0.05;
  root.add(beacon);

  // Tower glow spill point light
  const towerLight = new THREE.PointLight(0xff4422, 1.8, 40, 1.5);
  towerLight.position.set(0, 41.5, 9.8);
  root.add(towerLight);

  // Fast color update API driving both the 1,296 vertical neon tubes & 432 reflector bays
  const tmpTubeColor = new THREE.Color();
  const tmpReflColor = new THREE.Color();

  function setCellColor(row, col, r, g, b, isDayOff = false) {
    const cIdx = row * cols + col;
    if (isDayOff) {
      // Daytime unlit: pale frosted glass tubes in front of shaded dark reflector
      tmpTubeColor.setRGB(0.68, 0.70, 0.73);
      tmpReflColor.setRGB(0.16, 0.17, 0.19);
    } else {
      // Nighttime lit: punchy neon glass tubes + softer diffused reflector bay behind them
      tmpTubeColor.setRGB(r * 1.15, g * 1.15, b * 1.15);
      tmpReflColor.setRGB(r * 0.46, g * 0.46, b * 0.46);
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

  function setDiamondState(hexColor, emissiveIntensity) {
    materials.diamondFaceMat.emissive.setHex(hexColor);
    materials.diamondFaceMat.emissiveIntensity = emissiveIntensity;
  }

  function setTowerSpill(hexColor, intensity) {
    towerLight.color.setHex(hexColor);
    towerLight.intensity = intensity;
  }

  function setBeacon(on) {
    beaconMat.emissiveIntensity = on ? 2.8 : 0.1;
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

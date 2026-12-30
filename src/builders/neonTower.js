import { DIM } from '../constants.js';
import { createThreeDiamondGroup } from '../core/geometry.js';

export function buildNeonTower(materials) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  root.name = 'MitsubishiNeonTower';

  const drumH = DIM.TOWER_TOP - DIM.TOWER_BOTTOM;
  const cols = DIM.TOWER_COLS; // 36
  const rows = DIM.TOWER_ROWS; // 12
  const totalCells = cols * rows; // 432
  const rowH = drumH / rows;
  const dTheta = (Math.PI * 2) / cols;

  // 1. Inner opaque dark core drum behind neon banks (prevents see-through bleed)
  const coreDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_INNER_RADIUS - 0.25, DIM.TOWER_INNER_RADIUS - 0.25, drumH, 48),
    materials.darkMetal
  );
  coreDrum.position.y = DIM.TOWER_BOTTOM + drumH / 2;
  root.add(coreDrum);

  // 2. 36 x 12 Addressable Glowing Neon Cell Banks (InstancedMesh for 60fps Electronic Brain)
  const cellW = 2 * DIM.TOWER_INNER_RADIUS * Math.tan(dTheta / 2) * 0.94;
  const cellGeo = new THREE.BoxGeometry(cellW, rowH * 0.90, 0.14);
  const cellMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });

  const cellInstanced = new THREE.InstancedMesh(cellGeo, cellMat, totalCells);
  const dummy = new THREE.Object3D();
  const baseColor = new THREE.Color(0xff2a14);

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const a = (c + 0.5) * dTheta;
      dummy.position.set(
        Math.sin(a) * DIM.TOWER_INNER_RADIUS,
        y,
        Math.cos(a) * DIM.TOWER_INNER_RADIUS
      );
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      cellInstanced.setMatrixAt(idx, dummy.matrix);
      cellInstanced.setColorAt(idx, baseColor);
      idx++;
    }
  }
  cellInstanced.instanceMatrix.needsUpdate = true;
  cellInstanced.instanceColor.needsUpdate = true;
  root.add(cellInstanced);

  // 3. Iconic 3D White-Painted Aluminum X-Lattice Louver Grid (36 cols x 12 rows)
  // Vertical main ribs (36)
  const vRibGeo = new THREE.BoxGeometry(0.085, drumH + 0.08, 0.34);
  const vRibInst = new THREE.InstancedMesh(vRibGeo, materials.latticeAluminum, cols);
  for (let c = 0; c < cols; c++) {
    const a = c * dTheta;
    dummy.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.12),
      DIM.TOWER_BOTTOM + drumH / 2,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.12)
    );
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    vRibInst.setMatrixAt(c, dummy.matrix);
  }
  vRibInst.instanceMatrix.needsUpdate = true;
  vRibInst.castShadow = true;
  root.add(vRibInst);

  // Horizontal main rings (13)
  const hRingGeo = new THREE.TorusGeometry(DIM.TOWER_LATTICE_RADIUS, 0.055, 6, 72);
  hRingGeo.rotateX(Math.PI / 2);
  for (let r = 0; r <= rows; r++) {
    const y = DIM.TOWER_BOTTOM + r * rowH;
    const ring = new THREE.Mesh(hRingGeo, materials.latticeAluminum);
    ring.position.y = y;
    root.add(ring);
  }

  // Per-cell 8-spoke star louver (vertical center bar + horizontal center bar + two X diagonals)
  // Matching the distinctive star-diamond aluminum lattice clearly visible in daytime photo 1!
  const outerCellW = 2 * DIM.TOWER_LATTICE_RADIUS * Math.tan(dTheta / 2);
  const diagLen = Math.hypot(outerCellW * 0.92, rowH * 0.92);
  const diagAngle = Math.atan2(rowH, outerCellW);

  const diagGeo = new THREE.BoxGeometry(diagLen, 0.036, 0.16);
  const subVGeo = new THREE.BoxGeometry(0.034, rowH * 0.94, 0.14);
  const subHGeo = new THREE.BoxGeometry(outerCellW * 0.94, 0.034, 0.14);

  const diagAInst = new THREE.InstancedMesh(diagGeo, materials.latticeAluminum, totalCells);
  const diagBInst = new THREE.InstancedMesh(diagGeo, materials.latticeAluminum, totalCells);
  const subVInst = new THREE.InstancedMesh(subVGeo, materials.latticeAluminum, totalCells);
  const subHInst = new THREE.InstancedMesh(subHGeo, materials.latticeAluminum, totalCells);

  idx = 0;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const a = (c + 0.5) * dTheta;
      const px = Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.04);
      const pz = Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.04);

      dummy.position.set(px, y, pz);
      dummy.rotation.set(0, a, diagAngle, 'YXZ');
      dummy.updateMatrix();
      diagAInst.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, a, -diagAngle, 'YXZ');
      dummy.updateMatrix();
      diagBInst.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, a, 0, 'YXZ');
      dummy.updateMatrix();
      subVInst.setMatrixAt(idx, dummy.matrix);
      subHInst.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  [diagAInst, diagBInst, subVInst, subHInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  });

  // 4. 3x Mitsubishi Three-Diamond (スリーダイヤ) mounted at 120 deg intervals
  const diamondGroups = [];
  for (const angle of DIM.DIAMOND_BASE_ANGLES) {
    const dGroup = createThreeDiamondGroup(
      DIM.DIAMOND_LENGTH,
      DIM.DIAMOND_HALF_W,
      DIM.DIAMOND_DEPTH,
      materials.diamondShellMat,
      materials.diamondFaceMat
    );
    dGroup.position.set(
      Math.sin(angle) * DIM.DIAMOND_RADIUS,
      DIM.DIAMOND_CENTER_Y,
      Math.cos(angle) * DIM.DIAMOND_RADIUS
    );
    dGroup.rotation.y = angle;
    root.add(dGroup);
    diamondGroups.push(dGroup);
  }

  // 5. Roof Crown Cap (48.0 m), Maintenance Railing, & Lightning/Antenna Mast
  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_LATTICE_RADIUS + 0.08, DIM.TOWER_LATTICE_RADIUS + 0.08, 0.22, 48),
    materials.spandrelMat
  );
  crownCap.position.y = DIM.TOWER_CROWN_TOP - 0.11;
  root.add(crownCap);

  // Perimeter maintenance railing posts & ring
  const railRing = new THREE.Mesh(
    new THREE.TorusGeometry(DIM.TOWER_LATTICE_RADIUS - 0.45, 0.035, 6, 48),
    materials.stainless
  );
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = DIM.TOWER_CROWN_TOP + 0.95;
  root.add(railRing);

  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, materials.stainless);
    post.position.set(
      Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.45),
      DIM.TOWER_CROWN_TOP + 0.48,
      Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.45)
    );
    root.add(post);
  }

  // Central mast / lightning rod
  const mastH = DIM.ANTENNA_TOP - DIM.TOWER_CROWN_TOP;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.10, mastH, 10),
    materials.stainless
  );
  mast.position.y = DIM.TOWER_CROWN_TOP + mastH / 2;
  root.add(mast);

  // Red aviation obstruction beacon at top of mast
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2211,
    emissive: new THREE.Color(0xff1100),
    emissiveIntensity: 2.5,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
  beacon.position.y = DIM.ANTENNA_TOP + 0.05;
  root.add(beacon);

  // Subtle tower glow light for sky/building spill
  const towerLight = new THREE.PointLight(0xff4422, 1.8, 38, 1.5);
  towerLight.position.set(0, 41.5, 9.5);
  root.add(towerLight);

  // Helper API for the Electronic Brain sequencer
  const tmpColor = new THREE.Color();

  function setCellColor(row, col, r, g, b) {
    const cellIdx = row * cols + col;
    tmpColor.setRGB(r, g, b);
    cellInstanced.setColorAt(cellIdx, tmpColor);
  }

  function commitCells() {
    cellInstanced.instanceColor.needsUpdate = true;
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

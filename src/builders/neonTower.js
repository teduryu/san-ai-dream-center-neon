import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createCurvedThreeDiamondGroup, createStarCellGeometry } from '../core/geometry.js';

export function buildNeonTower(materials) {
  const root = new THREE.Group();
  root.name = 'MitsubishiNeonTower';

  const drumH = DIM.TOWER_TOP - DIM.TOWER_BOTTOM;
  const cols = DIM.TOWER_COLS; // 48
  const rows = DIM.TOWER_ROWS; // 8
  const totalCells = cols * rows; // 384
  const tubesPerCell = 3;
  const totalTubes = totalCells * tubesPerCell; // 1,152 [ASSUMED: 3 per cell]
  const rowH = drumH / rows;
  const dTheta = (Math.PI * 2) / cols;

  // 1. Inner structural opaque dark core drum
  const coreDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.TOWER_INNER_RADIUS - 0.14, DIM.TOWER_INNER_RADIUS - 0.14, drumH, 64),
    materials.darkMetal
  );
  coreDrum.position.y = DIM.TOWER_BOTTOM + drumH / 2;
  root.add(coreDrum);

  // 2. Backlit Reflector Bays (one addressable reflector panel per lattice cell)
  const cellW = 2 * DIM.TOWER_INNER_RADIUS * Math.tan(dTheta / 2) * 0.94;
  const reflectorGeo = new THREE.BoxGeometry(cellW, rowH * 0.90, 0.06);
  const reflectorMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: true,
  });
  const reflectorInst = new THREE.InstancedMesh(reflectorGeo, reflectorMat, totalCells);

  // 3. Vertical glass neon tubes: the 1963 photo shows vertical streaks of light behind the lattice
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

  // 3b. F-09: Neon Tube Physical Hardware — Electrode Rubber Boots, Porcelain Insulators & Y-Clips
  //     (all InstancedMesh so all hardware micro-parts cost only 3 draw calls)
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xe6e4dc,
    roughness: 0.22,
    metalness: 0.05,
  });
  const bootGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.075, 6);
  const insulatorGeo = new THREE.CylinderGeometry(0.020, 0.026, 0.14, 6);
  insulatorGeo.rotateX(Math.PI / 2);
  const clipGeo = new THREE.BoxGeometry(0.090, 0.026, 0.036);

  const bootInst = new THREE.InstancedMesh(bootGeo, materials.gasketRubber, totalTubes * 2);
  const insulatorInst = new THREE.InstancedMesh(insulatorGeo, porcelainMat, totalTubes * 2);
  const clipInst = new THREE.InstancedMesh(clipGeo, materials.stainless, totalTubes * 2);

  let hwIdx = 0;
  const bootYOff = rowH * 0.41;
  const insYOff = rowH * 0.28;
  const insRadius = (DIM.TOWER_INNER_RADIUS + DIM.TOWER_TUBE_RADIUS) * 0.5;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const aCenter = (c + 0.5) * dTheta;
      for (let t = 0; t < tubesPerCell; t++) {
        const aTube = aCenter + (t - 1) * (dTheta * 0.27);
        const sT = Math.sin(aTube);
        const cT = Math.cos(aTube);

        for (const sgn of [-1, 1]) {
          // Electrode rubber boot/cap at top & bottom tube bend-backs (coaxial with glass tube)
          dummy.position.set(sT * DIM.TOWER_TUBE_RADIUS, y + sgn * bootYOff, cT * DIM.TOWER_TUBE_RADIUS);
          dummy.rotation.set(0, aTube, 0);
          dummy.updateMatrix();
          bootInst.setMatrixAt(hwIdx, dummy.matrix);

          // Porcelain stand-off insulator bridging reflector bay to neon tube
          dummy.position.set(sT * insRadius, y + sgn * insYOff, cT * insRadius);
          dummy.rotation.set(0, aTube, 0);
          dummy.updateMatrix();
          insulatorInst.setMatrixAt(hwIdx, dummy.matrix);

          // Stainless Y-bracket clip cradling the glass tube
          dummy.position.set(sT * (DIM.TOWER_TUBE_RADIUS - 0.016), y + sgn * insYOff, cT * (DIM.TOWER_TUBE_RADIUS - 0.016));
          dummy.rotation.set(0, aTube, 0);
          dummy.updateMatrix();
          clipInst.setMatrixAt(hwIdx, dummy.matrix);

          hwIdx++;
        }
      }
    }
  }
  [bootInst, insulatorInst, clipInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  });

  // 3c. F-10: High-Voltage Neon Transformer Boxes & Electrical Conduits behind reflector bays
  const xfCols = 12;
  const xfRows = rows / 2;
  const xfGeo = new THREE.BoxGeometry(0.34, 0.26, 0.08);
  const xfInst = new THREE.InstancedMesh(xfGeo, materials.darkMetal, xfCols * xfRows);
  const conduitVGeo = new THREE.CylinderGeometry(0.028, 0.028, drumH, 6);
  const conduitVInst = new THREE.InstancedMesh(conduitVGeo, materials.spandrelMat, xfCols);

  let xfIdx = 0;
  for (let i = 0; i < xfCols; i++) {
    const a = (i / xfCols) * Math.PI * 2 + dTheta * 0.5;
    const sA = Math.sin(a);
    const cA = Math.cos(a);

    dummy.position.set(sA * (DIM.TOWER_INNER_RADIUS - 0.07), DIM.TOWER_BOTTOM + drumH / 2, cA * (DIM.TOWER_INNER_RADIUS - 0.07));
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    conduitVInst.setMatrixAt(i, dummy.matrix);

    for (let j = 0; j < xfRows; j++) {
      const y = DIM.TOWER_BOTTOM + (j * 2 + 1.0) * rowH;
      // Sits in the 11 cm slot between coreDrum and reflector, 1.5 cm clear of each
      dummy.position.set(sA * (DIM.TOWER_INNER_RADIUS - 0.085), y, cA * (DIM.TOWER_INNER_RADIUS - 0.085));
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      xfInst.setMatrixAt(xfIdx++, dummy.matrix);
    }
  }
  xfInst.instanceMatrix.needsUpdate = true;
  conduitVInst.instanceMatrix.needsUpdate = true;
  root.add(xfInst, conduitVInst);

  // Horizontal feeder conduit rings every 2 rows
  const conduitRingGeo = new THREE.TorusGeometry(DIM.TOWER_INNER_RADIUS - 0.06, 0.022, 6, 48);
  conduitRingGeo.rotateX(Math.PI / 2);
  for (let j = 0; j < xfRows; j++) {
    const ring = new THREE.Mesh(conduitRingGeo, materials.spandrelMat);
    ring.position.y = DIM.TOWER_BOTTOM + (j * 2 + 1.0) * rowH;
    root.add(ring);
  }

  // 4. White lattice of star cells: each cell rises to a tip beyond the frame plane (Jan 1963 / Oct 1964 photos)
  const latticeMat = materials.latticeAluminum.clone();
  latticeMat.color.setHex(0xf3f1ea);
  latticeMat.metalness = 0.05;
  latticeMat.roughness = 0.55;

  const vRibGeo = new THREE.BoxGeometry(0.055, drumH + 0.08, 0.30);
  const vRibInst = new THREE.InstancedMesh(vRibGeo, latticeMat, cols);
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
  hRingShape.absarc(0, 0, DIM.TOWER_LATTICE_RADIUS + 0.03, 0, Math.PI * 2, false);
  const hRingHole = new THREE.Path();
  hRingHole.absarc(0, 0, DIM.TOWER_LATTICE_RADIUS - 0.28, 0, Math.PI * 2, true);
  hRingShape.holes.push(hRingHole);
  const hRingGeo = new THREE.ExtrudeGeometry(hRingShape, {
    depth: 0.07,
    bevelEnabled: false,
    curveSegments: 96,
  });
  hRingGeo.rotateX(Math.PI / 2);

  for (let r = 0; r <= rows; r++) {
    const ring = new THREE.Mesh(hRingGeo, latticeMat);
    ring.position.y = DIM.TOWER_BOTTOM + r * rowH + 0.035;
    ring.castShadow = true;
    root.add(ring);
  }

  const cellPlaneR = DIM.TOWER_LATTICE_RADIUS * Math.cos(dTheta / 2);
  const starInst = new THREE.InstancedMesh(
    createStarCellGeometry({
      width: 2 * DIM.TOWER_LATTICE_RADIUS * Math.sin(dTheta / 2),
      height: rowH,
      tipDepth: DIM.TOWER_STAR_DEPTH,
    }),
    latticeMat,
    totalCells
  );
  cellIdx = 0;
  for (let r = 0; r < rows; r++) {
    const y = DIM.TOWER_BOTTOM + (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      const a = (c + 0.5) * dTheta;
      dummy.position.set(Math.sin(a) * cellPlaneR, y, Math.cos(a) * cellPlaneR);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      starInst.setMatrixAt(cellIdx++, dummy.matrix);
    }
  }
  starInst.instanceMatrix.needsUpdate = true;
  starInst.castShadow = true;
  starInst.receiveShadow = true;
  root.add(starInst);

  // 5. 3x Cylindrically-Wrapped Mitsubishi Three-Diamond at 120 deg intervals
  // 3-face x 3-arm fully independent materials (F-14)
  const faceArmFaceMats = [];
  const faceArmTubeMats = [];
  for (let fIdx = 0; fIdx < DIM.DIAMOND_BASE_ANGLES.length; fIdx++) {
    const angle = DIM.DIAMOND_BASE_ANGLES[fIdx];
    const armFaceMats = [0, 1, 2].map(() => materials.diamondFaceMat.clone());
    const armTubeMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
      color: 0xb5301f,
      emissive: new THREE.Color(0xff3a1e),
      emissiveIntensity: 2.2,
      roughness: 0.3,
      metalness: 0.0,
    }));
    faceArmFaceMats.push(armFaceMats);
    faceArmTubeMats.push(armTubeMats);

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
      bulbPitch: DIM.DIAMOND_BULB_PITCH,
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

  // Gondola davits. The photos show a clean crown line, so five stay folded below the rim;
  // the front-right twin rig (i = 0) only appears together with the gondola.
  const davitBaseGeo = new THREE.BoxGeometry(0.24, 1.05, 0.24);
  const davitArmGeo = new THREE.BoxGeometry(0.12, 0.12, 1.24);
  const gondolaHalfSpan = 2.10 / 2 - 0.04; // Matches cable X = +/-1.01 m
  let gondolaDavit = null;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const davit = new THREE.Group();
    const davitR = i === 0 ? DIM.TOWER_LATTICE_RADIUS - 0.52 : 5.0;
    davit.position.set(
      Math.sin(a) * davitR,
      i === 0 ? DIM.TOWER_CROWN_TOP : DIM.TOWER_CROWN_TOP - 0.66,
      Math.cos(a) * davitR
    );
    davit.rotation.y = a;

    if (i === 0) {
      gondolaDavit = davit;
      // Twin davit arms extending to r = 7.96 m to anchor both cables
      for (const sx of [-gondolaHalfSpan, gondolaHalfSpan]) {
        const stand = new THREE.Mesh(davitBaseGeo, materials.spandrelMat);
        stand.position.set(sx, 0.52, 0);
        const arm = new THREE.Mesh(davitArmGeo, materials.stainless);
        arm.position.set(sx, 1.02, 0.53);
        davit.add(stand, arm);
      }
      const tieBar = new THREE.Mesh(new THREE.BoxGeometry(gondolaHalfSpan * 2 + 0.24, 0.10, 0.12), materials.stainless);
      tieBar.position.set(0, 1.02, 1.05);
      davit.add(tieBar);
    } else {
      const stand = new THREE.Mesh(davitBaseGeo, materials.spandrelMat);
      stand.scale.y = 0.5;
      stand.position.y = 0.26;
      const arm = new THREE.Mesh(davitArmGeo, materials.stainless);
      arm.position.set(0, 0.56, 0.53);
      davit.add(stand, arm);
    }
    root.add(davit);
  }

  // 6e. F-13: Suspended Window-Cleaning Gondola & Dynamic Suspension Cables (Ginza front-right twin davit, 30 deg)
  const gondolaAngle = Math.PI / 6;
  // r = 7.86 m keeps rubber guide rollers (r_inner = 7.305 m) cleanly clear of mullion noses (7.293 m)
  const gondolaRadius = 7.86;
  const gondolaAnchorY = DIM.TOWER_CROWN_TOP + 1.02;
  const gondolaRig = new THREE.Group();
  gondolaRig.position.set(
    Math.sin(gondolaAngle) * gondolaRadius,
    0,
    Math.cos(gondolaAngle) * gondolaRadius
  );
  gondolaRig.rotation.y = gondolaAngle;

  const gondolaCar = new THREE.Group();
  const gW = 2.10;
  const gH = 1.06;
  const gD = 0.84;
  // Deck floor + lower kick-panel skirt (1963 ad-panel surface)
  const gFloor = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.08, gD), materials.spandrelMat);
  gFloor.position.y = 0.04;
  const gSkirtFront = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.34, 0.04), materials.latticeAluminum);
  gSkirtFront.position.set(0, 0.21, gD / 2 - 0.02);
  const gSkirtBack = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.34, 0.04), materials.spandrelMat);
  gSkirtBack.position.set(0, 0.21, -gD / 2 + 0.02);
  gondolaCar.add(gFloor, gSkirtFront, gSkirtBack);

  // 4 corner posts + top & mid stainless safety rails
  const gPostGeo = new THREE.CylinderGeometry(0.022, 0.022, gH, 6);
  for (const sx of [-gW / 2 + 0.04, gW / 2 - 0.04]) {
    for (const sz of [-gD / 2 + 0.04, gD / 2 - 0.04]) {
      const post = new THREE.Mesh(gPostGeo, materials.stainless);
      post.position.set(sx, gH / 2, sz);
      gondolaCar.add(post);
    }
    // End hoist winch drum boxes
    const winch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.28), materials.darkMetal);
    winch.position.set(sx, gH * 0.62, 0);
    gondolaCar.add(winch);
    // Rubber guide rollers protecting the curved glass curtain wall
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 10), materials.gasketRubber);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(sx * 0.78, 0.18, -gD / 2 - 0.06);
    gondolaCar.add(roller);
  }
  for (const ry of [0.64, gH]) {
    for (const sz of [-gD / 2 + 0.04, gD / 2 - 0.04]) {
      const railH = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.032, 0.032), materials.stainless);
      railH.position.set(0, ry, sz);
      gondolaCar.add(railH);
    }
    for (const sx of [-gW / 2 + 0.04, gW / 2 - 0.04]) {
      const railS = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, gD), materials.stainless);
      railS.position.set(sx, ry, 0);
      gondolaCar.add(railS);
    }
  }
  gondolaRig.add(gondolaCar);

  // Two dynamic vertical steel suspension cables stretching from rooftop davit to gondola winches
  const cableGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6);
  const cableL = new THREE.Mesh(cableGeo, materials.stainless);
  const cableR = new THREE.Mesh(cableGeo, materials.stainless);
  gondolaRig.add(cableL, cableR);
  root.add(gondolaRig);

  function setGondolaHeight(y) {
    const clampedY = Math.max(1.2, Math.min(DIM.BUILDING_HEIGHT + 0.4, y));
    gondolaCar.position.y = clampedY;
    const cableBotY = clampedY + gH * 0.76;
    const cableLen = Math.max(0.5, gondolaAnchorY - cableBotY);
    const cableMidY = cableBotY + cableLen * 0.5;
    cableL.scale.set(1, cableLen, 1);
    cableL.position.set(-gW / 2 + 0.04, cableMidY, 0);
    cableR.scale.set(1, cableLen, 1);
    cableR.position.set(gW / 2 - 0.04, cableMidY, 0);
  }

  function setGondolaVisible(visible) {
    gondolaRig.visible = visible;
    gondolaDavit.visible = visible;
  }
  setGondolaHeight(1.6);
  setGondolaVisible(false); // Only documented for the opening ceremony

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

  // 6b. F-10: Rooftop Weatherproof Electrical Distribution Cabinets & Junction Boxes
  const panelGeo = new THREE.BoxGeometry(0.95, 1.32, 0.44);
  const jboxGeo = new THREE.BoxGeometry(0.32, 0.36, 0.18);
  for (const ang of [Math.PI * 0.72, Math.PI * 1.18]) {
    const cabGroup = new THREE.Group();
    cabGroup.position.set(Math.sin(ang) * 4.85, DIM.TOWER_CROWN_TOP - 0.67, Math.cos(ang) * 4.85);
    cabGroup.rotation.y = ang + Math.PI;
    const cab = new THREE.Mesh(panelGeo, materials.spandrelMat);
    cab.position.y = 0.66;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.52), materials.darkMetal);
    hood.position.set(0, 1.35, 0.03);
    const jbox = new THREE.Mesh(jboxGeo, materials.darkMetal);
    jbox.position.set(0.68, 0.78, 0);
    cabGroup.add(cab, hood, jbox);
    root.add(cabGroup);
  }

  // 6c. F-11: Rear-Side Caged Vertical Maintenance Ladder (35.1 m -> crown)
  const ladderAngle = Math.PI * 0.88; // Rear service-tower side, unobtrusive from Ginza 4-chome front
  const ladderR = DIM.TOWER_LATTICE_RADIUS + DIM.TOWER_STAR_DEPTH + 0.20;
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(
    Math.sin(ladderAngle) * ladderR,
    DIM.TOWER_BOTTOM,
    Math.cos(ladderAngle) * ladderR
  );
  ladderGroup.rotation.y = ladderAngle;

  const ladderH = (DIM.TOWER_CROWN_TOP + 0.05) - DIM.TOWER_BOTTOM;
  const railSideGeo = new THREE.CylinderGeometry(0.022, 0.022, ladderH, 6);
  for (const sx of [-0.22, 0.22]) {
    const sideRail = new THREE.Mesh(railSideGeo, materials.stainless);
    sideRail.position.set(sx, ladderH / 2, 0);
    ladderGroup.add(sideRail);
  }

  // 45 instanced ladder rungs (0.30 m pitch)
  const rungCount = Math.floor(ladderH / 0.30);
  const rungGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6);
  rungGeo.rotateZ(Math.PI / 2);
  const rungInst = new THREE.InstancedMesh(rungGeo, materials.stainless, rungCount);
  for (let i = 0; i < rungCount; i++) {
    dummy.position.set(0, 0.25 + i * 0.30, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    rungInst.setMatrixAt(i, dummy.matrix);
  }
  rungInst.instanceMatrix.needsUpdate = true;
  ladderGroup.add(rungInst);

  // Safety cage hoops (starting 2.2 m above bottom) + 3 vertical cage straps
  const cageStartY = 2.2;
  const cageEndY = ladderH - 0.15;
  const hoopGeo = new THREE.TorusGeometry(0.38, 0.016, 6, 16, Math.PI * 1.25);
  hoopGeo.rotateX(Math.PI / 2);
  hoopGeo.rotateY(-Math.PI * 0.125);
  for (let y = cageStartY; y <= cageEndY; y += 1.05) {
    const hoop = new THREE.Mesh(hoopGeo, materials.stainless);
    hoop.position.set(0, y, 0.30);
    ladderGroup.add(hoop);
  }
  const cageStrapH = cageEndY - cageStartY;
  const cageStrapGeo = new THREE.BoxGeometry(0.032, cageStrapH, 0.012);
  for (const ang of [-0.95, 0, 0.95]) {
    const strap = new THREE.Mesh(cageStrapGeo, materials.stainless);
    strap.position.set(Math.sin(ang) * 0.38, cageStartY + cageStrapH / 2, 0.30 + Math.cos(ang) * 0.38);
    strap.rotation.y = ang;
    ladderGroup.add(strap);
  }
  root.add(ladderGroup);

  // 6d. F-11: Franklin Lightning Arrestor Prongs (Central Crown + 4 Perimeter Rods) & Copper Down-Conductors
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb87344,
    metalness: 0.84,
    roughness: 0.32,
  });
  const prongGeo = new THREE.ConeGeometry(0.018, 0.38, 6);
  // 3 angled secondary discharge prongs around central mast apex below aviation beacon
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const prong = new THREE.Mesh(prongGeo, copperMat);
    prong.position.set(Math.sin(a) * 0.14, DIM.ANTENNA_TOP - 0.18, Math.cos(a) * 0.14);
    prong.rotation.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
    root.add(prong);
  }
  // 4 perimeter lightning rods + vertical copper down-conductors along outer truss
  const perimRodGeo = new THREE.CylinderGeometry(0.012, 0.022, 0.45, 6);
  const downWireGeo = new THREE.CylinderGeometry(0.010, 0.010, drumH + 0.6, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rRod = DIM.TOWER_LATTICE_RADIUS - 0.22;
    const rod = new THREE.Mesh(perimRodGeo, copperMat);
    rod.position.set(Math.sin(a) * rRod, DIM.TOWER_CROWN_TOP + 0.20, Math.cos(a) * rRod);
    const tip = new THREE.Mesh(prongGeo, copperMat);
    tip.scale.setScalar(0.65);
    tip.position.set(Math.sin(a) * rRod, DIM.TOWER_CROWN_TOP + 0.52, Math.cos(a) * rRod);
    const wire = new THREE.Mesh(downWireGeo, copperMat);
    wire.position.set(Math.sin(a) * (DIM.TOWER_LATTICE_RADIUS - 0.16), DIM.TOWER_BOTTOM + drumH / 2 + 0.2, Math.cos(a) * (DIM.TOWER_LATTICE_RADIUS - 0.16));
    root.add(rod, tip, wire);
  }

  // Spill onto the building and ground. Kept well clear of the lattice so it makes no hot spot there.
  const towerLight = new THREE.PointLight(0xfff0d8, 32.0, 46, 1.5);
  towerLight.position.set(0, 40.5, 17.0);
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

  function setDiamondState(hexColor, emissiveIntensity, armFactors = [1, 1, 1], faceScales = [1, 1, 1]) {
    for (let fIdx = 0; fIdx < faceArmFaceMats.length; fIdx++) {
      const fScale = faceScales[fIdx] ?? 1.0;
      const fMats = faceArmFaceMats[fIdx];
      const tMats = faceArmTubeMats[fIdx];
      const armsForFace = Array.isArray(armFactors[0]) ? (armFactors[fIdx] || [1, 1, 1]) : armFactors;
      for (let i = 0; i < 3; i++) {
        const f = (armsForFace[i] ?? 1.0) * fScale;
        const lit = emissiveIntensity * f;
        fMats[i].emissive.setHex(hexColor);
        fMats[i].emissiveIntensity = lit * 0.16;

        tMats[i].emissive.setHex(hexColor);
        tMats[i].emissiveIntensity = lit * 1.05;
      }
    }
  }

  function setTowerSpill(hexColor, intensity) {
    towerLight.color.setHex(hexColor);
    towerLight.intensity = intensity * 24.0;
    // Light from the panels scatters along the white fins
    latticeMat.emissive.setHex(hexColor);
    latticeMat.emissiveIntensity = intensity * 0.02;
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
    setGondolaHeight,
    setGondolaVisible,
  };
}

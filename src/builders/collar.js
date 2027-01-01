import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createSanAiScriptLogo } from '../core/geometry.js';
import { createBeltChannelTextures } from '../core/materials.js';

export function buildCollarAndBelt(materials) {
  const root = new THREE.Group();
  root.name = 'CollarAndBelt';

  // 1. Shadow gap between the 9F roof and the overhanging belt (31.0 m - 33.2 m)
  const collarH = DIM.COLLAR_TOP - DIM.COLLAR_BOTTOM;
  const collarCenterY = DIM.COLLAR_BOTTOM + collarH / 2;
  const dummy = new THREE.Object3D();

  // Matte near-black so the gap reads as shadow by day and night
  const gapMat = new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.95, metalness: 0.0 });
  const collarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.COLLAR_RADIUS, DIM.COLLAR_RADIUS, collarH, 64),
    gapMat
  );
  collarMesh.position.y = collarCenterY;
  collarMesh.castShadow = true;
  root.add(collarMesh);

  // Dark soffit closing the underside of the belt
  const soffit = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.BELT_RADIUS - 0.02, DIM.BELT_RADIUS - 0.02, 0.05, 72),
    gapMat
  );
  soffit.position.y = DIM.BELT_BOTTOM - 0.02;
  root.add(soffit);

  // 24 radiating steel struts with soffit beams, visible under the belt in the 1963 and 1970 photos
  const strutCount = 24;
  const foot = [DIM.COLLAR_RADIUS + 0.02, DIM.COLLAR_BOTTOM + 0.30];
  const head = [DIM.BELT_RADIUS - 0.20, DIM.BELT_BOTTOM - 0.22];
  const strutLen = Math.hypot(head[0] - foot[0], head[1] - foot[1]);
  const strutTilt = Math.atan2(head[0] - foot[0], head[1] - foot[1]);
  const beamLen = DIM.BELT_RADIUS - DIM.COLLAR_RADIUS - 0.06;
  const strutInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.11, strutLen, 0.11),
    materials.spandrelMat,
    strutCount
  );
  const beamInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.13, 0.20, beamLen),
    materials.spandrelMat,
    strutCount
  );
  for (let i = 0; i < strutCount; i++) {
    const a = ((i + 0.5) / strutCount) * Math.PI * 2;
    const rStrut = (foot[0] + head[0]) / 2;
    dummy.position.set(Math.sin(a) * rStrut, (foot[1] + head[1]) / 2, Math.cos(a) * rStrut);
    dummy.rotation.set(strutTilt, a, 0, 'YXZ');
    dummy.updateMatrix();
    strutInst.setMatrixAt(i, dummy.matrix);

    const rBeam = DIM.COLLAR_RADIUS + beamLen / 2;
    dummy.position.set(Math.sin(a) * rBeam, DIM.BELT_BOTTOM - 0.14, Math.cos(a) * rBeam);
    dummy.rotation.set(0, a, 0, 'YXZ');
    dummy.updateMatrix();
    beamInst.setMatrixAt(i, dummy.matrix);
  }
  strutInst.instanceMatrix.needsUpdate = true;
  beamInst.instanceMatrix.needsUpdate = true;
  root.add(strutInst, beamInst);

  // Bold "San-ai" script. Only the crossing-side one is confirmed; the other two are [ASSUMED].
  const sanAiNeonMat = materials.sanAiRedNeon;
  for (const angle of DIM.DIAMOND_BASE_ANGLES) {
    root.add(createSanAiScriptLogo({
      baseAngle: angle + DIM.LOGO_OFFSET,
      logoRadius: DIM.LOGO_RADIUS,
      centerY: collarCenterY - 0.06,
      faceMat: sanAiNeonMat,
      backingMat: materials.darkMetal,
      railMat: materials.darkMetal,
    }));
  }

  // 2. Illuminated Advertisement Belt with 3D Raised Channel Letters (33.2 m - 35.1 m, F-12)
  const beltH = DIM.BELT_TOP - DIM.BELT_BOTTOM;
  const beltCenterY = DIM.BELT_BOTTOM + beltH / 2;
  const validBeltPresets = new Set(['english1963', 'hiragana1963', 'kanji1965', 'neocolor1968']);
  const beltTexCache = Object.create(null);
  function getBeltTexSet(presetId) {
    const key = validBeltPresets.has(presetId) ? presetId : 'english1963';
    if (!beltTexCache[key]) {
      beltTexCache[key] = createBeltChannelTextures(key);
    }
    return beltTexCache[key];
  }
  const initialBeltSet = getBeltTexSet('english1963');

  const beltMat = new THREE.MeshStandardMaterial({
    map: initialBeltSet.bgTex,
    emissive: new THREE.Color(0xfff6e8),
    emissiveMap: initialBeltSet.bgTex,
    emissiveIntensity: 0.68,
    roughness: 0.34,
    metalness: 0.08,
  });

  const beltGeo = new THREE.CylinderGeometry(
    DIM.BELT_RADIUS,
    DIM.BELT_RADIUS,
    beltH,
    72,
    1,
    false
  );
  const beltMesh = new THREE.Mesh(beltGeo, beltMat);
  beltMesh.position.y = beltCenterY;
  beltMesh.rotation.y = -Math.PI * 0.5;
  beltMesh.castShadow = true;
  root.add(beltMesh);

  // 36 slim vertical stainless acrylic-panel joint strips around the backlit belt
  const jointBarGeo = new THREE.BoxGeometry(0.028, beltH - 0.14, 0.026);
  const jointBarInst = new THREE.InstancedMesh(jointBarGeo, materials.stainless, 36);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * (DIM.BELT_RADIUS + 0.012), beltCenterY, Math.cos(a) * (DIM.BELT_RADIUS + 0.012));
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    jointBarInst.setMatrixAt(i, dummy.matrix);
  }
  jointBarInst.instanceMatrix.needsUpdate = true;
  root.add(jointBarInst);

  // 3D Raised Channel Letter Layers: 4 extruded metallic return shells + crisp front plate (~7.6 cm projection)
  const channelSideMat = new THREE.MeshStandardMaterial({
    map: initialBeltSet.sideTex,
    alphaTest: 0.45,
    roughness: 0.38,
    metalness: 0.62,
    side: THREE.DoubleSide,
  });
  for (const rOff of [0.018, 0.034, 0.050, 0.066]) {
    const sideShell = new THREE.Mesh(
      new THREE.CylinderGeometry(DIM.BELT_RADIUS + rOff, DIM.BELT_RADIUS + rOff, beltH, 72, 1, true),
      channelSideMat
    );
    sideShell.position.y = beltCenterY;
    sideShell.rotation.y = -Math.PI * 0.5;
    root.add(sideShell);
  }

  const channelFrontMat = new THREE.MeshStandardMaterial({
    map: initialBeltSet.frontTex,
    alphaTest: 0.45,
    roughness: 0.62,
    metalness: 0.0,
    emissive: new THREE.Color(0x11151d),
    emissiveIntensity: 0.08,
    side: THREE.FrontSide,
  });
  const channelFront = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.BELT_RADIUS + 0.076, DIM.BELT_RADIUS + 0.076, beltH, 72, 1, true),
    channelFrontMat
  );
  channelFront.position.y = beltCenterY;
  channelFront.rotation.y = -Math.PI * 0.5;
  root.add(channelFront);

  // Top & bottom stainless steel belt moldings
  const trimGeo = new THREE.TorusGeometry(DIM.BELT_RADIUS + 0.065, 0.068, 8, 72);
  trimGeo.rotateX(Math.PI / 2);
  const trimBot = new THREE.Mesh(trimGeo, materials.stainless);
  trimBot.position.y = DIM.BELT_BOTTOM + 0.05;
  const trimTop = new THREE.Mesh(trimGeo, materials.stainless);
  trimTop.position.y = DIM.BELT_TOP - 0.05;
  root.add(trimBot, trimTop);

  function setBeltPreset(presetId) {
    const set = getBeltTexSet(presetId);
    beltMat.map = set.bgTex;
    beltMat.emissiveMap = set.bgTex;
    beltMat.needsUpdate = true;

    channelSideMat.map = set.sideTex;
    channelSideMat.needsUpdate = true;

    channelFrontMat.map = set.frontTex;
    channelFrontMat.needsUpdate = true;
  }

  function setLighting(neonOn, intensityScale = 1.0) {
    sanAiNeonMat.emissiveIntensity = neonOn ? 1.55 * intensityScale : 0.08;
    sanAiNeonMat.color.setHex(neonOn ? 0xff4a4a : 0xd6404a);
    beltMat.emissiveIntensity = neonOn ? 0.68 * intensityScale : 0.06;
    channelFrontMat.emissiveIntensity = neonOn ? 0.10 * intensityScale : 0.02;
  }

  function dispose() {
    beltMat.map = null;
    beltMat.emissiveMap = null;
    channelSideMat.map = null;
    channelFrontMat.map = null;
    channelFrontMat.emissiveMap = null;
    for (const key of Object.keys(beltTexCache)) {
      const set = beltTexCache[key];
      set.bgTex.dispose();
      set.sideTex.dispose();
      set.frontTex.dispose();
      delete beltTexCache[key];
    }
  }

  return {
    group: root,
    setBeltPreset,
    setLighting,
    dispose,
  };
}

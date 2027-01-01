import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createSanAiNeonLogo3D } from '../core/geometry.js';
import { createBeltChannelTextures } from '../core/materials.js';

export function buildCollarAndBelt(materials) {
  const root = new THREE.Group();
  root.name = 'CollarAndBelt';

  // 1. Recessed dark fluted San-ai collar (31.0 m - 33.2 m)
  const collarH = DIM.COLLAR_TOP - DIM.COLLAR_BOTTOM;
  const collarCenterY = DIM.COLLAR_BOTTOM + collarH / 2;

  const collarGeo = new THREE.CylinderGeometry(
    DIM.COLLAR_RADIUS,
    DIM.COLLAR_RADIUS,
    collarH,
    64
  );
  const collarMesh = new THREE.Mesh(collarGeo, materials.darkMetal);
  collarMesh.position.y = collarCenterY;
  collarMesh.castShadow = true;
  root.add(collarMesh);

  // 72 vertical dark fluted architectural ribs around the collar (seen in Photo 1)
  const fluteCount = 72;
  const fluteGeo = new THREE.BoxGeometry(0.055, collarH - 0.12, 0.08);
  const fluteInst = new THREE.InstancedMesh(fluteGeo, materials.darkMetal, fluteCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < fluteCount; i++) {
    const a = (i / fluteCount) * Math.PI * 2;
    dummy.position.set(
      Math.sin(a) * (DIM.COLLAR_RADIUS + 0.025),
      collarCenterY,
      Math.cos(a) * (DIM.COLLAR_RADIUS + 0.025)
    );
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    fluteInst.setMatrixAt(i, dummy.matrix);
  }
  fluteInst.instanceMatrix.needsUpdate = true;
  root.add(fluteInst);

  // Slim stainless steel top & bottom trim rings on the dark collar
  const collarTrimGeo = new THREE.TorusGeometry(DIM.COLLAR_RADIUS + 0.05, 0.035, 8, 64);
  collarTrimGeo.rotateX(Math.PI / 2);
  const cTrimBot = new THREE.Mesh(collarTrimGeo, materials.stainless);
  cTrimBot.position.y = DIM.COLLAR_BOTTOM + 0.06;
  const cTrimTop = new THREE.Mesh(collarTrimGeo, materials.stainless);
  cTrimTop.position.y = DIM.COLLAR_TOP - 0.06;
  root.add(cTrimBot, cTrimTop);

  // True 3D hand-crafted 1963 cursive "San-ai" neon glass tubes on 3 faces (120 deg apart)
  const sanAiNeonMat = materials.sanAiRedNeon;
  for (const angle of DIM.DIAMOND_BASE_ANGLES) {
    const logo3D = createSanAiNeonLogo3D({
      baseAngle: angle,
      collarRadius: DIM.COLLAR_RADIUS,
      centerY: collarCenterY - 0.04,
      neonMat: sanAiNeonMat,
      backingMat: materials.darkMetal,
      standoffMat: materials.stainless,
    });
    root.add(logo3D);
  }

  // Stepped soffit transition ring between collar (r=6.85) and overhanging belt (r=7.36)
  const soffitGeo = new THREE.CylinderGeometry(
    DIM.BELT_RADIUS,
    DIM.COLLAR_RADIUS,
    0.16,
    64
  );
  const soffit = new THREE.Mesh(soffitGeo, materials.spandrelMat);
  soffit.position.y = DIM.BELT_BOTTOM - 0.06;
  root.add(soffit);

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
    roughness: 0.24,
    metalness: 0.25,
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
    sanAiNeonMat.color.setHex(neonOn ? 0xff4233 : 0x7c1f1a);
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

import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createSanAiNeonLogo3D } from '../core/geometry.js';
import { createBeltTexture } from '../core/materials.js';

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

  // 2. Illuminated Advertisement Belt (33.2 m - 35.1 m)
  const beltH = DIM.BELT_TOP - DIM.BELT_BOTTOM;
  const beltTextures = {
    english1963: createBeltTexture('english1963'),
    hiragana1963: createBeltTexture('hiragana1963'),
    kanji1965: createBeltTexture('kanji1965'),
    neocolor1968: createBeltTexture('neocolor1968'),
  };

  const beltMat = new THREE.MeshStandardMaterial({
    map: beltTextures.english1963,
    emissive: new THREE.Color(0xfff6e8),
    emissiveMap: beltTextures.english1963,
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
  beltMesh.position.y = DIM.BELT_BOTTOM + beltH / 2;
  beltMesh.rotation.y = -Math.PI * 0.5;
  beltMesh.castShadow = true;
  root.add(beltMesh);

  // Top & bottom stainless steel belt moldings
  const trimGeo = new THREE.TorusGeometry(DIM.BELT_RADIUS + 0.045, 0.065, 8, 72);
  trimGeo.rotateX(Math.PI / 2);
  const trimBot = new THREE.Mesh(trimGeo, materials.stainless);
  trimBot.position.y = DIM.BELT_BOTTOM + 0.05;
  const trimTop = new THREE.Mesh(trimGeo, materials.stainless);
  trimTop.position.y = DIM.BELT_TOP - 0.05;
  root.add(trimBot, trimTop);

  function setBeltPreset(presetId) {
    const tex = beltTextures[presetId] || beltTextures.english1963;
    beltMat.map = tex;
    beltMat.emissiveMap = tex;
    beltMat.needsUpdate = true;
  }

  function setLighting(neonOn, intensityScale = 1.0) {
    sanAiNeonMat.emissiveIntensity = neonOn ? 1.55 * intensityScale : 0.08;
    sanAiNeonMat.color.setHex(neonOn ? 0xff4233 : 0x7c1f1a);
    beltMat.emissiveIntensity = neonOn ? 0.68 * intensityScale : 0.06;
  }

  return {
    group: root,
    setBeltPreset,
    setLighting,
  };
}

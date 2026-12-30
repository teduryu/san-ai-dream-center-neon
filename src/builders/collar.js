import { DIM } from '../constants.js';
import { createCurvedStripGeometry } from '../core/geometry.js';
import { createBeltTexture, createSanAiSignTexture } from '../core/materials.js';

export function buildCollarAndBelt(materials) {
  const THREE = window.THREE;
  const root = new THREE.Group();
  root.name = 'CollarAndBelt';

  // 1. Recessed dark San-ai collar (31.0 m - 33.2 m)
  const collarH = DIM.COLLAR_TOP - DIM.COLLAR_BOTTOM;
  const collarGeo = new THREE.CylinderGeometry(
    DIM.COLLAR_RADIUS,
    DIM.COLLAR_RADIUS,
    collarH,
    48
  );
  const collarMesh = new THREE.Mesh(collarGeo, materials.darkMetal);
  collarMesh.position.y = DIM.COLLAR_BOTTOM + collarH / 2;
  collarMesh.castShadow = true;
  root.add(collarMesh);

  // Subtle horizontal dark louver grooves on collar
  const grooveGeo = new THREE.TorusGeometry(DIM.COLLAR_RADIUS + 0.02, 0.025, 6, 48);
  grooveGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Mesh(grooveGeo, materials.stainless);
    g.position.y = DIM.COLLAR_BOTTOM + 0.35 + i * 0.5;
    root.add(g);
  }

  // Cursive red neon "San-ai" signs mounted on 3 faces (120 deg apart)
  const sanAiTex = createSanAiSignTexture();
  const sanAiMat = new THREE.MeshStandardMaterial({
    map: sanAiTex,
    transparent: true,
    emissive: new THREE.Color(0xff2c1f),
    emissiveMap: sanAiTex,
    emissiveIntensity: 2.3,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });

  for (const angle of DIM.DIAMOND_BASE_ANGLES) {
    const signGeo = createCurvedStripGeometry(
      DIM.COLLAR_RADIUS + 0.14,
      1.65,
      angle - 0.34,
      0.68,
      12
    );
    const signMesh = new THREE.Mesh(signGeo, sanAiMat);
    signMesh.position.y = DIM.COLLAR_BOTTOM + collarH * 0.52;
    root.add(signMesh);
  }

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
    emissiveIntensity: 1.35,
    roughness: 0.35,
    metalness: 0.08,
  });

  const beltGeo = new THREE.CylinderGeometry(
    DIM.BELT_RADIUS,
    DIM.BELT_RADIUS,
    beltH,
    64,
    1,
    false
  );
  const beltMesh = new THREE.Mesh(beltGeo, beltMat);
  beltMesh.position.y = DIM.BELT_BOTTOM + beltH / 2;
  // Rotate so text aligns cleanly facing front (+Z)
  beltMesh.rotation.y = -Math.PI * 0.5;
  beltMesh.castShadow = true;
  root.add(beltMesh);

  // Top & bottom stainless steel belt trim rings
  const trimGeo = new THREE.TorusGeometry(DIM.BELT_RADIUS + 0.04, 0.06, 8, 64);
  trimGeo.rotateX(Math.PI / 2);
  const trimBot = new THREE.Mesh(trimGeo, materials.stainless);
  trimBot.position.y = DIM.BELT_BOTTOM + 0.04;
  const trimTop = new THREE.Mesh(trimGeo, materials.stainless);
  trimTop.position.y = DIM.BELT_TOP - 0.04;
  root.add(trimBot, trimTop);

  function setBeltPreset(presetId) {
    const tex = beltTextures[presetId] || beltTextures.english1963;
    beltMat.map = tex;
    beltMat.emissiveMap = tex;
    beltMat.needsUpdate = true;
  }

  function setLighting(neonOn, intensityScale = 1.0) {
    sanAiMat.emissiveIntensity = neonOn ? 2.4 * intensityScale : 0.15;
    beltMat.emissiveIntensity = neonOn ? 1.35 * intensityScale : 0.08;
  }

  return {
    group: root,
    setBeltPreset,
    setLighting,
  };
}

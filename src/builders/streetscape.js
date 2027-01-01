import * as THREE from 'three';

// 1963 Ginza 4-chome Intersection Streetscape & Toggleable Distant Context (F-29, F-30, F-31)
// Coordinate alignment (1 unit = 1.0 m, Y-up, ground y = 0):
//   - San-ai Dream Center sits at the SW corner (origin 0,0, footprint x <= 12.2, z <= 7.6)
//   - Chuo-dori (width 27 m): x in [15.0, 42.0], center x = 28.5
//   - Harumi-dori (width 18 m): z in [15.0, 33.0], center z = 24.0
//   - Intersection center: (28.5, 24.0)

const CHUO_X0 = 15.0;
const CHUO_X1 = 42.0;
const CHUO_CX = (CHUO_X0 + CHUO_X1) * 0.5; // 28.5 (width 27 m)

const HARUMI_Z0 = 15.0;
const HARUMI_Z1 = 33.0;
const HARUMI_CZ = (HARUMI_Z0 + HARUMI_Z1) * 0.5; // 24.0 (width 18 m)

function createSidewalkTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c7e82';
  ctx.fillRect(0, 0, 256, 256);

  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const h = Math.sin((x * 13 + y * 29) * 0.17) * 8;
      const v = Math.round(122 + h);
      ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  ctx.strokeStyle = 'rgba(42, 44, 48, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignPlateTexture(bg, fg, line1, line2 = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (line2) {
    ctx.font = '700 44px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(line1, 256, 58);
    ctx.font = '700 32px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(line2, 256, 114);
  } else {
    ctx.font = '700 54px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(line1, 256, 80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildGinzaStreetscape(materials) {
  const root = new THREE.Group();
  root.name = 'Ginza1963Streetscape';

  const dummy = new THREE.Object3D();

  // Shared materials
  const tileTex = createSidewalkTileTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x3f434c,
    map: tileTex,
    roughness: 0.84,
    metalness: 0.05,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x5c6068,
    roughness: 0.78,
    metalness: 0.06,
  });
  const paintMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.72,
    metalness: 0.04,
  });
  const trackStoneMat = new THREE.MeshStandardMaterial({
    color: 0x4b4e54,
    roughness: 0.88,
    metalness: 0.06,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8e96a0,
    roughness: 0.32,
    metalness: 0.88,
  });
  const streetLampMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });
  const sigGreenMat = new THREE.MeshStandardMaterial({
    color: 0x34e898,
    emissive: new THREE.Color(0x1fd682),
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const sigRedMat = new THREE.MeshStandardMaterial({
    color: 0xff4234,
    emissive: new THREE.Color(0xff2618),
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const subwaySignMat = new THREE.MeshStandardMaterial({
    map: createSignPlateTexture('#123a78', '#ffffff', '地下鉄 銀座駅', 'GINZA SUBWAY A2'),
    emissive: new THREE.Color(0x4b86e0),
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const kobanSignMat = new THREE.MeshStandardMaterial({
    map: createSignPlateTexture('#f5f3ec', '#181b22', '銀座四丁目交番', 'POLICE BOX'),
    emissive: new THREE.Color(0xfff0cc),
    emissiveIntensity: 0.50,
    roughness: 0.32,
  });

  // =========================================================================
  // F-29: Chuo-dori (27m) & Harumi-dori (18m) Sidewalks, Curbs, Crosswalks,
  //       Streetlights, Traffic Signals, & Ginza Subway Station A2 Entrance
  // =========================================================================

  // 4 Quadrant raised sidewalks (y = 0 .. 0.13 m), inset 0.28 m from roadway curbs for clean butt joints
  const CURB_W = 0.28;
  const swQuads = [
    // SW (San-ai corner)
    { x0: -60, x1: CHUO_X0 - CURB_W, z0: -60, z1: HARUMI_Z0 - CURB_W },
    // NW (Wako corner)
    { x0: -60, x1: CHUO_X0 - CURB_W, z0: HARUMI_Z1 + CURB_W, z1: 95 },
    // SE (Nissan/Ginza 5-chome)
    { x0: CHUO_X1 + CURB_W, x1: 100, z0: -60, z1: HARUMI_Z0 - CURB_W },
    // NE (Mitsukoshi corner)
    { x0: CHUO_X1 + CURB_W, x1: 100, z0: HARUMI_Z1 + CURB_W, z1: 95 },
  ];
  for (const q of swQuads) {
    const w = q.x1 - q.x0;
    const d = q.z1 - q.z0;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.13, d), sidewalkMat);
    sw.position.set((q.x0 + q.x1) * 0.5, 0.065, (q.z0 + q.z1) * 0.5);
    sw.receiveShadow = true;
    root.add(sw);
  }

  // Granite curb edging along Chuo-dori & Harumi-dori
  const curbEdges = [
    { x: CHUO_X0 - 0.14, z: -22.5, w: 0.28, d: 75 },
    { x: CHUO_X0 - 0.14, z: 64.0, w: 0.28, d: 62 },
    { x: CHUO_X1 + 0.14, z: -22.5, w: 0.28, d: 75 },
    { x: CHUO_X1 + 0.14, z: 64.0, w: 0.28, d: 62 },
    { x: -22.64, z: HARUMI_Z0 - 0.14, w: 74.72, d: 0.28 },
    { x: 71.14, z: HARUMI_Z0 - 0.14, w: 57.72, d: 0.28 },
    { x: -22.64, z: HARUMI_Z1 + 0.14, w: 74.72, d: 0.28 },
    { x: 71.14, z: HARUMI_Z1 + 0.14, w: 57.72, d: 0.28 },
  ];
  for (const ce of curbEdges) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ce.w, 0.15, ce.d), curbMat);
    m.position.set(ce.x, 0.075, ce.z);
    m.receiveShadow = true;
    root.add(m);
  }

  // Instanced white zebra crosswalk stripes across all 4 intersection approaches
  const cwPositions = [];
  // South & North approaches across Chuo-dori (x in [16.5, 40.5])
  for (const cz of [HARUMI_Z0 - 2.6, HARUMI_Z1 + 2.6]) {
    for (let x = CHUO_X0 + 1.6; x <= CHUO_X1 - 1.6; x += 1.4) {
      cwPositions.push({ x, z: cz, rotY: 0, sx: 0.62, sz: 4.2 });
    }
  }
  // West & East approaches across Harumi-dori (z in [16.5, 31.5])
  for (const cx of [CHUO_X0 - 2.6, CHUO_X1 + 2.6]) {
    for (let z = HARUMI_Z0 + 1.5; z <= HARUMI_Z1 - 1.5; z += 1.4) {
      cwPositions.push({ x: cx, z, rotY: Math.PI / 2, sx: 0.62, sz: 4.2 });
    }
  }
  const stripeGeo = new THREE.BoxGeometry(1.0, 0.012, 1.0);
  const stripeInst = new THREE.InstancedMesh(stripeGeo, paintMat, cwPositions.length);
  for (let i = 0; i < cwPositions.length; i++) {
    const s = cwPositions[i];
    dummy.position.set(s.x, -0.001, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(s.sx, 1, s.sz);
    dummy.updateMatrix();
    stripeInst.setMatrixAt(i, dummy.matrix);
  }
  stripeInst.instanceMatrix.needsUpdate = true;
  root.add(stripeInst);

  // 1960s Ginza Suzuran-style Streetlights (街路灯, instanced poles + warm globes)
  const lampCoords = [
    // Along Harumi-dori south & north curbs
    [-22, HARUMI_Z0 - 0.85, 0], [-4, HARUMI_Z0 - 0.85, 0], [9.5, HARUMI_Z0 - 0.85, 0],
    [47, HARUMI_Z0 - 0.85, 0], [64, HARUMI_Z0 - 0.85, 0],
    [-22, HARUMI_Z1 + 0.85, Math.PI], [-4, HARUMI_Z1 + 0.85, Math.PI], [9.5, HARUMI_Z1 + 0.85, Math.PI],
    [47, HARUMI_Z1 + 0.85, Math.PI], [64, HARUMI_Z1 + 0.85, Math.PI],
    // Along Chuo-dori west & east curbs
    [CHUO_X0 - 0.85, 2.0, Math.PI / 2], [CHUO_X0 - 0.85, -16.0, Math.PI / 2], [CHUO_X0 - 0.85, 48.0, Math.PI / 2],
    [CHUO_X1 + 0.85, 2.0, -Math.PI / 2], [CHUO_X1 + 0.85, -16.0, -Math.PI / 2], [CHUO_X1 + 0.85, 48.0, -Math.PI / 2],
  ];
  const lampPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.055, 0.095, 5.8, 8),
    materials.darkMetal,
    lampCoords.length
  );
  const lampArmInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.08, 1.35),
    materials.darkMetal,
    lampCoords.length
  );
  const lampGlobeInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    streetLampMat,
    lampCoords.length
  );
  for (let i = 0; i < lampCoords.length; i++) {
    const [lx, lz, rotY] = lampCoords[i];
    dummy.position.set(lx, 3.02, lz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, dummy.matrix);

    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    dummy.position.set(lx + sinR * 0.55, 5.86, lz + cosR * 0.55);
    dummy.updateMatrix();
    lampArmInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + sinR * 1.15, 5.72, lz + cosR * 1.15);
    dummy.updateMatrix();
    lampGlobeInst.setMatrixAt(i, dummy.matrix);
  }
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampArmInst.instanceMatrix.needsUpdate = true;
  lampGlobeInst.instanceMatrix.needsUpdate = true;
  root.add(lampPoleInst, lampArmInst, lampGlobeInst);

  // 4 Corner Traffic Signals (信号機)
  const signalCorners = [
    { x: CHUO_X0 - 1.1, z: HARUMI_Z0 - 1.1, rotY: Math.PI * 0.25, green: true },
    { x: CHUO_X1 + 1.1, z: HARUMI_Z0 - 1.1, rotY: -Math.PI * 0.25, green: false },
    { x: CHUO_X0 - 1.1, z: HARUMI_Z1 + 1.1, rotY: Math.PI * 0.75, green: false },
    { x: CHUO_X1 + 1.1, z: HARUMI_Z1 + 1.1, rotY: -Math.PI * 0.75, green: true },
  ];
  for (const sc of signalCorners) {
    const sg = new THREE.Group();
    sg.position.set(sc.x, 0.13, sc.z);
    sg.rotation.y = sc.rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), materials.darkMetal);
    pole.position.y = 2.3;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.28), materials.darkMetal);
    head.position.set(0.42, 4.35, 0);
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 8, 8),
      sc.green ? sigGreenMat : sigRedMat
    );
    lens.position.set(sc.green ? 0.16 : 0.68, 4.35, 0.14);
    sg.add(pole, head, lens);
    root.add(sg);
  }

  // Ginza Subway Station A2 Entrance (地下鉄銀座駅出入口 A2側) on SW Harumi-dori sidewalk
  const subGroup = new THREE.Group();
  subGroup.position.set(-9.2, 0.13, HARUMI_Z0 - 2.35);
  const subWallL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.24), materials.rearStone);
  subWallL.position.set(0, 0.525, -1.12);
  const subWallR = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.24), materials.rearStone);
  subWallR.position.set(0, 0.525, 1.12);
  const subBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 2.48), materials.rearStone);
  subBack.position.set(-2.08, 0.525, 0);
  const subPit = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.016, 2.0), materials.darkMetal);
  subPit.position.set(0, 0.008, 0);
  // 4 stainless canopy posts + flat cantilevered 1960s subway canopy + backlit sign
  for (const [px, pz] of [[-1.9, -1.05], [-1.9, 1.05], [1.9, -1.05], [1.9, 1.05]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.625, 8), materials.stainless);
    post.position.set(px, 1.3125, pz);
    subGroup.add(post);
  }
  const subRoof = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.18, 2.75), materials.darkMetal);
  subRoof.position.set(0.15, 2.66, 0);
  const subSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 2.10), subwaySignMat);
  subSign.position.set(2.585, 2.55, 0);
  subGroup.add(subWallL, subWallR, subBack, subPit, subRoof, subSign);
  root.add(subGroup);

  // =========================================================================
  // F-30: 1963 Tokyo Toden Streetcar Tracks & Catenary Poles +
  //       Donated Cylindrical Ginza 4-chome Police Box (円筒形銀座四丁目交番)
  // =========================================================================

  // Dual-track Belgian-block granite tramway beds (敷石) & 1,372 mm gauge steel rails
  const chuoBed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.018, 160), trackStoneMat);
  chuoBed.position.set(CHUO_CX, -0.010, 18);
  const harumiBed = new THREE.Mesh(new THREE.BoxGeometry(160, 0.018, 4.4), trackStoneMat);
  harumiBed.position.set(20, -0.008, HARUMI_CZ); // +2mm offset avoids coplanar Z-fighting with chuoBed
  root.add(chuoBed, harumiBed);

  // 4 rails along Chuo-dori + 4 rails along Harumi-dori
  for (const dx of [-1.72, -0.35, 0.35, 1.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 160), railSteelMat);
    rail.position.set(CHUO_CX + dx, 0.002, 18);
    root.add(rail);
  }
  for (const dz of [-1.72, -0.35, 0.35, 1.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(160, 0.024, 0.075), railSteelMat);
    rail.position.set(20, 0.004, HARUMI_CZ + dz); // +2mm offset avoids rail crossing Z-fighting
    root.add(rail);
  }

  // Toden overhead catenary span poles (架線柱) & cross-street suspension wires
  const catenaryZ = [-26, -4, 44, 68];
  const catPoleGeo = new THREE.CylinderGeometry(0.085, 0.125, 8.6, 8);
  const catPoleInst = new THREE.InstancedMesh(catPoleGeo, materials.darkMetal, catenaryZ.length * 2);
  let cpIdx = 0;
  for (const cz of catenaryZ) {
    for (const cx of [CHUO_X0 - 0.55, CHUO_X1 + 0.55]) {
      dummy.position.set(cx, 4.43, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      catPoleInst.setMatrixAt(cpIdx++, dummy.matrix);
    }
    // Cross-avenue span wire
    const spanWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, CHUO_X1 - CHUO_X0 + 1.1, 4),
      materials.darkMetal
    );
    spanWire.rotation.z = Math.PI / 2;
    spanWire.position.set(CHUO_CX, 7.65, cz);
    root.add(spanWire);
  }
  catPoleInst.instanceMatrix.needsUpdate = true;
  root.add(catPoleInst);

  // Longitudinal overhead trolley contact wires (Chuo-dori & Harumi-dori)
  for (const dx of [-1.04, 1.04]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 150, 4), materials.darkMetal);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(CHUO_CX + dx, 7.45, 18);
    root.add(wire);
  }
  for (const dz of [-1.04, 1.04]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 150, 4), materials.darkMetal);
    wire.rotation.z = Math.PI / 2;
    wire.position.set(20, 7.45, HARUMI_CZ + dz);
    root.add(wire);
  }

  // Donated Cylindrical Ginza 4-chome Police Box (三愛寄贈の円筒形銀座四丁目交番)
  // Echoes San-ai's circular architecture right on the prominent SW intersection corner!
  const koban = new THREE.Group();
  // Seated inward at (11.9, 11.9) so distance to signalCorners[0] (13.9, 13.9) is 2.83 m > roof r=1.88 m
  koban.position.set(CHUO_X0 - 3.10, 0.13, HARUMI_Z0 - 3.10);
  const kBase = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.52, 0.95, 24), materials.rearStone);
  kBase.position.y = 0.475;
  kBase.castShadow = true;
  const kGlassMat = new THREE.MeshStandardMaterial({
    color: 0xd6eef4,
    emissive: new THREE.Color(0xffe8b8),
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.25,
  });
  const kGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, 1.45, 24),
    kGlassMat
  );
  kGlass.position.y = 1.65;
  const kRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.26, 28), materials.stainless);
  kRoof.position.y = 2.50;
  kRoof.castShadow = true;
  const kRedLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), sigRedMat);
  kRedLamp.position.set(1.15, 2.78, 1.15);
  const kSign = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 0.08), kobanSignMat);
  // Placed outside kRoof radius (1.88 m) along the 45-deg intersection diagonal
  kSign.position.set(1.38, 2.50, 1.38);
  kSign.rotation.y = Math.PI * 0.25;
  koban.add(kBase, kGlass, kRoof, kRedLamp, kSign);
  root.add(koban);

  // =========================================================================
  // F-31: Toggleable Distant Context (Wako, Mitsukoshi, 1963 Low-Rise Shops,
  //       & Morinaga Globe Neon Silhouette)
  // =========================================================================
  const contextGroup = new THREE.Group();
  contextGroup.name = 'Ginza1963DistantContext';

  const ctxStoneMat = new THREE.MeshStandardMaterial({
    color: 0x4e4a44,
    roughness: 0.82,
    metalness: 0.08,
  });
  const ctxDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2c3038,
    roughness: 0.85,
    metalness: 0.10,
  });
  const ctxWarmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffe8b8,
    emissive: new THREE.Color(0xffc978),
    emissiveIntensity: 0.72,
    roughness: 0.35,
  });
  const morinagaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b0,
    emissive: new THREE.Color(0xff8a30),
    emissiveIntensity: 1.35,
    roughness: 0.22,
  });

  // 1. Wako Building & Seiko Clock Tower (和光) — NW corner across Harumi-dori
  const wako = new THREE.Group();
  // Anchored so wakoCorner (local +11.5, -9.5, r=6.8) clears NW curb (x<=14.5 < 14.72, z>=33.7 > 33.28)
  wako.position.set(-3.8, 0.13, 50.0);
  const wakoMain = new THREE.Mesh(new THREE.BoxGeometry(26, 29.5, 22), ctxStoneMat);
  wakoMain.position.y = 14.75;
  // Curved corner drum facing Ginza 4-chome
  const wakoCorner = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 29.5, 20), ctxStoneMat);
  wakoCorner.position.set(11.5, 14.75, -9.5);
  // Iconic Seiko Clock Tower rising above curved corner
  const wakoTower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 11.5, 18), ctxStoneMat);
  wakoTower.position.set(11.5, 35.2, -9.5);
  const wakoDial = new THREE.Mesh(new THREE.CircleGeometry(1.75, 18), ctxWarmWinMat);
  wakoDial.position.set(14.71, 35.8, -6.29);
  wakoDial.rotation.y = Math.PI * 0.25;
  const wakoSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 4.5, 8), materials.darkMetal);
  wakoSpire.position.set(11.5, 43.2, -9.5);
  wako.add(wakoMain, wakoCorner, wakoTower, wakoDial, wakoSpire);
  contextGroup.add(wako);

  // 2. Ginza Mitsukoshi Department Store (銀座三越) — NE corner
  const mitsu = new THREE.Group();
  mitsu.position.set(58.0, 0.13, 50.0);
  const mitsuBody = new THREE.Mesh(new THREE.BoxGeometry(28, 30.5, 28), ctxStoneMat);
  mitsuBody.position.y = 15.25;
  const mitsuBand = new THREE.Mesh(new THREE.BoxGeometry(28.4, 2.2, 28.4), ctxWarmWinMat);
  mitsuBand.position.y = 3.2;
  mitsu.add(mitsuBody, mitsuBand);
  contextGroup.add(mitsu);

  // 3. 1963 Low-Rise 2-Story Wooden/Mortar Ginza Shops (低層2階建て商店群)
  const lowShops = [
    { x: -21.0, z: 2.5, w: 9.5, h: 7.4, d: 13.5 },
    { x: -32.0, z: 3.0, w: 10.5, h: 8.2, d: 12.5 },
    { x: -20.5, z: -15.5, w: 11.0, h: 7.8, d: 12.0 },
    { x: 51.0, z: 2.0, w: 13.0, h: 9.5, d: 14.0 },
    { x: 52.5, z: -14.5, w: 14.0, h: 8.6, d: 13.0 },
    { x: 66.5, z: 3.0, w: 12.0, h: 11.2, d: 13.5 },
  ];
  for (const sh of lowShops) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sh.w, sh.h, sh.d), ctxDarkMat);
    b.position.set(sh.x, 0.13 + sh.h * 0.5, sh.z);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(sh.w + 0.16, 1.55, sh.d + 0.16), ctxWarmWinMat);
    winBand.position.set(sh.x, 0.13 + 2.2, sh.z);
    contextGroup.add(b, winBand);
  }

  // 4. Morinaga Globe Neon Distant Silhouette (森永地球儀ネオン 遠景, 12m sphere)
  const morinaga = new THREE.Group();
  morinaga.position.set(53.0, 0.13, -36.0);
  const mBldg = new THREE.Mesh(new THREE.BoxGeometry(16.0, 26.0, 14.0), ctxDarkMat);
  mBldg.position.y = 13.0;
  const mPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 5.2, 12), materials.darkMetal);
  mPedestal.position.y = 28.6;
  const mGlobe = new THREE.Mesh(new THREE.SphereGeometry(6.0, 18, 14), morinagaGlowMat);
  mGlobe.position.y = 37.0;
  const morinagaRingMat = sigRedMat.clone();
  const mRing = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.32, 8, 28), morinagaRingMat);
  mRing.rotation.x = Math.PI * 0.42;
  mRing.position.y = 37.0;
  morinaga.add(mBldg, mPedestal, mGlobe, mRing);
  contextGroup.add(morinaga);

  root.add(contextGroup);

  function setContextVisible(visible) {
    contextGroup.visible = Boolean(visible);
  }

  function setTimePreset(presetId) {
    if (presetId === 'day') {
      sidewalkMat.color.setHex(0xb8bcc2);
      curbMat.color.setHex(0xc4c8ce);
      ctxStoneMat.color.setHex(0xb0a99d);
      ctxDarkMat.color.setHex(0x8c8f96);
      streetLampMat.emissiveIntensity = 0.08;
      subwaySignMat.emissiveIntensity = 0.15;
      kobanSignMat.emissiveIntensity = 0.10;
      kGlassMat.emissiveIntensity = 0.05;
      ctxWarmWinMat.emissiveIntensity = 0.06;
      morinagaGlowMat.emissiveIntensity = 0.12;
      morinagaRingMat.emissiveIntensity = 0.12;
    } else if (presetId === 'dusk') {
      sidewalkMat.color.setHex(0x6c6872);
      curbMat.color.setHex(0x7c7884);
      ctxStoneMat.color.setHex(0x6c6266);
      ctxDarkMat.color.setHex(0x45414c);
      streetLampMat.emissiveIntensity = 1.05;
      subwaySignMat.emissiveIntensity = 0.45;
      kobanSignMat.emissiveIntensity = 0.40;
      kGlassMat.emissiveIntensity = 0.32;
      ctxWarmWinMat.emissiveIntensity = 0.55;
      morinagaGlowMat.emissiveIntensity = 0.95;
      morinagaRingMat.emissiveIntensity = 0.95;
    } else {
      sidewalkMat.color.setHex(0x3f434c);
      curbMat.color.setHex(0x5c6068);
      ctxStoneMat.color.setHex(0x4e4a44);
      ctxDarkMat.color.setHex(0x2c3038);
      streetLampMat.emissiveIntensity = 1.45;
      subwaySignMat.emissiveIntensity = 0.55;
      kobanSignMat.emissiveIntensity = 0.50;
      kGlassMat.emissiveIntensity = 0.45;
      ctxWarmWinMat.emissiveIntensity = 0.72;
      morinagaGlowMat.emissiveIntensity = 1.35;
      morinagaRingMat.emissiveIntensity = 1.25;
    }
  }

  return {
    group: root,
    setContextVisible,
    setTimePreset,
  };
}

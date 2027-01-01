import * as THREE from 'three';
// Shared PBR materials and procedural high-resolution CanvasTextures
// for signage, banners, perforated diamond faces, luminous ceilings, stone ashlar, wire glass, and clocks.

export function createMaterials() {

  const stainless = new THREE.MeshStandardMaterial({
    color: 0xdbe1e9,
    metalness: 0.88,
    roughness: 0.20,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x181b21,
    metalness: 0.58,
    roughness: 0.40,
  });

  const gasketRubber = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.12,
    roughness: 0.82,
  });

  const spandrelMat = new THREE.MeshStandardMaterial({
    color: 0xa4adb8,
    metalness: 0.66,
    roughness: 0.30,
  });

  // 24-bay curved tempered glass with subtle silicone seam map + physical Schlick Fresnel (F-07)
  const glassSeamTex = createGlassSeamTexture(18, 9);
  const glassCurtain = new THREE.MeshPhysicalMaterial({
    color: 0xb8d2ea,
    map: glassSeamTex.colorMap,
    roughnessMap: glassSeamTex.roughnessMap,
    metalness: 0.06,
    roughness: 0.12,
    ior: 1.52,
    reflectivity: 0.85,
    clearcoat: 0.88,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.20,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  attachCurvedGlassFresnel(glassCurtain, 0.20, 0.52, 0.22);

  // Shinko Glass of Toyama fire-code curved wire-reinforced glass (250 rear panes, F-07)
  const wireTex = createWireGlassTexture();
  const wireGlassCurtain = new THREE.MeshPhysicalMaterial({
    color: 0xaec6dc,
    map: wireTex,
    metalness: 0.10,
    roughness: 0.18,
    ior: 1.52,
    reflectivity: 0.72,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  attachCurvedGlassFresnel(wireGlassCurtain, 0.30, 0.58, 0.16);

  const concreteFloor = new THREE.MeshStandardMaterial({
    color: 0xc9c3b8,
    roughness: 0.82,
    metalness: 0.04,
  });

  const coreWall = new THREE.MeshStandardMaterial({
    color: 0x7b7770,
    roughness: 0.76,
    metalness: 0.10,
  });

  const ashlarTex = createStoneAshlarTexture();
  const rearStone = new THREE.MeshStandardMaterial({
    color: 0x9b958b,
    map: ashlarTex,
    roughness: 0.84,
    metalness: 0.05,
  });

  const podiumStone = new THREE.MeshStandardMaterial({
    color: 0x35373d,
    roughness: 0.68,
    metalness: 0.16,
  });

  const nagareReliefStone = new THREE.MeshStandardMaterial({
    color: 0x52504c,
    roughness: 0.42,
    metalness: 0.28,
  });

  // Masayuki Nagare Norwegian dark granite with chiseled mallet/chisel marks (ノミ跡, F-23)
  const graniteMaps = createNorwegianGraniteTextures();
  const graniteSculpture = new THREE.MeshStandardMaterial({
    color: 0x454449,
    map: graniteMaps.map,
    bumpMap: graniteMaps.bumpMap,
    bumpScale: 0.022,
    roughness: 0.54,
    metalness: 0.18,
  });

  // Masayuki Nagare "Koi-korin" wing wall materials (7.pdf: sculpted bronze irregular frames + black convex mirrors)
  const bronzeTex = createBronzeFrameTexture();
  const koiKorinBronze = new THREE.MeshStandardMaterial({
    color: 0xa48c6b,
    map: bronzeTex,
    emissive: new THREE.Color(0x1f1912),
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.68,
  });

  const convexBlackMirror = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.05,
    metalness: 0.94,
    envMapIntensity: 2.0,
  });

  const latticeAluminum = new THREE.MeshStandardMaterial({
    color: 0xedeff0,
    metalness: 0.38,
    roughness: 0.38,
  });

  const perfTex = createPerforatedTexture();
  const diamondShellMat = new THREE.MeshStandardMaterial({
    color: 0x222328,
    metalness: 0.55,
    roughness: 0.42,
  });

  const diamondBezelMat = new THREE.MeshStandardMaterial({
    color: 0x8c929c,
    metalness: 0.78,
    roughness: 0.28,
  });

  const diamondFaceMat = new THREE.MeshStandardMaterial({
    color: 0x201c1c,
    map: perfTex,
    emissive: new THREE.Color(0xff9818),
    emissiveIntensity: 1.65,
    metalness: 0.22,
    roughness: 0.36,
  });

  const sanAiRedNeon = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color(0xff2619),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.08,
  });

  const luminousCeilingTex = createLuminousCeilingTexture();

  return {
    stainless,
    darkMetal,
    gasketRubber,
    spandrelMat,
    glassCurtain,
    wireGlassCurtain,
    concreteFloor,
    coreWall,
    rearStone,
    podiumStone,
    nagareReliefStone,
    graniteSculpture,
    koiKorinBronze,
    convexBlackMirror,
    latticeAluminum,
    diamondShellMat,
    diamondBezelMat,
    diamondFaceMat,
    sanAiRedNeon,
    luminousCeilingTex,
  };
}

// Radial 24-bay + concentric 4-ring 2,000-lux luminous ceiling diffuser texture (Photo 2)
function createLuminousCeilingTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const cx = 512;
  const cy = 512;

  // Warm 1963 fluorescent white-amber radial gradient
  const grad = ctx.createRadialGradient(cx, cy, 140, cx, cy, 500);
  grad.addColorStop(0.0, '#fff2cf');
  grad.addColorStop(0.45, '#fff9e6');
  grad.addColorStop(0.85, '#ffefc8');
  grad.addColorStop(1.0, '#f0d8a8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle per-bay / per-ring 1960s fluorescent lamp color-temperature & aging variation (F-25)
  const ringRadii = [160, 232, 310, 396, 496];
  const lampTints = [
    'rgba(255, 232, 185, 0.22)', // warmer 3200K tube
    'rgba(244, 250, 255, 0.16)', // slightly cooler 4200K replacement tube
    'rgba(255, 242, 208, 0.12)', // nominal 3700K
    'rgba(232, 214, 178, 0.24)', // slightly dimmer aged ballast
  ];
  for (let rIdx = 0; rIdx < ringRadii.length - 1; rIdx++) {
    const r0 = ringRadii[rIdx];
    const r1 = ringRadii[rIdx + 1];
    for (let s = 0; s < 24; s++) {
      const a0 = (s / 24) * Math.PI * 2;
      const a1 = ((s + 1) / 24) * Math.PI * 2;
      const h = Math.abs(Math.sin((s * 17 + rIdx * 31) * 12.9898) * 43758.5453);
      const tintIdx = Math.floor((h % 1) * lampTints.length);
      ctx.fillStyle = lampTints[tintIdx];
      ctx.beginPath();
      ctx.arc(cx, cy, r1, a0, a1);
      ctx.arc(cx, cy, r0, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle concentric aluminum diffuser louver rings
  ctx.strokeStyle = 'rgba(130, 115, 92, 0.42)';
  for (const r of [190, 265, 340, 415, 488]) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 24 radial structural ceiling louver spokes (aligned with 24 curtain wall bays)
  ctx.strokeStyle = 'rgba(115, 102, 84, 0.48)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160);
    ctx.lineTo(cx + Math.cos(a) * 510, cy + Math.sin(a) * 510);
    ctx.stroke();
  }

  // 48 finer intermediate egg-crate ribs
  ctx.strokeStyle = 'rgba(130, 115, 95, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 265, cy + Math.sin(a) * 265);
    ctx.lineTo(cx + Math.cos(a) * 510, cy + Math.sin(a) * 510);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ashlar stone panel joint texture for Rear Ricoh Watch Clock Wing (Photos 1 & 2)
function createStoneAshlarTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#999287';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 8;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      // Deterministic subtle stone tone variation
      const hash = Math.sin((r * 37 + col * 19) * 12.9898) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const v = Math.floor(142 + frac * 22);
      ctx.fillStyle = `rgb(${v}, ${v - 5}, ${v - 11})`;
      ctx.fillRect(col * cw + offset + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }

  // Crisp mortar joint lines
  ctx.strokeStyle = 'rgba(42, 39, 35, 0.45)';
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(512, r * rh);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Injects physical Schlick Fresnel opacity & grazing-angle Ginza rim reflection
// (clamped below HDR bloom threshold so glass never blows out on zoom/angle changes)
function attachCurvedGlassFresnel(mat, baseOpacity, grazingOpacity, rimStrength) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 fViewDir = normalize(vViewPosition);
      float fNdotV = abs(dot(normalize(normal), fViewDir));
      float fSchlick = pow(1.0 - clamp(fNdotV, 0.0, 1.0), 3.6);
      float fTargetAlpha = max(diffuseColor.a, ${grazingOpacity.toFixed(3)});
      diffuseColor.a = clamp(mix(diffuseColor.a, fTargetAlpha, fSchlick), 0.08, 0.82);
      outgoingLight += vec3(0.72, 0.84, 0.98) * (fSchlick * ${rimStrength.toFixed(3)});
      #include <opaque_fragment>
      `
    );
  };
  mat.customProgramCacheKey = () => `curved_glass_fresnel_${baseOpacity}_${grazingOpacity}_${rimStrength}`;
}

// 24-bay curved glass panel edge silicone sealant & subtle pane variation map
function createGlassSeamTexture(bayCols, floorRows) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Subtle vertical reflection gradient per pane + faint silicone joint borders
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0.0, '#d8e8f6');
  grad.addColorStop(0.5, '#c2d8ec');
  grad.addColorStop(1.0, '#d2e4f4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Thin dark silicone perimeter sealant + mid-floor horizontal joint
  ctx.strokeStyle = 'rgba(22, 28, 36, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.strokeStyle = 'rgba(28, 36, 46, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 123);
  ctx.lineTo(256, 123);
  ctx.stroke();

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(bayCols, floorRows);
  colorMap.anisotropy = 4;
  colorMap.colorSpace = THREE.SRGBColorSpace;

  // Matching roughness map: ultra-smooth glass center, matte silicone seams
  const rC = document.createElement('canvas');
  rC.width = 256;
  rC.height = 256;
  const rCtx = rC.getContext('2d');
  rCtx.fillStyle = '#1d1d1d'; // ~0.11 roughness across glass pane
  rCtx.fillRect(0, 0, 256, 256);
  rCtx.strokeStyle = '#d4d4d4'; // ~0.83 roughness on silicone gasket seam
  rCtx.lineWidth = 6;
  rCtx.strokeRect(2, 2, 252, 252);
  rCtx.lineWidth = 3;
  rCtx.beginPath();
  rCtx.moveTo(0, 123);
  rCtx.lineTo(256, 123);
  rCtx.stroke();

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(bayCols, floorRows);

  return { colorMap, roughnessMap };
}

// High-res diamond wire-reinforced glass texture (Shinko Glass of Toyama fire-code panels)
function createWireGlassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(182, 208, 230, 0.42)';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle silicone pane border
  ctx.strokeStyle = 'rgba(20, 26, 34, 0.60)';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 508, 508);

  // Fine diamond-mesh stainless wire (crisply legible on close-up)
  ctx.strokeStyle = 'rgba(34, 42, 52, 0.62)';
  ctx.lineWidth = 1.6;
  const step = 32;
  for (let i = -512; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 512);
    ctx.lineTo(i + 512, 0);
    ctx.stroke();
  }
  // Tiny bright metallic specular dots at wire intersections
  ctx.fillStyle = 'rgba(215, 226, 238, 0.45)';
  for (let y = 0; y <= 512; y += step / 2) {
    const xOff = ((y / (step / 2)) % 2) * (step / 2);
    for (let x = xOff; x <= 512; x += step) {
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 9);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural asphalt aggregate + damp reflection roughness + bump maps for Ginza 4-chome (F-08)
export function createAsphaltTextures() {
  const size = 512;
  const colC = document.createElement('canvas');
  colC.width = size;
  colC.height = size;
  const colCtx = colC.getContext('2d');

  const rghC = document.createElement('canvas');
  rghC.width = size;
  rghC.height = size;
  const rghCtx = rghC.getContext('2d');

  const bmpC = document.createElement('canvas');
  bmpC.width = size;
  bmpC.height = size;
  const bmpCtx = bmpC.getContext('2d');

  colCtx.fillStyle = '#262930';
  colCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = '#9c9c9c'; // base roughness ~0.61
  rghCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = '#808080';
  bmpCtx.fillRect(0, 0, size, size);

  // Subtle low-frequency damp sheen patches / tire-polished reflection bands
  for (let i = 0; i < 48; i++) {
    const px = ((i * 137) % size);
    const py = ((i * 211) % size);
    const rx = 28 + (i % 5) * 22;
    const ry = 20 + (i % 7) * 16;
    const grad = rghCtx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    const lowR = i % 3 === 0 ? 'rgba(42, 42, 42, 0.55)' : 'rgba(185, 185, 185, 0.30)';
    grad.addColorStop(0, lowR);
    grad.addColorStop(1, 'rgba(156, 156, 156, 0.0)');
    rghCtx.fillStyle = grad;
    rghCtx.beginPath();
    rghCtx.ellipse(px, py, rx, ry, (i % 6) * 0.5, 0, Math.PI * 2);
    rghCtx.fill();
  }

  // Deterministic fine mineral aggregate grain (no Math.random flicker across reloads)
  let seed = 19630113;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 9500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 1.8;
    const v = Math.floor(24 + rand() * 42);
    colCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    colCtx.fillRect(x, y, sz, sz);

    const bv = Math.floor(70 + rand() * 115);
    bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmpCtx.fillRect(x, y, sz, sz);
  }

  const map = new THREE.CanvasTexture(colC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rghC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(16, 16);
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bmpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(22, 22);

  return { map, roughnessMap, bumpMap };
}

function createPerforatedTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#33343a';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  for (let i = 0; i <= 8; i++) {
    grad.addColorStop(i / 8, i % 2 === 0 ? '#ffffff' : '#d8d8d8');
  }

  ctx.fillStyle = grad;
  const stepX = 16;
  const stepY = 14;
  for (let row = 0; row * stepY < 512; row++) {
    const y = row * stepY + 7;
    const xOff = (row % 2) * (stepX * 0.5);
    for (let x = xOff + 4; x < 512; x += stepX) {
      ctx.beginPath();
      ctx.arc(x, y, 4.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = 'rgba(20, 20, 24, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 508);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawBeltGlyphs(ctx, W, H, presetId, mode = 'front') {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const isSide = mode === 'side';
  const isShadow = mode === 'shadow';
  const ox = isShadow ? 8 : 0;
  const oy = isShadow ? 8 : 0;

  const paintText = (text, x, y, color, scaleX = 1.0) => {
    ctx.save();
    ctx.translate(x + ox, y + oy);
    if (scaleX !== 1.0) ctx.scale(scaleX, 1.0);
    if (isShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillText(text, 0, 0);
    } else if (isSide) {
      ctx.fillStyle = '#262b34';
      ctx.strokeStyle = '#383f4c';
      ctx.lineWidth = 8;
      ctx.strokeText(text, 0, 0);
      ctx.fillText(text, 0, 0);
    } else {
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
    }
    ctx.restore();
  };

  if (presetId === 'english1963') {
    ctx.font = '900 132px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    for (let i = 0; i < 2; i++) {
      paintText('MITSUBISHI ELECTRIC MFG. CO.', ((i + 0.5) / 2) * W, H * 0.53, '#15181e', 0.84);
    }
  } else if (presetId === 'hiragana1963') {
    ctx.font = '900 182px "Hiragino Maru Gothic ProN", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    for (let i = 0; i < 3; i++) {
      paintText('みつびしでんき', ((i + 0.5) / 3) * W, H * 0.53, '#1d2026');
    }
  } else if (presetId === 'kanji1965') {
    ctx.font = '900 220px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    for (let i = 0; i < 4; i++) {
      paintText('三菱電機', ((i + 0.5) / 4) * W, H * 0.53, '#101722');
    }
  } else if (presetId === 'neocolor1968') {
    const segW = W / 2;
    const neoChars = [
      { ch: 'ネ', col: '#1b9e56' },
      { ch: 'オ', col: '#1a75d2' },
      { ch: 'カ', col: '#e53935' },
      { ch: 'ラ', col: '#f57c00' },
      { ch: 'ー', col: '#2e7d32' },
    ];
    for (let i = 0; i < 2; i++) {
      const x0 = i * segW;
      ctx.font = '900 176px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      paintText('三菱カラーテレビ', x0 + segW * 0.24, H * 0.53, '#131d28');
      ctx.font = '900 194px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      neoChars.forEach((item, idx) => {
        paintText(item.ch, x0 + segW * 0.56 + idx * 142, H * 0.53, item.col);
      });
      ctx.font = '900 172px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      paintText('三菱電機', x0 + segW * 0.90, H * 0.53, '#131d28');
    }
  }
}

export function createBeltTexture(presetId) {
  return createBeltChannelTextures(presetId).bgTex;
}

// 3D Channel-Letter Belt Texture Set (F-12): backlit acrylic diffuser + raised metallic return + crisp front face
export function createBeltChannelTextures(presetId) {
  const W = 4096;
  const H = 384;

  // 1. Backlit milky acrylic background with subtle letter drop shadow & panel seams
  const bgC = document.createElement('canvas');
  bgC.width = W;
  bgC.height = H;
  const bgCtx = bgC.getContext('2d');

  const bgGrad = bgCtx.createLinearGradient(0, 0, 0, H);
  if (presetId === 'kanji1965') {
    bgGrad.addColorStop(0, '#cfdbe8');
    bgGrad.addColorStop(0.14, '#f2f7fc');
    bgGrad.addColorStop(0.86, '#f2f7fc');
    bgGrad.addColorStop(1, '#c8d5e3');
  } else {
    bgGrad.addColorStop(0, '#dcd6c8');
    bgGrad.addColorStop(0.14, '#f7f4ec');
    bgGrad.addColorStop(0.86, '#f7f4ec');
    bgGrad.addColorStop(1, '#d6d0c2');
  }
  bgCtx.fillStyle = bgGrad;
  bgCtx.fillRect(0, 0, W, H);

  if (presetId === 'hiragana1963') {
    bgCtx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 18; y < H - 18; y += 22) bgCtx.fillRect(0, y, W, 6);
  }
  bgCtx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  bgCtx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * W;
    bgCtx.beginPath();
    bgCtx.moveTo(x, 0);
    bgCtx.lineTo(x, H);
    bgCtx.stroke();
  }
  bgCtx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  bgCtx.fillRect(0, 0, W, 18);
  bgCtx.fillRect(0, H - 18, W, 18);
  drawBeltGlyphs(bgCtx, W, H, presetId, 'shadow');

  const bgTex = new THREE.CanvasTexture(bgC);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  bgTex.anisotropy = 8;

  // 2. Metallic channel-letter extruded return walls (alpha-masked)
  const sideC = document.createElement('canvas');
  sideC.width = W;
  sideC.height = H;
  const sideCtx = sideC.getContext('2d');
  drawBeltGlyphs(sideCtx, W, H, presetId, 'side');
  const sideTex = new THREE.CanvasTexture(sideC);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = 8;

  // 3. Crisp front letter plate (alpha-masked)
  const frontC = document.createElement('canvas');
  frontC.width = W;
  frontC.height = H;
  const frontCtx = frontC.getContext('2d');
  drawBeltGlyphs(frontCtx, W, H, presetId, 'front');
  const frontTex = new THREE.CanvasTexture(frontC);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = 8;

  return { bgTex, sideTex, frontTex };
}

function createBronzeFrameTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich patinated architectural bronze base
  ctx.fillStyle = '#5e462d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical brushed-bronze patina streaks
  for (let i = 0; i < 160; i++) {
    const x = (i * 37) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(185, 148, 96, 0.10)' : 'rgba(28, 20, 12, 0.14)';
    ctx.fillRect(x, 0, 3, 512);
  }

  // Subtle etched "RICOH" lettering & Riken Optical diamond-circle motifs on bronze ribs (7.pdf)
  ctx.fillStyle = 'rgba(225, 192, 132, 0.42)';
  ctx.strokeStyle = 'rgba(225, 192, 132, 0.42)';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 4; row++) {
    const y = 64 + row * 128;
    ctx.fillText('RICOH', 128, y);
    ctx.fillText('RICOH', 384, y + 48);
    // Riken Optical emblem (circle + inner diamond)
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(256, y + 24, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, y + 10);
    ctx.lineTo(268, y + 24);
    ctx.lineTo(256, y + 38);
    ctx.lineTo(244, y + 24);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRicohClockTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  const r = 192;

  // Direct-mounted dark letters on stone ashlar wall (no circular dial plate, matching Photos 1 & 2)
  // Exact 12-position layout: 12='•', 1..5='R I C O H', 6='•', 7..11='W A T C H'
  const letters = ['•', 'R', 'I', 'C', 'O', 'H', '•', 'W', 'A', 'T', 'C', 'H'];
  ctx.fillStyle = '#151820';
  ctx.font = '900 50px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillText(letters[i], x, y);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVerticalBannerTexture({ bg, fg, accent, lines, topMark = false }) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1536;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = accent || 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  let startY = 80;
  if (topMark) {
    ctx.save();
    ctx.translate(c.width / 2, 118);
    ctx.fillStyle = accent || '#e53935';
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate((k * 2 * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -38);
      ctx.lineTo(0, -76);
      ctx.lineTo(22, -38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    startY = 235;
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = lines.join('').split('');
  const availH = c.height - startY - 60;
  const stepY = availH / Math.max(chars.length, 1);
  const fontSize = Math.min(138, Math.max(66, Math.floor(stepY * 0.78)));
  ctx.font = `900 ${fontSize}px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif`;

  chars.forEach((ch, idx) => {
    const y = startY + (idx + 0.5) * stepY;
    if (ch === 'ー' || ch === '―') {
      ctx.save();
      ctx.translate(c.width / 2, y);
      ctx.rotate(Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    } else {
      ctx.fillText(ch, c.width / 2, y);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1963 1F Illuminated Tenant / Entrance Fascia Sign Texture (F-22)
export function createTenantSignTexture({
  title,
  subtitle = '',
  bg = '#faf4e6',
  fg = '#1c1816',
  accent = '#c62828',
}) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle top & bottom accent pinstripes
  ctx.fillStyle = accent;
  ctx.fillRect(24, 18, c.width - 48, 8);
  ctx.fillRect(24, c.height - 26, c.width - 48, 8);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subtitle) {
    ctx.font = '700 84px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    ctx.fillText(title, c.width / 2, 108);
    ctx.fillStyle = accent;
    ctx.font = '700 40px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(subtitle, c.width / 2, 184);
  } else {
    ctx.font = '700 96px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    ctx.fillText(title, c.width / 2, c.height / 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1963 Architectural Credit Plaque & Cornerstone (定礎板) Bronze/Granite Texture (F-22)
export function createCornerstonePlaqueTexture(kind = 'cornerstone') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  if (kind === 'cornerstone') {
    // Dark polished granite / cast-bronze cornerstone plaque
    ctx.fillStyle = '#201e1c';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#c8a86b';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

    ctx.fillStyle = '#e5cf9b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 96px "Hiragino Mincho ProN", "Yu Mincho", serif';
    ctx.fillText('定　礎', c.width / 2, 128);
    ctx.font = '600 32px "Hiragino Mincho ProN", "Yu Mincho", serif';
    ctx.fillText('昭和三十八年一月十三日', c.width / 2, 232);
  } else {
    // Cast-bronze architectural credit plaque (建築銘板)
    ctx.fillStyle = '#2b241c';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#b99352';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

    ctx.fillStyle = '#ebd6a4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 40px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('三愛ドリームセンター', c.width / 2, 74);
    ctx.font = '500 24px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('設計・監理　日建設計工務株式会社', c.width / 2, 144);
    ctx.fillText('施　　工　　株式会社竹中工務店', c.width / 2, 192);
    ctx.fillStyle = '#c9ad74';
    ctx.font = '500 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('COMPLETED JANUARY 13, 1963', c.width / 2, 254);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Norwegian dark granite mineral speckle + Masayuki Nagare chiseled marks (ノミ跡, F-23)
function createNorwegianGraniteTextures() {
  const size = 256;
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = size;
  bumpC.height = size;
  const bCtx = bumpC.getContext('2d');

  aCtx.fillStyle = '#38383d';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic crystalline labradorite flecks & chisel grooves
  let seed = 19630113;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const v = rand();
    if (v > 0.78) {
      // Blue-silver crystalline feldspar fleck
      aCtx.fillStyle = 'rgba(138, 146, 162, 0.36)';
      bCtx.fillStyle = 'rgba(210, 210, 210, 0.28)';
    } else if (v < 0.30) {
      aCtx.fillStyle = 'rgba(20, 20, 24, 0.45)';
      bCtx.fillStyle = 'rgba(55, 55, 55, 0.30)';
    } else {
      aCtx.fillStyle = 'rgba(72, 72, 78, 0.30)';
      bCtx.fillStyle = 'rgba(145, 145, 145, 0.20)';
    }
    aCtx.fillRect(x, y, r, r);
    bCtx.fillRect(x, y, r, r);
  }

  // Hand-chiseled linear tool strokes (ノミ跡)
  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 14;
    const ang = -0.35 + rand() * 0.70;
    bCtx.strokeStyle = rand() > 0.5 ? 'rgba(230, 230, 230, 0.35)' : 'rgba(35, 35, 35, 0.42)';
    bCtx.lineWidth = 1.2 + rand() * 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();

    aCtx.strokeStyle = 'rgba(160, 162, 170, 0.14)';
    aCtx.lineWidth = 1.0;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    aCtx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

// Engraved bronze pedestal plaque texture for Masayuki Nagare's Koi-korin cats (F-23)
export function createKoiKorinPlaqueTexture(catName, romanized) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#33281d';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#c8a66a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = '#f0daa6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 42px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText(`コイコリン「${catName}」`, c.width / 2, 58);

  ctx.fillStyle = '#d4bc88';
  ctx.font = '500 22px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`作・流 政之  /  ${romanized} (1963)`, c.width / 2, 114);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1963 Company Flag Texture for 4F Wing-Wall Flagpoles (F-24)
export function createCompanyFlagTexture(kind = 'sanai') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');

  if (kind === 'sanai') {
    // Crimson-red San-ai corporate flag with white emblem & script
    ctx.fillStyle = '#b91c22';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 700 108px Georgia, "Times New Roman", serif';
    ctx.fillText('San-ai', c.width / 2, 154);

    ctx.font = '700 40px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('三 愛 ド リ ー ム', c.width / 2, 248);
  } else {
    // White Mitsubishi Electric flag with crisp crimson Three-Diamond emblem
    ctx.fillStyle = '#f6f5f0';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = '#c62828';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

    ctx.save();
    ctx.translate(c.width / 2, 158);
    ctx.fillStyle = '#d32020';
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate((k * 2 * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-30, -52);
      ctx.lineTo(0, -104);
      ctx.lineTo(30, -52);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.fillStyle = '#1b1d22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('三 菱 電 機', c.width / 2, 286);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

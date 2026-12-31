// Shared PBR materials and procedural high-resolution CanvasTextures
// for signage, banners, perforated diamond faces, luminous ceilings, stone ashlar, wire glass, and clocks.

export function createMaterials() {
  const THREE = window.THREE;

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

  const glassCurtain = new THREE.MeshPhysicalMaterial({
    color: 0xb8d0e8,
    metalness: 0.08,
    roughness: 0.16,
    transparent: true,
    opacity: 0.22,
    reflectivity: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Shinko Glass of Toyama fire-code curved wire-reinforced glass (rear bays)
  const wireTex = createWireGlassTexture();
  const wireGlassCurtain = new THREE.MeshPhysicalMaterial({
    color: 0xaec4d8,
    map: wireTex,
    metalness: 0.10,
    roughness: 0.22,
    transparent: true,
    opacity: 0.32,
    reflectivity: 0.40,
    clearcoat: 0.25,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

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

  const graniteSculpture = new THREE.MeshStandardMaterial({
    color: 0x3b3a3d,
    roughness: 0.58,
    metalness: 0.14,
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
    emissive: new THREE.Color(0xff5e14),
    emissiveMap: perfTex,
    emissiveIntensity: 1.15,
    metalness: 0.30,
    roughness: 0.44,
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
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// Ashlar stone panel joint texture for Rear Ricoh Watch Clock Wing (Photos 1 & 2)
function createStoneAshlarTexture() {
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// Diamond wire-reinforced glass texture (Shinko Glass of Toyama fire-code panels)
function createWireGlassTexture() {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(180, 205, 225, 0.35)';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(45, 55, 65, 0.42)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let i = -256; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 18);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createPerforatedTexture() {
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createBeltTexture(presetId) {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 4096;
  c.height = 384;
  const ctx = c.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, 0, c.height);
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
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, c.width, c.height);

  if (presetId === 'hiragana1963') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 18; y < c.height - 18; y += 22) {
      ctx.fillRect(0, y, c.width, 6);
    }
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * c.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(0, 0, c.width, 18);
  ctx.fillRect(0, c.height - 18, c.width, 18);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (presetId === 'english1963') {
    ctx.fillStyle = '#15181e';
    ctx.font = '900 132px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const reps = 2;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.save();
      ctx.translate(cx, c.height * 0.53);
      ctx.scale(0.84, 1.0);
      ctx.fillText('MITSUBISHI ELECTRIC MFG. CO.', 0, 0);
      ctx.restore();
    }
  } else if (presetId === 'hiragana1963') {
    const reps = 3;
    ctx.font = '900 182px "Hiragino Maru Gothic ProN", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillText('みつびしでんき', cx + 8, c.height * 0.54 + 8);
      ctx.fillStyle = '#1d2026';
      ctx.fillText('みつびしでんき', cx, c.height * 0.53);
    }
  } else if (presetId === 'kanji1965') {
    ctx.fillStyle = '#101722';
    ctx.font = '900 220px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    const reps = 4;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillText('三菱電機', cx, c.height * 0.53);
    }
  } else if (presetId === 'neocolor1968') {
    const reps = 2;
    const segW = c.width / reps;
    for (let i = 0; i < reps; i++) {
      const x0 = i * segW;
      ctx.font = '900 176px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      ctx.fillStyle = '#131d28';
      ctx.fillText('三菱カラーテレビ', x0 + segW * 0.24, c.height * 0.53);

      const neoChars = [
        { ch: 'ネ', col: '#1b9e56' },
        { ch: 'オ', col: '#1a75d2' },
        { ch: 'カ', col: '#e53935' },
        { ch: 'ラ', col: '#f57c00' },
        { ch: 'ー', col: '#2e7d32' },
      ];
      ctx.font = '900 194px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      neoChars.forEach((item, idx) => {
        ctx.fillStyle = item.col;
        ctx.fillText(item.ch, x0 + segW * 0.56 + idx * 142, c.height * 0.53);
      });

      ctx.fillStyle = '#131d28';
      ctx.font = '900 172px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      ctx.fillText('三菱電機', x0 + segW * 0.90, c.height * 0.53);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 8;
  return tex;
}

function createBronzeFrameTexture() {
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createRicohClockTexture() {
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createVerticalBannerTexture({ bg, fg, accent, lines, topMark = false }) {
  const THREE = window.THREE;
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

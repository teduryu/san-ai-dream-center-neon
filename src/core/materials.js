// Shared PBR materials and procedural high-resolution CanvasTextures
// for signage, banners, perforated diamond faces, and the Ricoh Watch clock wall.

export function createMaterials() {
  const THREE = window.THREE;

  const stainless = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    metalness: 0.86,
    roughness: 0.22,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x181b21,
    metalness: 0.58,
    roughness: 0.40,
  });

  const spandrelMat = new THREE.MeshStandardMaterial({
    color: 0x9ea7b2,
    metalness: 0.64,
    roughness: 0.32,
  });

  const glassCurtain = new THREE.MeshPhysicalMaterial({
    color: 0xbdd4e8,
    metalness: 0.08,
    roughness: 0.08,
    transparent: true,
    opacity: 0.30,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const concreteFloor = new THREE.MeshStandardMaterial({
    color: 0xc9c3b8,
    roughness: 0.82,
    metalness: 0.04,
  });

  const coreWall = new THREE.MeshStandardMaterial({
    color: 0x7e7a74,
    roughness: 0.78,
    metalness: 0.08,
  });

  const rearStone = new THREE.MeshStandardMaterial({
    color: 0x8e887f,
    roughness: 0.86,
    metalness: 0.05,
  });

  const podiumStone = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.75,
    metalness: 0.12,
  });

  const latticeAluminum = new THREE.MeshStandardMaterial({
    color: 0xedeff0,
    metalness: 0.38,
    roughness: 0.38,
  });

  // High-density diamond perforated mesh texture matching Photo 1 daytime look & Photo 2/6/7 night glow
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
    emissiveIntensity: 2.2,
    metalness: 0.30,
    roughness: 0.44,
  });

  const sanAiRedNeon = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color(0xff2619),
    emissiveIntensity: 2.6,
    roughness: 0.18,
    metalness: 0.08,
  });

  return {
    stainless,
    darkMetal,
    spandrelMat,
    glassCurtain,
    concreteFloor,
    coreWall,
    rearStone,
    podiumStone,
    latticeAluminum,
    diamondShellMat,
    diamondBezelMat,
    diamondFaceMat,
    sanAiRedNeon,
  };
}

function createPerforatedTexture() {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Dark gunmetal perforated plate background (visible in daytime Photo 1)
  ctx.fillStyle = '#33343a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle internal neon tube bands shining through the holes
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  for (let i = 0; i <= 8; i++) {
    grad.addColorStop(i / 8, i % 2 === 0 ? '#ffffff' : '#d8d8d8');
  }

  // Staggered hexagonal perforated mesh holes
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

  // Subtle internal structural divider lines inside diamond housing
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

// Generate 360-degree illuminated belt CanvasTexture for each historical era
// Faithfully reflects horizontal ribbed fascia (Photo 1), condensed English (Photo 3/4),
// bold Kanji (Photo 6), and multicolor Neo-Color (Photo 8).
export function createBeltTexture(presetId) {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 4096;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Milk-white backlit acrylic base with realistic light-box top/bottom vignette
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

  // Photo 1 hiragana era had fine horizontal metallic/acrylic louver ribs across the belt
  if (presetId === 'hiragana1963') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 18; y < c.height - 18; y += 22) {
      ctx.fillRect(0, y, c.width, 6);
    }
  }

  // Panel joint seams (36 divisions around cylinder)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * c.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }

  // Top & bottom recessed shadow molding
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(0, 0, c.width, 18);
  ctx.fillRect(0, c.height - 18, c.width, 18);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (presetId === 'english1963') {
    // Photo 3 & 4: Bold condensed industrial sans-serif "MITSUBISHI ELECTRIC MFG. CO."
    ctx.save();
    ctx.fillStyle = '#15181e';
    ctx.font = '900 225px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const reps = 2;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.save();
      ctx.translate(cx, c.height * 0.53);
      ctx.scale(0.84, 1.0); // Authentic 1963 condensed proportions
      ctx.fillText('MITSUBISHI ELECTRIC MFG. CO.', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  } else if (presetId === 'hiragana1963') {
    // Photo 1: Raised 3D-feel rounded hiragana "みつびしでんき" with subtle drop shadow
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
    // Photo 6: Bold heavy kanji "三菱電機"
    ctx.fillStyle = '#101722';
    ctx.font = '900 220px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    const reps = 4;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillText('三菱電機', cx, c.height * 0.53);
    }
  } else if (presetId === 'neocolor1968') {
    // Photo 8: Multicolor "ネオカラー" flanked by "三菱カラーテレビ" and "三菱電機"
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

// Generate Ricoh Watch rear building wall clock texture (visible in 1963 photos)
export function createRicohClockTexture() {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  const r = 190;

  const letters = ['R', 'I', 'C', 'O', 'H', '•', 'W', 'A', 'T', 'C', 'H', '•'];
  ctx.fillStyle = '#1d2128';
  ctx.font = '900 44px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillText(letters[i], x, y);
  }

  ctx.strokeStyle = '#181c22';
  ctx.lineCap = 'round';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(0.08) * 110, cy - Math.cos(0.08) * 110);
  ctx.stroke();

  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(Math.PI / 6) * 155, cy - Math.cos(Math.PI / 6) * 155);
  ctx.stroke();

  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// Helper to draw a vertical Japanese banner CanvasTexture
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

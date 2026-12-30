// Shared PBR materials and procedural high-resolution CanvasTextures
// for signage, banners, perforated diamond faces, and the Ricoh Watch clock wall.

export function createMaterials() {
  const THREE = window.THREE;

  const stainless = new THREE.MeshStandardMaterial({
    color: 0xd4dae2,
    metalness: 0.85,
    roughness: 0.24,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    metalness: 0.55,
    roughness: 0.42,
  });

  const spandrelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ad,
    metalness: 0.62,
    roughness: 0.34,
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
    color: 0xe9ecee,
    metalness: 0.35,
    roughness: 0.42,
  });

  // Perforated metal texture for the Mitsubishi Three-Diamond front face
  const perfTex = createPerforatedTexture();
  const diamondShellMat = new THREE.MeshStandardMaterial({
    color: 0x26262a,
    metalness: 0.5,
    roughness: 0.45,
  });

  const diamondFaceMat = new THREE.MeshStandardMaterial({
    color: 0x241d1c,
    map: perfTex,
    emissive: new THREE.Color(0xff5a14),
    emissiveMap: perfTex,
    emissiveIntensity: 2.0,
    metalness: 0.25,
    roughness: 0.48,
  });

  const sanAiRedNeon = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color(0xff2a1e),
    emissiveIntensity: 2.4,
    roughness: 0.25,
    metalness: 0.1,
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
    diamondFaceMat,
    sanAiRedNeon,
  };
}

function createPerforatedTexture() {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a5a60';
  ctx.fillRect(0, 0, 256, 256);

  // Fine perforated grid so daytime looks like dark mesh and nighttime glows richly
  ctx.fillStyle = '#ffffff';
  const step = 16;
  for (let y = 8; y < 256; y += step) {
    for (let x = 8; x < 256; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// Generate 360-degree illuminated belt CanvasTexture for each historical era
export function createBeltTexture(presetId) {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 4096;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Milk-white backlit acrylic base with subtle vertical panel seams
  ctx.fillStyle = presetId === 'kanji1965' ? '#eef4fa' : '#f5f2e8';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle top/bottom stainless trim shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 0, c.width, 16);
  ctx.fillRect(0, c.height - 16, c.width, 16);

  // Panel joint seams (36 divisions around)
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * c.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (presetId === 'english1963') {
    ctx.fillStyle = '#181a20';
    ctx.font = '900 180px "Helvetica Neue", Arial, sans-serif';
    const reps = 2;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillText('MITSUBISHI ELECTRIC MFG. CO.', cx, c.height * 0.53);
    }
  } else if (presetId === 'hiragana1963') {
    ctx.fillStyle = '#1a1c22';
    ctx.font = '900 190px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    const reps = 3;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillText('みつびしでんき', cx, c.height * 0.53);
    }
  } else if (presetId === 'kanji1965') {
    ctx.fillStyle = '#121824';
    ctx.font = '900 205px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
    const reps = 4;
    for (let i = 0; i < reps; i++) {
      const cx = ((i + 0.5) / reps) * c.width;
      ctx.fillText('三菱電機', cx, c.height * 0.53);
    }
  } else if (presetId === 'neocolor1968') {
    // Multicolor Neo-Color lettering seen in late-1960s color night photo
    const reps = 2;
    const segW = c.width / reps;
    for (let i = 0; i < reps; i++) {
      const x0 = i * segW;
      ctx.font = '900 170px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      ctx.fillStyle = '#15202b';
      ctx.fillText('三菱カラーテレビ', x0 + segW * 0.25, c.height * 0.53);

      // Multicolor "ネオカラー"
      const neoChars = [
        { ch: 'ネ', col: '#189652' },
        { ch: 'オ', col: '#1976d2' },
        { ch: 'カ', col: '#e53935' },
        { ch: 'ラ', col: '#f57c00' },
        { ch: 'ー', col: '#2e7d32' },
      ];
      ctx.font = '900 185px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      neoChars.forEach((item, idx) => {
        ctx.fillStyle = item.col;
        ctx.fillText(item.ch, x0 + segW * 0.58 + idx * 145, c.height * 0.53);
      });

      ctx.fillStyle = '#15202b';
      ctx.font = '900 165px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
      ctx.fillText('三菱電機', x0 + segW * 0.90, c.height * 0.53);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 8;
  return tex;
}

// Generate cursive "San-ai" neon sign CanvasTexture for the recessed dark collar
export function createSanAiSignTexture() {
  const THREE = window.THREE;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Subtle glow halo + crisp cursive script
  ctx.save();
  ctx.translate(c.width * 0.5, c.height * 0.56);
  ctx.transform(1, 0, -0.18, 1, 0, 0); // Italic slant
  ctx.font = 'italic 700 170px "Brush Script MT", "Snell Roundhand", "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = '#ff2211';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff4b3a';
  ctx.fillText('San-ai', 0, 0);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ff8877';
  ctx.strokeText('San-ai', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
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

  // "R I C O H   W A T C H" letters arranged in a circle as hour markers!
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

  // Clock hands (set to 0:05 matching the historic 1963.1.13 opening photo!)
  ctx.strokeStyle = '#181c22';
  ctx.lineCap = 'round';
  // Hour hand (~0:05)
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(0.08) * 110, cy - Math.cos(0.08) * 110);
  ctx.stroke();

  // Minute hand (5 min = 30 deg)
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

  // Subtle vertical border
  ctx.strokeStyle = accent || 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  let startY = 80;
  if (topMark) {
    // Draw small Mitsubishi 3-diamond icon at top of banner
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

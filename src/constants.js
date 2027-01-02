// Real-world dimensions in meters (1 Three.js unit = 1.0 m, Y-up, ground y = 0)
// Grounded in 1963 Nikken Sekkei / Shoji Hayashi architectural specs, schematic, & period photography.

export const DIM = {
  // Overall heights
  BUILDING_HEIGHT: 31.0,       // Top of 9F eaves (old 100-shaku limit)
  TOTAL_HEIGHT: 48.0,          // Top of roof neon tower crown
  ANTENNA_TOP: 48.9,           // Low roof rod: no tall mast is visible above the crown in the Jan 1963 / Oct 1964 photos

  // Glass cylinder (1F - 9F)
  CYL_RADIUS: 7.10,            // Outer radius (diameter 14.2 m)
  CYL_GLASS_RADIUS: 7.04,      // Curved glass curtain wall radius
  CYL_INNER_RADIUS: 6.82,      // Inner slab / ceiling edge radius
  CORE_RADIUS: 3.15,           // Central elevator & stair core (diameter 6.3 m, measured on the Jan 1963 photo)
  CURTAIN_BAYS: 24,            // 24 radial segments (15 deg each, matching 24-seg PC slabs)

  // Floor elevations (bottom Y of each floor, 1F..9F + Roof slab at 31.0), measured on the Jan 1963 photo:
  // three taller San-ai shop floors, then six equal 3.2 m showroom floors
  FLOOR_Y: [
    0.0,   // 1F (height 4.0 m)
    4.0,   // 2F (height 3.6 m)
    7.6,   // 3F (height 4.3 m, including the "三愛" band)
    11.9,  // 4F (height 3.2 m)
    15.1,  // 5F (height 3.2 m)
    18.3,  // 6F (height 3.2 m)
    21.5,  // 7F (height 3.2 m)
    24.7,  // 8F (height 3.2 m)
    27.9,  // 9F (height 3.1 m)
    31.0,  // Roof slab top
  ],
  SLAB_THICKNESS: 0.34,
  FLOOR_LINE_HEIGHT: 0.20,     // Thin dark line at each floor edge; the glass runs from floor to ceiling
  LIT_BAND_HEIGHTS: [0.90, 0.85, 1.10], // Lit white bands hanging below the 2F, 3F and 4F slabs (measured)

  // Open shadow gap under the overhanging belt, carried by radiating steel struts (31.0 m - 33.2 m)
  COLLAR_BOTTOM: 31.0,
  COLLAR_TOP: 33.2,
  COLLAR_RADIUS: 5.90,         // Dark inner drum deep inside the gap [ASSUMED depth]
  LOGO_RADIUS: 6.95,           // "San-ai" script stands free in front of the gap
  LOGO_OFFSET: -0.122,         // Crossing-side script sits ~7 deg left of the Three-Diamond axis

  // Illuminated advertisement belt (33.2 m - 35.1 m)
  BELT_BOTTOM: 33.2,
  BELT_TOP: 35.1,
  BELT_RADIUS: 7.25,           // Slightly inside the lattice (measured on the Jan 1963 photo)

  // Main roof lattice neon tower (35.1 m - 48.0 m)
  TOWER_BOTTOM: 35.1,
  TOWER_TOP: 47.9,
  TOWER_CROWN_TOP: 48.0,
  TOWER_INNER_RADIUS: 6.92,    // Back reflector behind vertical neon tubes
  TOWER_TUBE_RADIUS: 7.06,     // 3D vertical glass neon tube ring
  TOWER_LATTICE_RADIUS: 7.33,  // Cell frame plane of the white lattice
  TOWER_STAR_DEPTH: 0.24,      // Each cell's star rises this far beyond the frame plane
  TOWER_COLS: 48,              // 48 columns (7.5 deg each, 2 per glass bay), counted on the Jan 1963 photo
  TOWER_ROWS: 8,               // 8 rows (1.6 m each), counted on the Jan 1963 and Oct 1964 photos

  // Mitsubishi Three-Diamond (スリーダイヤ) mounted on 3 faces (120 deg apart)
  DIAMOND_RADIUS: 7.62,        // Cylindrically wrapped, just clear of the lattice star tips (7.57 m)
  DIAMOND_FACES: 3,            // 3 faces at 120 deg intervals
  DIAMOND_BASE_ANGLES: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  DIAMOND_CENTER_Y: 43.5,      // Hub height (measured on the Jan 1963 photo)
  DIAMOND_LENGTH: 3.80,        // Length of each rhombus from hub to tip (measured)
  DIAMOND_HALF_W: 1.10,        // Half-width of each rhombus (true 60/120 deg proportion)
  DIAMOND_DEPTH: 0.20,
  DIAMOND_BULB_PITCH: 0.15,    // Honeycomb pitch of the round light points on each face

  // Symmetrical 4-Story Folding-Screen Wing Walls ("屏風を後ろに半開き・4階まで届く" per official 60th-anniv book)
  WING_ANGLE: 0.52,            // 30 deg swept-back angle matching aerial photo (4.pdf)
  WING_LENGTH: 5.5,            // Outward projection along street frontage from cylinder tangent
  WING_THICKNESS: 0.78,
  WING_HEIGHT: 15.1,           // Top of the 4F storey = 5F floor line (measured on the Jan 1963 photo)
  WING_BASE_HEIGHT: 1.10,      // Dark base wall under the mirrors and the lattice
  // Thin vertical bars of the bronze lattice: distance from the cylinder end of the wing.
  // The uneven 0.3 - 0.5 m spacing is measured, each single position is a guess.
  WING_BAR_X: [0.12, 0.46, 0.92, 1.24, 1.76, 2.08, 2.50, 2.84, 3.34, 3.66, 4.08, 4.38, 4.82, 5.14],
  // Widths of the tall convex mirrors behind the lattice, from the cylinder outward [ASSUMED count]
  WING_MIRROR_WIDTHS: [1.32, 1.04, 0.92, 0.80, 0.66],
  WING_CANOPY_TOP: 12.15,      // Silver canopy over each wing: full wing width, front face parallel to the street front
  WING_CANOPY_THICKNESS: 1.15,

  // Street level (measured on the Jan 1963 photo): no door in front, only a low dark wall before the glass.
  // The doors are at both sides, in the folds between the cylinder and the wings.
  FRONT_WALL_HEIGHT: 1.15,
  SIDE_DOOR_START_DEG: 67.0,
  SIDE_DOOR_END_DEG: 82.0,

  // Rear-Right Service / Staircase Tower ("後ろのサービスタワー", +X / -Z, rotated +16 deg)
  REAR_WING_WIDTH: 4.9,        // Front clock face width
  REAR_WING_DEPTH: 7.8,        // Tail depth extending back-right (stem of the "4"-shaped site)
  REAR_WING_HEIGHT: 31.2,      // Rises flush to 9F eaves / San-ai collar line
  REAR_WING_OFFSET_X: 8.45,    // Center X (closest corner r = 7.40 m > 7.10 m, zero glass intrusion)
  REAR_WING_OFFSET_Z: -6.25,   // Center Z (tucked tightly behind cylinder's right shoulder)
  REAR_WING_ROT_Y: 0.28,       // +16 deg angled toward Ginza 4-chome / Harumi-dori
};

// Jan 1963 belt wording: one run of condensed black capitals, one letter every 7.4 deg, then blank lit panels.
// Azimuth in degrees of each word's first letter (0 = Three-Diamond axis facing the crossing, + = viewer's right).
export const BELT_TEXT_1963 = {
  pitchDeg: 7.4,
  words: [
    { text: 'MITSUBISHI', startDeg: -144.6 },
    { text: 'ELECTRIC', startDeg: -63.0 },
    { text: 'MFG', startDeg: 4.0 },
    { text: 'CO', startDeg: 33.0 },
  ],
};

export const BELT_PRESETS = {
  english1963: {
    id: 'english1963',
    label: '1963 開館期 (MITSUBISHI ELECTRIC MFG CO)',
    style: 'english1963',
  },
  hiragana1963: {
    id: 'hiragana1963',
    label: '1963 開館期 (みつびしでんき)',
    style: 'hiragana1963',
  },
  kanji1965: {
    id: 'kanji1965',
    label: '1965頃 (三菱電機)',
    style: 'kanji1965',
  },
  neocolor1968: {
    id: 'neocolor1968',
    label: '1968頃 (三菱カラーテレビ ネオカラー)',
    style: 'neocolor1968',
  },
};

export const BANNER_PRESETS = {
  none1963: {
    id: 'none1963',
    label: '1963 開館時（懸垂幕なし・純粋な光の円筒）',
  },
  showroom1963: {
    id: 'showroom1963',
    label: '1963–64（三菱電機ショールーム・冷房相談室）',
  },
  carat1964: {
    id: 'carat1964',
    label: '1964（三菱カラーテレビ カラット6・TOKYO 1964）',
  },
  future1968: {
    id: 'future1968',
    label: '1968頃（未来を開発する 三菱電機）',
  },
};

export const TIME_PRESETS = {
  night: {
    id: 'night',
    label: '夜景 (Night)',
    skyTop: 0x04060d,
    skyBottom: 0x0e1322,
    fogColor: 0x070a14,
    fogDensity: 0.0042,
    ambientColor: 0x26324d,
    groundColor: 0x10131a,
    ambientIntensity: 1.25,
    sunColor: 0x6688cc,
    sunIntensity: 0.65,
    sunPos: [25, 45, 35],
    fillColor: 0xff9966,
    fillIntensity: 0.45,
    fillPos: [-28, 22, -24],
    exposure: 0.92,
    bloomStrength: 0.34,
    bloomRadius: 0.42,
    bloomThreshold: 1.05,
    interiorBrightness: 1.0,
    neonOn: true,
  },
  dusk: {
    id: 'dusk',
    label: '夕景 (Twilight 1963)',
    skyTop: 0x241d38,
    skyBottom: 0xd97d68,
    fogColor: 0x5c3e48,
    fogDensity: 0.0038,
    ambientColor: 0x8f6b7a,
    groundColor: 0x3b2c36,
    ambientIntensity: 1.95,
    sunColor: 0xff9a62,
    sunIntensity: 2.85,
    sunPos: [-45, 18, -30],
    fillColor: 0x6a80b8,
    fillIntensity: 1.05,
    fillPos: [32, 24, 28],
    exposure: 0.95,
    bloomStrength: 0.22,
    bloomRadius: 0.36,
    bloomThreshold: 1.15,
    interiorBrightness: 0.85,
    neonOn: true,
  },
  day: {
    id: 'day',
    label: '昼景 (Daytime)',
    skyTop: 0x5e8ec4,
    skyBottom: 0xd6e2ee,
    fogColor: 0xcbd8e6,
    fogDensity: 0.0022,
    ambientColor: 0xbcc8d8,
    groundColor: 0x6f757e,
    ambientIntensity: 2.60,
    sunColor: 0xfff7e8,
    sunIntensity: 3.80,
    sunPos: [38, 52, 32],
    fillColor: 0x8ab0d8,
    fillIntensity: 1.35,
    fillPos: [-28, 22, -24],
    exposure: 0.98,
    bloomStrength: 0.06,
    bloomRadius: 0.25,
    bloomThreshold: 1.35,
    interiorBrightness: 0.22,
    neonOn: false,
  },
};

export const NEON_MODES = {
  photo1963: { id: 'photo1963', label: '1963 写真の姿（白い光・赤いマーク／夜の色は推定）' },
  auto: { id: 'auto', label: '電子頭脳オートプログラム' },
  opening1963: { id: 'opening1963', label: '1963.1.13 開館点灯式シーケンス' },
  fullRed: { id: 'fullRed', label: '全面深紅＋黄金スリーダイヤ' },
  redBlue: { id: 'redBlue', label: '赤・青ツートン分割' },
  multicolor: { id: 'multicolor', label: '多色ネオカラー・ウェーブ' },
  musicSync: { id: 'musicSync', label: '音楽連動（電子頭脳リズム）' },
};

export const CAMERA_PRESETS = {
  // Opening view: the whole tower from the crossing. `fit` is the box (m) that must stay inside the frame;
  // the camera distance follows from it and from the window's aspect ratio.
  whole: {
    id: 'whole',
    label: '全景（交差点から塔の上まで）',
    pos: [18, 15, 64],
    target: [1.0, 23.6, 0],
    fit: { width: 30, height: 58 },
  },
  ginza4: {
    id: 'ginza4',
    label: '銀座四丁目交差点 見上げ',
    pos: [12, 11, 38],
    target: [1.5, 25, 0],
  },
  wakoAerial: {
    id: 'wakoAerial',
    label: '和光時計塔側 俯瞰',
    pos: [24, 38, 34],
    target: [1.5, 24, 0],
  },
  neonClose: {
    id: 'neonClose',
    label: '屋上ネオン塔 クローズアップ',
    pos: [14, 41.5, 19],
    target: [0, 40.2, 0],
  },
  glassClose: {
    id: 'glassClose',
    label: 'ガラス円筒・光天井・スカイクロック',
    pos: [16, 14, 18],
    target: [2.5, 13, 0],
  },
  entranceClose: {
    id: 'entranceClose',
    label: '1F〜3F エントランス・翼壁・コイコリン',
    pos: [21, 6.5, 23],
    target: [5.2, 6.2, 0],
  },
  rearClock: {
    id: 'rearClock',
    label: '右背面リコー時計棟・スカイクロック側',
    pos: [24, 24, 20],
    target: [5.5, 21, -2],
  },
};

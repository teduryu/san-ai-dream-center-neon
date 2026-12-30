// Real-world dimensions in meters (1 Three.js unit = 1.0 m, Y-up, ground y = 0)
// Grounded in 1963 Nikken Sekkei / Shoji Hayashi architectural specs & period photography.

export const DIM = {
  // Overall heights
  BUILDING_HEIGHT: 31.0,       // Top of 9F eaves (old 100-shaku limit)
  TOTAL_HEIGHT: 48.0,          // Top of roof neon tower crown
  ANTENNA_TOP: 50.2,           // Roof lightning rod / mast tip

  // Glass cylinder (1F - 9F)
  CYL_RADIUS: 7.10,            // Outer radius (diameter 14.2 m)
  CYL_GLASS_RADIUS: 7.04,      // Curved glass curtain wall radius
  CYL_INNER_RADIUS: 6.82,      // Inner slab / ceiling edge radius
  CORE_RADIUS: 2.20,           // Central steel/SRC elevator & stair core (diameter 4.4 m)
  CURTAIN_BAYS: 24,            // 24 radial segments (15 deg each, matching 24-seg PC slabs)

  // Floor elevations (bottom Y of each floor, 1F..9F + Roof slab at 31.0)
  FLOOR_Y: [
    0.0,   // 1F (height 4.2 m)
    4.2,   // 2F (height 3.5 m)
    7.7,   // 3F (height 3.4 m)
    11.1,  // 4F (height 3.3 m)
    14.4,  // 5F (height 3.3 m)
    17.7,  // 6F (height 3.3 m)
    21.0,  // 7F (height 3.3 m)
    24.3,  // 8F (height 3.3 m)
    27.6,  // 9F (height 3.4 m)
    31.0,  // Roof slab top
  ],
  SLAB_THICKNESS: 0.34,
  SPANDREL_HEIGHT: 0.52,

  // Recessed San-ai dark collar (31.0 m - 33.2 m)
  COLLAR_BOTTOM: 31.0,
  COLLAR_TOP: 33.2,
  COLLAR_RADIUS: 6.85,

  // Illuminated advertisement belt (33.2 m - 35.1 m)
  BELT_BOTTOM: 33.2,
  BELT_TOP: 35.1,
  BELT_RADIUS: 7.36,

  // Main roof lattice neon tower (35.1 m - 48.0 m)
  TOWER_BOTTOM: 35.1,
  TOWER_TOP: 47.9,
  TOWER_CROWN_TOP: 48.0,
  TOWER_INNER_RADIUS: 7.12,    // Glowing light drum behind lattice
  TOWER_LATTICE_RADIUS: 7.45,  // Outer lattice grid radius (diameter 14.9 m)
  TOWER_COLS: 36,              // 36 columns around 360 deg (10 deg each)
  TOWER_ROWS: 12,              // 12 vertical rows (~1.067 m each)

  // Mitsubishi Three-Diamond (スリーダイヤ) mounted on 3 faces (120 deg apart)
  DIAMOND_RADIUS: 7.66,        // Proud of the outer lattice
  DIAMOND_FACES: 3,            // 3 faces at 120 deg intervals
  DIAMOND_BASE_ANGLES: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  DIAMOND_CENTER_Y: 43.35,     // Upper-middle of the 12-row drum
  DIAMOND_LENGTH: 3.15,        // Length of each rhombus from hub to tip
  DIAMOND_HALF_W: 1.05,        // Half-width of each rhombus (60/120 deg proportion)
  DIAMOND_DEPTH: 0.32,

  // Rear Ricoh Watch clock wing (tucked behind cylinder, -Z / -X quadrant)
  REAR_WING_WIDTH: 9.2,
  REAR_WING_DEPTH: 7.8,
  REAR_WING_HEIGHT: 28.4,
  REAR_WING_OFFSET_X: -5.8,
  REAR_WING_OFFSET_Z: -8.6,
};

// Era-selectable illuminated belt presets
export const BELT_PRESETS = {
  english1963: {
    id: 'english1963',
    label: '1963 開館期 (MITSUBISHI ELECTRIC MFG. CO.)',
    text: 'MITSUBISHI ELECTRIC MFG. CO.   ★   MITSUBISHI ELECTRIC MFG. CO.   ★   ',
    style: 'english1963',
    bgColor: '#f3f1e8',
    fgColor: '#191a1e',
  },
  hiragana1963: {
    id: 'hiragana1963',
    label: '1963 開館期 (みつびしでんき)',
    text: 'みつびしでんき   ・   みつびしでんき   ・   みつびしでんき   ・   ',
    style: 'hiragana1963',
    bgColor: '#f5f2ea',
    fgColor: '#1c1d22',
  },
  kanji1965: {
    id: 'kanji1965',
    label: '1965頃 (三菱電機)',
    text: '三菱電機   ・   三菱電機   ・   三菱電機   ・   三菱電機   ・   ',
    style: 'kanji1965',
    bgColor: '#eef3f8',
    fgColor: '#141923',
  },
  neocolor1968: {
    id: 'neocolor1968',
    label: '1968頃 (三菱カラーテレビ ネオカラー)',
    text: '三菱カラーテレビ  ネオカラー  三菱電機  ',
    style: 'neocolor1968',
    bgColor: '#f4f7f9',
    fgColor: '#15202b',
  },
};

// Era-selectable glass curtain wall vertical banner presets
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

// Lighting & Time-of-day presets
export const TIME_PRESETS = {
  night: {
    id: 'night',
    label: '夜景 (Night)',
    skyTop: 0x04060d,
    skyBottom: 0x0e1322,
    fogColor: 0x070a14,
    fogDensity: 0.0042,
    ambientColor: 0x26324d,
    ambientIntensity: 0.55,
    sunColor: 0x6688cc,
    sunIntensity: 0.25,
    sunPos: [25, 45, 35],
    fillColor: 0xff9966,
    fillIntensity: 0.18,
    exposure: 1.08,
    bloomStrength: 1.05,
    bloomRadius: 0.45,
    bloomThreshold: 0.38,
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
    ambientIntensity: 0.85,
    sunColor: 0xff9a62,
    sunIntensity: 1.15,
    sunPos: [-45, 18, -30],
    fillColor: 0x6a80b8,
    fillIntensity: 0.42,
    exposure: 1.02,
    bloomStrength: 0.72,
    bloomRadius: 0.40,
    bloomThreshold: 0.52,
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
    ambientIntensity: 1.15,
    sunColor: 0xfff7e8,
    sunIntensity: 1.65,
    sunPos: [38, 52, 32],
    fillColor: 0x8ab0d8,
    fillIntensity: 0.55,
    exposure: 1.0,
    bloomStrength: 0.12,
    bloomRadius: 0.25,
    bloomThreshold: 0.92,
    interiorBrightness: 0.22,
    neonOn: false,
  },
};

// Electronic-brain neon sequencer modes
export const NEON_MODES = {
  auto: { id: 'auto', label: '電子頭脳オートプログラム' },
  opening1963: { id: 'opening1963', label: '1963.1.13 開館点灯式シーケンス' },
  fullRed: { id: 'fullRed', label: '全面深紅＋黄金スリーダイヤ' },
  redBlue: { id: 'redBlue', label: '赤・青ツートン分割' },
  multicolor: { id: 'multicolor', label: '多色ネオカラー・ウェーブ' },
  musicSync: { id: 'musicSync', label: '音楽連動（電子頭脳リズム）' },
};

// Curated camera views (all looking toward San-ai Dream Center)
export const CAMERA_PRESETS = {
  ginza4: {
    id: 'ginza4',
    label: '銀座四丁目交差点 見上げ',
    pos: [22, 11, 34],
    target: [0, 26, 0],
  },
  wakoAerial: {
    id: 'wakoAerial',
    label: '和光時計塔側 俯瞰',
    pos: [32, 38, 30],
    target: [0, 25, 0],
  },
  neonClose: {
    id: 'neonClose',
    label: '屋上ネオン塔 クローズアップ',
    pos: [15, 42, 20],
    target: [0, 40.5, 0],
  },
  glassClose: {
    id: 'glassClose',
    label: 'ガラス円筒・光天井・スカイクロック',
    pos: [14, 15, 19],
    target: [0, 15, 0],
  },
  rearClock: {
    id: 'rearClock',
    label: '背面リコー時計棟 側',
    pos: [-24, 24, 24],
    target: [-2, 20, -3],
  },
};

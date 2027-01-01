import * as THREE from 'three';
import { DIM } from '../constants.js';
import { createCurvedStripGeometry } from '../core/geometry.js';
import { createVerticalBannerTexture } from '../core/materials.js';

export function buildGlassBanners() {
  const root = new THREE.Group();
  root.name = 'GlassCurtainBanners';

  const groups = {
    none1963: new THREE.Group(),
    showroom1963: new THREE.Group(),
    carat1964: new THREE.Group(),
    future1968: new THREE.Group(),
  };

  // Hang cleanly outside curtain-wall mullions (7.293 m) & spandrel bands (7.125 m)
  const r = DIM.CYL_RADIUS + 0.22;

  function addCurvedBanner(targetGroup, { thetaStart, thetaLen, yBot, yTop, texConfig }) {
    const h = yTop - yBot;
    const geo = createCurvedStripGeometry(r, h, thetaStart, thetaLen, 8);
    const tex = createVerticalBannerTexture(texConfig);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xfff3dd),
      emissiveMap: tex,
      emissiveIntensity: 0.55,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = (yBot + yTop) / 2;
    targetGroup.add(mesh);
    return mat;
  }

  const bannerMats = [];

  // 1) showroom1963: Photo 1 ("三菱電機ショールーム", "ルームクーラー", "冷房相談室")
  bannerMats.push(
    addCurvedBanner(groups.showroom1963, {
      thetaStart: 0.10,
      thetaLen: 0.24,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[9] - 0.3,
      texConfig: {
        bg: '#161920',
        fg: '#f6f5ef',
        accent: '#e6392e',
        lines: ['三菱電機ショールーム'],
        topMark: false,
      },
    }),
    addCurvedBanner(groups.showroom1963, {
      thetaStart: -0.24,
      thetaLen: 0.20,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[7] - 0.3,
      texConfig: {
        bg: '#ebe8de',
        fg: '#1a2330',
        accent: '#2c6eb5',
        lines: ['ルームクーラー'],
        topMark: false,
      },
    }),
    addCurvedBanner(groups.showroom1963, {
      thetaStart: -0.48,
      thetaLen: 0.20,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[7] - 0.3,
      texConfig: {
        bg: '#e6e2d5',
        fg: '#1b222c',
        accent: '#2c6eb5',
        lines: ['冷房相談室'],
        topMark: false,
      },
    })
  );

  // 2) carat1964: Photo 3 ("三菱カラーテレビ カラット6 新発売 ¥92,000")
  bannerMats.push(
    addCurvedBanner(groups.carat1964, {
      thetaStart: -0.04,
      thetaLen: 0.26,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[8] + 2.2,
      texConfig: {
        bg: '#191d24',
        fg: '#f7f5ee',
        accent: '#e53935',
        lines: ['三菱カラット６新発売'],
        topMark: true,
      },
    }),
    addCurvedBanner(groups.carat1964, {
      thetaStart: 0.24,
      thetaLen: 0.18,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[8] + 2.2,
      texConfig: {
        bg: '#f2efe6',
        fg: '#c62828',
        accent: '#1c2430',
        lines: ['東京五輪九万二千円'],
        topMark: false,
      },
    })
  );

  // 3) future1968: Photo 8 ("未来を開発する 三菱電機" with red 3-diamond top mark)
  bannerMats.push(
    addCurvedBanner(groups.future1968, {
      thetaStart: 0.08,
      thetaLen: 0.25,
      yBot: DIM.FLOOR_Y[3] + 0.3,
      yTop: DIM.FLOOR_Y[9] - 0.2,
      texConfig: {
        bg: '#161b22',
        fg: '#f7f8fa',
        accent: '#e53935',
        lines: ['未来を開発する三菱電機'],
        topMark: true,
      },
    })
  );

  Object.values(groups).forEach((g) => {
    g.visible = false;
    root.add(g);
  });
  groups.none1963.visible = true;

  function setBannerPreset(presetId) {
    Object.entries(groups).forEach(([k, g]) => {
      g.visible = k === presetId;
    });
  }

  function setBrightness(factor) {
    bannerMats.forEach((m) => {
      m.emissiveIntensity = 0.55 * factor;
    });
  }

  return {
    group: root,
    setBannerPreset,
    setBrightness,
  };
}

import { createRendererBundle } from './core/renderer.js';
import { createMaterials } from './core/materials.js';
import { buildMainBuilding } from './builders/building.js';
import { buildGlassBanners } from './builders/banners.js';
import { buildCollarAndBelt } from './builders/collar.js';
import { buildNeonTower } from './builders/neonTower.js';
import { buildGinzaStreetscape } from './builders/streetscape.js';
import { createCameraController } from './controls/camera.js';
import { createNeonSequencer } from './controls/sequencer.js';

function init() {
  const canvas = document.getElementById('viewport');
  const { scene, camera, applyTimePreset, resize, render } = createRendererBundle(canvas);
  const materials = createMaterials();

  // Build San-ai Dream Center (1 unit = 1 meter, total height 48.0 m)
  const building = buildMainBuilding(materials);
  const banners = buildGlassBanners();
  const collar = buildCollarAndBelt(materials);
  const neonTower = buildNeonTower(materials);
  const streetscape = buildGinzaStreetscape(materials);

  scene.add(building.group);
  scene.add(banners.group);
  scene.add(collar.group);
  scene.add(neonTower.group);
  scene.add(streetscape.group);

  const camCtrl = createCameraController(camera, canvas);
  const sequencer = createNeonSequencer({ neonTower, collar, building, banners });

  // Initial state: 1963 Opening Night
  const initialTime = applyTimePreset('night');
  sequencer.setTimePreset(initialTime);
  streetscape.setTimePreset('night');
  collar.setBeltPreset('english1963');
  banners.setBannerPreset('none1963');
  sequencer.setMode('auto', 0);

  // Wire HUD controls
  const elTime = document.getElementById('ctrl-time');
  const elBelt = document.getElementById('ctrl-belt');
  const elBanner = document.getElementById('ctrl-banner');
  const elMode = document.getElementById('ctrl-mode');
  const elCam = document.getElementById('ctrl-camera');
  const elRotate = document.getElementById('ctrl-rotate');
  const elFlags = document.getElementById('ctrl-flags');
  const elContext = document.getElementById('ctrl-context');
  const elAudio = document.getElementById('ctrl-audio');
  const elToggleHud = document.getElementById('btn-toggle-hud');
  const elPanel = document.getElementById('hud-panel');

  let clockTime = 0;

  elTime.addEventListener('change', (e) => {
    const preset = applyTimePreset(e.target.value);
    sequencer.setTimePreset(preset);
    streetscape.setTimePreset(e.target.value);
  });

  elBelt.addEventListener('change', (e) => {
    collar.setBeltPreset(e.target.value);
  });

  elBanner.addEventListener('change', (e) => {
    banners.setBannerPreset(e.target.value);
  });

  elMode.addEventListener('change', (e) => {
    sequencer.setMode(e.target.value, clockTime);
  });

  elCam.addEventListener('change', (e) => {
    camCtrl.setPreset(e.target.value);
  });

  elRotate.addEventListener('change', (e) => {
    camCtrl.setAutoRotate(e.target.checked);
  });

  if (elFlags) {
    building.setFlagsVisible(elFlags.checked);
    elFlags.addEventListener('change', (e) => {
      building.setFlagsVisible(e.target.checked);
    });
  }

  if (elContext) {
    streetscape.setContextVisible(elContext.checked);
    elContext.addEventListener('change', (e) => {
      streetscape.setContextVisible(e.target.checked);
    });
  }

  function syncAudioButton(on) {
    elAudio.textContent = on ? '🔊 音楽連動サウンド ON' : '🔇 音楽連動サウンド OFF';
    elAudio.classList.toggle('active', on);
    elAudio.setAttribute('aria-pressed', String(on));
  }
  sequencer.setAudioStateListener(syncAudioButton);

  elAudio.addEventListener('click', () => {
    const on = sequencer.toggleAudio();
    syncAudioButton(on);
    if (on && elMode.value !== 'musicSync') {
      elMode.value = 'musicSync';
      sequencer.setMode('musicSync', clockTime);
    }
  });

  // Start HUD collapsed on narrow mobile viewports to keep the 3D scene & title badge clear
  if (window.innerWidth <= 640) {
    elPanel.classList.add('collapsed');
    elToggleHud.textContent = '設定を開く';
    elToggleHud.setAttribute('aria-expanded', 'false');
  }

  elToggleHud.addEventListener('click', () => {
    const collapsed = elPanel.classList.toggle('collapsed');
    elToggleHud.textContent = collapsed ? '設定を開く' : '閉じる';
    elToggleHud.setAttribute('aria-expanded', String(!collapsed));
  });

  window.addEventListener('resize', resize);

  // Animation loop
  let prevMs = performance.now();
  function animate(nowMs) {
    requestAnimationFrame(animate);
    const dt = Math.max(0, Math.min(0.05, (nowMs - prevMs) / 1000));
    prevMs = nowMs;
    clockTime += dt;

    camCtrl.update(dt);
    building.updateClock(clockTime);
    sequencer.update(clockTime);
    render();
  }

  requestAnimationFrame(animate);
}

window.addEventListener('DOMContentLoaded', init);

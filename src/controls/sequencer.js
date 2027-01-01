// 1963 Mitsubishi Electric "Electronic Brain" (電子頭脳) Neon Sequencer
// Reproduces documented historical lighting states & music-synchronized rhythm waves.

export function createNeonSequencer({ neonTower, collar, building, banners }) {
  let mode = 'auto';
  let timePreset = { neonOn: true, interiorBrightness: 1.0, id: 'night' };
  let modeStartTime = 0;
  let audioEnabled = false;
  let audioCtx = null;
  let nextBeatTime = 0;
  let beatIndex = 0;

  // 1960s Ginza jazz-chime pentatonic/major chord progression for optional Web Audio sync
  const CHIME_NOTES = [523.25, 659.25, 783.99, 880.0, 1046.5, 783.99, 659.25, 587.33];

  function setMode(newMode, nowSec) {
    mode = newMode;
    modeStartTime = nowSec;
  }

  function setTimePreset(presetObj) {
    timePreset = presetObj;
  }

  function toggleAudio() {
    if (!audioEnabled) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        audioEnabled = true;
        nextBeatTime = audioCtx.currentTime + 0.05;
      }
    } else {
      audioEnabled = false;
    }
    return audioEnabled;
  }

  function triggerSynthBeat(ctx, t, idx) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = CHIME_NOTES[idx % CHIME_NOTES.length];
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  function fillDaytimeOff() {
    const { rows, cols } = neonTower;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        neonTower.setCellColor(r, c, 0, 0, 0, true);
      }
    }
    neonTower.commitCells();
    neonTower.setDiamondState(0x1a1a1c, 0.0);
    neonTower.setTowerSpill(0x000000, 0.0);
    neonTower.setBeacon(false);
    neonTower.setGondolaHeight(29.8);
    collar.setLighting(false, 0.0);
    building.setAllFloorsBrightness(timePreset.interiorBrightness);
    banners.setBrightness(timePreset.interiorBrightness);
  }

  function renderFullRed(t, duskContrast) {
    const { rows, cols } = neonTower;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const flicker = 0.94 + 0.06 * Math.sin(t * 7.0 + r * 0.8 + c * 0.4);
        neonTower.setCellColor(r, c, 1.55 * flicker, 0.14 * flicker, 0.05 * flicker);
      }
    }
    neonTower.commitCells();
    if (duskContrast) {
      // Historically documented 1963 twilight cycle: dark silhouette (F922C0A6) -> deep crimson (5E72798F) -> golden-amber
      const cyc = (t * 0.22) % 3.0;
      if (cyc < 1.0) {
        neonTower.setDiamondState(0x1a1a1c, 0.0);
      } else if (cyc < 2.0) {
        neonTower.setDiamondState(0xe82012, 1.9);
      } else {
        neonTower.setDiamondState(0xff9818, 2.1);
      }
      neonTower.setTowerSpill(0xff4418, 1.2);
    } else {
      // Night Full Red (0D43AFB1 & 7.pdf): vivid golden-amber Three-Diamond popping against deep red drum
      const glow = 0.94 + 0.06 * Math.sin(t * 3.2);
      neonTower.setDiamondState(0xff9e18, 2.2 * glow);
      neonTower.setTowerSpill(0xff3314, 1.8);
    }
  }

  function renderRedBlue(t) {
    const { rows, cols } = neonTower;
    for (let r = 0; r < rows; r++) {
      const isTop = r >= rows / 2;
      for (let c = 0; c < cols; c++) {
        const pulse = 0.92 + 0.08 * Math.sin(t * 4.5 + c * 0.35);
        if (isTop) {
          neonTower.setCellColor(r, c, 1.6 * pulse, 0.12 * pulse, 0.06 * pulse);
        } else {
          neonTower.setCellColor(r, c, 0.08 * pulse, 0.48 * pulse, 1.65 * pulse);
        }
      }
    }
    neonTower.commitCells();
    // Red/Blue two-tone (E3F6BCFE): bright golden-yellow Three-Diamond with vivid 3D neon tubes
    const rbGlow = 0.93 + 0.07 * Math.sin(t * 4.0);
    neonTower.setDiamondState(0xffb420, 2.35 * rbGlow);
    neonTower.setTowerSpill(0xcc44aa, 1.9);
  }

  function renderMulticolor(t) {
    const { rows, cols } = neonTower;
    const palette = [
      [1.55, 0.32, 0.24], // coral red
      [1.45, 1.38, 1.25], // warm white
      [0.35, 1.40, 0.68], // neon mint green
      [0.25, 0.72, 1.55], // neon cyan-blue
      [1.55, 0.95, 0.28], // warm amber
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wave = (c * 0.28 + r * 0.45 - t * 1.6) % palette.length;
        const idxA = ((Math.floor(wave) % palette.length) + palette.length) % palette.length;
        const idxB = (idxA + 1) % palette.length;
        const frac = wave - Math.floor(wave);
        const f = frac < 0 ? frac + 1 : frac;

        const ca = palette[idxA];
        const cb = palette[idxB];
        neonTower.setCellColor(
          r,
          c,
          ca[0] + (cb[0] - ca[0]) * f,
          ca[1] + (cb[1] - ca[1]) * f,
          ca[2] + (cb[2] - ca[2]) * f
        );
      }
    }
    neonTower.commitCells();
    // Multicolor Neo-Color (DAB3D1BA): vivid vermilion-red Three-Diamond contrasting pastel mosaic
    neonTower.setDiamondState(0xff2c12, 2.25);
    neonTower.setTowerSpill(0xff8866, 2.0);
  }

  function renderSpiralChase(t) {
    const { rows, cols } = neonTower;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const phase = (c / cols) * Math.PI * 6 + r * 0.42 - t * 3.4;
        const s = 0.5 + 0.5 * Math.sin(phase);
        const s2 = 0.5 + 0.5 * Math.cos(phase * 0.5 - t);
        neonTower.setCellColor(
          r,
          c,
          0.35 + 1.3 * s,
          0.18 + 0.85 * s2 * s,
          0.15 + 1.2 * (1 - s)
        );
      }
    }
    neonTower.commitCells();
    // Spiral chase: clockwise 3-arm sequential flash + bright white-gold full glow (image_6ac159)
    const spStep = Math.floor((t * 2.2) % 6);
    const spArms = spStep < 3
      ? [spStep === 0 ? 1.0 : 0.25, spStep === 1 ? 1.0 : 0.25, spStep === 2 ? 1.0 : 0.25]
      : [1.0, 1.0, 1.0];
    // 3-face independent rotational wave across the 120-deg Three-Diamonds (F-14)
    const faceWave = [0, 1, 2].map((f) => 0.72 + 0.28 * Math.sin(t * 2.8 - f * (2 * Math.PI / 3)));
    neonTower.setDiamondState(spStep < 3 ? 0xffa820 : 0xffe49c, 2.3, spArms, faceWave);
    neonTower.setTowerSpill(0xff6644, 2.0);
  }

  function renderOpeningCeremony(t) {
    const elapsed = (t - modeStartTime) % 17.5;
    const { rows, cols } = neonTower;

    // 1963.1.13 Opening Ceremony: Frankie Sakai's exterior gondola ascends 1F -> RF in sync with floor light-up (F-13)
    const gondolaFrac = Math.max(0, Math.min(1, (elapsed - 0.3) / 7.2));
    neonTower.setGondolaHeight(1.6 + gondolaFrac * 29.4);

    for (let f = 0; f < 9; f++) {
      const floorOnTime = 0.5 + f * 0.78;
      const lit = elapsed >= floorOnTime ? Math.min(1, (elapsed - floorOnTime) / 0.25) : 0.04;
      building.setFloorBrightness(f, lit * timePreset.interiorBrightness);
    }

    const collarLit = elapsed >= 7.6 ? Math.min(1, (elapsed - 7.6) / 0.4) : 0.0;
    collar.setLighting(collarLit > 0.05, collarLit);
    banners.setBrightness(collarLit * timePreset.interiorBrightness);

    const towerProgress = Math.max(0, Math.min(1, (elapsed - 8.6) / 2.2));
    const litRows = towerProgress * rows;
    for (let r = 0; r < rows; r++) {
      const rowIntensity = Math.max(0, Math.min(1, litRows - r));
      for (let c = 0; c < cols; c++) {
        const shimmer = 0.92 + 0.08 * Math.sin(t * 6 + c * 0.5 + r);
        neonTower.setCellColor(
          r,
          c,
          0.08 + 1.48 * rowIntensity * shimmer,
          0.06 + 0.72 * rowIntensity * shimmer,
          0.06 + 0.48 * rowIntensity * shimmer
        );
      }
    }
    neonTower.commitCells();

    // 1963.1.13 Opening Ceremony: sequential 3-arm clockwise ignition (10.6s -> 11.0s -> 11.4s) then full golden hold
    const arm0 = elapsed >= 10.6 ? Math.min(1, (elapsed - 10.6) / 0.35) : 0.0;
    const arm1 = elapsed >= 11.0 ? Math.min(1, (elapsed - 11.0) / 0.35) : 0.0;
    const arm2 = elapsed >= 11.4 ? Math.min(1, (elapsed - 11.4) / 0.35) : 0.0;
    neonTower.setDiamondState(0xffa418, 2.35, [arm0, arm1, arm2]);
    neonTower.setTowerSpill(0xff8844, 2.1 * towerProgress);
  }

  function renderMusicSync(t) {
    if (audioEnabled && audioCtx && audioCtx.state === 'running') {
      while (nextBeatTime < audioCtx.currentTime + 0.12) {
        triggerSynthBeat(audioCtx, nextBeatTime, beatIndex);
        beatIndex++;
        nextBeatTime += 0.25;
      }
    }

    const { rows, cols } = neonTower;
    const beatPhase = t * 2.0;
    for (let c = 0; c < cols; c++) {
      const band = Math.abs(((c % 12) - 5.5) / 5.5);
      const energy =
        0.35 +
        0.65 *
          Math.abs(
            Math.sin(beatPhase * Math.PI + band * 2.4) *
              Math.cos(beatPhase * Math.PI * 0.5 - c * 0.18)
          );
      const barHeight = Math.max(2, energy * rows);

      for (let r = 0; r < rows; r++) {
        if (r < barHeight) {
          const hFrac = r / rows;
          if (hFrac < 0.4) {
            neonTower.setCellColor(r, c, 0.15, 0.65, 1.65);
          } else if (hFrac < 0.72) {
            neonTower.setCellColor(r, c, 1.55, 0.95, 0.22);
          } else {
            neonTower.setCellColor(r, c, 1.7, 0.22, 0.12);
          }
        } else {
          neonTower.setCellColor(r, c, 0.14, 0.08, 0.16);
        }
      }
    }
    neonTower.commitCells();
    const beatPulse = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(beatPhase * Math.PI)), 2);
    // Music-Sync: 3-arm clockwise beat chase + 4th-beat all-3 golden flash
    const mStep = Math.floor(beatPhase) % 4;
    const mArms = mStep < 3
      ? [mStep === 0 ? 1.0 : 0.22, mStep === 1 ? 1.0 : 0.22, mStep === 2 ? 1.0 : 0.22]
      : [1.0, 1.0, 1.0];
    neonTower.setDiamondState(0xffa21a, 2.35 * beatPulse, mArms);
    neonTower.setTowerSpill(0xff6633, 2.0 * beatPulse);
  }

  function update(t) {
    if (!timePreset.neonOn) {
      fillDaytimeOff();
      return;
    }

    neonTower.setBeacon(Math.sin(t * 2.4) > -0.2);

    if (mode === 'opening1963') {
      renderOpeningCeremony(t);
      return;
    }

    neonTower.setGondolaHeight(29.8);
    building.setAllFloorsBrightness(timePreset.interiorBrightness);
    collar.setLighting(true, 1.0);
    banners.setBrightness(timePreset.interiorBrightness);

    const duskContrast = timePreset.id === 'dusk';

    if (mode === 'fullRed') {
      renderFullRed(t, duskContrast);
    } else if (mode === 'redBlue') {
      renderRedBlue(t);
    } else if (mode === 'multicolor') {
      renderMulticolor(t);
    } else if (mode === 'musicSync') {
      renderMusicSync(t);
    } else {
      const seg = Math.floor((t - modeStartTime) / 7.0) % 4;
      if (seg === 0) renderFullRed(t, duskContrast);
      else if (seg === 1) renderRedBlue(t);
      else if (seg === 2) renderMulticolor(t);
      else renderSpiralChase(t);
    }
  }

  return {
    setMode,
    setTimePreset,
    toggleAudio,
    update,
  };
}

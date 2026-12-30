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
    // Soft 1960s electric organ / vibraphone chime + subtle brushed drum pulse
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
        neonTower.setCellColor(r, c, 0.24, 0.25, 0.27);
      }
    }
    neonTower.commitCells();
    neonTower.setDiamondState(0x1a1a1c, 0.0);
    neonTower.setTowerSpill(0x000000, 0.0);
    neonTower.setBeacon(false);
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
      // Twilight photo 4 look: fiery orange-red drum with deep ruby/silhouette diamond
      neonTower.setDiamondState(0x881408, 0.55);
      neonTower.setTowerSpill(0xff4418, 1.3);
    } else {
      // Night photo 6 look: deep crimson drum with bright golden-orange Three-Diamond
      neonTower.setDiamondState(0xff7718, 2.5);
      neonTower.setTowerSpill(0xff3314, 2.1);
    }
  }

  function renderRedBlue(t) {
    // Photo 7 look: Top 6 rows vivid red, Bottom 6 rows deep neon blue, Diamond golden-orange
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
    neonTower.setDiamondState(0xff8c1a, 2.6);
    neonTower.setTowerSpill(0xcc44aa, 1.9);
  }

  function renderMulticolor(t) {
    // Photo 8 look: Pastel Neo-Color shimmer (coral red, warm white, mint green, sky blue, amber)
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
    neonTower.setDiamondState(0xff4e1c, 2.4);
    neonTower.setTowerSpill(0xff8866, 2.0);
  }

  function renderSpiralChase(t) {
    // Electronic brain rotating diagonal ribbon chase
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
    neonTower.setDiamondState(0xffaa22, 2.5);
    neonTower.setTowerSpill(0xff6644, 2.0);
  }

  function renderOpeningCeremony(t) {
    // 1963.1.13 00:00 Historical Opening Ceremony Sequence (16 sec loop):
    // 0.0 - 7.6s: Gondola rises 1F -> 9F lighting each luminous ceiling sequentially
    // 7.6 - 9.0s: San-ai collar & belt ignite
    // 9.0 - 11.4s: Roof neon tower cascades bottom-to-top in warm gold/coral
    // 11.4 - 16.0s: Full triumphant illumination (matching Photo 2!)
    const elapsed = (t - modeStartTime) % 17.5;
    const { rows, cols } = neonTower;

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

    const diamondLit = elapsed >= 10.6 ? Math.min(1, (elapsed - 10.6) / 0.4) : 0.0;
    neonTower.setDiamondState(0xff9a1e, 2.7 * diamondLit);
    neonTower.setTowerSpill(0xff8844, 2.1 * towerProgress);
  }

  function renderMusicSync(t) {
    // 120 BPM (2 beats/sec) electronic-brain music-synchronized equalizer & harmonic color bands
    if (audioEnabled && audioCtx && audioCtx.state === 'running') {
      while (nextBeatTime < audioCtx.currentTime + 0.12) {
        triggerSynthBeat(audioCtx, nextBeatTime, beatIndex);
        beatIndex++;
        nextBeatTime += 0.25; // 1/8th note at 120 BPM
      }
    }

    const { rows, cols } = neonTower;
    const beatPhase = t * 2.0; // 120 BPM
    for (let c = 0; c < cols; c++) {
      // Symmetrical 6-band harmonic spectrum wrapped around 36 columns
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
            neonTower.setCellColor(r, c, 0.15, 0.65, 1.65); // deep blue bass
          } else if (hFrac < 0.72) {
            neonTower.setCellColor(r, c, 1.55, 0.95, 0.22); // warm gold mid
          } else {
            neonTower.setCellColor(r, c, 1.7, 0.22, 0.12); // crimson peak
          }
        } else {
          neonTower.setCellColor(r, c, 0.14, 0.08, 0.16);
        }
      }
    }
    neonTower.commitCells();
    const beatPulse = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(beatPhase * Math.PI)), 2);
    neonTower.setDiamondState(0xff8418, 2.6 * beatPulse);
    neonTower.setTowerSpill(0xff6633, 2.0 * beatPulse);
  }

  function update(t) {
    if (!timePreset.neonOn) {
      fillDaytimeOff();
      return;
    }

    // Aviation beacon slow blink
    neonTower.setBeacon(Math.sin(t * 2.4) > -0.2);

    if (mode === 'opening1963') {
      renderOpeningCeremony(t);
      return;
    }

    // Standard full interior & collar lighting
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
      // Auto Electronic-Brain Program: cycles every 7 seconds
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

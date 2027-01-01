// 1963 Mitsubishi Electric "Electronic Brain" (電子頭脳) Neon Sequencer
// Default 'photo1963' is the steady look of the Jan 1963 night photo; only "lit in time with music" is documented,
// so the patterns, colours and timings of the other modes are [ASSUMED]. Electromechanical relay flasher snap +
// phosphor afterglow physics (F-15), and real Web Audio AnalyserNode FFT music sync (F-16).

export function createNeonSequencer({ neonTower, collar, building, banners }) {
  const { rows, cols } = neonTower;
  const totalCells = rows * cols;

  let mode = 'photo1963';
  let timePreset = { neonOn: true, interiorBrightness: 1.0, id: 'night' };
  let modeStartTime = 0;
  let lastT = null;

  // F-15: Per-cell & per-diamond-arm physical luminance buffers for relay snap + phosphor afterglow
  const cellState = new Float32Array(totalCells * 3);
  const targetCells = new Float32Array(totalCells * 3);
  const diamondArmState = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  // F-16: Web Audio API synth + real-time FFT AnalyserNode
  let audioEnabled = false;
  let audioCtx = null;
  let masterGain = null;
  let analyser = null;
  let fftBins = null;
  let noiseBuffer = null;
  let nextBeatTime = 0;
  let beatIndex = 0;

  // 1960s Ginza jazz-chime progression (melody + walking bass)
  const CHIME_NOTES = [523.25, 659.25, 783.99, 880.0, 1046.5, 783.99, 659.25, 587.33];
  const BASS_NOTES = [130.81, 146.83, 164.81, 174.61, 196.0, 174.61, 164.81, 146.83];

  function disableAudio() {
    if (!audioEnabled) return;
    audioEnabled = false;
    if (audioCtx && audioCtx.state === 'running') {
      if (masterGain) {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.015);
      }
      const ctxRef = audioCtx;
      setTimeout(() => {
        if (!audioEnabled && ctxRef.state === 'running') {
          ctxRef.suspend().catch(() => {});
        }
      }, 50);
    }
    if (onAudioStateChange) onAudioStateChange(false);
  }

  function setMode(newMode, nowSec) {
    mode = newMode;
    modeStartTime = nowSec;
    if (newMode !== 'musicSync' && audioEnabled) {
      disableAudio();
    }
  }

  function setTimePreset(presetObj) {
    timePreset = presetObj;
  }

  function ensureAudioGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.85;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.68;
      analyser.minDecibels = -85;
      analyser.maxDecibels = -18;
      fftBins = new Uint8Array(analyser.frequencyBinCount);

      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);

      // Short white-noise buffer for subtle 1960s brush hi-hat accents (high FFT bands)
      const bufLen = Math.floor(audioCtx.sampleRate * 0.08);
      noiseBuffer = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (audioCtx.state === 'suspended') {
      const p = audioCtx.resume();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          audioEnabled = false;
          if (onAudioStateChange) onAudioStateChange(false);
        });
      }
    }
    return true;
  }

  let onAudioStateChange = null;
  function setAudioStateListener(fn) {
    onAudioStateChange = typeof fn === 'function' ? fn : null;
  }

  function toggleAudio() {
    if (!audioEnabled) {
      if (ensureAudioGraph()) {
        audioEnabled = true;
        if (masterGain && audioCtx) {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(0.28, audioCtx.currentTime);
        }
        nextBeatTime = audioCtx.currentTime + 0.05;
      }
    } else {
      disableAudio();
    }
    return audioEnabled;
  }

  function triggerSynthBeat(ctx, t, idx) {
    // 1. Mid/High melodic jazz chime (triangle + soft 2nd harmonic)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = CHIME_NOTES[idx % CHIME_NOTES.length];
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.36);

    // 2. Low-end walking bass / soft kick on even beats (drives lower FFT bins)
    if (idx % 2 === 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      const bFreq = BASS_NOTES[(idx >> 1) % BASS_NOTES.length];
      bassOsc.frequency.setValueAtTime(bFreq * 1.15, t);
      bassOsc.frequency.exponentialRampToValueAtTime(bFreq, t + 0.06);
      bassGain.gain.setValueAtTime(0.0001, t);
      bassGain.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      bassOsc.connect(bassGain);
      bassGain.connect(masterGain);
      bassOsc.start(t);
      bassOsc.stop(t + 0.30);
    }

    // 3. Crisp brush hi-hat accent on off-beats (drives upper FFT bins)
    if (noiseBuffer && idx % 2 === 1) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5200, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.exponentialRampToValueAtTime(0.032, t + 0.005);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(masterGain);
      noise.start(t);
      noise.stop(t + 0.075);
    }
  }

  function setTargetCell(r, c, red, grn, blu) {
    const base = (r * cols + c) * 3;
    targetCells[base] = red;
    targetCells[base + 1] = grn;
    targetCells[base + 2] = blu;
  }

  // F-15: Apply electromechanical relay snap ignition + phosphor afterglow decay to every lattice cell
  function flushCellsWithRelayPhysics(dt, t) {
    // Fast relay contact snap (~22ms rise); phosphor-coated tubes (G/B) linger slightly longer than pure neon red
    const snapAlpha = 1.0 - Math.exp(-dt * 45.0);
    const decayRed = 1.0 - Math.exp(-dt * 16.5);
    const decayPhosphor = 1.0 - Math.exp(-dt * 10.5);
    // Subtle 10 Hz alias-free sub-harmonic shimmer representing 50 Hz East-Japan mains AC ripple on 60 Hz displays
    const acRipple = 0.985 + 0.015 * Math.sin(t * 62.83);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = (r * cols + c) * 3;
        for (let ch = 0; ch < 3; ch++) {
          const cur = cellState[idx + ch];
          const tgt = targetCells[idx + ch];
          const alpha = tgt >= cur ? snapAlpha : (ch === 0 ? decayRed : decayPhosphor);
          cellState[idx + ch] = cur + (tgt - cur) * alpha;
        }
        neonTower.setCellColor(
          r,
          c,
          cellState[idx] * acRipple,
          cellState[idx + 1] * acRipple,
          cellState[idx + 2] * acRipple
        );
      }
    }
    neonTower.commitCells();
  }

  // F-15: Apply relay snap + afterglow to the 3x3 independent Three-Diamond arm luminance states
  function applyDiamondWithRelayPhysics(hexColor, baseIntensity, targetArms, faceScales, dt) {
    const snapAlpha = 1.0 - Math.exp(-dt * 42.0);
    const decayAlpha = 1.0 - Math.exp(-dt * 11.5);
    const outArms = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

    for (let f = 0; f < 3; f++) {
      const fScale = faceScales ? (faceScales[f] ?? 1.0) : 1.0;
      const srcArms = Array.isArray(targetArms[0]) ? (targetArms[f] || [1, 1, 1]) : targetArms;
      for (let a = 0; a < 3; a++) {
        const tgt = (srcArms[a] ?? 1.0) * fScale;
        const cur = diamondArmState[f][a];
        const next = cur + (tgt - cur) * (tgt >= cur ? snapAlpha : decayAlpha);
        diamondArmState[f][a] = next;
        outArms[f][a] = next;
      }
    }
    neonTower.setDiamondState(hexColor, baseIntensity, outArms, [1, 1, 1]);
  }

  function fillDaytimeOff() {
    cellState.fill(0);
    targetCells.fill(0);
    for (let f = 0; f < 3; f++) diamondArmState[f].fill(0);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        neonTower.setCellColor(r, c, 0, 0, 0, true);
      }
    }
    neonTower.commitCells();
    neonTower.setDiamondState(0x1a1a1c, 0.0);
    neonTower.setTowerSpill(0x000000, 0.0);
    neonTower.setBeacon(false);
    neonTower.setGondolaVisible(false);
    collar.setLighting(false, 0.0);
    building.setAllFloorsBrightness(timePreset.interiorBrightness);
    banners.setBrightness(timePreset.interiorBrightness);
  }

  // Steady look of the Jan 1963 night photo: bright panels behind the lattice and lit Three-Diamonds.
  // The photo is black and white; white panels and red marks at night are [ASSUMED].
  const PANEL_WHITE = [2.70, 2.48, 2.08];
  const MARK_RED = 0xff3018;
  function renderPhoto1963(t, dt) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) setTargetCell(r, c, ...PANEL_WHITE);
    }
    flushCellsWithRelayPhysics(dt, t);
    applyDiamondWithRelayPhysics(MARK_RED, 2.2, [1, 1, 1], null, dt);
    neonTower.setTowerSpill(0xfff0d8, 1.6);
  }

  function renderFullRed(t, dt, duskContrast) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const flicker = 0.94 + 0.06 * Math.sin(t * 7.0 + r * 0.8 + c * 0.4);
        setTargetCell(r, c, 1.55 * flicker, 0.14 * flicker, 0.05 * flicker);
      }
    }
    flushCellsWithRelayPhysics(dt, t);
    if (duskContrast) {
      const cyc = (t * 0.22) % 3.0;
      if (cyc < 1.0) {
        applyDiamondWithRelayPhysics(0x1a1a1c, 0.0, [0, 0, 0], null, dt);
      } else if (cyc < 2.0) {
        applyDiamondWithRelayPhysics(0xe82012, 1.9, [1, 1, 1], null, dt);
      } else {
        applyDiamondWithRelayPhysics(0xff9818, 2.1, [1, 1, 1], null, dt);
      }
      neonTower.setTowerSpill(0xff4418, 1.2);
    } else {
      const glow = 0.94 + 0.06 * Math.sin(t * 3.2);
      applyDiamondWithRelayPhysics(0xff9e18, 2.2 * glow, [1, 1, 1], null, dt);
      neonTower.setTowerSpill(0xff3314, 1.8);
    }
  }

  function renderRedBlue(t, dt) {
    for (let r = 0; r < rows; r++) {
      const isTop = r >= rows / 2;
      for (let c = 0; c < cols; c++) {
        const pulse = 0.92 + 0.08 * Math.sin(t * 4.5 + c * 0.35);
        if (isTop) {
          setTargetCell(r, c, 1.6 * pulse, 0.12 * pulse, 0.06 * pulse);
        } else {
          setTargetCell(r, c, 0.08 * pulse, 0.48 * pulse, 1.65 * pulse);
        }
      }
    }
    flushCellsWithRelayPhysics(dt, t);
    const rbGlow = 0.93 + 0.07 * Math.sin(t * 4.0);
    applyDiamondWithRelayPhysics(0xffb420, 2.35 * rbGlow, [1, 1, 1], null, dt);
    neonTower.setTowerSpill(0xcc44aa, 1.9);
  }

  function renderMulticolor(t, dt) {
    const palette = [
      [1.55, 0.32, 0.24], // coral red
      [1.45, 1.38, 1.25], // warm white
      [0.35, 1.40, 0.68], // neon mint green
      [0.25, 0.72, 1.55], // neon cyan-blue
      [1.55, 0.95, 0.28], // warm amber
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Stepped relay-quantized wave for authentic 1963 electromechanical flasher feel
        const wave = (c * 0.28 + r * 0.45 - Math.floor(t * 6.0) * 0.27) % palette.length;
        const idxA = ((Math.floor(wave) % palette.length) + palette.length) % palette.length;
        const idxB = (idxA + 1) % palette.length;
        const frac = wave - Math.floor(wave);
        const f = frac < 0 ? frac + 1 : frac;
        const ca = palette[idxA];
        const cb = palette[idxB];
        setTargetCell(
          r,
          c,
          ca[0] + (cb[0] - ca[0]) * f,
          ca[1] + (cb[1] - ca[1]) * f,
          ca[2] + (cb[2] - ca[2]) * f
        );
      }
    }
    flushCellsWithRelayPhysics(dt, t);
    applyDiamondWithRelayPhysics(0xff2c12, 2.25, [1, 1, 1], null, dt);
    neonTower.setTowerSpill(0xff8866, 2.0);
  }

  function renderSpiralChase(t, dt) {
    // Quantize chase step at 12 Hz (relay drum clock) — afterglow smoothly bridges steps
    const qStep = Math.floor(t * 12.0) / 12.0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const phase = (c / cols) * Math.PI * 6 + r * 0.42 - qStep * 3.4;
        const on = Math.sin(phase) > -0.05 ? 1.0 : 0.0;
        const s2 = 0.5 + 0.5 * Math.cos(phase * 0.5 - qStep);
        setTargetCell(
          r,
          c,
          0.18 + 1.45 * on,
          0.10 + 0.85 * s2 * on,
          0.15 + 1.25 * (1.0 - on)
        );
      }
    }
    flushCellsWithRelayPhysics(dt, t);
    const spStep = Math.floor((t * 2.4) % 6);
    const spArms = spStep < 3
      ? [spStep === 0 ? 1.0 : 0.14, spStep === 1 ? 1.0 : 0.14, spStep === 2 ? 1.0 : 0.14]
      : [1.0, 1.0, 1.0];
    const faceWave = [0, 1, 2].map((f) => 0.72 + 0.28 * Math.sin(t * 2.8 - f * (2 * Math.PI / 3)));
    applyDiamondWithRelayPhysics(spStep < 3 ? 0xffa820 : 0xffe49c, 2.3, spArms, faceWave, dt);
    neonTower.setTowerSpill(0xff6644, 2.0);
  }

  function renderOpeningCeremony(t, dt) {
    const elapsed = (t - modeStartTime) % 17.5;

    // 1963.1.13 Opening Ceremony: Frankie Sakai's exterior gondola ascends 1F -> RF in sync with floor light-up (F-13)
    const gondolaFrac = Math.max(0, Math.min(1, (elapsed - 0.3) / 7.2));
    neonTower.setGondolaVisible(true);
    neonTower.setGondolaHeight(1.6 + gondolaFrac * 29.2);

    for (let f = 0; f < 9; f++) {
      const floorOnTime = 0.5 + f * 0.78;
      // Relay snap per floor
      const lit = elapsed >= floorOnTime ? 1.0 : 0.04;
      building.setFloorBrightness(f, lit * timePreset.interiorBrightness);
    }

    const collarLit = elapsed >= 7.6 ? 1.0 : 0.0;
    collar.setLighting(collarLit > 0.05, collarLit);
    banners.setBrightness(collarLit * timePreset.interiorBrightness);

    const towerProgress = Math.max(0, Math.min(1, (elapsed - 8.6) / 2.2));
    const litRows = Math.floor(towerProgress * (rows + 0.99));
    for (let r = 0; r < rows; r++) {
      const rowOn = r < litRows ? 1.0 : 0.0;
      for (let c = 0; c < cols; c++) {
        const shimmer = 0.93 + 0.07 * Math.sin(t * 6 + c * 0.5 + r);
        setTargetCell(
          r,
          c,
          0.05 + PANEL_WHITE[0] * rowOn * shimmer,
          0.05 + PANEL_WHITE[1] * rowOn * shimmer,
          0.05 + PANEL_WHITE[2] * rowOn * shimmer
        );
      }
    }
    flushCellsWithRelayPhysics(dt, t);

    // Sequential 3-arm clockwise relay ignition after drum fill completes at 10.8s (10.8s -> 11.2s -> 11.6s)
    const arm0 = elapsed >= 10.8 ? 1.0 : 0.0;
    const arm1 = elapsed >= 11.2 ? 1.0 : 0.0;
    const arm2 = elapsed >= 11.6 ? 1.0 : 0.0;
    applyDiamondWithRelayPhysics(MARK_RED, 2.2, [arm0, arm1, arm2], null, dt);
    neonTower.setTowerSpill(0xfff0d8, 1.6 * towerProgress);
  }

  function renderMusicSync(t, dt) {
    const useLiveFFT = Boolean(audioEnabled && audioCtx && analyser && fftBins && audioCtx.state === 'running');
    if (useLiveFFT) {
      if (nextBeatTime < audioCtx.currentTime - 0.1) {
        nextBeatTime = audioCtx.currentTime + 0.05;
      }
      while (nextBeatTime < audioCtx.currentTime + 0.12) {
        triggerSynthBeat(audioCtx, nextBeatTime, beatIndex);
        beatIndex++;
        nextBeatTime += 0.25;
      }
      analyser.getByteFrequencyData(fftBins);
    }

    // Compute 12 logarithmic frequency band energies (repeated across the 48 columns = 4x 12 bands)
    const bandEnergy = new Float32Array(12);
    let lowBandSum = 0;
    if (useLiveFFT) {
      // Logarithmic bin ranges spanning bins 2..219 of 512 FFT bins (~94 Hz..10.3 kHz at 48 kHz)
      const binEdges = [2, 4, 6, 9, 13, 19, 27, 38, 54, 76, 108, 152, 220];
      for (let b = 0; b < 12; b++) {
        let sum = 0;
        const b0 = binEdges[b];
        const b1 = Math.min(fftBins.length, binEdges[b + 1]);
        for (let k = b0; k < b1; k++) sum += fftBins[k];
        const avg = sum / Math.max(1, b1 - b0) / 255.0;
        // Boost mid/upper sensitivity so chime & hi-hat sparkle visually
        const boost = 1.15 + b * 0.12;
        bandEnergy[b] = Math.min(1.0, Math.pow(avg * boost, 0.85));
        if (b < 3) lowBandSum += bandEnergy[b];
      }
      lowBandSum /= 3.0;
    } else {
      // Muted demo fallback (quantized rhythmic bars until user enables Web Audio)
      const qBeat = Math.floor(t * 8.0) * 0.25;
      for (let b = 0; b < 12; b++) {
        const norm = Math.abs((b - 5.5) / 5.5);
        bandEnergy[b] = 0.28 + 0.68 * Math.abs(Math.sin(qBeat * Math.PI + norm * 2.4) * Math.cos(qBeat * Math.PI * 0.5 - b * 0.28));
      }
      lowBandSum = (bandEnergy[0] + bandEnergy[1] + bandEnergy[2]) / 3.0;
    }

    for (let c = 0; c < cols; c++) {
      const bIdx = c % 12;
      const energy = bandEnergy[bIdx];
      const barHeight = Math.max(1, Math.round(energy * rows));

      for (let r = 0; r < rows; r++) {
        if (r < barHeight) {
          const hFrac = r / rows;
          if (hFrac < 0.4) {
            setTargetCell(r, c, 0.15, 0.65, 1.65);
          } else if (hFrac < 0.72) {
            setTargetCell(r, c, 1.55, 0.95, 0.22);
          } else {
            setTargetCell(r, c, 1.70, 0.22, 0.12);
          }
        } else {
          setTargetCell(r, c, 0.08, 0.05, 0.10);
        }
      }
    }
    flushCellsWithRelayPhysics(dt, t);

    const beatPulse = 0.72 + 0.35 * Math.min(1.0, lowBandSum * 1.25);
    const stepClock = useLiveFFT ? beatIndex : Math.floor(t * 4.0);
    const mStep = stepClock % 4;
    const mArms = mStep < 3
      ? [mStep === 0 ? 1.0 : 0.18, mStep === 1 ? 1.0 : 0.18, mStep === 2 ? 1.0 : 0.18]
      : [1.0, 1.0, 1.0];
    const facePulse = [
      0.85 + 0.15 * bandEnergy[1],
      0.85 + 0.15 * bandEnergy[5],
      0.85 + 0.15 * bandEnergy[9],
    ];
    applyDiamondWithRelayPhysics(0xffa21a, 2.35 * beatPulse, mArms, facePulse, dt);
    neonTower.setTowerSpill(0xff6633, 2.0 * beatPulse);
  }

  function update(t) {
    const dt = lastT === null ? 0.016 : Math.max(0.001, Math.min(0.05, t - lastT));
    lastT = t;

    if (!timePreset.neonOn) {
      fillDaytimeOff();
      return;
    }

    neonTower.setBeacon(Math.sin(t * 2.4) > -0.2);

    if (mode === 'opening1963') {
      renderOpeningCeremony(t, dt);
      return;
    }

    neonTower.setGondolaVisible(false);
    building.setAllFloorsBrightness(timePreset.interiorBrightness);
    collar.setLighting(true, 1.0);
    banners.setBrightness(timePreset.interiorBrightness);

    const duskContrast = timePreset.id === 'dusk';

    if (mode === 'photo1963') {
      renderPhoto1963(t, dt);
    } else if (mode === 'fullRed') {
      renderFullRed(t, dt, duskContrast);
    } else if (mode === 'redBlue') {
      renderRedBlue(t, dt);
    } else if (mode === 'multicolor') {
      renderMulticolor(t, dt);
    } else if (mode === 'musicSync') {
      renderMusicSync(t, dt);
    } else {
      const seg = Math.floor((t - modeStartTime) / 7.0) % 4;
      if (seg === 0) renderFullRed(t, dt, duskContrast);
      else if (seg === 1) renderRedBlue(t, dt);
      else if (seg === 2) renderMulticolor(t, dt);
      else renderSpiralChase(t, dt);
    }
  }

  return {
    setMode,
    setTimePreset,
    toggleAudio,
    setAudioStateListener,
    update,
  };
}

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TIME_PRESETS } from '../constants.js';
import { createAsphaltTextures } from './materials.js';

// High-resolution 1024x512 Ginza 4-chome procedural IBL pre-filtered via PMREMGenerator (F-06)
function createGinzaPMREMEnvMap(renderer, presetId) {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // 1. Sky & urban ground bounce gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (presetId === 'day') {
    grad.addColorStop(0.0, '#3e78c2');
    grad.addColorStop(0.36, '#9ec4e8');
    grad.addColorStop(0.49, '#dce8f4');
    grad.addColorStop(0.51, '#9ca4ae');
    grad.addColorStop(1.0, '#4f555e');
  } else if (presetId === 'dusk') {
    grad.addColorStop(0.0, '#191430');
    grad.addColorStop(0.32, '#5a3656');
    grad.addColorStop(0.47, '#e2815d');
    grad.addColorStop(0.52, '#4a313c');
    grad.addColorStop(1.0, '#17141d');
  } else {
    grad.addColorStop(0.0, '#03050c');
    grad.addColorStop(0.36, '#0d152a');
    grad.addColorStop(0.49, '#231c24');
    grad.addColorStop(0.53, '#1a151c');
    grad.addColorStop(1.0, '#080a10');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (presetId === 'day') {
    // Soft sun disk & atmospheric cloud streaks for crisp stainless/glass highlights
    const sunG = ctx.createRadialGradient(220, 128, 6, 220, 128, 96);
    sunG.addColorStop(0, 'rgba(255, 252, 240, 0.95)');
    sunG.addColorStop(0.35, 'rgba(255, 246, 224, 0.35)');
    sunG.addColorStop(1, 'rgba(255, 246, 224, 0.0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(110, 20, 220, 220);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = 0; i < 18; i++) {
      const cx = (i * 113) % W;
      const cy = 95 + (i % 5) * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 65 + (i % 4) * 25, 8 + (i % 3) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 2. 1963 Ginza 4-chome building silhouettes (Wako stone facade, Mitsukoshi, low-rise shops)
    ctx.fillStyle = presetId === 'night' ? '#0b0e17' : '#261e2b';
    const blocks = [
      [40, 205, 110, 56],   // Wako clock tower block across intersection
      [185, 215, 130, 46],  // Mitsukoshi block
      [350, 232, 160, 29],  // 2-story Chuo-dori shops
      [560, 226, 120, 35],  // Harumi-dori shops
      [740, 212, 145, 49],  // Sukiyabashi direction block
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx, by, bw, bh);
    }

    // Warm shop-window & office grid strips reflected in curved glass & Nagare black mirrors
    const alphaScale = presetId === 'night' ? 1.0 : 0.65;
    for (let i = 0; i < 64; i++) {
      const wx = (i * 16 + 8) % W;
      const wy = 242 + (i % 3) * 5;
      ctx.fillStyle = i % 5 === 0 ? `rgba(180, 220, 255, ${0.42 * alphaScale})` : `rgba(255, 214, 148, ${0.55 * alphaScale})`;
      ctx.fillRect(wx, wy, 9, 4);
    }

    // 3. Neighboring 1963 Ginza neon landmarks (Morinaga Globe Neon along Harumi-dori + street signs)
    const morinagaG = ctx.createRadialGradient(785, 198, 4, 785, 198, 42);
    morinagaG.addColorStop(0, `rgba(255, 115, 70, ${0.85 * alphaScale})`);
    morinagaG.addColorStop(0.45, `rgba(72, 168, 255, ${0.48 * alphaScale})`);
    morinagaG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = morinagaG;
    ctx.beginPath();
    ctx.arc(785, 198, 42, 0, Math.PI * 2);
    ctx.fill();

    // Vertical & clustered Ginza neon streaks + mercury streetlamps + Toden/car light streaks
    const neonPalette = ['#ff4224', '#ffd068', '#48a8ff', '#ff6488', '#78f0b8', '#fff4dc'];
    for (let i = 0; i < 72; i++) {
      const nx = (i * 97 + 19) % W;
      const ny = 186 + (i * 37) % 66;
      const nr = 5 + (i % 6) * 3.2;
      const col = neonPalette[i % neonPalette.length];
      const ng = ctx.createRadialGradient(nx, ny, 0.5, nx, ny, nr);
      ng.addColorStop(0, col);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = (presetId === 'night' ? 0.58 : 0.34);
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Street-level reflection band (headlights, taillights & wet street glow below horizon)
    for (let i = 0; i < 40; i++) {
      const sx = (i * 59 + 11) % W;
      const sy = 266 + (i % 5) * 10;
      ctx.globalAlpha = presetId === 'night' ? 0.32 : 0.18;
      ctx.fillStyle = i % 3 === 0 ? '#ff3c28' : '#ffe4a8';
      ctx.fillRect(sx, sy, 18 + (i % 4) * 8, 3);
    }
    ctx.globalAlpha = 1.0;
  }

  const rawTex = new THREE.CanvasTexture(c);
  rawTex.mapping = THREE.EquirectangularReflectionMapping;
  rawTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(rawTex);
  rawTex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

export function createRendererBundle(canvas) {

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(TIME_PRESETS.night.fogColor, TIME_PRESETS.night.fogDensity);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.2,
    600
  );

  // Prebuild PMREM-filtered Ginza 4-chome environment maps for glass/stainless/mirror IBL (F-06)
  const envMaps = {
    night: createGinzaPMREMEnvMap(renderer, 'night'),
    dusk: createGinzaPMREMEnvMap(renderer, 'dusk'),
    day: createGinzaPMREMEnvMap(renderer, 'day'),
  };
  scene.environment = envMaps.night;

  // Sky gradient dome
  const skyUniforms = {
    topColor: { value: new THREE.Color(TIME_PRESETS.night.skyTop) },
    bottomColor: { value: new THREE.Color(TIME_PRESETS.night.skyBottom) },
    offset: { value: 12.0 },
    exponent: { value: 0.65 },
  };
  const skyGeo = new THREE.SphereGeometry(260, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos + vec3(0.0, offset, 0.0)).y;
        float t = pow(max(h, 0.0), exponent);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Ginza 4-chome asphalt base plane with micro-roughness & damp night reflections (F-08)
  const asphaltTex = createAsphaltTextures();
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x3a404c,
    map: asphaltTex.map,
    roughnessMap: asphaltTex.roughnessMap,
    bumpMap: asphaltTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.72,
    metalness: 0.12,
    envMapIntensity: 1.35,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  // Stepped architectural sidewalk plinth around the building footprint
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.78,
    metalness: 0.06,
  });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 17.1, 0.16, 64), plazaMat);
  plaza.position.set(-1.5, -0.08, -2.0);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Subtle concentric granite curb ring directly around the cylinder base
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f48,
    roughness: 0.62,
    metalness: 0.10,
  });
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(8.15, 8.28, 0.08, 48), curbMat);
  curb.position.y = 0.04;
  curb.receiveShadow = true;
  scene.add(curb);

  // Lights
  const ambientLight = new THREE.HemisphereLight(0x26324d, 0x10131a, 0.6);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0x6688cc, 0.3);
  sunLight.position.set(25, 45, 35);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 140;
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 56;
  sunLight.shadow.camera.bottom = -10;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xff9966, 0.2);
  fillLight.position.set(-28, 22, -24);
  scene.add(fillLight);

  // HalfFloat HDR EffectComposer + MSAA + Selective UnrealBloomPass + OutputPass:
  // Preserves linear HDR values (>1.0) for true selective neon bloom without 8-bit blowout,
  // and applies ACESFilmicToneMapping + sRGB output conversion in OutputPass.
  const initW = window.innerWidth;
  const initH = window.innerHeight;
  const hdrTarget = new THREE.WebGLRenderTarget(initW, initH, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, hdrTarget);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  composer.setSize(initW, initH);

  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(initW, initH),
    TIME_PRESETS.night.bloomStrength,
    TIME_PRESETS.night.bloomRadius,
    TIME_PRESETS.night.bloomThreshold
  );
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  function applyTimePreset(presetId) {
    const p = TIME_PRESETS[presetId] || TIME_PRESETS.night;
    skyUniforms.topColor.value.setHex(p.skyTop);
    skyUniforms.bottomColor.value.setHex(p.skyBottom);
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity;
    scene.environment = envMaps[presetId] || envMaps.night;

    ambientLight.color.setHex(p.ambientColor);
    ambientLight.intensity = p.ambientIntensity;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);
    fillLight.color.setHex(p.fillColor);
    fillLight.intensity = p.fillIntensity;

    renderer.toneMappingExposure = p.exposure;
    bloomPass.strength = p.bloomStrength;
    bloomPass.radius = p.bloomRadius;
    bloomPass.threshold = p.bloomThreshold;

    if (presetId === 'day') {
      groundMat.color.setHex(0xb4bac4);
      groundMat.roughness = 0.88;
      groundMat.envMapIntensity = 0.55;
      plazaMat.color.setHex(0x9a9da3);
      curbMat.color.setHex(0xb4b7bd);
    } else if (presetId === 'dusk') {
      groundMat.color.setHex(0x564c5e);
      groundMat.roughness = 0.68;
      groundMat.envMapIntensity = 1.15;
      plazaMat.color.setHex(0x413a46);
      curbMat.color.setHex(0x574f5e);
    } else {
      groundMat.color.setHex(0x3a404c);
      groundMat.roughness = 0.62;
      groundMat.envMapIntensity = 1.40;
      plazaMat.color.setHex(0x232732);
      curbMat.color.setHex(0x323744);
    }
    return p;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
  }

  function render() {
    composer.render();
  }

  return {
    renderer,
    scene,
    camera,
    applyTimePreset,
    resize,
    render,
  };
}

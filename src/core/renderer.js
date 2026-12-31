import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TIME_PRESETS } from '../constants.js';

function createEnvTexture(presetId) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (presetId === 'day') {
    grad.addColorStop(0.0, '#4f83c4');
    grad.addColorStop(0.45, '#c8dcef');
    grad.addColorStop(0.55, '#a8afb8');
    grad.addColorStop(1.0, '#5a5f66');
  } else if (presetId === 'dusk') {
    grad.addColorStop(0.0, '#1f1833');
    grad.addColorStop(0.42, '#d4745c');
    grad.addColorStop(0.55, '#593b47');
    grad.addColorStop(1.0, '#1e1922');
  } else {
    grad.addColorStop(0.0, '#04060d');
    grad.addColorStop(0.45, '#121a30');
    grad.addColorStop(0.55, '#251a1d');
    grad.addColorStop(1.0, '#090b10');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle Ginza city neon reflection bokeh band near horizon for curved glass realism
  if (presetId !== 'day') {
    const colors = ['#ff4b2b', '#ffd27d', '#54a8ff', '#ff7b9c', '#ffffff'];
    for (let i = 0; i < 42; i++) {
      const x = ((i * 73) % 512);
      const y = 112 + ((i * 29) % 44);
      const r = 3 + (i % 5) * 2.2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = presetId === 'night' ? 0.35 : 0.22;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  // Prebuild environment maps for glass/stainless reflections
  const envMaps = {
    night: createEnvTexture('night'),
    dusk: createEnvTexture('dusk'),
    day: createEnvTexture('day'),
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

  // Architectural ground base plane
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.68,
    metalness: 0.14,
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
      groundMat.color.setHex(0x6e737b);
      plazaMat.color.setHex(0x9a9da3);
      curbMat.color.setHex(0xb4b7bd);
    } else if (presetId === 'dusk') {
      groundMat.color.setHex(0x28242e);
      plazaMat.color.setHex(0x413a46);
      curbMat.color.setHex(0x574f5e);
    } else {
      groundMat.color.setHex(0x13161e);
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

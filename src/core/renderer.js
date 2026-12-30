import { TIME_PRESETS } from '../constants.js';

export function createRendererBundle(canvas) {
  const THREE = window.THREE;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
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

  // Architectural ground base plane (minimal Ginza corner plinth, keeping focus on building)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.72,
    metalness: 0.12,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle architectural sidewalk ring around the building footprint
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.82,
    metalness: 0.05,
  });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 16.8, 0.16, 48), plazaMat);
  plaza.position.set(-1.5, -0.08, -2.0);
  plaza.receiveShadow = true;
  scene.add(plaza);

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

  // Optional Bloom composer (graceful fallback if postprocessing globals unavailable)
  let composer = null;
  let bloomPass = null;
  if (
    THREE.EffectComposer &&
    THREE.RenderPass &&
    THREE.UnrealBloomPass
  ) {
    composer = new THREE.EffectComposer(renderer);
    const renderPass = new THREE.RenderPass(scene, camera);
    composer.addPass(renderPass);

    bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      TIME_PRESETS.night.bloomStrength,
      TIME_PRESETS.night.bloomRadius,
      TIME_PRESETS.night.bloomThreshold
    );
    composer.addPass(bloomPass);
  }

  function applyTimePreset(presetId) {
    const p = TIME_PRESETS[presetId] || TIME_PRESETS.night;
    skyUniforms.topColor.value.setHex(p.skyTop);
    skyUniforms.bottomColor.value.setHex(p.skyBottom);
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity;

    ambientLight.color.setHex(p.ambientColor);
    ambientLight.intensity = p.ambientIntensity;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);
    fillLight.color.setHex(p.fillColor);
    fillLight.intensity = p.fillIntensity;

    renderer.toneMappingExposure = p.exposure;
    if (bloomPass) {
      bloomPass.strength = p.bloomStrength;
      bloomPass.radius = p.bloomRadius;
      bloomPass.threshold = p.bloomThreshold;
    }

    // Ground tone adaptation
    if (presetId === 'day') {
      groundMat.color.setHex(0x6e737b);
      plazaMat.color.setHex(0x9a9da3);
    } else if (presetId === 'dusk') {
      groundMat.color.setHex(0x28242e);
      plazaMat.color.setHex(0x413a46);
    } else {
      groundMat.color.setHex(0x13161e);
      plazaMat.color.setHex(0x232732);
    }
    return p;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) {
      composer.setSize(w, h);
    }
  }

  function render() {
    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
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

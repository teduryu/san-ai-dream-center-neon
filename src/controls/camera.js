import * as THREE from 'three';
import { CAMERA_PRESETS } from '../constants.js';

// Camera offset from the target. A preset with a `fit` box keeps its direction, but moves back
// until the whole box is inside the frame, so narrow phone screens also show the tower top.
function presetOffset(preset, camera) {
  const v = new THREE.Vector3(...preset.pos).sub(new THREE.Vector3(...preset.target));
  if (preset.fit) {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    // On phones the title card and the closed settings bar cover about a quarter of the height
    const clearHeight = window.innerWidth <= 640 ? 0.76 : 1.0;
    const dist = Math.max(
      preset.fit.height / 2 / (tanV * clearHeight),
      preset.fit.width / 2 / (tanV * Math.max(0.2, camera.aspect))
    );
    v.setLength(Math.min(128, dist));
  }
  return v;
}

export function createCameraController(camera, domElement, initialPresetId = 'whole') {
  const initial = CAMERA_PRESETS[initialPresetId];
  const target = new THREE.Vector3(...initial.target);
  const desiredTarget = target.clone();

  const offset = presetOffset(initial, camera);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  const desiredSpherical = spherical.clone();

  let isDragging = false;
  let dragMode = 'orbit'; // 'orbit' | 'pan'
  let prevX = 0;
  let prevY = 0;
  let autoRotate = false;

  // Touch state
  let prevPinchDist = 0;

  function setPreset(presetId) {
    const p = CAMERA_PRESETS[presetId];
    if (!p) return;
    desiredTarget.set(...p.target);
    const v = presetOffset(p, camera);
    desiredSpherical.setFromVector3(v);
    // Shortest-path theta wrap to avoid multi-turn unwinding after auto-rotate or orbit drags
    const twoPi = Math.PI * 2;
    const delta = (((desiredSpherical.theta - spherical.theta + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;
    desiredSpherical.theta = spherical.theta + delta;
  }

  function setAutoRotate(enabled) {
    autoRotate = enabled;
  }

  function clampSpherical() {
    desiredSpherical.radius = Math.max(10, Math.min(130, desiredSpherical.radius));
    // Match floor clamp (camera.y >= 1.5 m) so dragging downward never builds dead-zone lag
    const cosMaxPhi = Math.max(-1, Math.min(1, (1.5 - desiredTarget.y) / desiredSpherical.radius));
    const maxPhi = Math.min(Math.PI * 0.65, Math.acos(cosMaxPhi));
    // Allow authentic street-level upward views (e.g. ginza4 at phi ~109.6 deg)
    desiredSpherical.phi = Math.max(0.12, Math.min(maxPhi, desiredSpherical.phi));
  }

  domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    isDragging = true;
    dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
    prevX = e.clientX;
    prevY = e.clientY;
    domElement.setPointerCapture(e.pointerId);
  });

  domElement.addEventListener('pointermove', (e) => {
    if (!isDragging || e.pointerType === 'touch') return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    if (dragMode === 'orbit') {
      desiredSpherical.theta -= dx * 0.0065;
      desiredSpherical.phi -= dy * 0.0065;
      clampSpherical();
    } else {
      const panScale = desiredSpherical.radius * 0.0014;
      const right = new THREE.Vector3();
      const up = new THREE.Vector3();
      camera.matrix.extractBasis(right, up, new THREE.Vector3());
      desiredTarget.addScaledVector(right, -dx * panScale);
      desiredTarget.addScaledVector(up, dy * panScale);
      desiredTarget.x = Math.max(-45, Math.min(45, desiredTarget.x));
      desiredTarget.y = Math.max(2, Math.min(50, desiredTarget.y));
      desiredTarget.z = Math.max(-45, Math.min(45, desiredTarget.z));
      clampSpherical();
    }
  });

  const endPointerDrag = (e) => {
    if (e.pointerType === 'touch') return;
    isDragging = false;
  };
  domElement.addEventListener('pointerup', endPointerDrag);
  domElement.addEventListener('pointercancel', endPointerDrag);

  domElement.addEventListener('contextmenu', (e) => e.preventDefault());

  domElement.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const clampedStep = Math.max(-1.2, Math.min(1.2, e.deltaY * 0.0011));
      desiredSpherical.radius *= Math.exp(clampedStep);
      clampSpherical();
    },
    { passive: false }
  );

  // Touch orbit & pinch zoom
  domElement.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        isDragging = true;
        prevX = e.touches[0].clientX;
        prevY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        isDragging = false;
        prevPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    },
    { passive: true }
  );

  domElement.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 1 && isDragging) {
        const dx = e.touches[0].clientX - prevX;
        const dy = e.touches[0].clientY - prevY;
        prevX = e.touches[0].clientX;
        prevY = e.touches[0].clientY;
        desiredSpherical.theta -= dx * 0.007;
        desiredSpherical.phi -= dy * 0.007;
        clampSpherical();
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (prevPinchDist > 0) {
          desiredSpherical.radius *= prevPinchDist / Math.max(dist, 1);
          clampSpherical();
        }
        prevPinchDist = dist;
      }
    },
    { passive: true }
  );

  const endTouch = () => {
    isDragging = false;
    prevPinchDist = 0;
  };
  domElement.addEventListener('touchend', endTouch);
  domElement.addEventListener('touchcancel', endTouch);

  function update(dt) {
    if (autoRotate && !isDragging) {
      desiredSpherical.theta += dt * 0.14;
    }
    const alpha = dt >= 1 ? 1 : 1 - Math.exp(-7.5 * Math.max(0, dt));
    target.lerp(desiredTarget, alpha);
    spherical.radius += (desiredSpherical.radius - spherical.radius) * alpha;
    spherical.phi += (desiredSpherical.phi - spherical.phi) * alpha;
    spherical.theta += (desiredSpherical.theta - spherical.theta) * alpha;

    offset.setFromSpherical(spherical);
    camera.position.copy(target).add(offset);
    if (camera.position.y < 1.5) {
      camera.position.y = 1.5;
    }
    camera.lookAt(target);
  }

  // Snap immediately on init
  update(1.0);

  return {
    setPreset,
    setAutoRotate,
    update,
  };
}

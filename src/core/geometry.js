// Reusable procedural geometry helpers for San-ai Dream Center

/**
 * Create a Mitsubishi Three-Diamond (スリーダイヤ) extruded mesh group
 * centered at local origin (0, 0, 0), facing +Z.
 * Each rhombus has 60/120 deg interior angles meeting cleanly at the hub.
 */
export function createThreeDiamondGroup(length, halfW, depth, shellMat, faceMat) {
  const THREE = window.THREE;
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-halfW, length * 0.5);
  shape.lineTo(0, length);
  shape.lineTo(halfW, length * 0.5);
  shape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });

  // Slightly inset glowing perforated front face
  const faceShape = new THREE.Shape();
  const inset = 0.08;
  faceShape.moveTo(0, inset * 1.4);
  faceShape.lineTo(-(halfW - inset), length * 0.5);
  faceShape.lineTo(0, length - inset * 1.4);
  faceShape.lineTo(halfW - inset, length * 0.5);
  faceShape.closePath();
  const faceGeo = new THREE.ShapeGeometry(faceShape);

  // Normalize UVs on faceGeo for crisp perforated tiling
  const uv = faceGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const x = faceGeo.attributes.position.getX(i);
    const y = faceGeo.attributes.position.getY(i);
    uv.setXY(i, (x + halfW) / (halfW * 2), y / length);
  }

  // 3 diamonds at 0 deg (up), +120 deg (bottom-right), +240 deg (bottom-left)
  const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  for (const a of angles) {
    const arm = new THREE.Group();
    arm.rotation.z = -a;

    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.castShadow = true;
    arm.add(shellMesh);

    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = depth + 0.035;
    arm.add(faceMesh);

    group.add(arm);
  }

  return group;
}

/**
 * Create a curved cylindrical arc strip for glass curtain wall banners or curved signs.
 */
export function createCurvedStripGeometry(radius, height, thetaStart, thetaLength, radialSegs = 8) {
  const THREE = window.THREE;
  return new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    radialSegs,
    1,
    true,
    thetaStart,
    thetaLength
  );
}

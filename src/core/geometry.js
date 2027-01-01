import * as THREE from 'three';
// High-precision procedural geometry builders for San-ai Dream Center:
// 1. Cylindrically conformed Mitsubishi Three-Diamond (スリーダイヤ) with perforated mesh & bezel
// 2. True 3D hand-crafted 1963 cursive "San-ai" neon glass tubes wrapped on the dark collar
// 3. Curved cylindrical arc strips

/**
 * Project a local planar point (lx, ly, lz) onto a vertical cylinder centered at origin.
 * baseAngle is the azimuth (0 = +Z), baseRadius is the cylinder surface radius, centerY is hub Y.
 */
function projectToCylinder(lx, ly, lz, baseAngle, baseRadius, centerY) {
  const theta = baseAngle + lx / baseRadius;
  const r = baseRadius + lz;
  return [Math.sin(theta) * r, centerY + ly, Math.cos(theta) * r];
}

/**
 * Build a cylindrically-wrapped Mitsubishi Three-Diamond (スリーダイヤ) housing
 * directly in world-aligned cylindrical coordinates around (0, centerY, 0).
 * Includes:
 *   - Curved dark metallic side-walled housing (shellMat)
 *   - Crisp metallic perimeter bezel trim (bezelMat)
 *   - Curved perforated front mesh face with normalized UVs (faceMat)
 */
export function createCurvedThreeDiamondGroup({
  baseAngle,
  baseRadius,
  centerY,
  length,
  halfW,
  depth,
  shellMat,
  bezelMat,
  faceMat,
  armFaceMats = null,
  armTubeMats = null,
}) {
  const group = new THREE.Group();

  // Parametric rhombus grid: u in [0, 1], v in [0, 1]
  // Maps (u, v) to a true 60/120 deg rhombus starting at hub (0, 0) and extending to (0, length)
  const N = 10; // Subdivision for smooth cylindrical wrapping
  const armAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  for (let armIdx = 0; armIdx < armAngles.length; armIdx++) {
    const armRot = armAngles[armIdx];
    const thisFaceMat = (armFaceMats && armFaceMats[armIdx]) ? armFaceMats[armIdx] : faceMat;
    const thisTubeMat = (armTubeMats && armTubeMats[armIdx]) ? armTubeMats[armIdx] : null;
    const ca = Math.cos(-armRot);
    const sa = Math.sin(-armRot);

    function rhombusXY(u, v, shrink = 0.0) {
      const uu = shrink + u * (1 - 2 * shrink);
      const vv = shrink + v * (1 - 2 * shrink);
      // Rhombus basis vectors: e1 = (-halfW, length/2), e2 = (halfW, length/2)
      const x0 = (vv - uu) * halfW;
      const y0 = (uu + vv) * (length * 0.5);
      // Rotate in local plane by -armRot
      return [x0 * ca - y0 * sa, x0 * sa + y0 * ca];
    }

    // 1. Curved Front Perforated Face
    const facePos = [];
    const faceUv = [];
    const faceIdx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      for (let j = 0; j <= N; j++) {
        const v = j / N;
        const [lx, ly] = rhombusXY(u, v, 0.035);
        const [wx, wy, wz] = projectToCylinder(lx, ly, depth + 0.015, baseAngle, baseRadius, centerY);
        facePos.push(wx, wy, wz);
        faceUv.push(u, v);
      }
    }
    const stride = N + 1;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        faceIdx.push(a, d, c, a, c, b);
      }
    }
    const faceGeo = new THREE.BufferGeometry();
    faceGeo.setAttribute('position', new THREE.Float32BufferAttribute(facePos, 3));
    faceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(faceUv, 2));
    faceGeo.setIndex(faceIdx);
    faceGeo.computeVertexNormals();
    group.add(new THREE.Mesh(faceGeo, thisFaceMat));

    // 2. Curved Shell (Back face + 4 curved perimeter side walls)
    const shellPos = [];
    const shellIdx = [];
    // Back face
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      for (let j = 0; j <= N; j++) {
        const v = j / N;
        const [lx, ly] = rhombusXY(u, v, 0.0);
        const [wx, wy, wz] = projectToCylinder(lx, ly, 0.0, baseAngle, baseRadius, centerY);
        shellPos.push(wx, wy, wz);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        shellIdx.push(a, b, c, a, c, d);
      }
    }

    // Perimeter edges (4 sides of rhombus)
    const perimeterUV = [];
    for (let i = 0; i < N; i++) perimeterUV.push([i / N, 0]);
    for (let j = 0; j < N; j++) perimeterUV.push([1, j / N]);
    for (let i = N; i > 0; i--) perimeterUV.push([i / N, 1]);
    for (let j = N; j > 0; j--) perimeterUV.push([0, j / N]);
    perimeterUV.push([0, 0]);

    const wallBase = shellPos.length / 3;
    for (const [u, v] of perimeterUV) {
      const [lx, ly] = rhombusXY(u, v, 0.0);
      const pBack = projectToCylinder(lx, ly, 0.0, baseAngle, baseRadius, centerY);
      const pFront = projectToCylinder(lx, ly, depth, baseAngle, baseRadius, centerY);
      shellPos.push(...pBack, ...pFront);
    }
    for (let k = 0; k < perimeterUV.length - 1; k++) {
      const b0 = wallBase + k * 2;
      const b1 = wallBase + (k + 1) * 2;
      shellIdx.push(b0, b1, b1 + 1, b0, b1 + 1, b0 + 1);
    }

    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(shellPos, 3));
    shellGeo.setIndex(shellIdx);
    shellGeo.computeVertexNormals();
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.castShadow = true;
    group.add(shellMesh);

    // 3. Crisp Metallic Perimeter Bezel Tube around the front lip
    const bezelPts = perimeterUV.map(([u, v]) => {
      const [lx, ly] = rhombusXY(u, v, 0.012);
      const [wx, wy, wz] = projectToCylinder(lx, ly, depth + 0.025, baseAngle, baseRadius, centerY);
      return new THREE.Vector3(wx, wy, wz);
    });
    const bezelCurve = new THREE.CatmullRomCurve3(bezelPts, true, 'catmullrom', 0.08);
    const bezelGeo = new THREE.TubeGeometry(bezelCurve, 64, 0.048, 8, true);
    group.add(new THREE.Mesh(bezelGeo, bezelMat));

    // 4. Dense, Uniform Parallel 3D Curved Neon Glass Tubes filling the entire rhombus evenly edge-to-edge
    //    (11 closely spaced parallel tubes per arm at identical luminance — true real-world neon tube density!)
    if (thisTubeMat) {
      const tubeCount = 11;
      const endBootGeo = new THREE.SphereGeometry(0.044, 6, 5);
      const endBootInst = new THREE.InstancedMesh(endBootGeo, shellMat, tubeCount * 2);
      const tmpObj = new THREE.Object3D();
      let bIdx = 0;
      for (let k = 0; k < tubeCount; k++) {
        const u = 0.06 + (k / (tubeCount - 1)) * 0.88;
        const pts = [];
        for (let s = 0; s <= 6; s++) {
          const v = 0.05 + (s / 6) * 0.90;
          const [lx, ly] = rhombusXY(u, v, 0.0);
          const [wx, wy, wz] = projectToCylinder(lx, ly, depth + 0.026, baseAngle, baseRadius, centerY);
          pts.push(new THREE.Vector3(wx, wy, wz));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.036, 6, false), thisTubeMat));

        // Tube-end electrode boots & clips at both ends (F-14)
        for (const endPt of [pts[0], pts[pts.length - 1]]) {
          tmpObj.position.copy(endPt);
          tmpObj.rotation.set(0, 0, 0);
          tmpObj.updateMatrix();
          endBootInst.setMatrixAt(bIdx++, tmpObj.matrix);
        }
      }
      endBootInst.instanceMatrix.needsUpdate = true;
      group.add(endBootInst);
    }

    // 5. Rear structural steel mounting brackets tying Three-Diamond shell to neon tower lattice (F-14)
    const bracketGeo = new THREE.BoxGeometry(0.11, 0.11, 0.24);
    for (const [bu, bv] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const [lx, ly] = rhombusXY(bu, bv, 0.0);
      const [wx, wy, wz] = projectToCylinder(lx, ly, -0.09, baseAngle, baseRadius, centerY);
      const brk = new THREE.Mesh(bracketGeo, bezelMat);
      brk.position.set(wx, wy, wz);
      brk.rotation.y = baseAngle + lx / baseRadius;
      group.add(brk);
    }
  }

  return group;
}

/**
 * Hand-crafted 1963 "San-ai" cursive neon tube logo wrapped onto the recessed dark collar.
 * Coordinates are in normalized local meters (x: -1.75..+1.75, y: -0.62..+0.68) matching Photo 1 & Photo 8:
 *   - Iconic tall sweeping italic 'S' with dramatic horizontal lower serif curl
 *   - Connected rounded cursive 'a', 'n', short slanted '-', 'a', 'i' + dot
 */
export function createSanAiNeonLogo3D({
  baseAngle,
  collarRadius,
  centerY,
  neonMat,
  backingMat,
  standoffMat,
}) {
  const group = new THREE.Group();

  // Stroke paths in local meters (x, y) — carefully proportioned to 1963 San-ai script
  const strokes = [
    // Capital cursive 'S'
    [
      [-1.08, 0.56],
      [-1.22, 0.66],
      [-1.44, 0.62],
      [-1.54, 0.44],
      [-1.46, 0.22],
      [-1.22, 0.06],
      [-1.06, -0.14],
      [-1.12, -0.38],
      [-1.36, -0.50],
      [-1.66, -0.46],
      [-1.78, -0.30],
    ],
    // Lowercase 'a' (loop + stem)
    [
      [-0.58, 0.14],
      [-0.76, 0.18],
      [-0.92, 0.02],
      [-0.94, -0.22],
      [-0.80, -0.34],
      [-0.62, -0.20],
      [-0.52, 0.12],
      [-0.58, -0.28],
      [-0.44, -0.32],
    ],
    // Lowercase 'n' (two arches)
    [
      [-0.36, 0.14],
      [-0.42, -0.32],
      [-0.38, -0.02],
      [-0.20, 0.16],
      [-0.08, 0.06],
      [-0.14, -0.32],
      [0.02, -0.28],
    ],
    // Hyphen '-'
    [
      [0.14, -0.05],
      [0.36, -0.02],
    ],
    // Second lowercase 'a'
    [
      [0.86, 0.14],
      [0.68, 0.18],
      [0.52, 0.02],
      [0.50, -0.22],
      [0.64, -0.34],
      [0.82, -0.20],
      [0.92, 0.12],
      [0.86, -0.28],
      [1.02, -0.30],
    ],
    // Lowercase 'i' stem
    [
      [1.22, 0.16],
      [1.14, -0.26],
      [1.26, -0.32],
      [1.40, -0.22],
    ],
  ];

  const neonRadius = collarRadius + 0.16;
  const backRadius = collarRadius + 0.09;

  for (const pts of strokes) {
    const segs = Math.max(12, pts.length * 6);

    // Front glowing red glass neon tube
    const neonPts = pts.map(([lx, ly]) => {
      const [wx, wy, wz] = projectToCylinder(lx, ly, 0, baseAngle, neonRadius, centerY);
      return new THREE.Vector3(wx, wy, wz);
    });
    const neonCurve = new THREE.CatmullRomCurve3(neonPts, false, 'centripetal', 0.45);
    const neonGeo = new THREE.TubeGeometry(neonCurve, segs, 0.044, 8, false);
    group.add(new THREE.Mesh(neonGeo, neonMat));

    // Dark channel backing behind glass tube (authentic daytime silhouette!)
    const backPts = pts.map(([lx, ly]) => {
      const [wx, wy, wz] = projectToCylinder(lx, ly, 0, baseAngle, backRadius, centerY);
      return new THREE.Vector3(wx, wy, wz);
    });
    const backCurve = new THREE.CatmullRomCurve3(backPts, false, 'centripetal', 0.45);
    const backGeo = new THREE.TubeGeometry(backCurve, segs, 0.056, 6, false);
    group.add(new THREE.Mesh(backGeo, backingMat));

    // Slim standoff pins connecting backing to the dark collar
    const pinStep = Math.max(2, Math.floor(pts.length / 3));
    for (let i = 0; i < pts.length; i += pinStep) {
      const [lx, ly] = pts[i];
      const theta = baseAngle + lx / collarRadius;
      const pinGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6);
      pinGeo.rotateX(Math.PI / 2);
      const pin = new THREE.Mesh(pinGeo, standoffMat);
      pin.position.set(
        Math.sin(theta) * (collarRadius + 0.06),
        centerY + ly,
        Math.cos(theta) * (collarRadius + 0.06)
      );
      pin.rotation.y = theta;
      group.add(pin);
    }
  }

  // Glowing dot above 'i'
  const [dx, dy, dz] = projectToCylinder(1.26, 0.36, 0, baseAngle, neonRadius, centerY);
  const dotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), neonMat);
  dotMesh.position.set(dx, dy, dz);
  group.add(dotMesh);

  return group;
}

/**
 * Create a curved cylindrical arc strip for glass curtain wall banners or curved signs.
 */
export function createCurvedStripGeometry(radius, height, thetaStart, thetaLength, radialSegs = 8) {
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

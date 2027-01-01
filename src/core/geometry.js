import * as THREE from 'three';
// High-precision procedural geometry builders for San-ai Dream Center:
// 1. Cylindrically conformed Mitsubishi Three-Diamond (スリーダイヤ) with a honeycomb of light points
// 2. Bold "San-ai" script letters standing in front of the shadow gap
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
 * Honeycomb grid of [x, y] points inside an upright rhombus whose lower tip is the hub (0, 0).
 */
function honeycombRhombusPoints(length, halfW, pitch, margin = 0.11) {
  const points = [];
  const rowStep = pitch * Math.sqrt(3) / 2;
  const mid = length / 2;
  const edgeScale = Math.hypot(mid, halfW) / mid;
  const half = Math.floor(mid / rowStep);
  for (let r = -half; r <= half; r++) {
    const dy = r * rowStep;
    const reach = halfW * (1 - Math.abs(dy) / mid) - margin * edgeScale;
    if (reach < 0) continue;
    const shift = Math.abs(r) % 2 === 0 ? 0 : pitch / 2;
    const n = Math.ceil(reach / pitch) + 1;
    for (let k = -n; k <= n; k++) {
      const x = k * pitch + shift;
      if (Math.abs(x) <= reach) points.push([x, mid + dy]);
    }
  }
  return points;
}

/**
 * One lattice cell of the 1963 tower: eight fins rising from the cell's corners and edge midpoints
 * to a single tip, which gives the star relief and the scalloped silhouette seen in the photos.
 * Local frame: x = tangent, y = up, z = outward; the frame plane is z = 0.
 */
export function createStarCellGeometry({ width, height, tipDepth, finWidth = 0.05, finDepth = 0.09 }) {
  const tip = new THREE.Vector3(0, 0, tipDepth);
  const hx = width / 2;
  const hy = height / 2;
  const feet = [
    [-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy],
    [0, -hy], [0, hy], [-hx, 0], [hx, 0],
  ];
  const pos = [];
  const nrm = [];
  const basis = new THREE.Matrix4();
  for (const [fx, fy] of feet) {
    const foot = new THREE.Vector3(fx, fy, 0);
    const along = tip.clone().sub(foot);
    const len = along.length();
    along.normalize();
    const side = new THREE.Vector3(0, 0, 1).cross(along).normalize();
    const out = along.clone().cross(side).normalize();
    const fin = new THREE.BoxGeometry(len, finWidth, finDepth).toNonIndexed();
    basis.makeBasis(along, side, out);
    basis.setPosition(foot.add(tip).multiplyScalar(0.5));
    fin.applyMatrix4(basis);
    pos.push(...fin.attributes.position.array);
    nrm.push(...fin.attributes.normal.array);
    fin.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return geo;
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
  bulbPitch = 0.15,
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
      shellIdx.push(b0, b1 + 1, b1, b0, b0 + 1, b1 + 1);
    }

    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(shellPos, 3));
    shellGeo.setIndex(shellIdx);
    shellGeo.computeVertexNormals();
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.castShadow = true;
    group.add(shellMesh);

    // 3. Crisp Metallic Perimeter Bezel Tube around the front lip
    const bezelPts = perimeterUV.slice(0, -1).map(([u, v]) => {
      const [lx, ly] = rhombusXY(u, v, 0.012);
      const [wx, wy, wz] = projectToCylinder(lx, ly, depth + 0.025, baseAngle, baseRadius, centerY);
      return new THREE.Vector3(wx, wy, wz);
    });
    const bezelCurve = new THREE.CatmullRomCurve3(bezelPts, true, 'catmullrom', 0.08);
    const bezelGeo = new THREE.TubeGeometry(bezelCurve, 64, 0.048, 8, true);
    group.add(new THREE.Mesh(bezelGeo, bezelMat));

    // 4. Honeycomb of small round light points covering the whole face (Jan 1963 night photo)
    if (thisTubeMat) {
      const points = honeycombRhombusPoints(length, halfW, bulbPitch);
      const bulbGeo = new THREE.SphereGeometry(0.046, 8, 4);
      const bulbInst = new THREE.InstancedMesh(bulbGeo, thisTubeMat, points.length);
      const tmpObj = new THREE.Object3D();
      points.forEach(([x0, y0], i) => {
        const lx = x0 * ca - y0 * sa;
        const ly = x0 * sa + y0 * ca;
        tmpObj.position.set(...projectToCylinder(lx, ly, depth + 0.03, baseAngle, baseRadius, centerY));
        tmpObj.updateMatrix();
        bulbInst.setMatrixAt(i, tmpObj.matrix);
      });
      bulbInst.instanceMatrix.needsUpdate = true;
      group.add(bulbInst);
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
 * Bold 1963 "San-ai" script standing free in front of the shadow gap under the belt.
 * Local meters: x -2.45..+1.55, y -0.75..+0.85. The capital S ends in a long swash to the left.
 */
export function createSanAiScriptLogo({
  baseAngle,
  logoRadius,
  centerY,
  faceMat,
  backingMat,
  railMat,
}) {
  const group = new THREE.Group();

  // Stroke paths in local meters (x, y) — carefully proportioned to 1963 San-ai script
  const strokes = [
    // Capital cursive 'S' with its long lower swash
    [
      [-0.98, 0.56],
      [-1.10, 0.76],
      [-1.38, 0.80],
      [-1.58, 0.62],
      [-1.54, 0.36],
      [-1.26, 0.10],
      [-1.08, -0.18],
      [-1.14, -0.48],
      [-1.44, -0.66],
      [-1.88, -0.64],
      [-2.38, -0.46],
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

  const backRadius = logoRadius - 0.07;
  const strokeTube = (pts, radius, tubeR, mat) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([lx, ly]) => new THREE.Vector3(...projectToCylinder(lx, ly, 0, baseAngle, radius, centerY))),
      false,
      'centripetal',
      0.45
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 6), tubeR, 8, false), mat));
    for (const [lx, ly] of [pts[0], pts[pts.length - 1]]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(tubeR, 8, 6), mat);
      cap.position.set(...projectToCylinder(lx, ly, 0, baseAngle, radius, centerY));
      group.add(cap);
    }
  };

  for (const pts of strokes) {
    strokeTube(pts, logoRadius, 0.088, faceMat);
    strokeTube(pts, backRadius, 0.100, backingMat);
  }

  // Dot above 'i'
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), faceMat);
  dot.position.set(...projectToCylinder(1.28, 0.44, 0, baseAngle, logoRadius, centerY));
  group.add(dot);

  // Two slim curved rails that carry the letters in front of the open gap
  for (const railY of [-0.22, 0.06]) {
    const railPts = [];
    for (let k = 0; k <= 8; k++) {
      const lx = -1.75 + (k / 8) * 3.2;
      railPts.push(new THREE.Vector3(...projectToCylinder(lx, railY, 0, baseAngle, logoRadius - 0.20, centerY)));
    }
    group.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 16, 0.028, 6, false),
      railMat
    ));
  }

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

/**
 * Build true 3D direct-mounted "RICOH WATCH" metallic letters and 12/6 o'clock dot markers
 * with rear standoff pins for the Rear-Right Service Tower ashlar stone facade (F-19).
 * Exact 12-position circular layout: 12='•', 1..5='R I C O H', 6='•', 7..11='W A T C H'.
 */
function buildSansGlyphShape(ch, s) {
  const shape = new THREE.Shape();

  if (ch === 'I') {
    shape.moveTo(-0.13 * s, -0.50 * s);
    shape.lineTo(0.13 * s, -0.50 * s);
    shape.lineTo(0.13 * s, 0.50 * s);
    shape.lineTo(-0.13 * s, 0.50 * s);
    shape.closePath();
    return shape;
  }

  if (ch === 'T') {
    shape.moveTo(-0.13 * s, -0.50 * s);
    shape.lineTo(0.13 * s, -0.50 * s);
    shape.lineTo(0.13 * s, 0.28 * s);
    shape.lineTo(0.44 * s, 0.28 * s);
    shape.lineTo(0.44 * s, 0.50 * s);
    shape.lineTo(-0.44 * s, 0.50 * s);
    shape.lineTo(-0.44 * s, 0.28 * s);
    shape.lineTo(-0.13 * s, 0.28 * s);
    shape.closePath();
    return shape;
  }

  if (ch === 'H') {
    shape.moveTo(-0.40 * s, -0.50 * s);
    shape.lineTo(-0.16 * s, -0.50 * s);
    shape.lineTo(-0.16 * s, -0.11 * s);
    shape.lineTo(0.16 * s, -0.11 * s);
    shape.lineTo(0.16 * s, -0.50 * s);
    shape.lineTo(0.40 * s, -0.50 * s);
    shape.lineTo(0.40 * s, 0.50 * s);
    shape.lineTo(0.16 * s, 0.50 * s);
    shape.lineTo(0.16 * s, 0.11 * s);
    shape.lineTo(-0.16 * s, 0.11 * s);
    shape.lineTo(-0.16 * s, 0.50 * s);
    shape.lineTo(-0.40 * s, 0.50 * s);
    shape.closePath();
    return shape;
  }

  if (ch === 'O') {
    shape.absellipse(0, 0, 0.42 * s, 0.50 * s, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, 0.20 * s, 0.29 * s, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);
    return shape;
  }

  if (ch === 'C') {
    const aStart = (40 * Math.PI) / 180;
    const aEnd = (320 * Math.PI) / 180;
    const segs = 20;
    for (let i = 0; i <= segs; i++) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      const x = Math.cos(a) * 0.42 * s;
      const y = Math.sin(a) * 0.50 * s;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      shape.lineTo(Math.cos(a) * 0.20 * s, Math.sin(a) * 0.29 * s);
    }
    shape.closePath();
    return shape;
  }

  if (ch === 'A') {
    shape.moveTo(-0.44 * s, -0.50 * s);
    shape.lineTo(-0.20 * s, -0.50 * s);
    shape.lineTo(-0.12 * s, -0.22 * s);
    shape.lineTo(0.12 * s, -0.22 * s);
    shape.lineTo(0.20 * s, -0.50 * s);
    shape.lineTo(0.44 * s, -0.50 * s);
    shape.lineTo(0.14 * s, 0.50 * s);
    shape.lineTo(-0.14 * s, 0.50 * s);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.0, 0.24 * s);
    hole.lineTo(0.09 * s, -0.04 * s);
    hole.lineTo(-0.09 * s, -0.04 * s);
    hole.closePath();
    shape.holes.push(hole);
    return shape;
  }

  if (ch === 'W') {
    shape.moveTo(-0.50 * s, 0.50 * s);
    shape.lineTo(-0.32 * s, -0.50 * s);
    shape.lineTo(-0.10 * s, -0.50 * s);
    shape.lineTo(0.0, -0.04 * s);
    shape.lineTo(0.10 * s, -0.50 * s);
    shape.lineTo(0.32 * s, -0.50 * s);
    shape.lineTo(0.50 * s, 0.50 * s);
    shape.lineTo(0.29 * s, 0.50 * s);
    shape.lineTo(0.19 * s, -0.14 * s);
    shape.lineTo(0.08 * s, 0.50 * s);
    shape.lineTo(-0.08 * s, 0.50 * s);
    shape.lineTo(-0.19 * s, -0.14 * s);
    shape.lineTo(-0.29 * s, 0.50 * s);
    shape.closePath();
    return shape;
  }

  if (ch === 'R') {
    shape.moveTo(-0.38 * s, -0.50 * s);
    shape.lineTo(-0.15 * s, -0.50 * s);
    shape.lineTo(-0.15 * s, -0.08 * s);
    shape.lineTo(-0.04 * s, -0.08 * s);
    shape.lineTo(0.18 * s, -0.50 * s);
    shape.lineTo(0.43 * s, -0.50 * s);
    const bowlStartAng = -Math.PI * 0.42;
    shape.lineTo(
      (0.08 + Math.cos(bowlStartAng) * 0.29) * s,
      (0.21 + Math.sin(bowlStartAng) * 0.29) * s
    );
    // Outer semicircular bowl (CCW from bottom to top, exact junction with leg)
    shape.absarc(0.08 * s, 0.21 * s, 0.29 * s, bowlStartAng, Math.PI * 0.5, false);
    shape.lineTo(-0.38 * s, 0.50 * s);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.15 * s, 0.31 * s);
    hole.lineTo(0.06 * s, 0.31 * s);
    hole.absarc(0.06 * s, 0.21 * s, 0.10 * s, Math.PI * 0.5, -Math.PI * 0.5, true);
    hole.lineTo(-0.15 * s, 0.11 * s);
    hole.closePath();
    shape.holes.push(hole);
    return shape;
  }

  // Fallback dot marker ('•')
  shape.absarc(0, 0, 0.19 * s, 0, Math.PI * 2, false);
  return shape;
}

export function createRicohWatch3DLetters({
  radius = 1.26,
  letterHeight = 0.38,
  depth = 0.075,
  standoffLen = 0.05,
  letterMat,
  standoffMat,
}) {
  const group = new THREE.Group();
  const letters = ['•', 'R', 'I', 'C', 'O', 'H', '•', 'W', 'A', 'T', 'C', 'H'];
  const extrudeOpts = {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 12,
  };

  // Cache geometries for repeated glyphs ('•', 'C', 'H')
  const geoCache = new Map();
  const pinPositions = [];

  for (let i = 0; i < 12; i++) {
    const ch = letters[i];
    const angle = (i / 12) * Math.PI * 2;
    const lx = Math.sin(angle) * radius;
    const ly = Math.cos(angle) * radius;

    let geo = geoCache.get(ch);
    if (!geo) {
      const shape = buildSansGlyphShape(ch, letterHeight);
      geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      geoCache.set(ch, geo);
    }

    const mesh = new THREE.Mesh(geo, letterMat);
    mesh.position.set(lx, ly, standoffLen);
    mesh.castShadow = true;
    group.add(mesh);

    if (ch === '•') {
      pinPositions.push([lx, ly]);
    } else {
      pinPositions.push([lx, ly + letterHeight * 0.28]);
      pinPositions.push([lx, ly - letterHeight * 0.28]);
    }
  }

  // Instanced rear standoff pins anchoring each 3D letter to the ashlar stone wall
  const pinGeo = new THREE.CylinderGeometry(0.012, 0.012, standoffLen + 0.015, 6);
  pinGeo.rotateX(Math.PI / 2);
  const pinInst = new THREE.InstancedMesh(pinGeo, standoffMat, pinPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pinPositions.length; i++) {
    const [px, py] = pinPositions[i];
    dummy.position.set(px, py, standoffLen * 0.5);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  group.add(pinInst);

  return group;
}

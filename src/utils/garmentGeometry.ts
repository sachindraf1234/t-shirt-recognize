import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GarmentSpec, LabelShapeType } from '../types/studio';

export interface GarmentMaterials {
  front: THREE.MeshStandardMaterial;
  back: THREE.MeshStandardMaterial;
  leftSleeve: THREE.MeshStandardMaterial;
  rightSleeve: THREE.MeshStandardMaterial;
  neckRib: THREE.MeshStandardMaterial;
  insideBack: THREE.MeshStandardMaterial;
  hanger: THREE.MeshStandardMaterial;
  hook: THREE.MeshStandardMaterial;
  neckLabel: THREE.MeshStandardMaterial;
}

export interface BuiltGarment {
  root: THREE.Group;
  garmentGroup: THREE.Group;
  hangerGroup: THREE.Group;
  neckLabelMesh: THREE.Mesh;
}

function clothWrinkleZ(
  nx: number,
  ny: number,
  sideSign: number,
  wrinkleAmp: number,
  fit: GarmentSpec['fit']
): number {
  const ax = Math.min(0.999, Math.abs(nx));
  const roundProfile = Math.pow(Math.max(0, 1 - Math.pow(ax, 2.2)), 0.58);

  const depthBase =
    fit === 'body'
      ? 0.145 + 0.042 * Math.sin(ny * Math.PI)
      : fit === 'oversize'
        ? 0.13 + 0.032 * Math.sin(ny * Math.PI)
        : fit === 'women'
          ? 0.125 + 0.035 * Math.sin(ny * Math.PI)
          : fit === 'draped'
            ? 0.095
            : 0.055;

  const verticalEnv = 0.35 + 0.65 * Math.sin(Math.min(1, Math.max(0.02, ny)) * Math.PI * 0.94);
  const edgeFade = 1 - Math.pow(ax, 2.6);

  const pleat1 = Math.sin(nx * 11.5 + ny * 2.2) * Math.sin(ny * Math.PI);
  const pleat2 = Math.sin(nx * 23.0 - ny * 4.5 + sideSign * 1.1) * 0.45;
  const armFold =
    Math.exp(-Math.pow((ny - 0.68) * 5.0, 2)) *
    Math.pow(ax, 1.6) *
    Math.sin(ax * 14.0 + ny * 8.0) *
    0.85;

  const folds = (pleat1 * 0.55 + pleat2 * 0.35 + armFold * 0.6) * wrinkleAmp * edgeFade;
  return sideSign * (depthBase * roundProfile * verticalEnv) + sideSign * folds * 0.018;
}

function neckProfileY(
  xAbsNorm: number,
  isFront: boolean,
  neckline: GarmentSpec['neckline'],
  topY: number
): number {
  const t = Math.min(1, Math.max(0, xAbsNorm));
  if (neckline === 'vneck' && isFront) {
    return topY - (1 - t) * 0.21;
  }
  if (neckline === 'polo' && isFront) {
    return topY - (1 - t * t) * 0.13;
  }
  if (neckline === 'hoodie') {
    const depth = isFront ? 0.12 : 0.032;
    return topY - Math.pow(1 - t * t, 1.4) * depth;
  }
  const depth = isFront ? 0.155 : 0.042;
  return topY - Math.pow(Math.cos((t * Math.PI) / 2), 1.55) * depth;
}

function buildTorsoPanel(
  spec: GarmentSpec,
  isFront: boolean,
  wrinkleAmp: number
): THREE.BufferGeometry {
  const cols = 48;
  const rows = 56;

  const scaleW = spec.bodyWidthCm / 53;
  const scaleH = spec.bodyLengthCm / 73;

  const halfChest = 0.46 * scaleW;
  const halfHem =
    spec.fit === 'women'
      ? 0.44 * scaleW
      : spec.fit === 'oversize'
        ? 0.5 * scaleW
        : 0.465 * scaleW;
  const halfNeck = spec.fit === 'oversize' ? 0.165 : 0.155;
  const topY = 0.72 * scaleH;
  const botY = -0.72 * scaleH;
  const shoulderOutY = topY - spec.shoulderDrop * scaleH;
  const armholeBotY = topY - 0.43 * scaleH;
  const sideSign = isFront ? 1 : -1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const nx = u * 2 - 1;
      const ax = Math.abs(nx);

      let rowHalfW = halfHem + (halfChest - halfHem) * Math.pow(v, 0.8);
      if (spec.fit === 'women') {
        rowHalfW -= Math.exp(-Math.pow((v - 0.38) * 4, 2)) * 0.04;
      }

      const yLinear = botY + v * (topY - botY);
      if (yLinear > armholeBotY) {
        const armT = (yLinear - armholeBotY) / (topY - armholeBotY);
        rowHalfW -= Math.sin(armT * Math.PI) * 0.028;
      }

      const x = nx * rowHalfW;
      let colTopY: number;
      if (Math.abs(x) <= halfNeck) {
        colTopY = neckProfileY(Math.abs(x) / halfNeck, isFront, spec.neckline, topY);
      } else {
        const shT = (Math.abs(x) - halfNeck) / Math.max(0.01, halfChest - halfNeck);
        colTopY = topY - Math.min(1, shT) * (topY - shoulderOutY);
      }

      const colBotY = botY - Math.cos(ax * Math.PI * 0.5) * 0.015;
      const y = colBotY + v * (colTopY - colBotY);

      let z = clothWrinkleZ(nx, v, sideSign, wrinkleAmp, spec.fit);
      // Smoothly close side seams (ax -> 1) and shoulder seams (v -> 1 outside neck)
      const sidePinch = Math.pow(ax, 5);
      const shoulderPinch = v > 0.94 && Math.abs(x) > halfNeck ? (v - 0.94) / 0.06 : 0;
      const pinch = Math.min(1, Math.max(sidePinch, shoulderPinch));
      z *= 1 - pinch * 0.92;

      positions.push(x, y, z);
      uvs.push(isFront ? u : 1 - u, v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      if (isFront) {
        indices.push(a, b, d, b, e, d);
      } else {
        indices.push(a, d, b, b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds articulated sleeves (supports short, long, draped, down, and bent elbow poses!)
 */
function buildSleeveMesh(
  spec: GarmentSpec,
  side: 'left' | 'right',
  wrinkleAmp: number
): THREE.BufferGeometry {
  const dir = side === 'left' ? 1 : -1;

  const scaleW = spec.bodyWidthCm / 53;
  const scaleH = spec.bodyLengthCm / 73;
  const halfChest = 0.46 * scaleW;
  const topY = 0.72 * scaleH;
  const shoulderOutY = topY - spec.shoulderDrop * scaleH;
  const armholeBotY = topY - 0.43 * scaleH;

  const armCenterY = (shoulderOutY + armholeBotY) * 0.5;
  const armRadiusY = (shoulderOutY - armholeBotY) * 0.5;
  const armRadiusZ = spec.fit === 'flat' ? 0.058 : 0.088;

  const sleeveLen = 0.34 * spec.sleeveLengthRatio * scaleW;
  const baseAngle = (spec.sleeveAngleDeg * Math.PI) / 180;
  const cuffRadiusY = armRadiusY * (spec.sleeveLengthRatio > 1.8 ? 0.36 : 0.74);
  const cuffRadiusZ = armRadiusZ * (spec.sleeveLengthRatio > 1.8 ? 0.76 : 0.96);

  // Build centerline curve for sleeve (handles straight, relaxed down, and bent elbow!)
  const start = new THREE.Vector3(dir * (halfChest - 0.015), armCenterY, 0);
  let mid: THREE.Vector3;
  let end: THREE.Vector3;

  if (spec.armPose === 'bent' && spec.sleeveLengthRatio > 1.6) {
    const upperLen = sleeveLen * 0.52;
    const foreLen = sleeveLen * 0.48;
    const elbow = new THREE.Vector3(
      start.x + dir * Math.cos(baseAngle) * upperLen,
      start.y - Math.sin(baseAngle) * upperLen,
      -0.02
    );
    mid = elbow;
    const inPocket = Boolean(spec.hasPocket);
    end = new THREE.Vector3(
      elbow.x - dir * foreLen * (inPocket ? 0.68 : 0.42),
      elbow.y - foreLen * (inPocket ? 0.65 : 0.48),
      inPocket ? 0.16 : 0.24
    );
  } else {
    const droop = spec.armPose === 'down' ? 0.08 : 0.04;
    end = new THREE.Vector3(
      start.x + dir * Math.cos(baseAngle) * sleeveLen,
      start.y - Math.sin(baseAngle) * sleeveLen - droop,
      0
    );
    mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, -droop * 0.35, 0));
  }

  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

  const rings = 26;
  const segs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();

    // Local cross-section frame orthogonal to sleeve tangent
    const upHint = new THREE.Vector3(0, 0, 1);
    const binormal = new THREE.Vector3().crossVectors(tangent, upHint).normalize();
    const normalZ = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    const ry = armRadiusY + (cuffRadiusY - armRadiusY) * t;
    const rz = armRadiusZ + (cuffRadiusZ - armRadiusZ) * t;
    const cuffFlare =
      spec.hasRibbedHem && t > 0.88
        ? -0.008
        : t > 0.92
          ? Math.sin(((t - 0.92) / 0.08) * Math.PI) * 0.005
          : 0;

    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const ripple =
        Math.sin(t * 10.0 + a * 3.0) * 0.005 * wrinkleAmp * Math.sin(t * Math.PI);

      const offset = new THREE.Vector3()
        .addScaledVector(binormal, Math.cos(a) * (ry + cuffFlare))
        .addScaledVector(normalZ, Math.sin(a) * (rz + cuffFlare) + ripple);

      const vPos = pt.clone().add(offset);
      positions.push(vPos.x, vPos.y, vPos.z);
      uvs.push(s / segs, 1 - t);
    }
  }

  for (let i = 0; i < rings; i++) {
    for (let s = 0; s < segs; s++) {
      const a = i * (segs + 1) + s;
      const b = a + 1;
      const c = (i + 1) * (segs + 1) + s;
      const d = c + 1;
      if (dir > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildNeckRibMesh(spec: GarmentSpec): THREE.BufferGeometry {
  const segs = 48;
  const rings = 8;
  const scaleH = spec.bodyLengthCm / 73;
  const halfNeck = spec.fit === 'oversize' ? 0.165 : 0.155;
  const topY = 0.72 * scaleH;
  const ribWidth = 0.024;
  const ribThick = 0.012;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const rt = r / rings;
    const tubeAngle = rt * Math.PI * 1.3;
    for (let s = 0; s <= segs; s++) {
      const st = s / segs;
      const theta = st * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const isFront = sinT >= 0;

      const xBase = cosT * halfNeck;
      const neckY = neckProfileY(Math.abs(cosT), isFront, spec.neckline, topY);
      const zBase = sinT * 0.036;

      const outScale = 1 + rt * 0.1;
      const x = xBase * outScale;
      const y = neckY - rt * ribWidth + Math.sin(tubeAngle) * 0.004;
      const z = zBase * (1 + rt * 0.18) + sinT * Math.sin(tubeAngle) * ribThick;

      positions.push(x, y, z);
      uvs.push(st, rt);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (segs + 1) + s;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildInsideBackPanel(spec: GarmentSpec): THREE.BufferGeometry {
  const cols = 24;
  const rows = 20;
  const scaleW = spec.bodyWidthCm / 53;
  const scaleH = spec.bodyLengthCm / 73;
  const halfW = 0.24 * scaleW;
  const topY = 0.71 * scaleH;
  const botY = 0.34 * scaleH;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const nx = u * 2 - 1;
      const x = nx * halfW;
      const colTopY =
        Math.abs(x) <= 0.155
          ? neckProfileY(Math.abs(x) / 0.155, false, spec.neckline, topY)
          : topY - ((Math.abs(x) - 0.155) / 0.15) * 0.04;
      const y = botY + v * (colTopY - botY);
      const z = -0.022 * Math.cos(nx * 0.8);

      positions.push(x, y, z);
      uvs.push(0.28 + u * 0.44, 0.56 + v * 0.44);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHangerGroup(
  spec: GarmentSpec,
  hangerMat: THREE.MeshStandardMaterial,
  hookMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const scaleH = spec.bodyLengthCm / 73;
  const topY = 0.72 * scaleH;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, topY - 0.085, 0.0),
    new THREE.Vector3(-0.2, topY - 0.015, 0.0),
    new THREE.Vector3(-0.08, topY + 0.065, 0.0),
    new THREE.Vector3(0.0, topY + 0.1, 0.0),
    new THREE.Vector3(0.08, topY + 0.065, 0.0),
    new THREE.Vector3(0.2, topY - 0.015, 0.0),
    new THREE.Vector3(0.34, topY - 0.085, 0.0),
  ]);

  const bodyGeo = new THREE.TubeGeometry(curve, 40, 0.018, 12, false);
  bodyGeo.scale(1, 1.35, 0.45);
  const bodyMesh = new THREE.Mesh(bodyGeo, hangerMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, topY + 0.11, 0),
    new THREE.Vector3(0, topY + 0.18, 0),
    new THREE.Vector3(-0.025, topY + 0.22, 0),
    new THREE.Vector3(0.0, topY + 0.255, 0),
    new THREE.Vector3(0.032, topY + 0.24, 0),
    new THREE.Vector3(0.036, topY + 0.205, 0),
  ]);
  const hookGeo = new THREE.TubeGeometry(hookCurve, 28, 0.004, 8, false);
  group.add(new THREE.Mesh(hookGeo, hookMat));

  return group;
}

function buildTopExtras(
  spec: GarmentSpec,
  mats: GarmentMaterials
): THREE.Group {
  const extras = new THREE.Group();
  const scaleH = spec.bodyLengthCm / 73;
  const scaleW = spec.bodyWidthCm / 53;
  const topY = 0.72 * scaleH;
  const frontZ =
    spec.fit === 'body'
      ? 0.155
      : spec.fit === 'oversize'
        ? 0.138
        : spec.fit === 'women'
          ? 0.132
          : spec.fit === 'draped'
            ? 0.098
            : 0.058;

  if (spec.hasCollar) {
    // Polo / Shirt collar stand + folded collar wings + placket + buttons
    const collarGeo = new THREE.CylinderGeometry(
      0.165,
      0.198,
      0.09,
      36,
      1,
      true,
      -Math.PI * 0.84,
      Math.PI * 1.68
    );
    collarGeo.scale(1, 1, frontZ * 4.2);
    const collar = new THREE.Mesh(collarGeo, mats.neckRib);
    collar.position.set(0, topY - 0.015, 0.012);
    extras.add(collar);

    const placketH = spec.fullButtonFront ? 1.24 * scaleH : 0.28;
    const placketY = spec.fullButtonFront ? -0.02 : topY - 0.22;
    const placketZ = frontZ * 0.96;
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, placketH, 0.016),
      mats.front
    );
    placket.position.set(0, placketY, placketZ);
    extras.add(placket);

    const btnCount = spec.fullButtonFront ? 6 : 2;
    const btnGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.005, 14);
    btnGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < btnCount; i++) {
      const by = spec.fullButtonFront
        ? topY - 0.14 - i * 0.2
        : topY - 0.15 - i * 0.09;
      const btn = new THREE.Mesh(btnGeo, mats.neckLabel);
      btn.position.set(0, by, placketZ + 0.011);
      extras.add(btn);
    }
  }

  if (spec.hasHood) {
    // Sculpted 3D draped hood + drawstrings
    const hoodGeo = new THREE.SphereGeometry(0.245, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.7);
    hoodGeo.scale(0.95, 1.22, Math.max(0.65, frontZ * 5.2));
    const hood = new THREE.Mesh(hoodGeo, mats.back);
    hood.position.set(0, topY + 0.02, -frontZ * 0.45);
    extras.add(hood);

    const drawGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.23, 8);
    for (const dx of [-0.045, 0.045]) {
      const cord = new THREE.Mesh(drawGeo, mats.neckLabel);
      cord.position.set(dx, topY - 0.22, frontZ * 0.88);
      extras.add(cord);
    }
  }

  if (spec.hasPocket) {
    // Curved kangaroo front pocket hugging torso contour
    const pktGeo = new THREE.CylinderGeometry(
      0.42 * scaleW,
      0.44 * scaleW,
      0.24,
      24,
      1,
      false,
      -0.55,
      1.1
    );
    pktGeo.scale(1, 1, frontZ * 2.35);
    const pkt = new THREE.Mesh(pktGeo, mats.front);
    pkt.position.set(0, -0.34 * scaleH, 0.012);
    extras.add(pkt);
  }

  if (spec.hasRibbedHem) {
    const hemBandGeo = new THREE.CylinderGeometry(0.46 * scaleW, 0.44 * scaleW, 0.09, 36);
    hemBandGeo.scale(1, 1, frontZ * 1.45);
    const hemBand = new THREE.Mesh(hemBandGeo, mats.neckRib);
    hemBand.position.set(0, -0.685 * scaleH, 0);
    extras.add(hemBand);
  }

  if (spec.hasMeshPanels) {
    // Contrast athletic side mesh panels
    const panelGeo = new THREE.BoxGeometry(0.05, 0.92 * scaleH, frontZ * 0.85);
    for (const sx of [-0.46 * scaleW, 0.46 * scaleW]) {
      const p = new THREE.Mesh(panelGeo, mats.neckRib);
      p.position.set(sx, -0.22 * scaleH, 0);
      extras.add(p);
    }
  }

  return extras;
}

/**
 * Parametric 3D Motocross Pants (waistband, back yoke, left/right articulated legs & side panels)
 */
function buildMotocrossPants(mats: GarmentMaterials): THREE.Group {
  const g = new THREE.Group();

  // Waistband + hip block
  const waistGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.12, 32);
  waistGeo.scale(1.25, 1, 0.55);
  const waist = new THREE.Mesh(waistGeo, mats.neckRib);
  waist.position.set(0, 0.62, 0);
  g.add(waist);

  const hipGeo = new THREE.CylinderGeometry(0.26, 0.27, 0.34, 32);
  hipGeo.scale(1.25, 1, 0.58);
  const hip = new THREE.Mesh(hipGeo, mats.front);
  hip.position.set(0, 0.42, 0);
  g.add(hip);

  // Left & Right Legs
  for (const dir of [-1, 1]) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 0.16, 0.32, 0),
      new THREE.Vector3(dir * 0.18, -0.1, 0.04),
      new THREE.Vector3(dir * 0.19, -0.66, -0.02),
    ]);
    const legGeo = new THREE.TubeGeometry(legCurve, 28, 0.13, 24, false);
    const leg = new THREE.Mesh(legGeo, dir > 0 ? mats.leftSleeve : mats.rightSleeve);
    g.add(leg);

    // Side panel strip
    const stripGeo = new THREE.BoxGeometry(0.025, 0.92, 0.09);
    const strip = new THREE.Mesh(stripGeo, mats.neckRib);
    strip.position.set(dir * 0.31, -0.15, 0);
    g.add(strip);
  }

  return g;
}

/**
 * Parametric 3D Motocross Gloves (Pair of 5-finger articulated gloves with cuffs)
 */
function buildMotocrossGloves(mats: GarmentMaterials): THREE.Group {
  const g = new THREE.Group();

  for (const dir of [-1, 1]) {
    const glove = new THREE.Group();
    glove.position.set(dir * 0.28, 0, 0);

    // Wrist cuff
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.14, 24),
      mats.neckRib
    );
    cuff.scale.set(1.15, 1, 0.52);
    cuff.position.set(0, -0.22, 0);
    glove.add(cuff);

    // Palm / Backhand
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.075), mats.front);
    palm.position.set(0, -0.03, 0);
    glove.add(palm);

    // 4 main fingers + thumb
    const fingerSpecs = [
      { x: -0.082, y: 0.19, h: 0.18, r: 0.022 },
      { x: -0.028, y: 0.21, h: 0.21, r: 0.023 },
      { x: 0.028, y: 0.2, h: 0.19, r: 0.022 },
      { x: 0.082, y: 0.17, h: 0.15, r: 0.02 },
    ];
    for (const f of fingerSpecs) {
      const fMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(f.r, f.h, 6, 14),
        mats.back
      );
      fMesh.position.set(dir * f.x, f.y, 0);
      glove.add(fMesh);
    }

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.13, 6, 14), mats.leftSleeve);
    thumb.position.set(-dir * 0.14, 0.02, 0.015);
    thumb.rotation.z = dir * 0.65;
    glove.add(thumb);

    g.add(glove);
  }

  return g;
}

export function buildParametricGarment(
  spec: GarmentSpec,
  materials: GarmentMaterials,
  wrinkleAmp: number,
  labelShape: LabelShapeType
): BuiltGarment {
  const root = new THREE.Group();
  const garmentGroup = new THREE.Group();

  const scaleH = spec.bodyLengthCm / 73;
  const lw = labelShape === 'Wide woven' ? 0.1 : labelShape === 'Square' ? 0.065 : 0.075;
  const lh = labelShape === 'Square' ? 0.065 : 0.036;
  const neckLabelMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lw, lh, 0.004),
    materials.neckLabel
  );
  neckLabelMesh.name = 'NeckLabel';
  neckLabelMesh.position.set(0, 0.64 * scaleH, -0.016);

  if (spec.kind === 'pants') {
    garmentGroup.add(buildMotocrossPants(materials));
    const hangerGroup = new THREE.Group();
    neckLabelMesh.visible = false;
    root.add(garmentGroup);
    root.add(hangerGroup);
    return { root, garmentGroup, hangerGroup, neckLabelMesh };
  }

  if (spec.kind === 'gloves') {
    garmentGroup.add(buildMotocrossGloves(materials));
    const hangerGroup = new THREE.Group();
    neckLabelMesh.visible = false;
    root.add(garmentGroup);
    root.add(hangerGroup);
    return { root, garmentGroup, hangerGroup, neckLabelMesh };
  }

  const frontMesh = new THREE.Mesh(
    buildTorsoPanel(spec, true, wrinkleAmp),
    materials.front
  );
  frontMesh.name = 'FrontPanel';
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  garmentGroup.add(frontMesh);

  const backMesh = new THREE.Mesh(
    buildTorsoPanel(spec, false, wrinkleAmp),
    materials.back
  );
  backMesh.name = 'BackPanel';
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  garmentGroup.add(backMesh);

  const leftSleeveMesh = new THREE.Mesh(
    buildSleeveMesh(spec, 'left', wrinkleAmp),
    materials.leftSleeve
  );
  leftSleeveMesh.name = 'LeftSleeve';
  leftSleeveMesh.castShadow = true;
  garmentGroup.add(leftSleeveMesh);

  const rightSleeveMesh = new THREE.Mesh(
    buildSleeveMesh(spec, 'right', wrinkleAmp),
    materials.rightSleeve
  );
  rightSleeveMesh.name = 'RightSleeve';
  rightSleeveMesh.castShadow = true;
  garmentGroup.add(rightSleeveMesh);

  const neckRibMesh = new THREE.Mesh(buildNeckRibMesh(spec), materials.neckRib);
  neckRibMesh.name = 'NeckRib';
  garmentGroup.add(neckRibMesh);

  const insideBackMesh = new THREE.Mesh(buildInsideBackPanel(spec), materials.insideBack);
  insideBackMesh.name = 'InsideBack';
  garmentGroup.add(insideBackMesh);

  garmentGroup.add(buildTopExtras(spec, materials));
  garmentGroup.add(neckLabelMesh);

  const hangerGroup = buildHangerGroup(spec, materials.hanger, materials.hook);
  hangerGroup.name = 'Hanger';

  root.add(garmentGroup);
  root.add(hangerGroup);

  return { root, garmentGroup, hangerGroup, neckLabelMesh };
}

export function exportGarmentToGLB(group: THREE.Object3D): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      group,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          const json = JSON.stringify(result);
          resolve(new Blob([json], { type: 'model/gltf+json' }));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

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

/**
 * Deterministic organic cloth fold displacement for realistic flat/draped/body silhouettes
 */
function clothWrinkleZ(
  nx: number, // -1..1 across width
  ny: number, // 0 (bottom) .. 1 (top)
  sideSign: number, // +1 front, -1 back
  wrinkleAmp: number,
  fit: GarmentSpec['fit']
): number {
  const belly =
    fit === 'body'
      ? Math.cos(nx * Math.PI * 0.48) * (0.065 + 0.03 * Math.sin(ny * Math.PI))
      : fit === 'draped'
        ? 0.045 * Math.cos(nx * Math.PI * 0.45)
        : 0.028 * Math.cos(nx * Math.PI * 0.45);

  // Taper Z at top shoulder and very bottom hem for flat-hanging look
  const verticalEnv = Math.sin(Math.min(1, Math.max(0.05, ny)) * Math.PI * 0.92);
  const edgeFade = 1 - Math.pow(Math.abs(nx), 3.2) * 0.85;

  // Vertical gravity pleats + subtle diagonal armpit tension folds
  const pleat1 = Math.sin(nx * 11.5 + ny * 2.2) * Math.sin(ny * Math.PI);
  const pleat2 = Math.sin(nx * 23.0 - ny * 4.5 + sideSign * 1.1) * 0.45;
  const armFold =
    Math.exp(-Math.pow((ny - 0.68) * 5.0, 2)) *
    Math.pow(Math.abs(nx), 1.6) *
    Math.sin(Math.abs(nx) * 14.0 + ny * 8.0) *
    0.85;

  const folds = (pleat1 * 0.55 + pleat2 * 0.35 + armFold * 0.6) * wrinkleAmp * edgeFade;

  return sideSign * (0.012 + belly * verticalEnv) + sideSign * folds * 0.018;
}

/**
 * Computes neck Y curve at normalized x in [-1, 1]
 */
function neckProfileY(
  xAbsNorm: number, // 0 at center, 1 at neck edge
  isFront: boolean,
  neckline: GarmentSpec['neckline'],
  topY: number
): number {
  const t = Math.min(1, Math.max(0, xAbsNorm));
  if (neckline === 'vneck' && isFront) {
    return topY - (1 - t) * 0.21;
  }
  if (neckline === 'polo' && isFront) {
    return topY - (1 - t * t) * 0.14;
  }
  if (neckline === 'hoodie') {
    const depth = isFront ? 0.12 : 0.03;
    return topY - Math.pow(1 - t * t, 1.4) * depth;
  }
  // Crew neck
  const depth = isFront ? 0.155 : 0.042;
  return topY - Math.pow(Math.cos((t * Math.PI) / 2), 1.55) * depth;
}

/**
 * Builds a smooth parametric torso panel (front or back) with curved neckline,
 * sloping shoulders, curved armholes, and natural 3D thickness + folds.
 */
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
    const v = r / rows; // 0 = bottom, 1 = top
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0 = left, 1 = right
      const nx = u * 2 - 1; // -1 .. 1
      const ax = Math.abs(nx);

      // Compute horizontal width at this row
      let rowHalfW = halfHem + (halfChest - halfHem) * Math.pow(v, 0.8);
      if (spec.fit === 'women') {
        // Subtle waist contour
        const waistDip = Math.exp(-Math.pow((v - 0.38) * 4, 2)) * 0.04;
        rowHalfW -= waistDip;
      }

      // Slight armhole inward curve between armholeBotY and top
      const yLinear = botY + v * (topY - botY);
      if (yLinear > armholeBotY) {
        const armT = (yLinear - armholeBotY) / (topY - armholeBotY);
        const armIndent = Math.sin(armT * Math.PI) * 0.028;
        rowHalfW -= armIndent;
      }

      const x = nx * rowHalfW;

      // Compute top boundary Y at this x (neck curve inside halfNeck, shoulder slope outside)
      let colTopY: number;
      if (Math.abs(x) <= halfNeck) {
        colTopY = neckProfileY(Math.abs(x) / halfNeck, isFront, spec.neckline, topY);
      } else {
        const shT = (Math.abs(x) - halfNeck) / Math.max(0.01, halfChest - halfNeck);
        colTopY = topY - Math.min(1, shT) * (topY - shoulderOutY);
      }

      // Bottom hem gentle curve (slightly lower at center)
      const colBotY = botY - Math.cos(ax * Math.PI * 0.5) * 0.015;
      const y = colBotY + v * (colTopY - colBotY);

      // Z depth + cloth folds
      let z = clothWrinkleZ(nx, v, sideSign, wrinkleAmp, spec.fit);
      // Pinch front & back neatly together at side seams and shoulder seams
      const seamPinch =
        Math.pow(ax, 6) * 0.72 + (v > 0.96 && Math.abs(x) > halfNeck ? (v - 0.96) * 18 : 0);
      z *= Math.max(0.18, 1 - seamPinch);

      positions.push(x, y, z);

      // Map UVs cleanly so front/back face outward consistently
      const texU = isFront ? u : 1 - u;
      uvs.push(texU, v);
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
 * Builds an open, hollow tubular 3D sleeve (Left or Right) attached smoothly to the shoulder/armhole,
 * with a clean rolled cuff hem so Side view shows the realistic open sleeve tunnel!
 */
function buildSleeveMesh(
  spec: GarmentSpec,
  side: 'left' | 'right',
  wrinkleAmp: number
): THREE.BufferGeometry {
  // Note: 'left' = wearer's left (+X in viewer Front view? Wait: wearer's left is viewer's +X when facing viewer!)
  // Let's verify screenshot `t shirt 01.jpg`:
  // Front 3D preview shows the BlankBuilder sleeve print on the RIGHT side of the image (wearer's left sleeve).
  // And in `t shirt 7.jpg`, Left sleeve has the BlankBuilder print!
  // So wearer's Left sleeve is at +X in Front view!
  const dir = side === 'left' ? 1 : -1;

  const scaleW = spec.bodyWidthCm / 53;
  const scaleH = spec.bodyLengthCm / 73;
  const halfChest = 0.46 * scaleW;
  const topY = 0.72 * scaleH;
  const shoulderOutY = topY - spec.shoulderDrop * scaleH;
  const armholeBotY = topY - 0.43 * scaleH;

  const armCenterY = (shoulderOutY + armholeBotY) * 0.5;
  const armRadiusY = (shoulderOutY - armholeBotY) * 0.5;
  const armRadiusZ = spec.fit === 'flat' ? 0.058 : 0.085;

  const sleeveLen = 0.34 * spec.sleeveLengthRatio * scaleW;
  const angleRad = (spec.sleeveAngleDeg * Math.PI) / 180;
  const cuffRadiusY = armRadiusY * (spec.sleeveLengthRatio > 1.8 ? 0.42 : 0.74);
  const cuffRadiusZ = armRadiusZ * (spec.sleeveLengthRatio > 1.8 ? 0.78 : 0.96);

  const rings = 22;
  const segs = 32;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings; // 0 = armhole shoulder seam, 1 = cuff hem
    // Slight droop curve along sleeve length
    const droop = Math.pow(t, 1.45) * 0.045 * spec.sleeveLengthRatio;
    const cx = dir * (halfChest - 0.012 + Math.cos(angleRad) * sleeveLen * t);
    const cy = armCenterY - Math.sin(angleRad) * sleeveLen * t - droop;

    const ry = armRadiusY + (cuffRadiusY - armRadiusY) * t;
    const rz = armRadiusZ + (cuffRadiusZ - armRadiusZ) * t;

    // Subtle folded cuff lip at very end (t > 0.92)
    const cuffFlare = t > 0.92 ? Math.sin(((t - 0.92) / 0.08) * Math.PI) * 0.005 : 0;

    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2; // 0 = top, PI/2 = front, PI = bottom, 3PI/2 = back
      // Rotate cross-section slightly with sleeve angle
      const localUp = Math.cos(a) * (ry + cuffFlare);
      const localZ = Math.sin(a) * (rz + cuffFlare);

      // Subtle cloth ripple on sleeve
      const ripple =
        Math.sin(t * 9.0 + a * 3.0) * 0.005 * wrinkleAmp * Math.sin(t * Math.PI);

      const x = cx - dir * localUp * Math.sin(angleRad) * 0.72;
      const y = cy + localUp * Math.cos(angleRad);
      const z = localZ + ripple;

      positions.push(x, y, z);

      // Map UVs so outer sleeve surface (around top/front/back centered at a=0..PI) aligns nicely
      // For left sleeve (+X): outer face faces +Y/+Z/+X; u wraps circumference, v goes shoulder->cuff
      const u = s / segs;
      const v = 1 - t;
      uvs.push(u, v);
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

/**
 * Builds the 3D ribbed Crew / V-neck collar band
 */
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
    const rt = r / rings; // 0 = inner neck edge, 1 = outer seam edge
    const tubeAngle = rt * Math.PI * 1.3; // curved rib profile
    for (let s = 0; s <= segs; s++) {
      const st = s / segs;
      const theta = st * Math.PI * 2; // around neck opening
      const cosT = Math.cos(theta); // +1 right, -1 left
      const sinT = Math.sin(theta); // +1 front, -1 back
      const isFront = sinT >= 0;

      const xBase = cosT * halfNeck;
      const neckY = neckProfileY(Math.abs(cosT), isFront, spec.neckline, topY);
      const zBase = sinT * 0.036;

      // Expand outward slightly along collar seam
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

/**
 * Builds the inside back neck panel visible through the front collar opening
 */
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
      // UV matches top-center of backInside piece
      uvs.push(0.28 + u * 0.44, 0.56 + v * 0.44);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d); // Faces +Z (visible from front!)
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
 * Builds the 3D wooden hanger + metal hook
 */
function buildHangerGroup(
  spec: GarmentSpec,
  hangerMat: THREE.MeshStandardMaterial,
  hookMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const scaleH = spec.bodyLengthCm / 73;
  const topY = 0.72 * scaleH;

  // Contoured hanger bar curve (arms peeking cleanly out of collar)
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
  // Slightly flatten in Z for realistic flat wooden hanger profile
  bodyGeo.scale(1, 1.35, 0.45);
  const bodyMesh = new THREE.Mesh(bodyGeo, hangerMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Metal hook at top
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, topY + 0.11, 0),
    new THREE.Vector3(0, topY + 0.18, 0),
    new THREE.Vector3(-0.025, topY + 0.22, 0),
    new THREE.Vector3(0.0, topY + 0.255, 0),
    new THREE.Vector3(0.032, topY + 0.24, 0),
    new THREE.Vector3(0.036, topY + 0.205, 0),
  ]);
  const hookGeo = new THREE.TubeGeometry(hookCurve, 28, 0.004, 8, false);
  const hookMesh = new THREE.Mesh(hookGeo, hookMat);
  group.add(hookMesh);

  return group;
}

/**
 * Optional collar/pocket/hood accessories for Polo, Shirt, Hoodie presets
 */
function buildExtras(
  spec: GarmentSpec,
  frontMat: THREE.MeshStandardMaterial
): THREE.Group {
  const extras = new THREE.Group();
  const scaleH = spec.bodyLengthCm / 73;
  const topY = 0.72 * scaleH;

  if (spec.hasCollar) {
    // Folded polo/shirt collar wings
    const collarGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.075, 28, 1, true, -Math.PI * 0.8, Math.PI * 1.6);
    collarGeo.scale(1, 1, 0.28);
    const collar = new THREE.Mesh(collarGeo, frontMat);
    collar.position.set(0, topY - 0.02, 0.015);
    extras.add(collar);
  }

  if (spec.hasHood) {
    const hoodGeo = new THREE.SphereGeometry(0.22, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65);
    hoodGeo.scale(0.95, 1.15, 0.45);
    const hood = new THREE.Mesh(hoodGeo, frontMat);
    hood.position.set(0, topY + 0.02, -0.05);
    extras.add(hood);
  }

  if (spec.hasPocket) {
    const pktGeo = new THREE.BoxGeometry(0.42, 0.24, 0.02);
    const pkt = new THREE.Mesh(pktGeo, frontMat);
    pkt.position.set(0, -0.34 * scaleH, 0.042);
    extras.add(pkt);
  }

  return extras;
}

export function buildParametricGarment(
  spec: GarmentSpec,
  materials: GarmentMaterials,
  wrinkleAmp: number,
  labelShape: LabelShapeType
): BuiltGarment {
  const root = new THREE.Group();
  const garmentGroup = new THREE.Group();

  const frontGeo = buildTorsoPanel(spec, true, wrinkleAmp);
  const frontMesh = new THREE.Mesh(frontGeo, materials.front);
  frontMesh.name = 'FrontPanel';
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  garmentGroup.add(frontMesh);

  const backGeo = buildTorsoPanel(spec, false, wrinkleAmp);
  const backMesh = new THREE.Mesh(backGeo, materials.back);
  backMesh.name = 'BackPanel';
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  garmentGroup.add(backMesh);

  const leftSleeveGeo = buildSleeveMesh(spec, 'left', wrinkleAmp);
  const leftSleeveMesh = new THREE.Mesh(leftSleeveGeo, materials.leftSleeve);
  leftSleeveMesh.name = 'LeftSleeve';
  leftSleeveMesh.castShadow = true;
  leftSleeveMesh.receiveShadow = true;
  garmentGroup.add(leftSleeveMesh);

  const rightSleeveGeo = buildSleeveMesh(spec, 'right', wrinkleAmp);
  const rightSleeveMesh = new THREE.Mesh(rightSleeveGeo, materials.rightSleeve);
  rightSleeveMesh.name = 'RightSleeve';
  rightSleeveMesh.castShadow = true;
  rightSleeveMesh.receiveShadow = true;
  garmentGroup.add(rightSleeveMesh);

  const neckRibGeo = buildNeckRibMesh(spec);
  const neckRibMesh = new THREE.Mesh(neckRibGeo, materials.neckRib);
  neckRibMesh.name = 'NeckRib';
  neckRibMesh.castShadow = true;
  garmentGroup.add(neckRibMesh);

  const insideBackGeo = buildInsideBackPanel(spec);
  const insideBackMesh = new THREE.Mesh(insideBackGeo, materials.insideBack);
  insideBackMesh.name = 'InsideBack';
  garmentGroup.add(insideBackMesh);

  const extras = buildExtras(spec, materials.front);
  garmentGroup.add(extras);

  // Woven Neck Label mesh inside back collar
  const scaleH = spec.bodyLengthCm / 73;
  const lw = labelShape === 'Wide woven' ? 0.1 : labelShape === 'Square' ? 0.065 : 0.075;
  const lh = labelShape === 'Square' ? 0.065 : 0.036;
  const labelGeo = new THREE.BoxGeometry(lw, lh, 0.004);
  const neckLabelMesh = new THREE.Mesh(labelGeo, materials.neckLabel);
  neckLabelMesh.name = 'NeckLabel';
  neckLabelMesh.position.set(0, 0.64 * scaleH, -0.016);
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

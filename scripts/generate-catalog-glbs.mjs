import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import * as THREE from 'three';

const ROOT = process.cwd();
const TMP_BUNDLE = path.join(ROOT, '.tmp-garment-gen-bundle.mjs');

// Bundle studio.ts + garmentGeometry.ts so Node can import them directly
await esbuild.build({
  stdin: {
    contents: `
      export { GARMENT_CATALOG } from './src/types/studio.ts';
      export { buildParametricGarment } from './src/utils/garmentGeometry.ts';
    `,
    resolveDir: ROOT,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: TMP_BUNDLE,
  external: ['three', 'three/*'],
});

const { GARMENT_CATALOG, buildParametricGarment } = await import(TMP_BUNDLE);

function pad4(n) {
  return (4 - (n % 4)) % 4;
}

function encodeGLB(group) {
  group.updateMatrixWorld(true);

  const binChunks = [];
  let byteOffset = 0;

  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];
  const materialIndexByName = new Map();
  const materials = [];

  const materialBaseColors = {
    front: [0.27, 0.42, 0.29, 1],
    back: [0.27, 0.42, 0.29, 1],
    leftSleeve: [0.27, 0.42, 0.29, 1],
    rightSleeve: [0.27, 0.42, 0.29, 1],
    neckRib: [0.23, 0.36, 0.25, 1],
    insideBack: [0.22, 0.35, 0.24, 1],
    neckLabel: [0.95, 0.95, 0.94, 1],
  };

  function getMatIndex(matName) {
    const key = matName || 'front';
    if (materialIndexByName.has(key)) return materialIndexByName.get(key);
    const idx = materials.length;
    materialIndexByName.set(key, idx);
    materials.push({
      name: key,
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: materialBaseColors[key] || [0.35, 0.48, 0.38, 1],
        metallicFactor: 0.02,
        roughnessFactor: 0.85,
      },
    });
    return idx;
  }

  function pushTypedArray(arr, target, componentType, type, withBounds = false) {
    const raw = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = pad4(raw.byteLength);
    const chunk = Buffer.alloc(raw.byteLength + pad);
    chunk.set(raw, 0);
    binChunks.push(chunk);

    const viewIdx = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: raw.byteLength,
      target,
    });
    byteOffset += chunk.byteLength;

    const count =
      type === 'VEC3' ? arr.length / 3 : type === 'VEC2' ? arr.length / 2 : arr.length;
    const acc = {
      bufferView: viewIdx,
      componentType,
      count,
      type,
    };

    if (withBounds && type === 'VEC3' && count > 0) {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < arr.length; i += 3) {
        if (arr[i] < min[0]) min[0] = arr[i];
        if (arr[i + 1] < min[1]) min[1] = arr[i + 1];
        if (arr[i + 2] < min[2]) min[2] = arr[i + 2];
        if (arr[i] > max[0]) max[0] = arr[i];
        if (arr[i + 1] > max[1]) max[1] = arr[i + 1];
        if (arr[i + 2] > max[2]) max[2] = arr[i + 2];
      }
      acc.min = min;
      acc.max = max;
    }

    const accIdx = accessors.length;
    accessors.push(acc);
    return accIdx;
  }

  group.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    const mesh = obj;
    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();

    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    if (!pos) return;

    const posArr = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      posArr[i * 3] = pos.getX(i);
      posArr[i * 3 + 1] = pos.getY(i);
      posArr[i * 3 + 2] = pos.getZ(i);
    }

    const normArr = new Float32Array(norm.count * 3);
    for (let i = 0; i < norm.count; i++) {
      normArr[i * 3] = norm.getX(i);
      normArr[i * 3 + 1] = norm.getY(i);
      normArr[i * 3 + 2] = norm.getZ(i);
    }

    const uvArr = new Float32Array(pos.count * 2);
    if (uv) {
      for (let i = 0; i < pos.count; i++) {
        uvArr[i * 2] = uv.getX(i);
        uvArr[i * 2 + 1] = uv.getY(i);
      }
    }

    const posAcc = pushTypedArray(posArr, 34962, 5126, 'VEC3', true);
    const normAcc = pushTypedArray(normArr, 34962, 5126, 'VEC3', false);
    const uvAcc = pushTypedArray(uvArr, 34962, 5126, 'VEC2', false);

    const primitive = {
      attributes: {
        POSITION: posAcc,
        NORMAL: normAcc,
        TEXCOORD_0: uvAcc,
      },
      material: getMatIndex(mesh.material?.name),
    };

    if (geo.index) {
      const idx = geo.index;
      if (pos.count <= 65535) {
        const idxArr = new Uint16Array(idx.count);
        for (let i = 0; i < idx.count; i++) idxArr[i] = idx.getX(i);
        primitive.indices = pushTypedArray(idxArr, 34963, 5123, 'SCALAR', false);
      } else {
        const idxArr = new Uint32Array(idx.count);
        for (let i = 0; i < idx.count; i++) idxArr[i] = idx.getX(i);
        primitive.indices = pushTypedArray(idxArr, 34963, 5125, 'SCALAR', false);
      }
    }

    const meshIdx = meshes.length;
    meshes.push({
      name: mesh.name || `Mesh_${meshIdx}`,
      primitives: [primitive],
    });
    nodes.push({
      name: mesh.name || `Node_${meshIdx}`,
      mesh: meshIdx,
    });
    geo.dispose();
  });

  const gltf = {
    asset: { version: '2.0', generator: 'BlankBuilder Clean-Room Parametric GLB Exporter' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };

  const jsonStr = JSON.stringify(gltf);
  const jsonBuf = Buffer.from(jsonStr, 'utf8');
  const jsonPad = pad4(jsonBuf.byteLength);
  const jsonChunk = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const binBuf = Buffer.concat(binChunks);

  const totalLen = 12 + 8 + jsonChunk.byteLength + 8 + binBuf.byteLength;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.byteLength, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.byteLength, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binBuf]);
}

const dummyMats = {
  front: new THREE.MeshStandardMaterial({ name: 'front' }),
  back: new THREE.MeshStandardMaterial({ name: 'back' }),
  leftSleeve: new THREE.MeshStandardMaterial({ name: 'leftSleeve' }),
  rightSleeve: new THREE.MeshStandardMaterial({ name: 'rightSleeve' }),
  neckRib: new THREE.MeshStandardMaterial({ name: 'neckRib' }),
  insideBack: new THREE.MeshStandardMaterial({ name: 'insideBack' }),
  hanger: new THREE.MeshStandardMaterial({ name: 'hanger' }),
  hook: new THREE.MeshStandardMaterial({ name: 'hook' }),
  neckLabel: new THREE.MeshStandardMaterial({ name: 'neckLabel' }),
};

let totalBytes = 0;
for (const spec of GARMENT_CATALOG) {
  const built = buildParametricGarment(spec, dummyMats, 0.5, 'Small woven');
  const glbBuf = encodeGLB(built.garmentGroup);
  const outPath = path.join(ROOT, 'public', 'models', spec.glbPath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glbBuf);
  totalBytes += glbBuf.byteLength;
}

fs.unlinkSync(TMP_BUNDLE);
console.log(
  `Generated ${GARMENT_CATALOG.length} GLB models in public/models/glb/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB total)`
);

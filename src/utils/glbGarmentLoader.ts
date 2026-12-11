import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { DesignLayer, FabricSettings, GarmentSpec, PieceId } from '../types/studio';
import { getBrandMarkCanvas, getBuildItCanvas } from './artworkGenerator';
import { GarmentMaterials } from './garmentGeometry';

export interface LoadedGLBGarment {
  root: THREE.Group;
  targetMeshes: THREE.Mesh[];
  fabricMaterials: THREE.MeshPhysicalMaterial[];
  decalGroup: THREE.Group;
  bounds: THREE.Box3;
  hasPatternSlots: boolean;
}

const loader = new GLTFLoader();
const objLoader = new OBJLoader();

export function getExactCatalogGlbUrl(
  spec: GarmentSpec,
  uploadedGlbMap: Record<string, string>
): string | null {
  const filename = spec.glbPath.split('/').pop() || spec.glbPath;
  const txtPath = spec.glbPath.replace(/^glb\//, 'txt/').replace(/\.glb$/, '.txt');
  const txtFilename = filename.replace(/\.glb$/, '.txt');
  if (uploadedGlbMap[spec.glbPath]) return uploadedGlbMap[spec.glbPath];
  if (uploadedGlbMap[filename]) return uploadedGlbMap[filename];
  if (uploadedGlbMap[txtPath]) return uploadedGlbMap[txtPath];
  if (uploadedGlbMap[txtFilename]) return uploadedGlbMap[txtFilename];
  return null;
}

export function getBuiltinGlbUrl(spec: GarmentSpec): string | null {
  if (spec.category === 'Hoodies') return '/models/hoodie.glb';
  if (spec.category === 'T-shirts' || spec.category === 'Polo' || spec.category === 'Shirts') {
    return '/models/shirt_baked.glb';
  }
  return null;
}

export async function checkPublicCatalogGlb(spec: GarmentSpec): Promise<string | null> {
  const url = `/models/${spec.glbPath}`;
  try {
    const res = await fetch(url, { method: 'HEAD' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && !ct.includes('text/html')) return url;
  } catch {
    // ignore
  }
  return null;
}

export async function loadSculptedGlbGarment(
  url: string,
  fabric: FabricSettings,
  bumpMap: THREE.Texture | null,
  pieceMaterials?: GarmentMaterials | null
): Promise<LoadedGLBGarment> {
  let raw: THREE.Group;
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const header = new TextDecoder().decode(new Uint8Array(buf.slice(0, 4)));
  if (header === 'glTF') {
    const gltf = await loader.parseAsync(buf, '');
    raw = gltf.scene;
  } else {
    const text = new TextDecoder().decode(buf);
    if (text.trimStart().startsWith('{')) {
      const gltf = await loader.parseAsync(text, '');
      raw = gltf.scene;
    } else {
      // Parse OBJ text (+ optional #MATERIALS header)
      raw = objLoader.parse(text);
    }
  }

  const slotNames = new Set([
    'front',
    'back',
    'leftSleeve',
    'rightSleeve',
    'neckRib',
    'insideBack',
    'neckLabel',
  ]);
  let hasPatternSlots = false;
  if (pieceMaterials) {
    raw.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
        if (m && slotNames.has(m.name)) hasPatternSlots = true;
      }
    });
  }

  const normalized = new THREE.Group();
  normalized.name = 'SculptedGLBModel';

  if (hasPatternSlots) {
    // Already authored in studio world coordinates with exact pattern UV slots
    normalized.add(raw);
    normalized.updateMatrixWorld(true);
  } else {
    // Normalize external .glb/.obj to studio stage scale (~1.48 units)
    const rawBox = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    rawBox.getSize(size);
    rawBox.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const targetSize = 1.48;
    const scale = targetSize / maxDim;

    raw.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    raw.scale.setScalar(scale);
    normalized.add(raw);
    normalized.updateMatrixWorld(true);
  }

  const targetMeshes: THREE.Mesh[] = [];
  const fabricMaterials: THREE.MeshPhysicalMaterial[] = [];

  normalized.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      targetMeshes.push(mesh);

      const oldMat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (hasPatternSlots && pieceMaterials && oldMat && oldMat.name in pieceMaterials) {
        const slotKey = oldMat.name as keyof GarmentMaterials;
        mesh.material = pieceMaterials[slotKey];
        return;
      }

      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(fabric.color),
        roughness:
          fabric.material === 'Sport Knit'
            ? 0.62
            : fabric.material === 'Fleece / Terry'
              ? 0.96
              : 0.88,
        metalness: 0.02,
        sheen: 0.45,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
        normalMap: oldMat?.normalMap ?? null,
        aoMap: oldMat?.aoMap ?? null,
        aoMapIntensity: oldMat?.aoMap ? 0.55 : 0,
        bumpMap: oldMat?.normalMap ? null : bumpMap,
        bumpScale: fabric.texture * 0.012,
      });
      mesh.material = mat;
      fabricMaterials.push(mat);
    }
  });

  const bounds = new THREE.Box3().setFromObject(normalized);
  const decalGroup = new THREE.Group();
  decalGroup.name = 'GLBDecals';

  const root = new THREE.Group();
  root.add(normalized);
  root.add(decalGroup);

  return {
    root,
    targetMeshes,
    fabricMaterials,
    decalGroup,
    bounds,
    hasPatternSlots,
  };
}

/**
 * Renders ONLY the artwork layers (transparent background) for DecalGeometry projection onto a .glb mesh
 */
export function renderArtworkOnlyCanvas(
  pieceId: PieceId,
  layers: DesignLayer[],
  onAsyncImageLoad?: () => void
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const active = layers.filter((l) => l.pieceId === pieceId && l.visible);
  for (const layer of active) {
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    const cx = layer.x * canvas.width;
    const cy = layer.y * canvas.height;
    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);

    if (layer.type === 'text') {
      const pxSize = Math.max(22, layer.width * canvas.width * 0.22);
      ctx.font = `${layer.italic ? 'italic ' : ''}${layer.bold ? '800' : '500'} ${pxSize}px ${layer.fontFamily || 'Inter, sans-serif'}`;
      ctx.fillStyle = layer.color || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.text || '', 0, 0);
    } else if (layer.type === 'shape') {
      const bw = layer.width * canvas.width;
      const bh = bw * (layer.aspect || 1);
      ctx.fillStyle = layer.color || '#689777';
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    } else if (layer.builtinKind === 'build-it') {
      const srcCanvas = getBuildItCanvas('#ffffff');
      const bw = layer.width * canvas.width;
      const bh = bw * (layer.aspect || srcCanvas.height / srcCanvas.width);
      ctx.drawImage(srcCanvas, -bw / 2, -bh / 2, bw, bh);
    } else if (layer.builtinKind === 'brand-mark') {
      const srcCanvas = getBrandMarkCanvas('#ffffff');
      const bw = layer.width * canvas.width;
      const bh = bw * (layer.aspect || srcCanvas.height / srcCanvas.width);
      ctx.drawImage(srcCanvas, -bw / 2, -bh / 2, bw, bh);
    } else if (layer.imageUrl) {
      const img = new Image();
      img.src = layer.imageUrl;
      if (img.complete && img.naturalWidth > 0) {
        const bw = layer.width * canvas.width;
        const bh = bw * (layer.aspect || img.naturalHeight / img.naturalWidth);
        ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);
      } else {
        img.onload = () => onAsyncImageLoad?.();
      }
    }
    ctx.restore();
  }
  return canvas;
}

export function rebuildGlbDecals(
  loaded: LoadedGLBGarment,
  layers: DesignLayer[],
  onAsyncImageLoad?: () => void
) {
  if (loaded.hasPatternSlots) return;
  // Dispose previous decals
  while (loaded.decalGroup.children.length > 0) {
    const child = loaded.decalGroup.children[0] as THREE.Mesh;
    child.geometry?.dispose();
    const mat = child.material as THREE.Material | undefined;
    if (mat && 'map' in mat && (mat as THREE.MeshBasicMaterial).map) {
      (mat as THREE.MeshBasicMaterial).map?.dispose();
    }
    mat?.dispose();
    loaded.decalGroup.remove(child);
  }

  const targetMesh = loaded.targetMeshes[0];
  if (!targetMesh) return;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  loaded.bounds.getSize(size);
  loaded.bounds.getCenter(center);

  const projectPiece = (
    pieceId: PieceId,
    pos: THREE.Vector3,
    rot: THREE.Euler,
    decalSize: THREE.Vector3
  ) => {
    const hasVisible = layers.some((l) => l.pieceId === pieceId && l.visible);
    if (!hasVisible) return;

    const artCanvas = renderArtworkOnlyCanvas(pieceId, layers, onAsyncImageLoad);
    const tex = new THREE.CanvasTexture(artCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    for (const mesh of loaded.targetMeshes) {
      try {
        const geo = new DecalGeometry(mesh, pos, rot, decalSize);
        if (geo.attributes.position && geo.attributes.position.count > 0) {
          const mat = new THREE.MeshStandardMaterial({
            map: tex,
            transparent: true,
            roughness: 0.72,
            metalness: 0.02,
            depthTest: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
          });
          const decalMesh = new THREE.Mesh(geo, mat);
          loaded.decalGroup.add(decalMesh);
        } else {
          geo.dispose();
        }
      } catch {
        // Ignore non-intersecting sub-meshes
      }
    }
  };

  // Front chest projection
  projectPiece(
    'front',
    new THREE.Vector3(center.x, center.y + size.y * 0.04, loaded.bounds.max.z),
    new THREE.Euler(0, 0, 0),
    new THREE.Vector3(size.x * 0.56, size.y * 0.68, size.z * 0.9)
  );

  // Back projection
  projectPiece(
    'back',
    new THREE.Vector3(center.x, center.y + size.y * 0.04, loaded.bounds.min.z),
    new THREE.Euler(0, Math.PI, 0),
    new THREE.Vector3(size.x * 0.56, size.y * 0.68, size.z * 0.9)
  );

  // Left sleeve projection
  projectPiece(
    'leftSleeve',
    new THREE.Vector3(loaded.bounds.min.x + size.x * 0.14, center.y + size.y * 0.18, center.z),
    new THREE.Euler(0, -Math.PI / 2, 0),
    new THREE.Vector3(size.z * 0.9, size.y * 0.34, size.x * 0.45)
  );
}

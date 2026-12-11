import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ChevronDown,
  Gauge,
  RotateCcw,
  Ruler,
  Shirt,
  Upload,
  X,
} from 'lucide-react';
import {
  CameraPreset,
  DesignLayer,
  FabricSettings,
  GARMENT_CATALOG,
  GarmentCategory,
  GarmentGender,
  GarmentId,
  GarmentSpec,
  SceneSettings,
} from '../types/studio';
import {
  createBackdropGoboDataUrl,
  createFabricBumpCanvas,
} from '../utils/artworkGenerator';
import {
  buildParametricGarment,
  BuiltGarment,
  exportGarmentToGLB,
  GarmentMaterials,
} from '../utils/garmentGeometry';
import {
  checkPublicCatalogGlb,
  getBuiltinGlbUrl,
  getExactCatalogGlbUrl,
  LoadedGLBGarment,
  loadSculptedGlbGarment,
  rebuildGlbDecals,
} from '../utils/glbGarmentLoader';
import { renderPieceTexture } from '../utils/patternUVRenderer';

export interface Preview3DHandle {
  captureSnapshot: () => string | null;
  exportGLB: () => Promise<Blob>;
}

interface Preview3DPaneProps {
  spec: GarmentSpec;
  onSelectGarment: (id: GarmentId) => void;
  layers: DesignLayer[];
  fabric: FabricSettings;
  scene: SceneSettings;
  onToggleHanger: () => void;
  cameraPreset: CameraPreset;
  onChangeCameraPreset: (preset: CameraPreset) => void;
}

export const Preview3DPane = forwardRef<Preview3DHandle, Preview3DPaneProps>(
  (
    {
      spec,
      onSelectGarment,
      layers,
      fabric,
      scene,
      onToggleHanger,
      cameraPreset,
      onChangeCameraPreset,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [modelsOpen, setModelsOpen] = useState(false);
    const [modelCategory, setModelCategory] = useState<GarmentCategory>('All');
    const [modelGender, setModelGender] = useState<'all' | GarmentGender>('all');
    const [showGuides, setShowGuides] = useState(false);
    const [asyncTick, setAsyncTick] = useState(0);
    const [meshEngine, setMeshEngine] = useState<'pattern' | 'glb'>('glb');
    const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
    const [customGlbName, setCustomGlbName] = useState<string | null>(null);
    const [uploadedGlbMap, setUploadedGlbMap] = useState<Record<string, string>>({});
    const [publicCatalogGlbUrl, setPublicCatalogGlbUrl] = useState<string | null>(null);
    const [glbLoading, setGlbLoading] = useState(false);
    const glbFileRef = useRef<HTMLInputElement>(null);
    const glbBatchRef = useRef<HTMLInputElement>(null);

    // Three.js mutable refs
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
    const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
    const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
    const builtRef = useRef<BuiltGarment | null>(null);
    const glbRef = useRef<LoadedGLBGarment | null>(null);
    const materialsRef = useRef<GarmentMaterials | null>(null);
    const targetCamPosRef = useRef<THREE.Vector3 | null>(null);

    // Offscreen UV texture canvases
    const pieceCanvases = useMemo(() => {
      const make = (w: number, h: number) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      };
      return {
        front: make(1024, 1280),
        back: make(1024, 1280),
        leftSleeve: make(768, 512),
        rightSleeve: make(768, 512),
        neckRib: make(512, 128),
        insideBack: make(768, 768),
      };
    }, []);

    const pieceTextures = useMemo(() => {
      const makeTex = (canvas: HTMLCanvasElement) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        return tex;
      };
      return {
        front: makeTex(pieceCanvases.front),
        back: makeTex(pieceCanvases.back),
        leftSleeve: makeTex(pieceCanvases.leftSleeve),
        rightSleeve: makeTex(pieceCanvases.rightSleeve),
        neckRib: makeTex(pieceCanvases.neckRib),
        insideBack: makeTex(pieceCanvases.insideBack),
      };
    }, [pieceCanvases]);

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL('image/png');
      },
      exportGLB: async () => {
        if (meshEngine === 'glb' && glbRef.current) {
          return exportGarmentToGLB(glbRef.current.root);
        }
        if (!builtRef.current) throw new Error('3D garment not ready');
        return exportGarmentToGLB(builtRef.current.root);
      },
    }));

    // Initialize Three.js WebGL scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || 500;
      const height = container.clientHeight || 600;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const threeScene = new THREE.Scene();
      sceneRef.current = threeScene;

      // Studio PMREM HDRI Environment
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      threeScene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
      camera.position.set(0, 0.04, 2.55);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 1.15;
      controls.maxDistance = 4.8;
      controls.target.set(0, 0.02, 0);
      controlsRef.current = controls;

      // Studio lights
      const hemi = new THREE.HemisphereLight(0xffffff, 0x263229, 0.65);
      threeScene.add(hemi);
      hemiLightRef.current = hemi;

      const keyLight = new THREE.DirectionalLight(0xfffcf5, 1.35);
      keyLight.position.set(1.8, 2.4, 2.8);
      keyLight.castShadow = true;
      threeScene.add(keyLight);
      keyLightRef.current = keyLight;

      const fillLight = new THREE.DirectionalLight(0xd9e8dc, 0.55);
      fillLight.position.set(-2.2, 0.8, 1.5);
      threeScene.add(fillLight);
      fillLightRef.current = fillLight;

      const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
      rimLight.position.set(0.2, 1.5, -2.5);
      threeScene.add(rimLight);

      // Materials
      const makeClothMat = (map: THREE.CanvasTexture, doubleSide = false) =>
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.88,
          metalness: 0.02,
          side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        });

      const mats: GarmentMaterials = {
        front: makeClothMat(pieceTextures.front, true),
        back: makeClothMat(pieceTextures.back, true),
        leftSleeve: makeClothMat(pieceTextures.leftSleeve, true),
        rightSleeve: makeClothMat(pieceTextures.rightSleeve, true),
        neckRib: makeClothMat(pieceTextures.neckRib, true),
        insideBack: makeClothMat(pieceTextures.insideBack, true),
        hanger: new THREE.MeshStandardMaterial({
          color: new THREE.Color('#f3f3f1'),
          roughness: 0.45,
          metalness: 0.05,
        }),
        hook: new THREE.MeshStandardMaterial({
          color: new THREE.Color('#c8cdd1'),
          roughness: 0.2,
          metalness: 0.9,
        }),
        neckLabel: new THREE.MeshStandardMaterial({
          color: new THREE.Color('#f5f5f3'),
          roughness: 0.75,
        }),
      };
      materialsRef.current = mats;

      let animId = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);

        if (targetCamPosRef.current) {
          camera.position.lerp(targetCamPosRef.current, 0.14);
          if (camera.position.distanceTo(targetCamPosRef.current) < 0.01) {
            camera.position.copy(targetCamPosRef.current);
            targetCamPosRef.current = null;
          }
        }

        controls.update();
        renderer.render(threeScene, camera);
      };
      animate();

      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          const h = entry.contentRect.height;
          if (w > 0 && h > 0) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          }
        }
      });
      ro.observe(container);

      return () => {
        cancelAnimationFrame(animId);
        ro.disconnect();
        controls.dispose();
        pmrem.dispose();
        envTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [pieceTextures]);

    const exactUploadedUrl = getExactCatalogGlbUrl(spec, uploadedGlbMap);
    const activeGlbUrl =
      customGlbUrl || exactUploadedUrl || publicCatalogGlbUrl || getBuiltinGlbUrl(spec);

    // Check if /models/glb/... exists on disk for the selected catalog item
    useEffect(() => {
      let cancelled = false;
      setPublicCatalogGlbUrl(null);
      checkPublicCatalogGlb(spec).then((found) => {
        if (!cancelled && found) {
          setPublicCatalogGlbUrl(found);
          setMeshEngine('glb');
        }
      });
      return () => {
        cancelled = true;
      };
    }, [spec]);

    // Rebuild parametric garment mesh when garmentId, wrinkles, or labelShape changes
    useEffect(() => {
      const threeScene = sceneRef.current;
      const mats = materialsRef.current;
      if (!threeScene || !mats) return;

      if (builtRef.current) {
        threeScene.remove(builtRef.current.root);
      }

      const wrinkleAmp = fabric.fabricWrinkles ? fabric.wrinkles : 0;
      const built = buildParametricGarment(spec, mats, wrinkleAmp, scene.labelShape);
      built.hangerGroup.visible = scene.showHanger && spec.kind === 'top';
      built.neckLabelMesh.visible = scene.neckLabel && spec.kind === 'top';
      const glbShowing = meshEngine === 'glb' && Boolean(activeGlbUrl);
      built.garmentGroup.visible = !glbShowing;
      built.root.visible = !glbShowing || Boolean(glbRef.current?.hasPatternSlots);
      threeScene.add(built.root);
      builtRef.current = built;
    }, [spec, fabric.fabricWrinkles, fabric.wrinkles, scene.labelShape, meshEngine, activeGlbUrl]);

    // Load .glb/.obj model when meshEngine === 'glb'
    useEffect(() => {
      const threeScene = sceneRef.current;
      const mats = materialsRef.current;
      if (!threeScene) return;

      if (glbRef.current) {
        threeScene.remove(glbRef.current.root);
        glbRef.current = null;
      }

      if (meshEngine !== 'glb' || !activeGlbUrl) {
        if (builtRef.current) {
          builtRef.current.root.visible = true;
          builtRef.current.garmentGroup.visible = true;
        }
        setGlbLoading(false);
        return;
      }

      let cancelled = false;
      setGlbLoading(true);
      const bumpCanvas = createFabricBumpCanvas(fabric.material, fabric.knitSize);
      const bumpTex = new THREE.CanvasTexture(bumpCanvas);
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(16, 20);

      loadSculptedGlbGarment(activeGlbUrl, fabric, bumpTex, mats)
        .then((loaded) => {
          if (cancelled) return;
          if (builtRef.current) {
            builtRef.current.garmentGroup.visible = false;
            builtRef.current.root.visible = loaded.hasPatternSlots;
          }
          threeScene.add(loaded.root);
          glbRef.current = loaded;
          rebuildGlbDecals(loaded, layers, () => setAsyncTick((t) => t + 1));
          setGlbLoading(false);
        })
        .catch(() => {
          if (!cancelled) {
            if (builtRef.current) {
              builtRef.current.root.visible = true;
              builtRef.current.garmentGroup.visible = true;
            }
            setGlbLoading(false);
          }
        });

      return () => {
        cancelled = true;
      };
    }, [meshEngine, activeGlbUrl]);

    // Sync fabric color/roughness & artwork decals onto active GLB mesh
    useEffect(() => {
      const loaded = glbRef.current;
      if (!loaded || meshEngine !== 'glb') return;
      const rough =
        fabric.material === 'Sport Knit'
          ? 0.62
          : fabric.material === 'Fleece / Terry'
            ? 0.96
            : 0.88;
      loaded.fabricMaterials.forEach((m) => {
        m.color.set(fabric.color);
        m.roughness = rough;
        m.bumpScale = fabric.texture * 0.012;
        m.needsUpdate = true;
      });
      rebuildGlbDecals(loaded, layers, () => setAsyncTick((t) => t + 1));
    }, [meshEngine, layers, fabric, asyncTick]);

    // Update texture canvases when layers or fabric color/wash/AO/brightness/contrast change
    useEffect(() => {
      const triggerAsync = () => setAsyncTick((t) => t + 1);
      renderPieceTexture(pieceCanvases.front, 'front', layers, fabric, {
        onAsyncImageLoad: triggerAsync,
      });
      renderPieceTexture(pieceCanvases.back, 'back', layers, fabric, {
        onAsyncImageLoad: triggerAsync,
      });
      renderPieceTexture(pieceCanvases.leftSleeve, 'leftSleeve', layers, fabric, {
        onAsyncImageLoad: triggerAsync,
      });
      renderPieceTexture(pieceCanvases.rightSleeve, 'rightSleeve', layers, fabric, {
        onAsyncImageLoad: triggerAsync,
      });
      renderPieceTexture(pieceCanvases.neckRib, 'neckRibFront', layers, fabric, {
        onAsyncImageLoad: triggerAsync,
      });
      renderPieceTexture(pieceCanvases.insideBack, 'backInside', layers, fabric, {
        isInside: true,
        onAsyncImageLoad: triggerAsync,
      });

      Object.values(pieceTextures).forEach((t) => {
        t.needsUpdate = true;
      });
    }, [layers, fabric, pieceCanvases, pieceTextures, asyncTick]);

    // Update fabric micro-knit bump map
    useEffect(() => {
      const mats = materialsRef.current;
      if (!mats) return;
      const bumpCanvas = createFabricBumpCanvas(fabric.material, fabric.knitSize);
      const bumpTex = new THREE.CanvasTexture(bumpCanvas);
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(16, 20);
      bumpTex.needsUpdate = true;

      const clothMats = [
        mats.front,
        mats.back,
        mats.leftSleeve,
        mats.rightSleeve,
        mats.neckRib,
        mats.insideBack,
      ];
      const scale = fabric.texture * 0.015;
      const rough =
        fabric.material === 'Sport Knit'
          ? 0.62
          : fabric.material === 'Fleece / Terry'
            ? 0.96
            : 0.88;
      clothMats.forEach((m) => {
        m.bumpMap = bumpTex;
        m.bumpScale = scale;
        m.roughness = rough;
        m.needsUpdate = true;
      });
      return () => {
        bumpTex.dispose();
      };
    }, [fabric.material, fabric.knitSize, fabric.texture]);

    // Update scene settings (HDRI, key light, hanger, label, autoRotate)
    useEffect(() => {
      const threeScene = sceneRef.current;
      const mats = materialsRef.current;
      const controls = controlsRef.current;
      const built = builtRef.current;
      if (!threeScene || !mats) return;

      threeScene.environmentIntensity = scene.studioHDRI ? scene.hdriIntensity * 0.8 : 0.15;
      threeScene.environmentRotation.y = (scene.hdriRotation * Math.PI) / 180;

      if (keyLightRef.current) {
        keyLightRef.current.intensity = fabric.keyLightIntensity * 1.25;
        const rad = (fabric.keyLightAngle * Math.PI) / 180;
        keyLightRef.current.position.set(Math.sin(rad) * 2.8, 2.3, Math.cos(rad) * 2.8);
      }

      mats.hanger.color.set(scene.hangerColor);
      mats.neckLabel.color.set(scene.labelColor);

      if (built) {
        built.hangerGroup.visible = scene.showHanger && spec.kind === 'top';
        built.neckLabelMesh.visible = scene.neckLabel && spec.kind === 'top';
      }

      if (controls) {
        controls.autoRotate = scene.autoRotate3D;
        controls.autoRotateSpeed = 1.8;
      }
    }, [scene, fabric.keyLightIntensity, fabric.keyLightAngle]);

    // Camera preset transitions
    const moveCameraTo = (preset: CameraPreset) => {
      onChangeCameraPreset(preset);
      const controls = controlsRef.current;
      if (controls) controls.target.set(0, 0.02, 0);
      if (preset === 'front') {
        targetCamPosRef.current = new THREE.Vector3(0, 0.04, 2.55);
      } else if (preset === 'back') {
        targetCamPosRef.current = new THREE.Vector3(0, 0.04, -2.55);
      } else {
        targetCamPosRef.current = new THREE.Vector3(2.55, 0.04, 0);
      }
    };

    const goboUrl = useMemo(() => {
      if (scene.backdropLight === 'Leaf shadows' || scene.backdropLight === 'Window blinds') {
        return createBackdropGoboDataUrl(scene.backdropLight, scene.invertLight);
      }
      return null;
    }, [scene.backdropLight, scene.invertLight]);

    const filteredModels = useMemo(() => {
      return GARMENT_CATALOG.filter((g) => {
        const catOk = modelCategory === 'All' || g.category === modelCategory;
        const genderOk = modelGender === 'all' || g.gender === modelGender;
        return catOk && genderOk;
      });
    }, [modelCategory, modelGender]);

    return (
      <section className="relative flex flex-col h-full min-w-0 bg-[#1a1d1e] border-r border-white/10 select-none overflow-hidden">
        {/* Pane Header */}
        <div className="h-10 shrink-0 px-3 flex items-center justify-between bg-[#1e2123] border-b border-white/10 z-20 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-semibold text-[#689777] whitespace-nowrap">
              3D Preview
            </span>
            {(activeGlbUrl || customGlbUrl) && (
              <div className="flex items-center bg-[#141617] border border-white/10 rounded-lg p-0.5 text-[10px] font-medium">
                <button
                  onClick={() => setMeshEngine('pattern')}
                  className={`px-2 py-0.5 rounded transition ${
                    meshEngine === 'pattern'
                      ? 'bg-[#2a2e30] text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Pattern 3D
                </button>
                <button
                  onClick={() => setMeshEngine('glb')}
                  className={`px-2 py-0.5 rounded transition ${
                    meshEngine === 'glb'
                      ? 'bg-[#567c62] text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {customGlbName ? `GLB: ${customGlbName.slice(0, 10)}` : 'Sculpted GLB'}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Gauge className="w-4 h-4 text-zinc-400" />
            <div className="flex items-center bg-[#141617] border border-white/10 rounded-lg p-0.5 text-xs font-medium">
              {(['front', 'back', 'side'] as const).map((preset) => {
                const active = cameraPreset === preset;
                return (
                  <button
                    key={preset}
                    onClick={() => moveCameraTo(preset)}
                    className={`px-2.5 py-1 rounded-md capitalize transition ${
                      active
                        ? 'bg-[#2a2e30] text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3D Viewport Stage */}
        <div className="relative flex-1 overflow-hidden">
          {/* Studio Backdrop */}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={{
              background: scene.studioBackdrop
                ? `radial-gradient(circle at 46% 42%, ${scene.backdropColor} 0%, #3d5241 68%, #2a392d 100%)`
                : '#191b1c',
              filter: `brightness(${scene.backdropBrightness}) contrast(${scene.backdropContrast})`,
            }}
          />

          {/* Soft Studio Spotlight / Gobo Leaf Shadows */}
          {scene.studioBackdrop && scene.backdropLight === 'Spotlight' && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: scene.invertLight
                  ? 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0.35), transparent 65%)'
                  : 'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.22), transparent 60%)',
              }}
            />
          )}

          {scene.studioBackdrop && goboUrl && (
            <img
              src={goboUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-85 mix-blend-multiply"
              style={{
                mixBlendMode: scene.invertLight ? 'screen' : 'multiply',
              }}
            />
          )}

          {/* Optional backdrop shadow behind garment */}
          {scene.studioBackdrop && scene.shadowOnBackdrop && (
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[52%] h-[62%] rounded-full pointer-events-none blur-2xl"
              style={{
                background: 'radial-gradient(circle, rgba(0,0,0,0.42) 0%, transparent 70%)',
                transform: 'translate(-42%, -45%)',
              }}
            />
          )}

          {/* Alignment Guides Overlay (if toggled) */}
          {showGuides && (
            <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
              <div className="w-px h-full bg-[#78ab89]/40" />
              <div className="absolute h-px w-full bg-[#78ab89]/40" />
            </div>
          )}

          {/* Three.js Canvas Mount */}
          <div ref={mountRef} className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing" />

          {glbLoading && (
            <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-[#1e2123]/90 border border-white/10 text-[11px] text-zinc-200">
              Loading sculpted GLB...
            </div>
          )}

          {/* Floating Top-Right Garment Selector Pill */}
          <div className="absolute top-3 right-3 z-20">
            <button
              onClick={() => setModelsOpen((o) => !o)}
              className="flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-2xl bg-[#272c29]/80 hover:bg-[#2f3532]/90 border border-white/12 backdrop-blur-md shadow-xl transition text-left"
            >
              <div className="w-8 h-8 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center text-[#78ab89]">
                <Shirt className="w-4 h-4" />
              </div>
              <div className="leading-tight pr-1">
                <div className="text-[11px] font-bold tracking-wide text-[#72a884] uppercase">
                  {spec.name}
                </div>
                <div className="text-[11px] text-zinc-200">{spec.subtitle}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-300" />
            </button>
          </div>

          {/* Garment Models Drawer / Modal */}
          {modelsOpen && (
            <div className="absolute inset-3 z-30 rounded-2xl bg-[#1e2123]/96 border border-white/15 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">
                    Models{' '}
                    <span className="text-xs font-normal text-zinc-400 ml-1">
                      {GARMENT_CATALOG.length} models (28 Men · 28 Women)
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {Object.keys(uploadedGlbMap).length > 0
                      ? `${Object.keys(uploadedGlbMap).length} custom GLB/OBJ files bound`
                      : '56 binary .glb garment models ready in public/models/glb/'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => glbBatchRef.current?.click()}
                    className="h-7 px-2.5 rounded-lg bg-[#2b3b30] hover:bg-[#34493b] border border-[#689777]/60 text-[#9ce0b2] text-[11px] font-medium flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Load 56 GLBs</span>
                  </button>
                  <input
                    ref={glbBatchRef}
                    type="file"
                    accept=".glb,.gltf,.txt,.obj"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length === 0) return;
                      const next: Record<string, string> = { ...uploadedGlbMap };
                      for (const f of files) {
                        const url = URL.createObjectURL(f);
                        next[f.name] = url;
                        const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
                        if (rel) {
                          const gIdx = rel.indexOf('glb/');
                          const tIdx = rel.indexOf('txt/');
                          if (gIdx >= 0) next[rel.slice(gIdx)] = url;
                          if (tIdx >= 0) next[rel.slice(tIdx)] = url;
                        }
                      }
                      setUploadedGlbMap(next);
                      setCustomGlbUrl(null);
                      setCustomGlbName(null);
                      setMeshEngine('glb');
                      e.target.value = '';
                    }}
                  />
                  <button
                    onClick={() => glbFileRef.current?.click()}
                    className="h-7 px-2.5 rounded-lg bg-[#26352b] hover:bg-[#2f4235] border border-[#689777]/40 text-[#86be98] text-[11px] font-medium flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Import .glb</span>
                  </button>
                  <input
                    ref={glbFileRef}
                    type="file"
                    accept=".glb,.gltf,.txt,.obj"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = URL.createObjectURL(f);
                      setCustomGlbUrl(url);
                      setCustomGlbName(f.name);
                      setMeshEngine('glb');
                      setModelsOpen(false);
                      e.target.value = '';
                    }}
                  />
                  <button
                    onClick={() => setModelsOpen(false)}
                    className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between gap-2 overflow-x-auto">
                <div className="flex items-center gap-1.5">
                  {(['All', 'T-shirts', 'Polo', 'Shirts', 'Hoodies', 'Motocross'] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        onClick={() => setModelCategory(cat)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                          modelCategory === cat
                            ? 'bg-[#5c8669] text-white'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center bg-[#141617] border border-white/10 rounded-lg p-0.5 text-[11px] font-medium shrink-0">
                  {(
                    [
                      ['all', 'All (56)'],
                      ['men', 'Men (28)'],
                      ['women', 'Women (28)'],
                    ] as const
                  ).map(([gid, label]) => (
                    <button
                      key={gid}
                      onClick={() => setModelGender(gid)}
                      className={`px-2 py-0.5 rounded transition ${
                        modelGender === gid
                          ? 'bg-[#5c8669] text-white'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 grid grid-cols-2 gap-2.5 overflow-y-auto">
                {filteredModels.map((g) => {
                  const active = g.id === spec.id;
                  const hasBoundGlb = Boolean(getExactCatalogGlbUrl(g, uploadedGlbMap));
                  return (
                    <button
                      key={g.id}
                      onClick={() => {
                        setCustomGlbUrl(null);
                        setCustomGlbName(null);
                        onSelectGarment(g.id);
                        if (hasBoundGlb) setMeshEngine('glb');
                        setModelsOpen(false);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#26352b] border-[#689777]'
                          : 'bg-[#25282a] border-white/8 hover:border-white/20'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#1a1d1e] flex flex-col items-center justify-center shrink-0 text-[#72a884]">
                        <Shirt className="w-4 h-4" />
                        <span className="text-[8px] font-mono text-zinc-400 leading-none mt-0.5">
                          #{String(g.indexNo).padStart(2, '0')}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-white truncate">
                            {g.name}
                          </span>
                          {hasBoundGlb && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[8px] font-semibold shrink-0">
                              GLB
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-400 truncate">{g.subtitle}</div>
                        <div className="text-[9px] text-[#72a884] mt-0.5 truncate">
                          {g.fabricPreset} · {g.vertices.toLocaleString()}v · {g.tier}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom-Left Live Preview Pill */}
          <div className="absolute bottom-3.5 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1e2220]/80 border border-white/10 backdrop-blur text-[11px] text-zinc-200 shadow">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live preview</span>
          </div>

          {/* Bottom-Center Reset View & Hanger Pill */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-[#202422]/88 border border-white/12 backdrop-blur-md shadow-2xl text-xs">
            <button
              onClick={() => moveCameraTo('front')}
              className="flex items-center gap-1.5 px-2.5 h-7 rounded-xl hover:bg-white/10 text-zinc-100 font-medium transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset view</span>
            </button>
            <div className="w-px h-4 bg-white/10" />
            <button
              onClick={() => setShowGuides((g) => !g)}
              title="Toggle center guide"
              className={`w-7 h-7 rounded-xl flex items-center justify-center transition ${
                showGuides ? 'bg-[#26352b] text-[#72a884]' : 'text-zinc-300 hover:bg-white/10'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleHanger}
              title="Toggle hanger"
              className={`w-8 h-7 rounded-xl flex items-center justify-center transition ${
                scene.showHanger
                  ? 'bg-[#28392e] text-[#78ab89]'
                  : 'text-zinc-400 hover:bg-white/10'
              }`}
            >
              {/* Hanger icon matching screenshot */}
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.8">
                <path d="M12 6a2 2 0 1 0-2-2c0 1.2 2 1.8 2 3.2V9" strokeLinecap="round" />
                <path d="M12 9 3.5 15.5A1.5 1.5 0 0 0 4.4 18h15.2a1.5 1.5 0 0 0 .9-2.5L12 9Z" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </section>
    );
  }
);

Preview3DPane.displayName = 'Preview3DPane';

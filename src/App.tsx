import React, { useCallback, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  CameraPreset,
  DesignLayer,
  FabricSettings,
  FACTORY_STUDIO_STATE,
  GARMENT_CATALOG,
  GarmentId,
  InspectorTab,
  PatternSide,
  SceneSettings,
  StudioState,
  ToolType,
  UnitType,
  ViewMode,
} from './types/studio';
import { TopBar } from './components/TopBar';
import { SewingPatternPane } from './components/SewingPatternPane';
import { Preview3DHandle, Preview3DPane } from './components/Preview3DPane';
import { InspectorPane } from './components/InspectorPane';
import { CaptionStylesSection } from './components/CaptionStylesSection';
import { CAPTION_STYLES, CaptionStylePreset } from './types/captions';
import { renderStyledCaptionDataUrl } from './utils/captionRenderer';
import { renderPieceTexture } from './utils/patternUVRenderer';

const STORAGE_KEY = 'blankbuilder_saved_defaults_v1';

function loadInitialState(): StudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioState;
      if (parsed && parsed.fabric && parsed.scene && Array.isArray(parsed.layers)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return structuredClone(FACTORY_STUDIO_STATE);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function App() {
  const [studio, setStudio] = useState<StudioState>(loadInitialState);
  const [history, setHistory] = useState<StudioState[]>([]);
  const [future, setFuture] = useState<StudioState[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [patternSide, setPatternSide] = useState<PatternSide>('outside');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('front');
  const [unit, setUnit] = useState<UnitType>('cm');
  const [tool, setTool] = useState<ToolType>('select');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('design');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [captionText, setCaptionText] = useState('MAKE EVERY WORD COUNT');
  const [selectedCaptionStyleId, setSelectedCaptionStyleId] = useState(CAPTION_STYLES[0].id);

  const previewRef = useRef<Preview3DHandle>(null);
  const openFileRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  }, []);

  const commitState = useCallback((updater: (prev: StudioState) => StudioState) => {
    setStudio((prev) => {
      const next = updater(prev);
      setHistory((h) => [...h.slice(-29), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [studio, ...f]);
    setStudio(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, studio]);
    setStudio(next);
  };

  const spec = useMemo(
    () => GARMENT_CATALOG.find((g) => g.id === studio.garmentId) || GARMENT_CATALOG[0],
    [studio.garmentId]
  );

  const handleUpdateFabric = (patch: Partial<FabricSettings>) => {
    commitState((s) => ({ ...s, fabric: { ...s.fabric, ...patch } }));
  };

  const handleUpdateScene = (patch: Partial<SceneSettings>) => {
    commitState((s) => ({ ...s, scene: { ...s.scene, ...patch } }));
  };

  const handleUpdateLayer = (id: string, patch: Partial<DesignLayer>) => {
    setStudio((s) => ({
      ...s,
      layers: s.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const handleDeleteLayer = (id: string) => {
    commitState((s) => ({
      ...s,
      layers: s.layers.filter((l) => l.id !== id),
    }));
    if (selectedLayerId === id) setSelectedLayerId(null);
  };

  const handleAddImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 1;
        const id = `layer-img-${Date.now()}`;
        const newLayer: DesignLayer = {
          id,
          name: file.name.replace(/\.[^/.]+$/, ''),
          type: 'image',
          side: patternSide,
          pieceId: patternSide === 'inside' ? 'backInside' : 'front',
          visible: true,
          x: 0.5,
          y: 0.38,
          width: 0.45,
          aspect,
          rotation: 0,
          opacity: 1,
          imageUrl: url,
        };
        commitState((s) => ({ ...s, layers: [...s.layers, newLayer] }));
        setSelectedLayerId(id);
        notify(`Added "${newLayer.name}"`);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const handleAddTextLayer = () => {
    const id = `layer-txt-${Date.now()}`;
    const newLayer: DesignLayer = {
      id,
      name: 'NEW PRINT',
      type: 'text',
      side: patternSide,
      pieceId: patternSide === 'inside' ? 'backInside' : 'front',
      visible: true,
      x: 0.5,
      y: 0.45,
      width: 0.5,
      aspect: 0.28,
      rotation: 0,
      opacity: 1,
      text: 'NEW PRINT',
      color: '#ffffff',
      bold: true,
      italic: false,
      fontFamily: 'Inter, sans-serif',
    };
    commitState((s) => ({ ...s, layers: [...s.layers, newLayer] }));
    setSelectedLayerId(id);
  };

  const handleAddShapeLayer = () => {
    const id = `layer-shape-${Date.now()}`;
    const newLayer: DesignLayer = {
      id,
      name: 'Rectangle',
      type: 'shape',
      side: patternSide,
      pieceId: patternSide === 'inside' ? 'backInside' : 'front',
      visible: true,
      x: 0.5,
      y: 0.52,
      width: 0.3,
      aspect: 1,
      rotation: 0,
      opacity: 1,
      shapeKind: 'rect',
      color: '#ffffff',
    };
    commitState((s) => ({ ...s, layers: [...s.layers, newLayer] }));
    setSelectedLayerId(id);
  };

  const handleApplyCaptionStyle = (
    preset: CaptionStylePreset,
    customText: string,
    uppercase: boolean,
    letterSpacing: number
  ) => {
    const dataUrl = renderStyledCaptionDataUrl({
      text: customText,
      preset,
      uppercaseOverride: uppercase,
      letterSpacing,
    });
    const captionLayerId = 'layer-styled-caption';
    const nextLayer: DesignLayer = {
      id: captionLayerId,
      name: `Caption: ${preset.name}`,
      type: 'image',
      side: 'outside',
      pieceId: 'front',
      visible: true,
      x: 0.5,
      y: 0.36,
      width: 0.56,
      aspect: 560 / 1024,
      rotation: 0,
      opacity: 1,
      imageUrl: dataUrl,
    };
    commitState((s) => {
      const exists = s.layers.some((l) => l.id === captionLayerId);
      return {
        ...s,
        layers: exists
          ? s.layers.map((l) => (l.id === captionLayerId ? nextLayer : l))
          : [...s.layers, nextLayer],
      };
    });
    setSelectedCaptionStyleId(preset.id);
    setSelectedLayerId(captionLayerId);
    notify(`Applied "${preset.name}" caption style to front chest`);
  };

  const handleSaveAsDefault = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(studio));
      notify('Saved current workspace as defaults');
    } catch {
      notify('Could not save defaults');
    }
  };

  const handleResetSavedDefaults = () => {
    commitState(() => loadInitialState());
    notify('Reset to saved defaults');
  };

  const handleRestoreFactory = () => {
    localStorage.removeItem(STORAGE_KEY);
    commitState(() => structuredClone(FACTORY_STUDIO_STATE));
    notify('Restored factory settings');
  };

  const handleSnapshot3D = () => {
    const url = previewRef.current?.captureSnapshot();
    if (url) {
      downloadDataUrl(url, `${spec.id}-3d-render.png`);
      notify('Exported 3D studio snapshot (PNG)');
    }
  };

  const handleExportGLB = async () => {
    try {
      const blob = await previewRef.current?.exportGLB();
      if (blob) {
        downloadBlob(blob, `${spec.id}-parametric.glb`);
        notify('Exported parametric 3D model (.glb)');
      }
    } catch {
      notify('Failed to export GLB');
    }
  };

  const handleExportPrintFiles = () => {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 2000;
    renderPieceTexture(c, 'front', studio.layers, studio.fabric);
    downloadDataUrl(c.toDataURL('image/png'), `front_${spec.bodyWidthCm}x${spec.bodyLengthCm}cm.png`);
    notify('Exported front print file (PNG)');
  };

  const handleExportPatternSVG = () => {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1000" viewBox="0 0 140 100">
  <rect width="140" height="100" fill="#ffffff"/>
  <rect x="10" y="20" width="${spec.bodyWidthCm}" height="${spec.bodyLengthCm}" fill="none" stroke="#111" stroke-width="0.4"/>
  <text x="${10 + spec.bodyWidthCm / 2}" y="${24 + spec.bodyLengthCm}" font-size="3" text-anchor="middle" font-family="sans-serif">Front (${spec.bodyWidthCm} x ${spec.bodyLengthCm} cm · cut 1)</text>
  <rect x="${20 + spec.bodyWidthCm}" y="20" width="${spec.bodyWidthCm}" height="${spec.bodyLengthCm}" fill="none" stroke="#111" stroke-width="0.4"/>
  <text x="${20 + spec.bodyWidthCm * 1.5}" y="${24 + spec.bodyLengthCm}" font-size="3" text-anchor="middle" font-family="sans-serif">Back (${spec.bodyWidthCm} x ${spec.bodyLengthCm} cm · cut 1)</text>
</svg>`;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${spec.id}-pattern.svg`);
    notify('Exported sewing pattern sheet (SVG)');
  };

  const handleSaveProject = () => {
    downloadBlob(
      new Blob([JSON.stringify(studio, null, 2)], { type: 'application/json' }),
      'blankbuilder-project.json'
    );
    notify('Project saved (.json)');
  };

  const handleOpenProjectFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as StudioState;
        if (parsed && parsed.fabric && parsed.scene && Array.isArray(parsed.layers)) {
          commitState(() => parsed);
          notify(`Loaded ${file.name}`);
        }
      } catch {
        notify('Invalid project JSON file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#1b1d1e] text-[#e8ecef]">
      <TopBar
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNewProject={handleRestoreFactory}
        onOpenProject={() => openFileRef.current?.click()}
        onSaveProject={handleSaveProject}
        onSnapshot3D={handleSnapshot3D}
        onExportGLB={handleExportGLB}
        onExportPrintFiles={handleExportPrintFiles}
        onExportPatternSVG={handleExportPatternSVG}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <input
        ref={openFileRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleOpenProjectFile(f);
          e.target.value = '';
        }}
      />

      {/* Main 3-Pane Workspace */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left: 2D Sewing Pattern OR Caption Styles Browser */}
        {(viewMode === 'split' || viewMode === 'pattern') && (
          <div className={viewMode === 'pattern' ? 'flex-1 min-w-0' : 'w-[36%] min-w-[290px]'}>
            <SewingPatternPane
              spec={spec}
              side={patternSide}
              onChangeSide={setPatternSide}
              unit={unit}
              onChangeUnit={setUnit}
              tool={tool}
              onChangeTool={setTool}
              layers={studio.layers}
              selectedLayerId={selectedLayerId}
              onSelectLayer={setSelectedLayerId}
              onUpdateLayer={handleUpdateLayer}
              onAddImageFile={handleAddImageFile}
              onAddTextLayer={handleAddTextLayer}
              onAddShapeLayer={handleAddShapeLayer}
              fabric={studio.fabric}
              showMarkings={studio.scene.patternMarkings}
              isDark={isDark}
            />
          </div>
        )}

        {viewMode === 'captions' && (
          <div className="w-[46%] min-w-[360px] border-r border-white/10">
            <CaptionStylesSection
              captionText={captionText}
              onChangeCaptionText={setCaptionText}
              selectedStyleId={selectedCaptionStyleId}
              onSelectStyle={(p) => setSelectedCaptionStyleId(p.id)}
              onApplyToGarment={handleApplyCaptionStyle}
            />
          </div>
        )}

        {/* Center: 3D Preview */}
        {(viewMode === 'split' || viewMode === '3d' || viewMode === 'captions') && (
          <div className={viewMode === '3d' ? 'flex-1 min-w-0' : 'flex-1 min-w-[300px]'}>
            <Preview3DPane
              ref={previewRef}
              spec={spec}
              onSelectGarment={(id: GarmentId) =>
                commitState((s) => ({ ...s, garmentId: id }))
              }
              layers={studio.layers}
              fabric={studio.fabric}
              scene={studio.scene}
              onToggleHanger={() =>
                handleUpdateScene({ showHanger: !studio.scene.showHanger })
              }
              cameraPreset={cameraPreset}
              onChangeCameraPreset={setCameraPreset}
            />
          </div>
        )}

        {/* Right: Design, Scene & Captions Inspector */}
        <InspectorPane
          tab={inspectorTab}
          onChangeTab={setInspectorTab}
          spec={spec}
          layers={studio.layers}
          selectedLayerId={selectedLayerId}
          onSelectLayer={setSelectedLayerId}
          onUpdateLayer={handleUpdateLayer}
          onDeleteLayer={handleDeleteLayer}
          onAddTextLayer={handleAddTextLayer}
          onAddImageFile={handleAddImageFile}
          fabric={studio.fabric}
          onUpdateFabric={handleUpdateFabric}
          scene={studio.scene}
          onUpdateScene={handleUpdateScene}
          onResetSavedDefaults={handleResetSavedDefaults}
          onSaveAsDefault={handleSaveAsDefault}
          onRestoreFactory={handleRestoreFactory}
          captionText={captionText}
          onChangeCaptionText={setCaptionText}
          selectedCaptionStyleId={selectedCaptionStyleId}
          onSelectCaptionStyle={(p) => setSelectedCaptionStyleId(p.id)}
          onApplyCaptionStyle={handleApplyCaptionStyle}
        />
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#25332a] border border-[#5c8669] text-xs font-medium text-[#b5dec2] shadow-2xl">
          {toast}
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#1f2224] border border-white/15 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Studio Guide</h3>
              <button
                onClick={() => setHelpOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs text-zinc-300 space-y-2 leading-relaxed">
              <li>
                <strong className="text-[#72a884]">2D Sewing Pattern:</strong> Drag artwork on
                pattern pieces to reposition live on the 3D garment. Switch between{' '}
                <em>Outside (6 pieces)</em> and <em>Inside (9 pieces)</em>.
              </li>
              <li>
                <strong className="text-[#72a884]">3D Preview:</strong> Drag to orbit 360°, scroll
                to zoom, or use <em>Front / Back / Side</em> presets. Click the top-right model
                pill to switch between procedural garments.
              </li>
              <li>
                <strong className="text-[#72a884]">Exports:</strong> Use <em>Export</em> to
                download PNG renders, real-size front print PNGs, SVG pattern sheets, or
                procedural <code>.glb</code> 3D models.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#1f2224] border border-white/15 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Local Studio Mode</h3>
              <button
                onClick={() => setLoginOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              All design tools, 3D parametric models, default presets, and exports (PNG, SVG, GLB)
              run directly in your browser without requiring an account.
            </p>
            <button
              onClick={() => setLoginOpen(false)}
              className="w-full h-9 rounded-xl bg-[#5c8669] hover:bg-[#689777] text-xs font-semibold text-white transition"
            >
              Continue designing
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

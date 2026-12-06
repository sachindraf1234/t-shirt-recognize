import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Pipette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  BACKDROP_SWATCHES,
  BackdropLightType,
  DesignLayer,
  FABRIC_SWATCHES,
  FabricSettings,
  GarmentSpec,
  HANGER_SWATCHES,
  InspectorTab,
  LABEL_SWATCHES,
  LabelShapeType,
  MaterialType,
  PieceId,
  SceneSettings,
  WashType,
} from '../types/studio';
import { canvasToDataUrl, getBrandMarkCanvas, getBuildItCanvas } from '../utils/artworkGenerator';
import { CaptionStylePreset } from '../types/captions';
import { CaptionStylesSection } from './CaptionStylesSection';

interface InspectorPaneProps {
  tab: InspectorTab;
  onChangeTab: (t: InspectorTab) => void;
  spec: GarmentSpec;
  layers: DesignLayer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<DesignLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onAddTextLayer: () => void;
  onAddImageFile: (file: File) => void;
  fabric: FabricSettings;
  onUpdateFabric: (patch: Partial<FabricSettings>) => void;
  scene: SceneSettings;
  onUpdateScene: (patch: Partial<SceneSettings>) => void;
  onResetSavedDefaults: () => void;
  onSaveAsDefault: () => void;
  onRestoreFactory: () => void;
  captionText: string;
  onChangeCaptionText: (t: string) => void;
  selectedCaptionStyleId: string;
  onSelectCaptionStyle: (preset: CaptionStylePreset) => void;
  onApplyCaptionStyle: (
    preset: CaptionStylePreset,
    customText: string,
    uppercase: boolean,
    letterSpacing: number
  ) => void;
}

const SageToggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-5.5 rounded-full transition-colors duration-150 shrink-0 ${
      checked ? 'bg-[#5c8669]' : 'bg-[#3b3f43]'
    }`}
  >
    <span
      className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform duration-150 ${
        checked ? 'translate-x-4.5' : 'translate-x-0'
      }`}
    />
  </button>
);

const SageSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, displayValue, onChange }) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="grid grid-cols-[106px_1fr_42px] items-center gap-2.5 py-1.5">
      <span className="text-[12px] text-zinc-200 leading-tight">{label}</span>
      <div className="relative flex items-center h-4">
        {/* Track: sage green on left, crisp white on right (matching screenshots!) */}
        <div className="w-full h-1.5 rounded-full bg-white overflow-hidden pointer-events-none">
          <div className="h-full bg-[#5b8569]" style={{ width: `${pct}%` }} />
        </div>
        {/* Visual thumb */}
        <div
          className="absolute w-3.5 h-3.5 rounded-full bg-[#669475] shadow border border-white/20 pointer-events-none -translate-x-1/2"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange( parseFloat(e.target.value) )}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      <span className="text-[12px] text-zinc-300 text-right tabular-nums">{displayValue}</span>
    </div>
  );
};

const SwatchGrid: React.FC<{
  swatches: string[];
  value: string;
  onChange: (hex: string) => void;
}> = ({ swatches, value, onChange }) => {
  const pickerRef = useRef<HTMLInputElement>(null);

  const handleEyedropper = async () => {
    const Win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (Win.EyeDropper) {
      try {
        const res = await new Win.EyeDropper().open();
        onChange(res.sRGBHex);
        return;
      } catch {
        // user cancelled
      }
    }
    pickerRef.current?.click();
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {swatches.map((hex, i) => {
        const active = value.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={`${hex}-${i}`}
            type="button"
            onClick={() => onChange(hex)}
            style={{ backgroundColor: hex }}
            className={`w-7 h-7 rounded-full transition border border-white/15 ${
              active
                ? 'ring-2 ring-[#72a884] ring-offset-2 ring-offset-[#1f2224] scale-105'
                : 'hover:scale-105'
            }`}
            title={hex}
          />
        );
      })}

      {/* Rainbow Color Wheel */}
      <button
        type="button"
        onClick={() => pickerRef.current?.click()}
        title="Custom color"
        className="w-7 h-7 rounded-full border border-white/20 hover:scale-105 transition"
        style={{
          background:
            'conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #5ac8fa, #007aff, #af52de, #ff2d55, #ff3b30)',
        }}
      />
      <input
        ref={pickerRef}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
      />

      {/* Eyedropper button */}
      <button
        type="button"
        onClick={handleEyedropper}
        title="Pick color"
        className="w-7 h-7 rounded-full border border-dashed border-white/25 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/50 transition"
      >
        <Pipette className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const InspectorPane: React.FC<InspectorPaneProps> = ({
  tab,
  onChangeTab,
  spec,
  layers,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayer,
  onDeleteLayer,
  onAddTextLayer,
  onAddImageFile,
  fabric,
  onUpdateFabric,
  scene,
  onUpdateScene,
  onResetSavedDefaults,
  onSaveAsDefault,
  onRestoreFactory,
  captionText,
  onChangeCaptionText,
  selectedCaptionStyleId,
  onSelectCaptionStyle,
  onApplyCaptionStyle,
}) => {
  const [keyLightOpen, setKeyLightOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const buildItThumb = useMemo(() => canvasToDataUrl(getBuildItCanvas('#26292b')), []);
  const brandThumb = useMemo(() => canvasToDataUrl(getBrandMarkCanvas('#26292b')), []);

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) || null,
    [layers, selectedLayerId]
  );

  const DefaultSettingsCard = (
    <div className="mt-4 p-3 rounded-2xl border border-white/10 bg-[#1c1f21]">
      <div className="text-[12px] font-semibold text-zinc-100 mb-2.5">Default settings</div>
      <button
        onClick={onResetSavedDefaults}
        className="w-full h-9 rounded-xl border border-white/12 bg-[#232628] hover:bg-[#2b2f32] text-xs font-medium text-zinc-100 flex items-center justify-center gap-2 transition mb-2"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset to saved defaults</span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onSaveAsDefault}
          className="py-2.5 px-2 rounded-xl bg-[#25332a] hover:bg-[#2d3e33] border border-[#3c5644]/50 text-[#74a985] text-[11px] font-medium flex flex-col items-center justify-center gap-1 transition"
        >
          <Bookmark className="w-4 h-4" />
          <span>Save as default</span>
        </button>
        <button
          onClick={onRestoreFactory}
          className="py-2.5 px-2 rounded-xl bg-[#232628] hover:bg-[#2b2f32] border border-white/10 text-zinc-300 text-[11px] font-medium flex flex-col items-center justify-center gap-1 transition leading-tight text-center"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Restore factory settings</span>
        </button>
      </div>
    </div>
  );

  return (
    <aside className="w-[310px] xl:w-[330px] shrink-0 h-full flex flex-col bg-[#1e2123] select-none overflow-hidden">
      {/* Design / Scene / Captions Tab Bar */}
      <div className="h-10 shrink-0 grid grid-cols-3 border-b border-white/10 bg-[#1e2123]">
        {(
          [
            ['design', 'Design'],
            ['scene', 'Scene'],
            ['captions', 'Captions'],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => onChangeTab(id)}
              className={`relative text-[13px] font-medium transition ${
                active ? 'text-[#6fa180]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6fa180]" />
              )}
            </button>
          );
        })}
      </div>

      {tab === 'captions' ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <CaptionStylesSection
            compact
            captionText={captionText}
            onChangeCaptionText={onChangeCaptionText}
            selectedStyleId={selectedCaptionStyleId}
            onSelectStyle={onSelectCaptionStyle}
            onApplyToGarment={onApplyCaptionStyle}
          />
        </div>
      ) : (
      /* Scrollable Inspector Body */
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4">
        {tab === 'design' ? (
          <>
            {/* Layers Section */}
            <div>
              <div className="flex items-center justify-between mb-2 relative">
                <span className="text-[13px] font-semibold text-white">Layers</span>
                <button
                  onClick={() => setAddMenuOpen((o) => !o)}
                  title="Add layer"
                  className="w-6 h-6 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-300 transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
                {addMenuOpen && (
                  <div className="absolute right-0 top-7 w-40 bg-[#25282a] border border-white/15 rounded-xl shadow-xl py-1 z-30 text-xs">
                    <button
                      onClick={() => {
                        setAddMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-white/10 text-zinc-100"
                    >
                      + Upload Image
                    </button>
                    <button
                      onClick={() => {
                        setAddMenuOpen(false);
                        onAddTextLayer();
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-white/10 text-zinc-100"
                    >
                      + Add Text
                    </button>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onAddImageFile(f);
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="space-y-1.5">
                {layers.map((layer) => {
                  const selected = layer.id === selectedLayerId;
                  const thumb =
                    layer.builtinKind === 'build-it'
                      ? buildItThumb
                      : layer.builtinKind === 'brand-mark'
                        ? brandThumb
                        : layer.imageUrl;

                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`group flex items-center gap-2.5 px-2 py-1.5 rounded-xl cursor-pointer transition border ${
                        selected
                          ? 'bg-[#26332a]/70 border-[#5c8669]/60'
                          : 'bg-transparent border-transparent hover:bg-white/5'
                      }`}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateLayer(layer.id, { visible: !layer.visible });
                        }}
                        className="text-[#6ea280] hover:text-white transition"
                        title={layer.visible ? 'Hide layer' : 'Show layer'}
                      >
                        {layer.visible ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-zinc-500" />
                        )}
                      </button>

                      {/* White square thumbnail box matching screenshots */}
                      <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center overflow-hidden shrink-0 p-1">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[11px] font-bold text-zinc-800 truncate">
                            {layer.type === 'text' ? 'Aa' : '■'}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-medium text-zinc-100 truncate">
                          {layer.name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {layer.type}
                          {layer.side === 'inside' ? ' · inside' : ''}
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteLayer(layer.id);
                        }}
                        title="Delete layer"
                        className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-400 p-1 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Quick properties for selected layer */}
              {selectedLayer && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-[#25282a] border border-white/10 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#72a884]">
                      Selected: {selectedLayer.name}
                    </span>
                    <select
                      value={selectedLayer.pieceId}
                      onChange={(e) => {
                        const pid = e.target.value as PieceId;
                        onUpdateLayer(selectedLayer.id, {
                          pieceId: pid,
                          side: pid === 'backInside' || pid === 'frontInside' ? 'inside' : 'outside',
                        });
                      }}
                      className="bg-[#1b1d1e] border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-zinc-200"
                    >
                      <option value="front">Front</option>
                      <option value="back">Back</option>
                      <option value="leftSleeve">Left sleeve</option>
                      <option value="rightSleeve">Right sleeve</option>
                      <option value="backInside">Back · inside</option>
                    </select>
                  </div>

                  {selectedLayer.type === 'text' && (
                    <input
                      type="text"
                      value={selectedLayer.text || ''}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          text: e.target.value,
                          name: e.target.value || 'Text',
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-[#1a1d1e] border border-white/10 text-zinc-100 text-xs"
                    />
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-between text-[11px] text-zinc-300">
                      <span>Scale</span>
                      <input
                        type="range"
                        min={0.1}
                        max={0.95}
                        step={0.02}
                        value={selectedLayer.width}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, {
                            width: parseFloat(e.target.value),
                          })
                        }
                        className="w-16 accent-[#5c8669]"
                      />
                    </label>
                    <label className="flex items-center justify-between text-[11px] text-zinc-300">
                      <span>Tint</span>
                      <input
                        type="color"
                        value={selectedLayer.color || '#ffffff'}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, { color: e.target.value })
                        }
                        className="w-6 h-5 rounded bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="text-[13px] font-semibold text-white">Fabric</div>
              <div className="text-[11px] font-medium text-zinc-300 mt-1">{spec.name}</div>
              <div className="text-[10px] font-semibold tracking-wider text-[#689777] uppercase mb-3">
                {spec.subtitle}
              </div>

              <SwatchGrid
                swatches={FABRIC_SWATCHES}
                value={fabric.color}
                onChange={(color) => onUpdateFabric({ color })}
              />

              {/* Colour Solid | Gradient */}
              <div className="flex items-center justify-between mt-3.5">
                <span className="text-[12px] text-zinc-200">Colour</span>
                <div className="flex items-center bg-[#151718] border border-white/10 rounded-lg p-0.5 text-xs">
                  <button
                    onClick={() => onUpdateFabric({ gradientEnabled: false })}
                    className={`px-2.5 py-1 rounded-md transition ${
                      !fabric.gradientEnabled
                        ? 'bg-[#2a2e30] text-white font-medium'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Solid
                  </button>
                  <button
                    onClick={() => onUpdateFabric({ gradientEnabled: true })}
                    className={`px-2.5 py-1 rounded-md transition ${
                      fabric.gradientEnabled
                        ? 'bg-[#2a2e30] text-white font-medium'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Gradient
                  </button>
                </div>
              </div>

              {fabric.gradientEnabled && (
                <div className="mt-2 p-2.5 rounded-xl bg-[#25282a] border border-white/10 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">Second colour</span>
                  <input
                    type="color"
                    value={fabric.gradientColor2}
                    onChange={(e) => onUpdateFabric({ gradientColor2: e.target.value })}
                    className="w-7 h-6 rounded cursor-pointer bg-transparent border-0"
                  />
                </div>
              )}

              {/* Wash dropdown */}
              <div className="flex items-center justify-between mt-2.5">
                <span className="text-[12px] text-zinc-200">Wash</span>
                <div className="relative w-36">
                  <select
                    value={fabric.wash}
                    onChange={(e) => onUpdateFabric({ wash: e.target.value as WashType })}
                    className="w-full h-8 pl-3 pr-7 rounded-lg bg-[#191b1c] border border-white/12 text-xs text-zinc-100 appearance-none cursor-pointer"
                  >
                    <option value="None">None</option>
                    <option value="Vintage Wash">Vintage Wash</option>
                    <option value="Enzyme Wash">Enzyme Wash</option>
                    <option value="Acid Wash">Acid Wash</option>
                  </select>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Appearance Section */}
            <div className="border-t border-white/10 pt-3 space-y-2">
              <div className="text-[13px] font-semibold text-white">Appearance</div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-200">Material</span>
                <div className="relative w-40">
                  <select
                    value={fabric.material}
                    onChange={(e) =>
                      onUpdateFabric({ material: e.target.value as MaterialType })
                    }
                    className="w-full h-8 pl-3 pr-7 rounded-lg bg-[#191b1c] border border-white/12 text-xs text-zinc-100 appearance-none cursor-pointer"
                  >
                    <option value="Cotton">Cotton</option>
                    <option value="Heavy Cotton">Heavy Cotton</option>
                    <option value="Interlock">Interlock</option>
                    <option value="Sport Knit">Sport Knit</option>
                    <option value="Piqué">Piqué</option>
                    <option value="Fleece / Terry">Fleece / Terry</option>
                  </select>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Fold shadows (AO)</span>
                <SageToggle
                  checked={fabric.foldShadowsAO}
                  onChange={(v) => onUpdateFabric({ foldShadowsAO: v })}
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Fabric wrinkles</span>
                <SageToggle
                  checked={fabric.fabricWrinkles}
                  onChange={(v) => onUpdateFabric({ fabricWrinkles: v })}
                />
              </div>

              <SageSlider
                label="Wrinkles"
                value={fabric.wrinkles}
                min={0}
                max={1}
                step={0.05}
                displayValue={fabric.wrinkles.toFixed(1)}
                onChange={(v) => onUpdateFabric({ wrinkles: v })}
              />
              <SageSlider
                label="Texture"
                value={fabric.texture}
                min={0}
                max={1}
                step={0.05}
                displayValue={fabric.texture.toFixed(1)}
                onChange={(v) => onUpdateFabric({ texture: v })}
              />
              <SageSlider
                label="Knit size"
                value={fabric.knitSize}
                min={1}
                max={6}
                step={1}
                displayValue={`×${fabric.knitSize}`}
                onChange={(v) => onUpdateFabric({ knitSize: v })}
              />
              <SageSlider
                label="Brightness"
                value={fabric.brightness}
                min={0.5}
                max={1.5}
                step={0.02}
                displayValue={fabric.brightness.toFixed(2)}
                onChange={(v) => onUpdateFabric({ brightness: v })}
              />
              <SageSlider
                label="Contrast"
                value={fabric.contrast}
                min={0.5}
                max={1.5}
                step={0.02}
                displayValue={fabric.contrast.toFixed(2)}
                onChange={(v) => onUpdateFabric({ contrast: v })}
              />
            </div>

            {/* Key Light Collapsible */}
            <div className="border-t border-white/10 pt-2.5">
              <button
                onClick={() => setKeyLightOpen((o) => !o)}
                className="w-full flex items-center justify-between py-1 text-[13px] font-semibold text-white hover:text-[#72a884] transition"
              >
                <span>Key light</span>
                <ChevronRight
                  className={`w-4 h-4 text-zinc-400 transition-transform ${
                    keyLightOpen ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {keyLightOpen && (
                <div className="pt-1 space-y-1">
                  <SageSlider
                    label="Intensity"
                    value={fabric.keyLightIntensity}
                    min={0.2}
                    max={2.0}
                    step={0.05}
                    displayValue={fabric.keyLightIntensity.toFixed(2)}
                    onChange={(v) => onUpdateFabric({ keyLightIntensity: v })}
                  />
                  <SageSlider
                    label="Angle"
                    value={fabric.keyLightAngle}
                    min={-180}
                    max={180}
                    step={5}
                    displayValue={`${fabric.keyLightAngle}°`}
                    onChange={(v) => onUpdateFabric({ keyLightAngle: v })}
                  />
                </div>
              )}
            </div>

            {DefaultSettingsCard}
          </>
        ) : (
          /* SCENE TAB (matching t shirt 4.png + t shrit 5.jpg) */
          <>
            <div className="space-y-2">
              <div className="text-[13px] font-semibold text-white">Backdrop</div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Studio HDRI</span>
                <SageToggle
                  checked={scene.studioHDRI}
                  onChange={(v) => onUpdateScene({ studioHDRI: v })}
                />
              </div>

              <SageSlider
                label="HDRI intensity"
                value={scene.hdriIntensity}
                min={0}
                max={2}
                step={0.05}
                displayValue={scene.hdriIntensity.toFixed(2)}
                onChange={(v) => onUpdateScene({ hdriIntensity: v })}
              />
              <SageSlider
                label="HDRI rotation"
                value={scene.hdriRotation}
                min={0}
                max={360}
                step={1}
                displayValue={`${scene.hdriRotation}°`}
                onChange={(v) => onUpdateScene({ hdriRotation: v })}
              />

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Studio backdrop</span>
                <SageToggle
                  checked={scene.studioBackdrop}
                  onChange={(v) => onUpdateScene({ studioBackdrop: v })}
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Shadow on the backdrop</span>
                <SageToggle
                  checked={scene.shadowOnBackdrop}
                  onChange={(v) => onUpdateScene({ shadowOnBackdrop: v })}
                />
              </div>

              <div className="pt-1 pb-1">
                <SwatchGrid
                  swatches={BACKDROP_SWATCHES}
                  value={scene.backdropColor}
                  onChange={(backdropColor) => onUpdateScene({ backdropColor })}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[12px] text-zinc-200">Backdrop light</span>
                <div className="relative w-36">
                  <select
                    value={scene.backdropLight}
                    onChange={(e) =>
                      onUpdateScene({
                        backdropLight: e.target.value as BackdropLightType,
                      })
                    }
                    className="w-full h-8 pl-3 pr-7 rounded-lg bg-[#191b1c] border border-white/12 text-xs text-zinc-100 appearance-none cursor-pointer"
                  >
                    <option value="Leaf shadows">Leaf shadows</option>
                    <option value="Window blinds">Window blinds</option>
                    <option value="Spotlight">Spotlight</option>
                    <option value="Soft studio">Soft studio</option>
                    <option value="None">None</option>
                  </select>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-zinc-200">Invert light</span>
                <SageToggle
                  checked={scene.invertLight}
                  onChange={(v) => onUpdateScene({ invertLight: v })}
                />
              </div>

              <SageSlider
                label="Backdrop brightness"
                value={scene.backdropBrightness}
                min={0.5}
                max={1.5}
                step={0.02}
                displayValue={scene.backdropBrightness.toFixed(2)}
                onChange={(v) => onUpdateScene({ backdropBrightness: v })}
              />
              <SageSlider
                label="Backdrop contrast"
                value={scene.backdropContrast}
                min={0.5}
                max={1.5}
                step={0.02}
                displayValue={scene.backdropContrast.toFixed(2)}
                onChange={(v) => onUpdateScene({ backdropContrast: v })}
              />
            </div>

            {/* Hanger Section */}
            <div className="border-t border-white/10 pt-3 space-y-2.5">
              <div className="text-[13px] font-semibold text-white">Hanger</div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-200">Show hanger</span>
                <SageToggle
                  checked={scene.showHanger}
                  onChange={(v) => onUpdateScene({ showHanger: v })}
                />
              </div>

              <SwatchGrid
                swatches={HANGER_SWATCHES}
                value={scene.hangerColor}
                onChange={(hangerColor) => onUpdateScene({ hangerColor })}
              />
            </div>

            {/* Details Section */}
            <div className="border-t border-white/10 pt-3 space-y-2.5">
              <div className="text-[13px] font-semibold text-white">Details</div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-200">Neck label</span>
                <SageToggle
                  checked={scene.neckLabel}
                  onChange={(v) => onUpdateScene({ neckLabel: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-200">Label shape</span>
                <div className="relative w-36">
                  <select
                    value={scene.labelShape}
                    onChange={(e) =>
                      onUpdateScene({ labelShape: e.target.value as LabelShapeType })
                    }
                    className="w-full h-8 pl-3 pr-7 rounded-lg bg-[#191b1c] border border-white/12 text-xs text-zinc-100 appearance-none cursor-pointer"
                  >
                    <option value="Small woven">Small woven</option>
                    <option value="Wide woven">Wide woven</option>
                    <option value="Square">Square</option>
                    <option value="Printed">Printed</option>
                  </select>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>

              <SwatchGrid
                swatches={LABEL_SWATCHES}
                value={scene.labelColor}
                onChange={(labelColor) => onUpdateScene({ labelColor })}
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-[12px] text-zinc-200">Auto-rotate 3D</span>
                <SageToggle
                  checked={scene.autoRotate3D}
                  onChange={(v) => onUpdateScene({ autoRotate3D: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-200">Pattern markings</span>
                <SageToggle
                  checked={scene.patternMarkings}
                  onChange={(v) => onUpdateScene({ patternMarkings: v })}
                />
              </div>
            </div>

            {DefaultSettingsCard}
          </>
        )}
      </div>
      )}
    </aside>
  );
};

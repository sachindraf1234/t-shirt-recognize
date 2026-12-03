import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Hand,
  Image as ImageIcon,
  Minus,
  MousePointer2,
  Plus,
  Square,
  Type,
} from 'lucide-react';
import {
  DesignLayer,
  FabricSettings,
  GarmentSpec,
  PatternSide,
  PieceId,
  ToolType,
  UnitType,
} from '../types/studio';
import { canvasToDataUrl, getBrandMarkCanvas, getBuildItCanvas } from '../utils/artworkGenerator';

interface SewingPatternPaneProps {
  spec: GarmentSpec;
  side: PatternSide;
  onChangeSide: (s: PatternSide) => void;
  unit: UnitType;
  onChangeUnit: (u: UnitType) => void;
  tool: ToolType;
  onChangeTool: (t: ToolType) => void;
  layers: DesignLayer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<DesignLayer>) => void;
  onAddImageFile: (file: File) => void;
  onAddTextLayer: () => void;
  onAddShapeLayer: () => void;
  fabric: FabricSettings;
  showMarkings: boolean;
  isDark: boolean;
}

interface PieceBox {
  id: PieceId;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const SewingPatternPane: React.FC<SewingPatternPaneProps> = ({
  spec,
  side,
  onChangeSide,
  unit,
  onChangeUnit,
  tool,
  onChangeTool,
  layers,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayer,
  onAddImageFile,
  onAddTextLayer,
  onAddShapeLayer,
  fabric,
  showMarkings,
  isDark,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState(0.55); // Default 55% matching screenshot!
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [viewportSize, setViewportSize] = useState({ w: 460, h: 640 });

  // Dragging states
  const dragRef = useRef<{
    mode: 'pan' | 'move-layer' | 'resize-layer';
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    layerId?: string;
    origLayerX?: number;
    origLayerY?: number;
    origLayerW?: number;
    pieceBox?: PieceBox;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportSize({
          w: entry.contentRect.width,
          h: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Built-in artwork data URLs
  const buildItUrl = useMemo(() => {
    const l = layers.find((x) => x.builtinKind === 'build-it');
    return canvasToDataUrl(getBuildItCanvas(l?.color || '#f7f8f6'));
  }, [layers]);

  const brandMarkUrl = useMemo(() => {
    const l = layers.find((x) => x.builtinKind === 'brand-mark');
    return canvasToDataUrl(getBrandMarkCanvas(l?.color || '#ffffff'));
  }, [layers]);

  // Pattern coordinate system in SVG cm units (1 cm = 3.2 px at zoom 1.0, or scaled cleanly)
  // Let's use 1 SVG unit = 1 cm, and scale base px/cm = 5.5 so at zoom 0.55 it fills the split pane just like t shirt 01.jpg!
  const PX_PER_CM = 5.5;
  const bw = spec.bodyWidthCm;
  const bh = spec.bodyLengthCm;
  const slW = 36 * (bw / 53);
  const slH = 22 * spec.sleeveLengthRatio;

  // Compute piece bounding boxes in cm space centered around (55, 65)
  const piecesOutside: Record<'neckRibFront' | 'neckRibBack' | 'rightSleeve' | 'leftSleeve' | 'front' | 'back', PieceBox> = useMemo(() => {
    const col1X = 10;
    const col2X = col1X + bw + 10;
    const ribY = 6;
    const sleeveY = 14;
    const bodyY = sleeveY + Math.min(34, slH) + 14;
    return {
      neckRibFront: { id: 'neckRibFront', x: col1X + (bw - 28) / 2, y: ribY, w: 28, h: 3.2 },
      neckRibBack: { id: 'neckRibBack', x: col2X + (bw - 28) / 2, y: ribY, w: 28, h: 3.2 },
      rightSleeve: { id: 'rightSleeve', x: col1X + (bw - slW) / 2, y: sleeveY, w: slW, h: Math.min(34, slH) },
      leftSleeve: { id: 'leftSleeve', x: col2X + (bw - slW) / 2, y: sleeveY, w: slW, h: Math.min(34, slH) },
      front: { id: 'front', x: col1X, y: bodyY, w: bw, h: bh },
      back: { id: 'back', x: col2X, y: bodyY, w: bw, h: bh },
    };
  }, [bw, bh, slW, slH]);

  const piecesInside = useMemo(() => {
    const col1X = 10;
    const col2X = col1X + bw + 8;
    const bodyY = 16;
    const slY = bodyY + bh + 12;
    const facingY = slY + Math.min(28, slH) + 10;
    return {
      frontInside: { id: 'frontInside' as PieceId, x: col1X, y: bodyY, w: bw, h: bh },
      backInside: { id: 'backInside' as PieceId, x: col2X, y: bodyY, w: bw, h: bh },
      slLeftInside: { x: col1X + (bw - slW) / 2 + 4, y: slY, w: slW, h: Math.min(26, slH) },
      slRightInside: { x: col2X + (bw - slW) / 2 - 4, y: slY, w: slW, h: Math.min(26, slH) },
      facings: [
        { y: facingY, w: 32 },
        { y: facingY + 8, w: 32 },
        { y: facingY + 16, w: 46 },
        { y: facingY + 24, w: 46 },
      ],
      centerMidX: col1X + bw + 4,
    };
  }, [bw, bh, slW, slH]);

  const totalPatternW = bw * 2 + 30;
  const totalPatternH = side === 'outside' ? bh + 72 : bh + 95;

  const fitToView = () => {
    const availW = Math.max(200, viewportSize.w - 84);
    const availH = Math.max(200, viewportSize.h - 96);
    const zW = availW / (totalPatternW * PX_PER_CM);
    const zH = availH / (totalPatternH * PX_PER_CM);
    const nextZ = Math.max(0.25, Math.min(1.6, Math.min(zW, zH)));
    setZoom(Number(nextZ.toFixed(2)));
    setPan({ x: 0, y: 0 });
  };

  // Auto center origin
  const originX = viewportSize.w * 0.5 - (totalPatternW * PX_PER_CM * zoom) / 2 + pan.x + 14;
  const originY = viewportSize.h * 0.46 - (totalPatternH * PX_PER_CM * zoom) / 2 + pan.y;

  const formatDim = (cmVal: number) => {
    if (unit === 'mm') return `${Math.round(cmVal * 10)}`;
    if (unit === 'in') return `${(cmVal / 2.54).toFixed(1)}`;
    return `${Math.round(cmVal)}`;
  };

  const unitFactor = unit === 'mm' ? 10 : unit === 'in' ? 1 / 2.54 : 1;

  // Dynamic rulers
  const rulerStepCm = zoom < 0.7 ? 50 : 25;
  const hTicks = useMemo(() => {
    const ticks: Array<{ px: number; label: string; major: boolean }> = [];
    const pxPerUnit = PX_PER_CM * zoom;
    const minCm = -100;
    const maxCm = 300;
    const step = 5;
    for (let cm = minCm; cm <= maxCm; cm += step) {
      const px = originX + cm * pxPerUnit;
      if (px >= 24 && px <= viewportSize.w) {
        const major = cm % rulerStepCm === 0;
        ticks.push({
          px,
          label: major ? `${Math.round(cm * unitFactor)}` : '',
          major,
        });
      }
    }
    return ticks;
  }, [originX, zoom, viewportSize.w, rulerStepCm, unitFactor]);

  const vTicks = useMemo(() => {
    const ticks: Array<{ px: number; label: string; major: boolean }> = [];
    const pxPerUnit = PX_PER_CM * zoom;
    const minCm = -100;
    const maxCm = 350;
    const step = 5;
    for (let cm = minCm; cm <= maxCm; cm += step) {
      const px = originY + cm * pxPerUnit;
      if (px >= 24 && px <= viewportSize.h) {
        const major = cm % rulerStepCm === 0;
        ticks.push({
          px,
          label: major ? `${Math.round(cm * unitFactor)}` : '',
          major,
        });
      }
    }
    return ticks;
  }, [originY, zoom, viewportSize.h, rulerStepCm, unitFactor]);

  // Pointer interactions
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.max(0.25, Math.min(2.5, Number((z * factor).toFixed(2)))));
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (tool === 'hand' || e.button === 1) {
      dragRef.current = {
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } else if (e.target === e.currentTarget) {
      onSelectLayer(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;

    if (d.mode === 'pan') {
      setPan({
        x: d.origPanX + (e.clientX - d.startX),
        y: d.origPanY + (e.clientY - d.startY),
      });
    } else if (d.mode === 'move-layer' && d.layerId && d.pieceBox) {
      const dxCm = (e.clientX - d.startX) / (PX_PER_CM * zoom);
      const dyCm = (e.clientY - d.startY) / (PX_PER_CM * zoom);
      const nx = Math.max(0.05, Math.min(0.95, (d.origLayerX ?? 0.5) + dxCm / d.pieceBox.w));
      const ny = Math.max(0.05, Math.min(0.95, (d.origLayerY ?? 0.5) + dyCm / d.pieceBox.h));
      onUpdateLayer(d.layerId, { x: nx, y: ny });
    } else if (d.mode === 'resize-layer' && d.layerId && d.pieceBox) {
      const dxCm = (e.clientX - d.startX) / (PX_PER_CM * zoom);
      const nextW = Math.max(0.08, Math.min(0.95, (d.origLayerW ?? 0.4) + (dxCm * 2) / d.pieceBox.w));
      onUpdateLayer(d.layerId, { width: nextW });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  // Torso path helper in cm coordinates
  const torsoPath = (box: PieceBox, isFront: boolean) => {
    const { x, y, w, h } = box;
    const neckHalf = w * 0.16;
    const cx = x + w / 2;
    const shoulderDrop = h * 0.055;
    const armholeH = h * 0.27;
    const armIndent = w * 0.05;
    const neckDepth = isFront ? (spec.neckline === 'vneck' ? h * 0.16 : h * 0.1) : h * 0.032;

    if (isFront && spec.neckline === 'vneck') {
      return `
        M ${cx - neckHalf} ${y}
        L ${cx} ${y + neckDepth}
        L ${cx + neckHalf} ${y}
        L ${x + w - w * 0.04} ${y + shoulderDrop}
        Q ${x + w - armIndent} ${y + armholeH * 0.65} ${x + w} ${y + armholeH}
        L ${x + w} ${y + h}
        L ${x} ${y + h}
        L ${x} ${y + armholeH}
        Q ${x + armIndent} ${y + armholeH * 0.65} ${x + w * 0.04} ${y + shoulderDrop}
        Z
      `;
    }

    return `
      M ${cx - neckHalf} ${y}
      Q ${cx} ${y + neckDepth * 1.9} ${cx + neckHalf} ${y}
      L ${x + w - w * 0.04} ${y + shoulderDrop}
      Q ${x + w - armIndent} ${y + armholeH * 0.65} ${x + w} ${y + armholeH}
      L ${x + w} ${y + h}
      L ${x} ${y + h}
      L ${x} ${y + armholeH}
      Q ${x + armIndent} ${y + armholeH * 0.65} ${x + w * 0.04} ${y + shoulderDrop}
      Z
    `;
  };

  // Bell sleeve cap path helper
  const sleevePath = (x: number, y: number, w: number, h: number) => {
    const capH = h * 0.56;
    return `
      M ${x + w * 0.04} ${y + h}
      L ${x} ${y + capH}
      Q ${x + w * 0.22} ${y + capH * 0.78} ${x + w * 0.36} ${y + capH * 0.28}
      Q ${x + w * 0.5} ${y - 1.5} ${x + w * 0.64} ${y + capH * 0.28}
      Q ${x + w * 0.78} ${y + capH * 0.78} ${x + w} ${y + capH}
      L ${x + w * 0.96} ${y + h}
      Z
    `;
  };

  const renderPieceLayers = (box: PieceBox, pieceId: PieceId) => {
    const pieceLayers = layers.filter((l) => l.visible && l.pieceId === pieceId);
    return pieceLayers.map((layer) => {
      const cx = box.x + layer.x * box.w;
      const cy = box.y + layer.y * box.h;
      const lw = layer.width * box.w;
      const lh = lw * layer.aspect;
      const isSelected = selectedLayerId === layer.id;

      const src =
        layer.builtinKind === 'build-it'
          ? buildItUrl
          : layer.builtinKind === 'brand-mark'
            ? brandMarkUrl
            : layer.imageUrl;

      return (
        <g
          key={layer.id}
          transform={`translate(${cx}, ${cy}) rotate(${layer.rotation})`}
          className={tool === 'select' ? 'cursor-move' : ''}
          onPointerDown={(e) => {
            if (tool !== 'select') return;
            e.stopPropagation();
            onSelectLayer(layer.id);
            dragRef.current = {
              mode: 'move-layer',
              startX: e.clientX,
              startY: e.clientY,
              origPanX: pan.x,
              origPanY: pan.y,
              layerId: layer.id,
              origLayerX: layer.x,
              origLayerY: layer.y,
              pieceBox: box,
            };
          }}
        >
          {layer.type === 'image' && src && (
            <image
              href={src}
              x={-lw / 2}
              y={-lh / 2}
              width={lw}
              height={lh}
              preserveAspectRatio="none"
              opacity={layer.opacity}
            />
          )}

          {layer.type === 'text' && (
            <text
              x={0}
              y={0}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={layer.color || '#ffffff'}
              fontSize={Math.max(2.6, lw * 0.22)}
              fontWeight={layer.bold ? 800 : 600}
              fontStyle={layer.italic ? 'italic' : 'normal'}
              fontFamily={layer.fontFamily || 'Inter, sans-serif'}
              opacity={layer.opacity}
            >
              {layer.text || 'TEXT'}
            </text>
          )}

          {layer.type === 'shape' && (
            <>
              {layer.shapeKind === 'circle' ? (
                <ellipse
                  cx={0}
                  cy={0}
                  rx={lw / 2}
                  ry={lh / 2}
                  fill={layer.color || '#ffffff'}
                  opacity={layer.opacity}
                />
              ) : layer.shapeKind === 'triangle' ? (
                <polygon
                  points={`0,${-lh / 2} ${lw / 2},${lh / 2} ${-lw / 2},${lh / 2}`}
                  fill={layer.color || '#ffffff'}
                  opacity={layer.opacity}
                />
              ) : (
                <rect
                  x={-lw / 2}
                  y={-lh / 2}
                  width={lw}
                  height={lh}
                  fill={layer.color || '#ffffff'}
                  opacity={layer.opacity}
                />
              )}
            </>
          )}

          {isSelected && (
            <g>
              <rect
                x={-lw / 2 - 0.8}
                y={-lh / 2 - 0.8}
                width={lw + 1.6}
                height={lh + 1.6}
                fill="none"
                stroke="#76b089"
                strokeWidth={0.55 / zoom}
                strokeDasharray={`${1.6 / zoom} ${1.2 / zoom}`}
              />
              {/* Bottom-right resize handle */}
              <rect
                x={lw / 2 - 1.2 / zoom}
                y={lh / 2 - 1.2 / zoom}
                width={2.6 / zoom}
                height={2.6 / zoom}
                fill="#76b089"
                stroke="#161819"
                strokeWidth={0.35 / zoom}
                className="cursor-nwse-resize"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = {
                    mode: 'resize-layer',
                    startX: e.clientX,
                    startY: e.clientY,
                    origPanX: pan.x,
                    origPanY: pan.y,
                    layerId: layer.id,
                    origLayerW: layer.width,
                    pieceBox: box,
                  };
                }}
              />
            </g>
          )}
        </g>
      );
    });
  };

  const pieceStroke = isDark ? '#98a39b' : '#535e57';

  return (
    <section className="flex flex-col h-full min-w-0 bg-[#1a1d1e] border-r border-white/10 select-none">
      {/* Pane Header */}
      <div className="h-10 shrink-0 px-3 flex items-center justify-between bg-[#1e2123] border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#689777]">Sewing pattern</span>
          <span className="text-[12px] text-zinc-400">
            {side === 'outside' ? '6 pieces' : '9 pieces'}
          </span>
        </div>

        <div className="flex items-center bg-[#141617] border border-white/10 rounded-lg p-0.5 text-xs font-medium">
          <button
            onClick={() => onChangeSide('outside')}
            className={`px-3 py-1 rounded-md transition ${
              side === 'outside'
                ? 'bg-[#628a6e] text-white shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            Outside
          </button>
          <button
            onClick={() => onChangeSide('inside')}
            className={`px-3 py-1 rounded-md transition ${
              side === 'inside'
                ? 'bg-[#628a6e] text-white shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            Inside
          </button>
        </div>
      </div>

      {/* Interactive Canvas Area */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`relative flex-1 overflow-hidden ${
          isDark ? 'pattern-dot-grid' : 'pattern-dot-grid-light'
        } ${tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
        style={{
          backgroundSize: showGrid ? `${20 * Math.max(0.6, zoom)}px ${20 * Math.max(0.6, zoom)}px` : '0 0',
        }}
      >
        {/* Top Ruler */}
        <div className="absolute top-0 left-0 right-0 h-6 bg-[#1d2022]/95 border-b border-white/10 z-10 pointer-events-none">
          <div className="w-6 h-6 flex items-center justify-center text-[10px] text-zinc-400 border-r border-white/10">
            {unit}
          </div>
          {hTicks.map((t, idx) => (
            <div
              key={idx}
              style={{ left: t.px }}
              className="absolute bottom-0 flex flex-col items-center"
            >
              {t.label && (
                <span className="text-[9px] text-zinc-400 -translate-x-1/2 mb-0.5 font-mono">
                  {t.label}
                </span>
              )}
              <div
                className={`w-px ${t.major ? 'h-2 bg-zinc-400/60' : 'h-1 bg-zinc-500/40'}`}
              />
            </div>
          ))}
        </div>

        {/* Left Ruler */}
        <div className="absolute top-6 left-0 bottom-0 w-6 bg-[#1d2022]/95 border-r border-white/10 z-10 pointer-events-none">
          {vTicks.map((t, idx) => (
            <div
              key={idx}
              style={{ top: t.px - 24 }}
              className="absolute right-0 flex items-center"
            >
              {t.label && (
                <span className="text-[9px] text-zinc-400 -rotate-90 origin-center mr-1 font-mono">
                  {t.label}
                </span>
              )}
              <div
                className={`h-px ${t.major ? 'w-2 bg-zinc-400/60' : 'w-1 bg-zinc-500/40'}`}
              />
            </div>
          ))}
        </div>

        {/* SVG Sewing Pattern Layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-auto"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && tool !== 'hand') onSelectLayer(null);
          }}
        >
          <defs>
            <linearGradient id="fabricGradPattern" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={fabric.color} />
              <stop
                offset="100%"
                stopColor={fabric.gradientEnabled ? fabric.gradientColor2 : fabric.color}
              />
            </linearGradient>
          </defs>

          <g transform={`translate(${originX}, ${originY}) scale(${PX_PER_CM * zoom})`}>
            {side === 'outside' ? (
              <>
                {/* Neck rib · front */}
                <g>
                  {showMarkings && (
                    <text
                      x={piecesOutside.neckRibFront.x + piecesOutside.neckRibFront.w / 2}
                      y={piecesOutside.neckRibFront.y - 3.2}
                      textAnchor="middle"
                      fill="#d2d7da"
                      fontSize={3.6}
                      fontWeight={600}
                    >
                      Neck rib · front
                    </text>
                  )}
                  <rect
                    x={piecesOutside.neckRibFront.x}
                    y={piecesOutside.neckRibFront.y}
                    width={piecesOutside.neckRibFront.w}
                    height={piecesOutside.neckRibFront.h}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.45}
                  />
                  {showMarkings && (
                    <line
                      x1={piecesOutside.neckRibFront.x + piecesOutside.neckRibFront.w / 2}
                      y1={piecesOutside.neckRibFront.y - 1.5}
                      x2={piecesOutside.neckRibFront.x + piecesOutside.neckRibFront.w / 2}
                      y2={piecesOutside.neckRibFront.y + piecesOutside.neckRibFront.h + 2.5}
                      stroke="#9ca6a0"
                      strokeWidth={0.35}
                    />
                  )}
                </g>

                {/* Neck rib · back */}
                <g>
                  {showMarkings && (
                    <text
                      x={piecesOutside.neckRibBack.x + piecesOutside.neckRibBack.w / 2}
                      y={piecesOutside.neckRibBack.y - 3.2}
                      textAnchor="middle"
                      fill="#d2d7da"
                      fontSize={3.6}
                      fontWeight={600}
                    >
                      Neck rib · back
                    </text>
                  )}
                  <rect
                    x={piecesOutside.neckRibBack.x}
                    y={piecesOutside.neckRibBack.y}
                    width={piecesOutside.neckRibBack.w}
                    height={piecesOutside.neckRibBack.h}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.45}
                  />
                  {showMarkings && (
                    <line
                      x1={piecesOutside.neckRibBack.x + piecesOutside.neckRibBack.w / 2}
                      y1={piecesOutside.neckRibBack.y - 1.5}
                      x2={piecesOutside.neckRibBack.x + piecesOutside.neckRibBack.w / 2}
                      y2={piecesOutside.neckRibBack.y + piecesOutside.neckRibBack.h + 2.5}
                      stroke="#9ca6a0"
                      strokeWidth={0.35}
                    />
                  )}
                </g>

                {/* Right sleeve */}
                <g>
                  <path
                    d={sleevePath(
                      piecesOutside.rightSleeve.x,
                      piecesOutside.rightSleeve.y,
                      piecesOutside.rightSleeve.w,
                      piecesOutside.rightSleeve.h
                    )}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.45}
                  />
                  {showMarkings && (
                    <>
                      <line
                        x1={piecesOutside.rightSleeve.x + piecesOutside.rightSleeve.w / 2}
                        y1={piecesOutside.rightSleeve.y - 2}
                        x2={piecesOutside.rightSleeve.x + piecesOutside.rightSleeve.w / 2}
                        y2={piecesOutside.rightSleeve.y + piecesOutside.rightSleeve.h + 2}
                        stroke="rgba(255,255,255,0.28)"
                        strokeWidth={0.35}
                        strokeDasharray="1.5 1.5"
                      />
                      <text
                        x={piecesOutside.rightSleeve.x + piecesOutside.rightSleeve.w / 2}
                        y={piecesOutside.rightSleeve.y + piecesOutside.rightSleeve.h + 5.5}
                        textAnchor="middle"
                        fill="#e0e5e2"
                        fontSize={3.8}
                        fontWeight={600}
                      >
                        Right sleeve
                      </text>
                    </>
                  )}
                  {renderPieceLayers(piecesOutside.rightSleeve, 'rightSleeve')}
                </g>

                {/* Left sleeve */}
                <g>
                  <path
                    d={sleevePath(
                      piecesOutside.leftSleeve.x,
                      piecesOutside.leftSleeve.y,
                      piecesOutside.leftSleeve.w,
                      piecesOutside.leftSleeve.h
                    )}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.45}
                  />
                  {showMarkings && (
                    <>
                      <line
                        x1={piecesOutside.leftSleeve.x + piecesOutside.leftSleeve.w / 2}
                        y1={piecesOutside.leftSleeve.y - 2}
                        x2={piecesOutside.leftSleeve.x + piecesOutside.leftSleeve.w / 2}
                        y2={piecesOutside.leftSleeve.y + piecesOutside.leftSleeve.h + 2}
                        stroke="rgba(255,255,255,0.28)"
                        strokeWidth={0.35}
                        strokeDasharray="1.5 1.5"
                      />
                      <text
                        x={piecesOutside.leftSleeve.x + piecesOutside.leftSleeve.w / 2}
                        y={piecesOutside.leftSleeve.y + piecesOutside.leftSleeve.h + 5.5}
                        textAnchor="middle"
                        fill="#e0e5e2"
                        fontSize={3.8}
                        fontWeight={600}
                      >
                        Left sleeve
                      </text>
                    </>
                  )}
                  {renderPieceLayers(piecesOutside.leftSleeve, 'leftSleeve')}
                </g>

                {/* Front Body */}
                <g>
                  <path
                    d={torsoPath(piecesOutside.front, true)}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.48}
                  />
                  {showMarkings && (
                    <>
                      <line
                        x1={piecesOutside.front.x + piecesOutside.front.w / 2}
                        y1={piecesOutside.front.y + 4}
                        x2={piecesOutside.front.x + piecesOutside.front.w / 2}
                        y2={piecesOutside.front.y + piecesOutside.front.h + 2}
                        stroke="rgba(255,255,255,0.26)"
                        strokeWidth={0.35}
                        strokeDasharray="1.8 1.8"
                      />
                      <text
                        x={piecesOutside.front.x + piecesOutside.front.w / 2}
                        y={piecesOutside.front.y + piecesOutside.front.h + 5.8}
                        textAnchor="middle"
                        fill="#e4e8e6"
                        fontSize={4.2}
                        fontWeight={600}
                      >
                        Front
                      </text>
                      <text
                        x={piecesOutside.front.x + piecesOutside.front.w / 2}
                        y={piecesOutside.front.y + piecesOutside.front.h + 10.6}
                        textAnchor="middle"
                        fill="#9da5a0"
                        fontSize={3.4}
                      >
                        {`${formatDim(bw)} × ${formatDim(bh)} ${unit} · cut 1`}
                      </text>
                    </>
                  )}
                  {renderPieceLayers(piecesOutside.front, 'front')}
                </g>

                {/* Back Body */}
                <g>
                  <path
                    d={torsoPath(piecesOutside.back, false)}
                    fill="url(#fabricGradPattern)"
                    stroke={pieceStroke}
                    strokeWidth={0.48}
                  />
                  {showMarkings && (
                    <>
                      <line
                        x1={piecesOutside.back.x + piecesOutside.back.w / 2}
                        y1={piecesOutside.back.y}
                        x2={piecesOutside.back.x + piecesOutside.back.w / 2}
                        y2={piecesOutside.back.y + piecesOutside.back.h + 2}
                        stroke="rgba(255,255,255,0.26)"
                        strokeWidth={0.35}
                        strokeDasharray="1.8 1.8"
                      />
                      <text
                        x={piecesOutside.back.x + piecesOutside.back.w / 2}
                        y={piecesOutside.back.y + piecesOutside.back.h + 5.8}
                        textAnchor="middle"
                        fill="#e4e8e6"
                        fontSize={4.2}
                        fontWeight={600}
                      >
                        Back
                      </text>
                      <text
                        x={piecesOutside.back.x + piecesOutside.back.w / 2}
                        y={piecesOutside.back.y + piecesOutside.back.h + 10.6}
                        textAnchor="middle"
                        fill="#9da5a0"
                        fontSize={3.4}
                      >
                        {`${formatDim(bw)} × ${formatDim(bh)} ${unit} · cut 1`}
                      </text>
                    </>
                  )}
                  {renderPieceLayers(piecesOutside.back, 'back')}
                </g>
              </>
            ) : (
              /* INSIDE VIEW (9 pieces matching t shirt 8.jpg) */
              <>
                {showMarkings && (
                  <>
                    <text
                      x={piecesInside.frontInside.x + piecesInside.frontInside.w / 2}
                      y={piecesInside.frontInside.y - 8.5}
                      textAnchor="middle"
                      fill="#e4e8e6"
                      fontSize={4.2}
                      fontWeight={600}
                    >
                      Front · inside
                    </text>
                    <text
                      x={piecesInside.frontInside.x + piecesInside.frontInside.w / 2}
                      y={piecesInside.frontInside.y - 3.5}
                      textAnchor="middle"
                      fill="#9da5a0"
                      fontSize={3.4}
                    >
                      {`${formatDim(bw)} × ${formatDim(bh)} ${unit} · cut 1`}
                    </text>

                    <text
                      x={piecesInside.backInside.x + piecesInside.backInside.w / 2}
                      y={piecesInside.backInside.y - 8.5}
                      textAnchor="middle"
                      fill="#e4e8e6"
                      fontSize={4.2}
                      fontWeight={600}
                    >
                      Back · inside
                    </text>
                    <text
                      x={piecesInside.backInside.x + piecesInside.backInside.w / 2}
                      y={piecesInside.backInside.y - 3.5}
                      textAnchor="middle"
                      fill="#9da5a0"
                      fontSize={3.4}
                    >
                      {`${formatDim(bw)} × ${formatDim(bh)} ${unit} · cut 1`}
                    </text>

                    {/* Center crosshair */}
                    <g stroke="#8e9792" strokeWidth={0.45}>
                      <line
                        x1={piecesInside.centerMidX - 3}
                        y1={piecesInside.frontInside.y - 4}
                        x2={piecesInside.centerMidX + 3}
                        y2={piecesInside.frontInside.y - 4}
                      />
                      <line
                        x1={piecesInside.centerMidX}
                        y1={piecesInside.frontInside.y - 7}
                        x2={piecesInside.centerMidX}
                        y2={piecesInside.frontInside.y - 1}
                      />
                    </g>
                  </>
                )}

                {/* Front · inside */}
                <g>
                  <path
                    d={torsoPath(piecesInside.frontInside, true)}
                    fill="url(#fabricGradPattern)"
                    opacity={0.9}
                    stroke={pieceStroke}
                    strokeWidth={0.48}
                  />
                  {showMarkings && (
                    <line
                      x1={piecesInside.frontInside.x + piecesInside.frontInside.w / 2}
                      y1={piecesInside.frontInside.y + 4}
                      x2={piecesInside.frontInside.x + piecesInside.frontInside.w / 2}
                      y2={piecesInside.frontInside.y + piecesInside.frontInside.h + 2}
                      stroke="rgba(255,255,255,0.24)"
                      strokeWidth={0.35}
                      strokeDasharray="1.8 1.8"
                    />
                  )}
                  {renderPieceLayers(piecesInside.frontInside, 'frontInside')}
                </g>

                {/* Back · inside */}
                <g>
                  <path
                    d={torsoPath(piecesInside.backInside, false)}
                    fill="url(#fabricGradPattern)"
                    opacity={0.9}
                    stroke={pieceStroke}
                    strokeWidth={0.48}
                  />
                  {showMarkings && (
                    <line
                      x1={piecesInside.backInside.x + piecesInside.backInside.w / 2}
                      y1={piecesInside.backInside.y}
                      x2={piecesInside.backInside.x + piecesInside.backInside.w / 2}
                      y2={piecesInside.backInside.y + piecesInside.backInside.h + 2}
                      stroke="rgba(255,255,255,0.24)"
                      strokeWidth={0.35}
                      strokeDasharray="1.8 1.8"
                    />
                  )}
                  {renderPieceLayers(piecesInside.backInside, 'backInside')}
                </g>

                {/* Sleeve inside pieces */}
                {[piecesInside.slLeftInside, piecesInside.slRightInside].map((sl, i) => (
                  <g key={i}>
                    <path
                      d={sleevePath(sl.x, sl.y, sl.w, sl.h)}
                      fill="url(#fabricGradPattern)"
                      opacity={0.9}
                      stroke={pieceStroke}
                      strokeWidth={0.45}
                    />
                    {showMarkings && (
                      <line
                        x1={sl.x + sl.w / 2}
                        y1={sl.y - 2}
                        x2={sl.x + sl.w / 2}
                        y2={sl.y + sl.h + 2}
                        stroke="rgba(255,255,255,0.24)"
                        strokeWidth={0.35}
                        strokeDasharray="1.5 1.5"
                      />
                    )}
                  </g>
                ))}

                {/* 4 Facing strips at bottom */}
                {showMarkings && (
                  <line
                    x1={piecesInside.centerMidX}
                    y1={piecesInside.facings[0].y - 4}
                    x2={piecesInside.centerMidX}
                    y2={piecesInside.facings[3].y + 5}
                    stroke="#8e9792"
                    strokeWidth={0.35}
                  />
                )}
                {piecesInside.facings.map((f, idx) => (
                  <rect
                    key={idx}
                    x={piecesInside.centerMidX - f.w / 2}
                    y={f.y}
                    width={f.w}
                    height={2.8}
                    fill="url(#fabricGradPattern)"
                    opacity={0.9}
                    stroke={pieceStroke}
                    strokeWidth={0.42}
                  />
                ))}
                {showMarkings && (
                  <text
                    x={piecesInside.centerMidX}
                    y={piecesInside.facings[3].y + 9}
                    textAnchor="middle"
                    fill="#e0e5e2"
                    fontSize={3.8}
                    fontWeight={600}
                  >
                    Hem facing · back · inside
                  </text>
                )}
              </>
            )}
          </g>
        </svg>

        {/* Left Floating Tool Dock */}
        <div className="absolute left-4 top-10 flex flex-col gap-2 z-20">
          <div className="flex flex-col gap-1 p-1 rounded-2xl bg-[#222527]/95 border border-white/10 shadow-xl backdrop-blur">
            {(
              [
                ['select', MousePointer2, 'Select & Move (V)'],
                ['hand', Hand, 'Pan Canvas (H)'],
                ['image', ImageIcon, 'Upload Image Graphic'],
                ['text', Type, 'Add Text Layer'],
                ['shape', Square, 'Add Shape Layer'],
              ] as const
            ).map(([id, Icon, title]) => {
              const active = tool === id;
              return (
                <button
                  key={id}
                  title={title}
                  onClick={() => {
                    if (id === 'image') {
                      fileInputRef.current?.click();
                    } else if (id === 'text') {
                      onAddTextLayer();
                      onChangeTool('select');
                    } else if (id === 'shape') {
                      onAddShapeLayer();
                      onChangeTool('select');
                    } else {
                      onChangeTool(id);
                    }
                  }}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                    active
                      ? 'bg-[#648e71] text-white shadow'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Unit switcher pill (mm / cm / in) */}
          <div className="flex flex-col p-1 rounded-2xl bg-[#222527]/95 border border-white/10 shadow-xl backdrop-blur text-xs font-medium">
            {(['mm', 'cm', 'in'] as const).map((u) => {
              const active = unit === u;
              return (
                <button
                  key={u}
                  onClick={() => onChangeUnit(u)}
                  className={`w-9 h-8 rounded-xl flex items-center justify-center transition ${
                    active
                      ? 'bg-[#26352b] text-[#72a884] font-semibold'
                      : 'text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {u}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hidden file input for Image upload tool */}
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

        {/* Bottom Center Zoom & Fit Pill */}
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-[#222527]/95 border border-white/10 shadow-2xl backdrop-blur text-xs z-20">
          <button
            onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-300"
            title="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-11 text-center font-medium text-zinc-100 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-300"
            title="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-white/10 mx-1" />
          <button
            onClick={fitToView}
            className="px-2.5 h-7 rounded-lg hover:bg-white/10 font-medium text-zinc-200"
          >
            Fit
          </button>
          <div className="w-px h-4 bg-white/10 mx-1" />
          <button
            onClick={() => setShowGrid((g) => !g)}
            title="Toggle dot grid"
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
              showGrid ? 'text-[#72a884] bg-[#26352b]' : 'text-zinc-400 hover:bg-white/10'
            }`}
          >
            <div className="grid grid-cols-3 gap-0.5">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span key={idx} className="w-1 h-1 rounded-full bg-current" />
              ))}
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};

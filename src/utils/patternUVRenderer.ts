import { DesignLayer, FabricSettings, PieceId } from '../types/studio';
import { getBrandMarkCanvas, getBuildItCanvas } from './artworkGenerator';

const loadedImages = new Map<string, HTMLImageElement>();

export function preloadLayerImage(
  url: string,
  onLoad?: () => void
): HTMLImageElement | null {
  if (loadedImages.has(url)) {
    const img = loadedImages.get(url)!;
    if (img.complete) return img;
    return null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    onLoad?.();
  };
  img.src = url;
  loadedImages.set(url, img);
  return img.complete ? img : null;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full || '446b4b', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function adjustColorBrightnessContrast(
  hex: string,
  brightness: number,
  contrast: number
): string {
  const [r0, g0, b0] = parseHex(hex);
  const adjust = (v: number) => {
    let n = v * brightness;
    n = (n - 128) * contrast + 128;
    return Math.max(0, Math.min(255, Math.round(n)));
  };
  return `rgb(${adjust(r0)}, ${adjust(g0)}, ${adjust(b0)})`;
}

export function renderPieceTexture(
  canvas: HTMLCanvasElement,
  pieceId: PieceId,
  layers: DesignLayer[],
  fabric: FabricSettings,
  options?: { isInside?: boolean; onAsyncImageLoad?: () => void }
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // 1. Base fabric color / gradient
  const c1 = adjustColorBrightnessContrast(
    fabric.color,
    fabric.brightness * (options?.isInside ? 0.88 : 1.0),
    fabric.contrast
  );
  const c2 = adjustColorBrightnessContrast(
    fabric.gradientColor2,
    fabric.brightness * (options?.isInside ? 0.88 : 1.0),
    fabric.contrast
  );

  if (fabric.gradientEnabled) {
    const rad = ((fabric.gradientAngle - 90) * Math.PI) / 180;
    const dx = Math.cos(rad) * w * 0.5;
    const dy = Math.sin(rad) * h * 0.5;
    const grad = ctx.createLinearGradient(
      w * 0.5 - dx,
      h * 0.5 - dy,
      w * 0.5 + dx,
      h * 0.5 + dy
    );
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = c1;
  }
  ctx.fillRect(0, 0, w, h);

  // 2. Wash effects (subtle mottled garment wash)
  if (fabric.wash !== 'None') {
    ctx.save();
    let seed = 4131;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = fabric.wash === 'Acid Wash' ? 140 : 80;
    for (let i = 0; i < count; i++) {
      const rx = rand() * w;
      const ry = rand() * h;
      const rad = (0.04 + rand() * 0.16) * w;
      const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
      const alpha =
        fabric.wash === 'Acid Wash'
          ? 0.12
          : fabric.wash === 'Vintage Wash'
            ? 0.06
            : 0.04;
      g.addColorStop(
        0,
        i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 0.8})`
      );
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  }

  // 3. Subtle Fold Shadows (AO) baked into seam boundaries
  if (fabric.foldShadowsAO) {
    ctx.save();
    if (pieceId === 'front' || pieceId === 'back') {
      // Soft underarm & side edge ambient occlusion
      const leftGrad = ctx.createLinearGradient(0, 0, w * 0.14, 0);
      leftGrad.addColorStop(0, 'rgba(0,0,0,0.16)');
      leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, w * 0.14, h);

      const rightGrad = ctx.createLinearGradient(w, 0, w * 0.86, 0);
      rightGrad.addColorStop(0, 'rgba(0,0,0,0.16)');
      rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(w * 0.86, 0, w * 0.14, h);

      // Subtle collar shadow
      const topGrad = ctx.createRadialGradient(w * 0.5, 0, w * 0.05, w * 0.5, 0, w * 0.35);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, h * 0.3);

      // Bottom hem shadow
      const botGrad = ctx.createLinearGradient(0, h, 0, h * 0.92);
      botGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
      botGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h * 0.92, w, h * 0.08);
    } else if (pieceId === 'leftSleeve' || pieceId === 'rightSleeve') {
      const cuffGrad = ctx.createLinearGradient(0, h, 0, h * 0.82);
      cuffGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
      cuffGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cuffGrad;
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    }
    ctx.restore();
  }

  // 4. Draw layers mapped to this piece
  const matching = layers.filter((l) => l.visible && l.pieceId === pieceId);
  for (const layer of matching) {
    ctx.save();
    const cx = layer.x * w;
    const cy = layer.y * h;
    const drawW = layer.width * w;
    const drawH = drawW * layer.aspect;

    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.globalAlpha = layer.opacity;

    if (layer.type === 'image') {
      if (layer.builtinKind === 'build-it') {
        const art = getBuildItCanvas(layer.color || '#f7f8f6');
        ctx.drawImage(art, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (layer.builtinKind === 'brand-mark') {
        const art = getBrandMarkCanvas(layer.color || '#ffffff');
        ctx.drawImage(art, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (layer.imageUrl) {
        const img = preloadLayerImage(layer.imageUrl, options?.onAsyncImageLoad);
        if (img && img.naturalWidth > 0) {
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        }
      }
    } else if (layer.type === 'text') {
      const fontSize = Math.max(18, Math.round(drawW * 0.22));
      const weight = layer.bold ? '800' : '600';
      const style = layer.italic ? 'italic' : 'normal';
      ctx.font = `${style} ${weight} ${fontSize}px ${layer.fontFamily || 'Inter, sans-serif'}`;
      ctx.fillStyle = layer.color || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = (layer.text || 'TEXT').split('\n');
      const lineH = fontSize * 1.15;
      const startY = -((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, 0, startY + idx * lineH);
      });
    } else if (layer.type === 'shape') {
      ctx.fillStyle = layer.color || '#ffffff';
      if (layer.shapeKind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(0, 0, drawW / 2, drawH / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (layer.shapeKind === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -drawH / 2);
        ctx.lineTo(drawW / 2, drawH / 2);
        ctx.lineTo(-drawW / 2, drawH / 2);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
      }
    }

    ctx.restore();
  }
}

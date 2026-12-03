import { BackdropLightType, MaterialType } from '../types/studio';

const cache = new Map<string, HTMLCanvasElement>();

/**
 * Generates the distressed brush-style chest graphic "BUILD IT. / NOT / GENERATE IT."
 * matching the screenshot artwork without requiring any external font or asset.
 */
export function getBuildItCanvas(color = '#f7f8f6'): HTMLCanvasElement {
  const key = `build-it-${color}`;
  if (cache.has(key)) return cache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 740;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw on an offscreen layer first so we can apply subtle dry-brush distressed cutouts
  const txtCanvas = document.createElement('canvas');
  txtCanvas.width = canvas.width;
  txtCanvas.height = canvas.height;
  const tctx = txtCanvas.getContext('2d')!;

  tctx.fillStyle = color;
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';

  // Helper to draw bold condensed slanted brush text with slight organic jitter
  const drawBrushLine = (
    text: string,
    cx: number,
    cy: number,
    fontSize: number,
    scaleX: number,
    skewX: number,
    rotDeg: number
  ) => {
    tctx.save();
    tctx.translate(cx, cy);
    tctx.rotate((rotDeg * Math.PI) / 180);
    tctx.transform(scaleX, 0, skewX, 1.12, 0, 0);
    tctx.font = `900 italic ${fontSize}px Impact, "Arial Narrow", "Helvetica Neue", sans-serif`;

    // Multi-pass slightly offset stroke/fill to emulate rough brush edge
    tctx.lineJoin = 'round';
    tctx.lineWidth = Math.max(3, fontSize * 0.045);
    tctx.strokeStyle = color;
    tctx.strokeText(text, 0, 0);
    tctx.fillText(text, 0, 0);

    // Subtle brush bristle flicks around letters
    let seed = text.length * 137 + cy;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const w = tctx.measureText(text).width;
    tctx.globalAlpha = 0.72;
    for (let i = 0; i < 42; i++) {
      const rx = (rand() - 0.5) * w * 0.96;
      const ry = (rand() - 0.5) * fontSize * 0.85;
      const rw = 4 + rand() * 14;
      const rh = 1.5 + rand() * 3.5;
      tctx.fillRect(rx, ry, rw, rh);
    }
    tctx.restore();
  };

  drawBrushLine('BUILD IT.', 450, 175, 168, 0.82, -0.22, -2.5);
  drawBrushLine('NOT', 450, 355, 102, 0.8, -0.22, -1.5);
  drawBrushLine('GENERATE IT.', 450, 520, 128, 0.72, -0.22, -2.0);

  // Apply crisp dry-brush grain eraser strokes for authentic screen-print texture
  tctx.globalCompositeOperation = 'destination-out';
  let seed = 918273;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 360; i++) {
    const x = 60 + rand() * 780;
    const y = 50 + rand() * 640;
    const len = 6 + rand() * 34;
    const thick = 0.8 + rand() * 2.4;
    tctx.save();
    tctx.translate(x, y);
    tctx.rotate(-0.35 + (rand() - 0.5) * 0.4);
    tctx.globalAlpha = 0.25 + rand() * 0.55;
    tctx.fillRect(-len / 2, -thick / 2, len, thick);
    tctx.restore();
  }

  ctx.drawImage(txtCanvas, 0, 0);
  cache.set(key, canvas);
  return canvas;
}

/**
 * Generates the small BlankBuilder logo badge (dashed tee box + "BlankBuilder")
 * for the left sleeve outer cuff and back neck inside print.
 */
export function getBrandMarkCanvas(color = '#ffffff'): HTMLCanvasElement {
  const key = `brand-mark-${color}`;
  if (cache.has(key)) return cache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dashed square border on left
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(20, 22, 92, 92);
  ctx.setLineDash([]);

  // Mini t-shirt silhouette inside dashed square
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(46, 40);
  ctx.lineTo(56, 40);
  ctx.quadraticCurveTo(66, 48, 76, 40);
  ctx.lineTo(86, 40);
  ctx.lineTo(100, 56);
  ctx.lineTo(90, 66);
  ctx.lineTo(83, 60);
  ctx.lineTo(83, 98);
  ctx.lineTo(49, 98);
  ctx.lineTo(49, 60);
  ctx.lineTo(42, 66);
  ctx.lineTo(32, 56);
  ctx.closePath();
  ctx.fill();

  // Wordmark "BlankBuilder"
  ctx.fillStyle = color;
  ctx.font = '700 64px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Blank', 130, 70);
  const w = ctx.measureText('Blank').width;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 64px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('Builder', 132 + w, 70);

  cache.set(key, canvas);
  return canvas;
}

export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

/**
 * Generates procedural knit micro-bump map for realistic fabric surface detail.
 */
export function createFabricBumpCanvas(material: MaterialType, knitSize: number): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const step = Math.max(3, Math.round(knitSize * 2.2));
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let val = 128;

      if (material === 'Cotton' || material === 'Heavy Cotton' || material === 'Interlock') {
        // Fine V-stitch jersey knit
        const u = ((x % step) / step) * Math.PI * 2;
        const v = ((y % (step * 1.4)) / (step * 1.4)) * Math.PI * 2;
        const stitch = Math.sin(u + Math.sin(v) * 0.5) * 0.6 + Math.cos(v) * 0.4;
        const grain = (((x * 73856093) ^ (y * 19349663)) & 255) / 255 - 0.5;
        val = 128 + stitch * (material === 'Heavy Cotton' ? 42 : 28) + grain * 18;
      } else if (material === 'Piqué') {
        // Honeycomb waffle texture
        const u = ((x % (step * 1.5)) / (step * 1.5)) * Math.PI * 2;
        const v = ((y % (step * 1.5)) / (step * 1.5)) * Math.PI * 2;
        val = 128 + Math.sin(u) * Math.sin(v) * 58;
      } else if (material === 'Fleece / Terry') {
        const grain = (((x * 83492791) ^ (y * 2971215073)) & 255) / 255 - 0.5;
        const u = ((x % (step * 2)) / (step * 2)) * Math.PI * 2;
        const v = ((y % (step * 2)) / (step * 2)) * Math.PI * 2;
        val = 128 + (Math.sin(u) + Math.cos(v)) * 24 + grain * 45;
      } else {
        // Sport Knit athletic micro-mesh
        const u = ((x % (step * 1.2)) / (step * 1.2)) * Math.PI * 2;
        const v = ((y % (step * 1.2)) / (step * 1.2)) * Math.PI * 2;
        const dot = Math.cos(u) * Math.cos(v);
        val = 128 + (dot > 0.3 ? 44 : -24);
      }

      const c = Math.max(0, Math.min(255, Math.round(val)));
      data[idx] = c;
      data[idx + 1] = c;
      data[idx + 2] = c;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates an organic leaf-shadow or window-blinds gobo overlay image for the studio backdrop.
 */
export function createBackdropGoboDataUrl(
  mode: BackdropLightType,
  invert: boolean
): string {
  const key = `gobo-${mode}-${invert}`;
  if (cache.has(key)) return cache.get(key)!.toDataURL('image/png');

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 800, 800);

  if (mode === 'Leaf shadows') {
    ctx.save();
    ctx.filter = 'blur(26px)';
    ctx.fillStyle = invert ? 'rgba(255,255,255,0.22)' : 'rgba(10,18,12,0.42)';

    const leaves: Array<[number, number, number, number, number]> = [
      [140, 140, 95, 34, -0.5],
      [210, 90, 75, 28, -0.9],
      [90, 250, 82, 30, -0.2],
      [280, 210, 68, 24, -0.6],
      [630, 120, 105, 36, 0.5],
      [710, 210, 84, 30, 0.9],
      [560, 240, 72, 24, 0.3],
      [660, 340, 92, 32, 0.7],
      [130, 520, 86, 28, 0.35],
      [220, 620, 94, 34, -0.25],
      [620, 560, 98, 32, -0.45],
      [700, 670, 80, 28, 0.25],
      [400, 105, 70, 24, 0.1],
      [480, 680, 76, 26, -0.15],
      [65, 390, 75, 25, 0.15],
      [740, 450, 78, 28, -0.4],
    ];

    for (const [x, y, rx, ry, rot] of leaves) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft diagonal branch stems
    ctx.strokeStyle = invert ? 'rgba(255,255,255,0.16)' : 'rgba(10,18,12,0.34)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-20, 80);
    ctx.quadraticCurveTo(180, 190, 310, 260);
    ctx.moveTo(820, 60);
    ctx.quadraticCurveTo(650, 220, 520, 320);
    ctx.moveTo(820, 520);
    ctx.quadraticCurveTo(640, 600, 490, 710);
    ctx.stroke();
    ctx.restore();
  } else if (mode === 'Window blinds') {
    ctx.save();
    ctx.filter = 'blur(18px)';
    ctx.fillStyle = invert ? 'rgba(255,255,255,0.22)' : 'rgba(8,12,10,0.42)';
    ctx.translate(400, 400);
    ctx.rotate(-0.35);
    for (let y = -600; y <= 600; y += 92) {
      ctx.fillRect(-700, y, 1400, 42);
    }
    ctx.restore();
  }

  cache.set(key, canvas);
  return canvas.toDataURL('image/png');
}

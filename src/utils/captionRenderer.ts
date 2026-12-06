import { CaptionStylePreset } from '../types/captions';

export interface CaptionRenderOptions {
  text: string;
  preset: CaptionStylePreset;
  uppercaseOverride?: boolean;
  letterSpacing?: number;
}

export function renderStyledCaptionDataUrl(opts: CaptionRenderOptions): string {
  const { text, preset, uppercaseOverride, letterSpacing = 0 } = opts;
  const useUpper = uppercaseOverride ?? preset.uppercase;
  const raw = (text || 'MAKE EVERY WORD COUNT').trim();
  const formatted = useUpper ? raw.toUpperCase() : raw;
  const words = formatted.split(/\s+/).filter(Boolean);
  if (words.length === 0) words.push('CAPTION');

  const accentIdx =
    preset.accentIndex < 0 ? words.length - 1 : Math.min(words.length - 1, preset.accentIndex);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 560;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Split into 1 or 2 balanced lines
  const lines: Array<Array<{ word: string; isAccent: boolean }>> = [];
  if (preset.layout === 'two-line' && words.length >= 2) {
    const splitAt = Math.ceil(words.length * 0.72);
    const l1 = words.slice(0, splitAt).map((w, i) => ({ word: w, isAccent: i === accentIdx }));
    const l2 = words
      .slice(splitAt)
      .map((w, i) => ({ word: w, isAccent: splitAt + i === accentIdx }));
    lines.push(l1);
    if (l2.length > 0) lines.push(l2);
  } else {
    lines.push(words.map((w, i) => ({ word: w, isAccent: i === accentIdx })));
  }

  const baseFontSize = lines.length > 1 ? 104 : 92;
  const lineHeight = baseFontSize * 1.24;
  const totalH = lines.length * lineHeight;
  const startY = (canvas.height - totalH) / 2 + lineHeight * 0.5;

  // Optional Glass Pill full-block backdrop
  if (preset.id === 'glass-pill' && preset.boxColor) {
    ctx.save();
    ctx.fillStyle = preset.boxColor;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    const bw = 880;
    const bh = totalH + 64;
    const bx = (canvas.width - bw) / 2;
    const by = (canvas.height - bh) / 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, preset.boxRadius || 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  lines.forEach((lineWords, lineIdx) => {
    const cy = startY + lineIdx * lineHeight;

    // Measure word widths
    const measured = lineWords.map((item) => {
      const italic = item.isAccent ? preset.accentItalic ?? preset.italic : preset.italic;
      const weight = preset.category === 'serif' ? '700' : '900';
      const fontSize = item.isAccent && lineIdx === 1 ? baseFontSize * 1.12 : baseFontSize;
      ctx.font = `${italic ? 'italic ' : ''}${weight} ${fontSize}px ${preset.fontFamily}`;
      const w = ctx.measureText(item.word).width + letterSpacing * item.word.length;
      return { ...item, fontSize, italic, weight, w };
    });

    const spaceW = 24 + letterSpacing * 2;
    const lineW =
      measured.reduce((acc, m) => acc + m.w, 0) + Math.max(0, measured.length - 1) * spaceW;
    let curX = (canvas.width - lineW) / 2;

    measured.forEach((m) => {
      ctx.save();
      ctx.font = `${m.italic ? 'italic ' : ''}${m.weight} ${m.fontSize}px ${preset.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // Per-word highlight box (e.g., Team Green Box)
      if (m.isAccent && preset.boxColor && preset.id !== 'glass-pill') {
        ctx.fillStyle = preset.boxColor;
        const padX = 18;
        const padY = 12;
        ctx.beginPath();
        ctx.roundRect(
          curX - padX,
          cy - m.fontSize * 0.52 - padY / 2,
          m.w + padX * 2,
          m.fontSize + padY,
          preset.boxRadius || 12
        );
        ctx.fill();
      }

      if (preset.glowColor) {
        ctx.shadowColor = preset.glowColor;
        ctx.shadowBlur = m.isAccent ? 32 : 18;
      }

      if (preset.outlineColor) {
        ctx.lineWidth = 12;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = preset.outlineColor;
        ctx.strokeText(m.word, curX, cy);
      }

      if (m.isAccent && preset.accentGradient) {
        const grad = ctx.createLinearGradient(curX, cy - m.fontSize / 2, curX + m.w, cy + m.fontSize / 2);
        grad.addColorStop(0, preset.accentGradient[0]);
        grad.addColorStop(1, preset.accentGradient[1]);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = m.isAccent ? preset.accentColor : preset.baseColor;
      }

      ctx.fillText(m.word, curX, cy);
      ctx.restore();

      curX += m.w + spaceW;
    });
  });

  return canvas.toDataURL('image/png');
}

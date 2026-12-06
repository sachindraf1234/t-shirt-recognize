import React, { useMemo, useRef, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import {
  CAPTION_CATEGORIES,
  CAPTION_STYLES,
  CaptionCategory,
  CaptionStylePreset,
} from '../types/captions';

interface CaptionStylesSectionProps {
  compact?: boolean;
  captionText: string;
  onChangeCaptionText: (t: string) => void;
  selectedStyleId: string;
  onSelectStyle: (preset: CaptionStylePreset) => void;
  onApplyToGarment: (preset: CaptionStylePreset, customText: string, uppercase: boolean, letterSpacing: number) => void;
}

const StyleCardPreview: React.FC<{ preset: CaptionStylePreset; sampleText: string }> = ({
  preset,
  sampleText,
}) => {
  const raw = sampleText.trim() || 'Make every word count';
  const text = preset.uppercase ? raw.toUpperCase() : raw;
  const words = text.split(/\s+/).filter(Boolean);
  const accentIdx =
    preset.accentIndex < 0 ? words.length - 1 : Math.min(words.length - 1, preset.accentIndex);

  const renderWords = () =>
    words.map((w, idx) => {
      const isAcc = idx === accentIdx;
      const italic = isAcc ? preset.accentItalic ?? preset.italic : preset.italic;

      const style: React.CSSProperties = {
        fontFamily: preset.fontFamily,
        fontStyle: italic ? 'italic' : 'normal',
        fontWeight: preset.category === 'serif' ? 700 : 900,
        textShadow: preset.glowColor
          ? `0 0 12px ${preset.glowColor}, 0 0 22px ${preset.glowColor}`
          : preset.outlineColor
            ? `1px 1px 0 ${preset.outlineColor}, -1px -1px 0 ${preset.outlineColor}, 1px -1px 0 ${preset.outlineColor}, -1px 1px 0 ${preset.outlineColor}`
            : '0 2px 6px rgba(0,0,0,0.65)',
      };

      if (isAcc && preset.accentGradient) {
        style.backgroundImage = `linear-gradient(90deg, ${preset.accentGradient[0]}, ${preset.accentGradient[1]})`;
        style.WebkitBackgroundClip = 'text';
        style.color = 'transparent';
      } else {
        style.color = isAcc ? preset.accentColor : preset.baseColor;
      }

      if (isAcc && preset.boxColor && preset.id !== 'glass-pill') {
        style.backgroundColor = preset.boxColor;
        style.padding = '1px 6px';
        style.borderRadius = `${preset.boxRadius || 6}px`;
      }

      return (
        <span key={idx} style={style} className="inline-block mx-[2px]">
          {w}
        </span>
      );
    });

  return (
    <div
      className="w-full h-full flex items-center justify-center px-2 text-center leading-tight"
      style={
        preset.id === 'glass-pill'
          ? {
              background: 'rgba(148,163,184,0.22)',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.22)',
              padding: '6px 8px',
            }
          : undefined
      }
    >
      <div className="text-[13px] tracking-tight break-words">{renderWords()}</div>
    </div>
  );
};

export const CaptionStylesSection: React.FC<CaptionStylesSectionProps> = ({
  compact = false,
  captionText,
  onChangeCaptionText,
  selectedStyleId,
  onSelectStyle,
  onApplyToGarment,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CaptionCategory>('all');
  const [uppercase, setUppercase] = useState<boolean>(true);
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAPTION_STYLES.filter((s) => {
      const catOk = category === 'all' || s.category === category || s.tags.includes(category);
      const qOk = !q || s.name.toLowerCase().includes(q) || s.category.includes(q);
      return catOk && qOk;
    });
  }, [search, category]);

  const activePreset = useMemo(
    () => CAPTION_STYLES.find((s) => s.id === selectedStyleId) || CAPTION_STYLES[0],
    [selectedStyleId]
  );

  return (
    <div className="flex flex-col h-full bg-[#13151a] text-zinc-100 select-none overflow-hidden">
      {/* Top Plugin-style Subheader */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 bg-[#15181e] shrink-0 space-y-2">
        {/* Search styles */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search styles"
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#0d0f13] border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400/60"
          />
        </div>

        {/* Category Filter Pills (matching middle image of plugin-preview.png) */}
        <div className="flex flex-wrap gap-1">
          {CAPTION_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition ${
                  active
                    ? 'bg-[#3b5bdb] border-[#4c6ef5] text-white'
                    : 'bg-[#1c2028] border-white/10 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Action Buttons Row */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            onClick={() =>
              onApplyToGarment(activePreset, captionText, uppercase, letterSpacing)
            }
            className="px-3 h-7 rounded-lg text-[11px] font-semibold text-white shadow flex items-center gap-1.5 transition hover:brightness-110"
            style={{
              background: 'linear-gradient(90deg, #3b82f6 0%, #6366f1 55%, #f97316 100%)',
            }}
          >
            <Sparkles className="w-3 h-3" />
            <span>Apply to garment</span>
          </button>
          <button
            onClick={() => {
              onChangeCaptionText('MAKE EVERY WORD COUNT');
            }}
            className="px-2.5 h-7 rounded-lg bg-[#1d2027] hover:bg-[#262a33] border border-white/10 text-[11px] text-zinc-200 transition"
          >
            Capture from layer
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className="px-2.5 h-7 rounded-lg bg-[#1d2027] hover:bg-[#262a33] border border-white/10 text-[11px] text-zinc-200 transition"
          >
            Import
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                try {
                  const data = JSON.parse(reader.result as string);
                  if (typeof data?.text === 'string') onChangeCaptionText(data.text);
                } catch {
                  // ignore
                }
              };
              reader.readAsText(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Caption Text & Quick Customize Bar */}
      <div className="px-3 py-2 border-b border-white/10 bg-[#171a21] shrink-0 space-y-1.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={captionText}
            onChange={(e) => onChangeCaptionText(e.target.value)}
            placeholder="MAKE EVERY WORD COUNT"
            className="flex-1 h-7 px-2.5 rounded-md bg-[#0e1015] border border-white/12 text-xs text-white focus:outline-none focus:border-[#689777]"
          />
          <label className="flex items-center gap-1 text-[10px] text-zinc-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              className="accent-indigo-500"
            />
            CAPS
          </label>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
          <span>Letter spacing</span>
          <input
            type="range"
            min={-2}
            max={12}
            step={1}
            value={letterSpacing}
            onChange={(e) => setLetterSpacing(parseInt(e.target.value, 10))}
            className="flex-1 accent-indigo-500"
          />
          <span className="w-5 text-right tabular-nums text-zinc-300">{letterSpacing}</span>
        </div>
      </div>

      {/* Style Cards Grid (exact 15 cards from middle image of plugin-preview.png!) */}
      <div className="flex-1 overflow-y-auto p-3">
        <div
          className={`grid gap-2.5 ${
            compact ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
          }`}
        >
          {filtered.map((preset) => {
            const active = preset.id === selectedStyleId;
            return (
              <button
                key={preset.id}
                onClick={() => {
                  onSelectStyle(preset);
                  setUppercase(preset.uppercase);
                  onApplyToGarment(preset, captionText, preset.uppercase, letterSpacing);
                }}
                className={`group flex flex-col rounded-xl overflow-hidden border text-left transition ${
                  active
                    ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]/60 bg-[#171b24]'
                    : 'border-white/10 bg-[#171a21] hover:border-white/25'
                }`}
              >
                <div className="h-20 w-full bg-[#101217] flex items-center justify-center p-2 overflow-hidden">
                  <StyleCardPreview preset={preset} sampleText={captionText || 'Make every word count'} />
                </div>
                <div className="px-2.5 py-1.5 bg-[#151820] border-t border-white/5 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-zinc-200 truncate">
                    {preset.name}
                  </span>
                  <span className="text-[10px] text-zinc-500 shrink-0">{preset.category}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  FilePlus2,
  FolderOpen,
  HelpCircle,
  Moon,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react';
import { ViewMode } from '../types/studio';

interface TopBarProps {
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNewProject: () => void;
  onOpenProject: () => void;
  onSaveProject: () => void;
  onSnapshot3D: () => void;
  onExportGLB: () => void;
  onExportPrintFiles: () => void;
  onExportPatternSVG: () => void;
  onOpenHelp: () => void;
  onOpenLogin: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewMode,
  onChangeViewMode,
  isDark,
  onToggleTheme,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNewProject,
  onOpenProject,
  onSaveProject,
  onSnapshot3D,
  onExportGLB,
  onExportPrintFiles,
  onExportPatternSVG,
  onOpenHelp,
  onOpenLogin,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [lang, setLang] = useState('EN');
  const [langOpen, setLangOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="h-12 shrink-0 flex items-center justify-between px-2.5 bg-[#1b1d1e] border-b border-white/10 select-none z-30">
      {/* Left group: Back + Logo */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onNewProject}
          title="Back / Reset workspace"
          className="w-8 h-8 rounded-lg border border-white/10 bg-[#232628] hover:bg-[#2c3033] flex items-center justify-center text-zinc-300 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 pr-1">
          {/* Dashed box tee logo matching BlankBuilder */}
          <div className="w-7 h-7 rounded border border-dashed border-[#6fa180] flex items-center justify-center bg-[#232b26]">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
              <path d="M8 4h2.2a2.2 2.2 0 0 0 3.6 0H16l4 3.6-2 2.4-2-1.4V20H8V8.6L6 10 4 7.6 8 4z" />
            </svg>
          </div>
          <span className="text-[17px] font-bold tracking-tight whitespace-nowrap">
            <span className="text-white">Blank</span>
            <span className="text-[#689777]">Builder</span>
          </span>
        </div>
      </div>

      {/* Center controls */}
      <div className="flex items-center gap-2">
        {/* View mode switcher */}
        <div className="flex items-center bg-[#151718] border border-white/10 rounded-lg p-0.5 text-xs font-medium">
          {(
            [
              ['pattern', 'Sewing pattern'],
              ['split', 'Split'],
              ['3d', '3D'],
              ['captions', 'Captions'],
            ] as const
          ).map(([id, label]) => {
            const active = viewMode === id;
            return (
              <button
                key={id}
                onClick={() => onChangeViewMode(id)}
                className={`px-3 py-1 rounded-md transition ${
                  active
                    ? 'bg-[#26332b] text-[#78ab89] shadow-inner'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Sun / Moon toggle */}
        <div className="flex items-center bg-[#151718] border border-white/10 rounded-lg p-0.5">
          <button
            onClick={() => isDark && onToggleTheme()}
            title="Light theme"
            className={`p-1 rounded-md transition ${
              !isDark ? 'bg-[#2d3235] text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => !isDark && onToggleTheme()}
            title="Dark theme"
            className={`p-1 rounded-md transition ${
              isDark ? 'bg-[#28333d] text-sky-300' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={onOpenHelp}
          title="Shortcuts & Help"
          className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 transition"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Language dropdown */}
        <div className="relative">
          <button
            onClick={() => setLangOpen((o) => !o)}
            className="h-7 px-2 rounded-lg border border-white/10 bg-[#222527] hover:bg-[#2a2e31] text-xs font-medium text-zinc-200 flex items-center gap-1"
          >
            {lang}
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </button>
          {langOpen && (
            <div className="absolute right-0 mt-1 w-20 bg-[#232628] border border-white/15 rounded-lg shadow-xl py-1 z-50 text-xs">
              {['EN', 'ES', 'FR', 'DE'].map((code) => (
                <button
                  key={code}
                  onClick={() => {
                    setLang(code);
                    setLangOpen(false);
                  }}
                  className="w-full px-3 py-1 text-left hover:bg-white/10 text-zinc-200"
                >
                  {code}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 text-zinc-300">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
            className="w-7 h-7 rounded-md hover:bg-white/10 disabled:opacity-35 flex items-center justify-center transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
            className="w-7 h-7 rounded-md hover:bg-white/10 disabled:opacity-35 flex items-center justify-center transition"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* New / Open / Save */}
        <div className="hidden md:flex items-center gap-0.5 text-zinc-300 border-l border-white/10 pl-1.5">
          <button
            onClick={onNewProject}
            title="New project"
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center transition"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenProject}
            title="Open project (.json)"
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center transition"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onSaveProject}
            title="Save project (.json)"
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center transition"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onSnapshot3D}
          className="h-8 px-3 rounded-lg border border-white/12 bg-[#232628] hover:bg-[#2c3033] text-xs font-medium text-zinc-100 transition whitespace-nowrap"
        >
          3D snapshot
        </button>

        {/* Export split button */}
        <div className="relative flex items-center" ref={exportRef}>
          <button
            onClick={onSnapshot3D}
            className="h-8 pl-3 pr-2.5 rounded-l-lg bg-[#5b8569] hover:bg-[#669475] text-xs font-semibold text-white transition"
          >
            Export
          </button>
          <button
            onClick={() => setExportOpen((o) => !o)}
            aria-label="Export options"
            className="h-8 px-1.5 rounded-r-lg bg-[#5b8569] hover:bg-[#669475] border-l border-black/20 text-white flex items-center justify-center transition"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {exportOpen && (
            <div className="absolute right-0 top-10 w-52 bg-[#232628] border border-white/15 rounded-xl shadow-2xl py-1.5 z-50 text-xs">
              <button
                onClick={() => {
                  setExportOpen(false);
                  onSnapshot3D();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-white/8 text-zinc-100 flex items-center justify-between"
              >
                <span>3D Studio Render</span>
                <span className="text-[10px] text-[#72a382]">PNG</span>
              </button>
              <button
                onClick={() => {
                  setExportOpen(false);
                  onExportGLB();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-white/8 text-zinc-100 flex items-center justify-between"
              >
                <span>3D Garment Model</span>
                <span className="text-[10px] text-[#72a382]">GLB</span>
              </button>
              <button
                onClick={() => {
                  setExportOpen(false);
                  onExportPrintFiles();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-white/8 text-zinc-100 flex items-center justify-between"
              >
                <span>Print Artwork (Front)</span>
                <span className="text-[10px] text-[#72a382]">PNG</span>
              </button>
              <button
                onClick={() => {
                  setExportOpen(false);
                  onExportPatternSVG();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-white/8 text-zinc-100 flex items-center justify-between"
              >
                <span>Sewing Pattern Sheet</span>
                <span className="text-[10px] text-[#72a382]">SVG</span>
              </button>
            </div>
          )}
        </div>

        <button
          onClick={onOpenLogin}
          className="h-8 px-3 rounded-lg border border-white/12 bg-[#232628] hover:bg-[#2c3033] text-xs font-medium text-zinc-100 transition whitespace-nowrap"
        >
          Log in
        </button>
      </div>
    </header>
  );
};

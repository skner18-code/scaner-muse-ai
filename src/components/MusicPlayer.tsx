import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Palette,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BackgroundThemeId } from '../types';
import { BACKGROUND_OPTIONS } from './BackgroundVideo';

interface MusicPlayerProps {
  src: string;
  title: string;
  subtitle: string;
  bgEnabled: boolean;
  onToggleBg: () => void;
  bgIntensity: 'subtle' | 'vivid';
  onToggleIntensity: () => void;
  bgTheme: BackgroundThemeId;
  onSelectBgTheme: (theme: BackgroundThemeId) => void;
  compact?: boolean;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MusicPlayer({
  src,
  title,
  subtitle,
  bgEnabled,
  onToggleBg,
  bgIntensity,
  onToggleIntensity,
  bgTheme,
  onSelectBgTheme,
  compact = false,
}: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);
  const [bgMenuOpen, setBgMenuOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!bgMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setBgMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBgMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [bgMenuOpen]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.loop = loop;
  }, [loop]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setErrorMsg(null);
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setErrorMsg('Pulsa de nuevo para iniciar el audio.');
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    const next = Number(e.target.value);
    if (el && Number.isFinite(next)) {
      el.currentTime = next;
      setCurrentTime(next);
    }
  };

  return (
    <div
      className={`rounded-xl border neon-card-surface ${
        compact ? 'px-4 py-2' : 'p-3.5 space-y-3'
      }`}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        loop={loop}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          if (!loop) setIsPlaying(false);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => setErrorMsg('No se pudo cargar la pista del archivo.')}
      />

      {compact ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pausar música' : 'Reproducir música'}
              className="w-8 h-8 rounded-lg neon-btn-primary flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {formatSeconds(currentTime)} / {formatSeconds(duration)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-xs min-w-[140px]">
            <input
              type="range"
              aria-label="Progreso de reproducción"
              min={0}
              max={duration || 32}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="w-full accent-emerald-400 cursor-pointer h-1.5"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoop((l) => !l)}
              title={loop ? 'Repetición activa' : 'Repetición desactivada'}
              aria-label="Alternar repetición"
              className={`p-1.5 rounded-lg cursor-pointer neon-btn ${
                loop ? 'neon-btn-active' : ''
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
              className="p-1.5 rounded-lg neon-btn cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volumen"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const val = Number(e.target.value);
                setVolume(val);
                if (val > 0 && muted) setMuted(false);
              }}
              className="hidden sm:block w-16 accent-emerald-400 cursor-pointer h-1"
            />
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setBgMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={bgMenuOpen}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
                  bgMenuOpen ? 'neon-btn-active' : ''
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Fondos</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-150 ${
                    bgMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {bgMenuOpen && (
                <div
                  role="menu"
                  aria-label="Selector de fondos"
                  className="absolute right-0 top-full mt-2 w-60 z-50 rounded-xl border border-slate-200 dark:border-cyan-500/40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl shadow-xl shadow-slate-950/40 p-1.5 space-y-1"
                >
                  <div className="px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Fondo de la interfaz
                  </div>
                  {BACKGROUND_OPTIONS.map((option) => {
                    const isActive = bgTheme === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => {
                          onSelectBgTheme(option.id);
                          setBgMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/50 font-semibold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 rounded-sm shrink-0 border border-white/25 ${option.swatchClass}`}
                          />
                          <span className="truncate">{option.label}</span>
                        </span>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {bgEnabled && (
              <button
                type="button"
                onClick={onToggleIntensity}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
              >
                {bgIntensity === 'vivid' ? 'Vívido' : 'Sutil'}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleBg}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
                bgEnabled ? 'neon-btn-active' : ''
              }`}
            >
              {bgEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{bgEnabled ? 'Fondo activo' : 'Fondo oculto'}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLoop((l) => !l)}
              title={loop ? 'Repetición activa' : 'Repetición desactivada'}
              aria-label="Alternar repetición"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                loop
                  ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <input
              type="range"
              aria-label="Posición de audio"
              min={0}
              max={duration || 32}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="w-full accent-sky-500 cursor-pointer h-1.5"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{formatSeconds(currentTime)}</span>
              <span>{formatSeconds(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pausar' : 'Reproducir'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volumen"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (val > 0 && muted) setMuted(false);
                }}
                className="w-16 accent-sky-500 cursor-pointer h-1"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={onToggleBg}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {bgEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{bgEnabled ? 'Fondo activo' : 'Fondo oculto'}</span>
            </button>
            {bgEnabled && (
              <button
                type="button"
                onClick={onToggleIntensity}
                className="text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
              >
                {bgIntensity === 'vivid' ? 'Estilo vívido' : 'Estilo sutil'}
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400">{errorMsg}</div>
          )}
        </>
      )}
    </div>
  );
}

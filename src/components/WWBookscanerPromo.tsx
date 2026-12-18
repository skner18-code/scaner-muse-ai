import React, { useEffect, useRef } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { WWBOOKSCANER_DOOR_URL } from '../data/models';

export function WWBookscanerPromo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let tick = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.floor(rect.width * (window.devicePixelRatio || 1));
        canvas.height = Math.floor(rect.height * (window.devicePixelRatio || 1));
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) return;

      ctx.fillStyle = 'rgba(2, 10, 24, 0.92)';
      ctx.fillRect(0, 0, w, h);

      // Perspective digital floor grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.lineWidth = 1;
      const horizonY = h * 0.48;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * (w * 0.04), horizonY);
        ctx.lineTo(w / 2 + i * (w * 0.16), h);
        ctx.stroke();
      }
      const shift = (tick * 0.6) % 24;
      for (let row = 0; row < 6; row++) {
        const y = horizonY + ((row * 24 + shift) / 144) * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Animated neon wave ribbons (emerald & cyan)
      const drawWave = (color: string, amp: number, freq: number, phase: number) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += 6) {
          const y =
            h * 0.5 +
            Math.sin((x / Math.max(1, w)) * Math.PI * freq + tick * 0.045 + phase) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      drawWave('rgba(16, 185, 129, 0.7)', h * 0.18, 3.5, 0);
      drawWave('rgba(34, 211, 238, 0.65)', h * 0.12, 5, 1.8);

      // Floating glowing scan nodes
      for (let n = 0; n < 5; n++) {
        const nx = ((n * 0.22 + 0.08 + Math.sin(tick * 0.015 + n) * 0.04) % 1) * w;
        const ny = (0.25 + Math.cos(tick * 0.02 + n * 1.4) * 0.2) * h;
        ctx.fillStyle = n % 2 === 0 ? 'rgba(52, 211, 153, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        ctx.beginPath();
        ctx.arc(nx, ny, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      tick += 1;
      drawFrame();
      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl border border-cyan-400/45 bg-slate-950/90 shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)]">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <div className="relative z-10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-950/85 via-slate-950/60 to-emerald-950/75">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>Videoclip / Anuncio local animado (Canvas · CSS)</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Editor en AI Studio · aún no publicado</span>
          </div>
          <div className="text-sm font-semibold text-white truncate">
            WWBookscaner — Plataforma conectada del ecosistema SXcaner
          </div>
          <p className="text-xs text-slate-300 truncate">
            Abre directamente el entorno de trabajo en Google AI Studio sin salir de tu flujo.
          </p>
        </div>

        <a
          href={WWBOOKSCANER_DOOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
        >
          <span>Entrar a WWBookscaner</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

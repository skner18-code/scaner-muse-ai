import React, { useEffect, useRef } from 'react';
import type { BackgroundThemeId } from '../types';

export interface BackgroundOption {
  id: BackgroundThemeId;
  label: string;
  swatchClass: string;
}

export const BACKGROUND_OPTIONS: BackgroundOption[] = [
  {
    id: 'original',
    label: 'Original',
    swatchClass: 'bg-gradient-to-br from-sky-400 via-cyan-500 to-slate-900',
  },
  {
    id: 'matrix-emerald',
    label: 'Lluvia Matrix esmeralda',
    swatchClass: 'bg-gradient-to-br from-emerald-300 via-emerald-500 to-slate-950',
  },
  {
    id: 'neon-circuits',
    label: 'Circuitos neón',
    swatchClass: 'bg-gradient-to-br from-cyan-400 via-violet-500 to-slate-950',
  },
  {
    id: 'holographic-waves',
    label: 'Olas holográficas',
    swatchClass: 'bg-gradient-to-br from-blue-500 via-cyan-400 to-fuchsia-500',
  },
];

export function isValidBackgroundTheme(value: string | null): value is BackgroundThemeId {
  return (
    value === 'original' ||
    value === 'matrix-emerald' ||
    value === 'neon-circuits' ||
    value === 'holographic-waves'
  );
}

interface BackgroundVideoProps {
  src: string;
  enabled: boolean;
  intensity: 'subtle' | 'vivid';
  theme: BackgroundThemeId;
}

const MATRIX_CHARS =
  '0123456789ABCDEFΔΠΣΩλμ§$@#%&*+=<>/{}[]アイウエオカキクケコサシスセソタチツテトナニヌネノ';

interface MatrixColumn {
  y: number;
  speed: number;
  length: number;
  bright: boolean;
  charOffset: number;
}

function setupMatrixCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  reducedMotion: boolean
): () => void {
  let width = 0;
  let height = 0;
  let fontSize = 16;
  let columns: MatrixColumn[] = [];
  let rafId = 0;
  let lastTime = 0;
  let disposed = false;

  const initColumns = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fontSize = width < 768 ? 14 : 16;
    const count = Math.ceil(width / fontSize);
    columns = Array.from({ length: count }, (_, i) => ({
      y: Math.random() * (height / fontSize + 24) - 12,
      speed: 5.5 + Math.random() * 9.5,
      length: 10 + Math.floor(Math.random() * 18),
      bright: i % 3 === 0 || Math.random() > 0.72,
      charOffset: Math.floor(Math.random() * MATRIX_CHARS.length),
    }));
  };

  const drawFrame = (dt: number, stepChars: boolean) => {
    // Deep blue-black base
    ctx.fillStyle = '#020814';
    ctx.fillRect(0, 0, width, height);

    // Subtle atmospheric emerald radial bloom
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.25,
      20,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.7
    );
    glow.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
    glow.addColorStop(0.55, 'rgba(6, 78, 59, 0.06)');
    glow.addColorStop(1, 'rgba(2, 8, 20, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'top';

    const maxRows = Math.ceil(height / fontSize);

    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      if (stepChars) {
        col.y += col.speed * dt;
        if (col.y - col.length > maxRows + 2) {
          col.y = -Math.random() * 12;
          col.speed = 5.5 + Math.random() * 9.5;
          col.length = 10 + Math.floor(Math.random() * 18);
          col.charOffset = Math.floor(Math.random() * MATRIX_CHARS.length);
        }
      }

      const headRow = Math.floor(col.y);
      const x = i * fontSize;

      for (let t = 0; t < col.length; t++) {
        const row = headRow - t;
        if (row < -1 || row > maxRows + 1) continue;

        const charIndex =
          (col.charOffset + row * 7 + i * 13 + (t === 0 && stepChars ? headRow : 0)) %
          MATRIX_CHARS.length;
        const ch = MATRIX_CHARS[(charIndex + MATRIX_CHARS.length) % MATRIX_CHARS.length];
        const ratio = 1 - t / col.length;

        if (t === 0) {
          ctx.fillStyle = col.bright
            ? 'rgba(209, 250, 229, 0.96)'
            : 'rgba(110, 231, 183, 0.85)';
        } else if (t === 1) {
          ctx.fillStyle = col.bright
            ? 'rgba(52, 211, 153, 0.88)'
            : 'rgba(16, 185, 129, 0.68)';
        } else {
          const alpha = Math.pow(ratio, 1.55) * (col.bright ? 0.68 : 0.42);
          ctx.fillStyle = `rgba(16, 185, 129, ${alpha.toFixed(3)})`;
        }

        ctx.fillText(ch, x, row * fontSize);
      }
    }
  };

  initColumns();
  drawFrame(0, false);

  const onResize = () => {
    initColumns();
    if (reducedMotion) {
      drawFrame(0, false);
    }
  };
  window.addEventListener('resize', onResize);

  if (!reducedMotion) {
    const loop = (time: number) => {
      if (disposed) return;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
      lastTime = time;
      drawFrame(dt, true);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
  }

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
  };
}

interface CircuitPoint {
  x: number;
  y: number;
}

interface CircuitTrace {
  points: CircuitPoint[];
  lengths: number[];
  totalLength: number;
  hue: 'cyan' | 'violet';
  width: number;
  pulseOffset: number;
  pulseSpeed: number;
}

function setupCircuitsCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  reducedMotion: boolean
): () => void {
  let width = 0;
  let height = 0;
  let traces: CircuitTrace[] = [];
  let nodes: Array<{ x: number; y: number; hue: 'cyan' | 'violet'; r: number; phase: number }> = [];
  let rafId = 0;
  let disposed = false;
  let startTime = 0;

  const buildNetwork = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const step = width < 768 ? 44 : 56;
    const cols = Math.ceil(width / step) + 1;
    const rows = Math.ceil(height / step) + 1;
    const traceCount = Math.min(44, Math.max(20, Math.floor((cols * rows) / 10)));

    traces = [];
    nodes = [];

    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];

    for (let i = 0; i < traceCount; i++) {
      let cx = Math.floor(Math.random() * cols);
      let cy = Math.floor(Math.random() * rows);
      const pts: CircuitPoint[] = [{ x: cx * step, y: cy * step }];
      const segments = 3 + Math.floor(Math.random() * 5);
      let prevDir = Math.floor(Math.random() * 4);

      for (let s = 0; s < segments; s++) {
        // Prefer orthogonal turns with occasional 45-degree PCB chamfers
        const useDiag = Math.random() < 0.35;
        const dirIdx = useDiag
          ? 4 + Math.floor(Math.random() * 4)
          : (prevDir + (Math.random() < 0.5 ? 1 : 3)) % 4;
        const [dx, dy] = dirs[dirIdx];
        const run = useDiag ? 1 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 4);
        cx = Math.max(0, Math.min(cols, cx + dx * run));
        cy = Math.max(0, Math.min(rows, cy + dy * run));
        const last = pts[pts.length - 1];
        const nx = cx * step;
        const ny = cy * step;
        if (nx !== last.x || ny !== last.y) {
          pts.push({ x: nx, y: ny });
        }
        prevDir = dirIdx % 4;
      }

      if (pts.length < 2) continue;

      const lengths: number[] = [];
      let totalLength = 0;
      for (let p = 0; p < pts.length - 1; p++) {
        const len = Math.hypot(pts[p + 1].x - pts[p].x, pts[p + 1].y - pts[p].y);
        lengths.push(len);
        totalLength += len;
      }

      const hue: 'cyan' | 'violet' = i % 3 === 0 ? 'violet' : 'cyan';
      traces.push({
        points: pts,
        lengths,
        totalLength,
        hue,
        width: i % 5 === 0 ? 1.8 : 1.15,
        pulseOffset: Math.random(),
        pulseSpeed: 0.08 + Math.random() * 0.14,
      });

      const first = pts[0];
      const last = pts[pts.length - 1];
      nodes.push({ x: first.x, y: first.y, hue, r: 2.6, phase: Math.random() * Math.PI * 2 });
      nodes.push({ x: last.x, y: last.y, hue, r: 3.1, phase: Math.random() * Math.PI * 2 });
    }
  };

  const sampleTrace = (trace: CircuitTrace, t: number): CircuitPoint => {
    let dist = ((t % 1) + 1) % 1 * trace.totalLength;
    for (let i = 0; i < trace.lengths.length; i++) {
      const segLen = trace.lengths[i];
      if (dist <= segLen || i === trace.lengths.length - 1) {
        const f = segLen > 0 ? dist / segLen : 0;
        const a = trace.points[i];
        const b = trace.points[i + 1];
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
      dist -= segLen;
    }
    return trace.points[0];
  };

  const drawFrame = (elapsedSec: number) => {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#020714');
    bg.addColorStop(0.5, '#070b1f');
    bg.addColorStop(1, '#0c0820');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Soft dual ambient glow (cyan left-top, violet right-bottom)
    const g1 = ctx.createRadialGradient(
      width * 0.22,
      height * 0.22,
      10,
      width * 0.22,
      height * 0.22,
      Math.max(width, height) * 0.55
    );
    g1.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
    g1.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(
      width * 0.8,
      height * 0.78,
      10,
      width * 0.8,
      height * 0.78,
      Math.max(width, height) * 0.55
    );
    g2.addColorStop(0, 'rgba(167, 139, 250, 0.16)');
    g2.addColorStop(1, 'rgba(167, 139, 250, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);

    // Subtle background micro-grid
    const step = width < 768 ? 44 : 56;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Circuit traces
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const trace of traces) {
      ctx.beginPath();
      ctx.moveTo(trace.points[0].x, trace.points[0].y);
      for (let p = 1; p < trace.points.length; p++) {
        ctx.lineTo(trace.points[p].x, trace.points[p].y);
      }
      ctx.strokeStyle =
        trace.hue === 'cyan'
          ? 'rgba(34, 211, 238, 0.24)'
          : 'rgba(167, 139, 250, 0.24)';
      ctx.lineWidth = trace.width;
      ctx.stroke();

      // Traveling signal pulse + short tail
      const progress = trace.pulseOffset + elapsedSec * trace.pulseSpeed;
      const head = sampleTrace(trace, progress);
      const tail = sampleTrace(trace, progress - 0.09);

      const pulseGrad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      if (trace.hue === 'cyan') {
        pulseGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        pulseGrad.addColorStop(1, 'rgba(165, 243, 252, 0.95)');
      } else {
        pulseGrad.addColorStop(0, 'rgba(167, 139, 250, 0)');
        pulseGrad.addColorStop(1, 'rgba(233, 213, 255, 0.95)');
      }

      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.strokeStyle = pulseGrad;
      ctx.lineWidth = trace.width + 1.2;
      ctx.stroke();

      // Glowing packet head
      const halo = ctx.createRadialGradient(head.x, head.y, 0.5, head.x, head.y, 12);
      if (trace.hue === 'cyan') {
        halo.addColorStop(0, 'rgba(207, 250, 254, 0.95)');
        halo.addColorStop(0.35, 'rgba(34, 211, 238, 0.45)');
        halo.addColorStop(1, 'rgba(34, 211, 238, 0)');
      } else {
        halo.addColorStop(0, 'rgba(243, 232, 255, 0.95)');
        halo.addColorStop(0.35, 'rgba(192, 132, 252, 0.45)');
        halo.addColorStop(1, 'rgba(192, 132, 252, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Circuit pad nodes
    for (const node of nodes) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsedSec * 1.8 + node.phase);
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle =
        node.hue === 'cyan'
          ? `rgba(34, 211, 238, ${(0.12 * pulse).toFixed(3)})`
          : `rgba(167, 139, 250, ${(0.14 * pulse).toFixed(3)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fillStyle = '#030816';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle =
        node.hue === 'cyan'
          ? `rgba(103, 232, 249, ${(0.45 + 0.4 * pulse).toFixed(3)})`
          : `rgba(196, 181, 253, ${(0.45 + 0.4 * pulse).toFixed(3)})`;
      ctx.stroke();
    }
  };

  buildNetwork();
  drawFrame(2.4);

  const onResize = () => {
    buildNetwork();
    if (reducedMotion) {
      drawFrame(2.4);
    }
  };
  window.addEventListener('resize', onResize);

  if (!reducedMotion) {
    const loop = (time: number) => {
      if (disposed) return;
      if (!startTime) startTime = time;
      drawFrame((time - startTime) / 1000);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
  }

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
  };
}

function setupHolographicWavesCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  reducedMotion: boolean
): () => void {
  let width = 0;
  let height = 0;
  let rafId = 0;
  let startTime = 0;
  let disposed = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const drawFrame = (t: number) => {
    const horizonY = height * 0.54;

    // Deep cosmic blue-indigo sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.48, '#081331');
    sky.addColorStop(0.56, '#14113a');
    sky.addColorStop(1, '#030714');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Horizon holographic bloom (cyan & magenta)
    const bloomCyan = ctx.createRadialGradient(
      width * 0.36,
      horizonY,
      10,
      width * 0.36,
      horizonY,
      width * 0.5
    );
    bloomCyan.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
    bloomCyan.addColorStop(0.5, 'rgba(59, 130, 246, 0.1)');
    bloomCyan.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = bloomCyan;
    ctx.fillRect(0, 0, width, height);

    const bloomMagenta = ctx.createRadialGradient(
      width * 0.68,
      horizonY,
      10,
      width * 0.68,
      horizonY,
      width * 0.48
    );
    bloomMagenta.addColorStop(0, 'rgba(232, 121, 249, 0.24)');
    bloomMagenta.addColorStop(0.5, 'rgba(139, 92, 246, 0.09)');
    bloomMagenta.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = bloomMagenta;
    ctx.fillRect(0, 0, width, height);

    // Perspective digital grid below horizon
    const gridHeight = height - horizonY;
    const vanishX = width * 0.5;
    const hLines = 18;
    const scroll = (t * 0.55) % 1;

    for (let i = 0; i < hLines; i++) {
      const p = (i + scroll) / hLines;
      const eased = Math.pow(p, 2.25);
      const y = horizonY + eased * gridHeight;
      const alpha = 0.08 + eased * 0.38;

      const lineGrad = ctx.createLinearGradient(0, y, width, y);
      lineGrad.addColorStop(0, `rgba(59, 130, 246, ${(alpha * 0.7).toFixed(3)})`);
      lineGrad.addColorStop(0.5, `rgba(34, 211, 238, ${alpha.toFixed(3)})`);
      lineGrad.addColorStop(1, `rgba(232, 121, 249, ${(alpha * 0.85).toFixed(3)})`);

      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 0.8 + eased * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const vHalfCount = 12;
    for (let i = -vHalfCount; i <= vHalfCount; i++) {
      const spread = (i / vHalfCount) * width * 1.45;
      const bottomX = vanishX + spread;
      const alpha = Math.max(0.06, 0.34 - Math.abs(i / vHalfCount) * 0.2);

      const vGrad = ctx.createLinearGradient(vanishX, horizonY, bottomX, height);
      vGrad.addColorStop(0, 'rgba(34, 211, 238, 0.04)');
      vGrad.addColorStop(0.5, i >= 0 ? `rgba(217, 70, 239, ${alpha.toFixed(3)})` : `rgba(56, 189, 248, ${alpha.toFixed(3)})`);
      vGrad.addColorStop(1, i >= 0 ? `rgba(232, 121, 249, ${(alpha * 1.1).toFixed(3)})` : `rgba(34, 211, 238, ${(alpha * 1.1).toFixed(3)})`);

      ctx.strokeStyle = vGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vanishX, horizonY);
      ctx.lineTo(bottomX, height);
      ctx.stroke();
    }

    // Crisp luminous horizon bar
    const hBar = ctx.createLinearGradient(0, horizonY, width, horizonY);
    hBar.addColorStop(0, 'rgba(59, 130, 246, 0.05)');
    hBar.addColorStop(0.35, 'rgba(34, 211, 238, 0.65)');
    hBar.addColorStop(0.65, 'rgba(232, 121, 249, 0.65)');
    hBar.addColorStop(1, 'rgba(59, 130, 246, 0.05)');
    ctx.strokeStyle = hBar;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    // Flowing holographic neon waves across the canvas
    const waveConfigs = [
      { baseY: height * 0.36, amp: 28, freq: 0.0052, speed: 0.85, phase: 0, width: 2.0, alpha: 0.65 },
      { baseY: height * 0.41, amp: 22, freq: 0.0068, speed: -0.62, phase: 1.4, width: 1.5, alpha: 0.5 },
      { baseY: height * 0.46, amp: 34, freq: 0.0041, speed: 0.52, phase: 2.7, width: 2.2, alpha: 0.55 },
      { baseY: height * 0.51, amp: 18, freq: 0.0082, speed: 1.05, phase: 4.1, width: 1.3, alpha: 0.42 },
      { baseY: height * 0.62, amp: 24, freq: 0.0048, speed: -0.48, phase: 5.0, width: 1.4, alpha: 0.32 },
    ];

    const stepX = Math.max(8, Math.floor(width / 120));

    for (const w of waveConfigs) {
      const strokeGrad = ctx.createLinearGradient(0, w.baseY, width, w.baseY);
      strokeGrad.addColorStop(0, `rgba(59, 130, 246, ${(w.alpha * 0.45).toFixed(3)})`);
      strokeGrad.addColorStop(0.32, `rgba(34, 211, 238, ${w.alpha.toFixed(3)})`);
      strokeGrad.addColorStop(0.68, `rgba(232, 121, 249, ${w.alpha.toFixed(3)})`);
      strokeGrad.addColorStop(1, `rgba(59, 130, 246, ${(w.alpha * 0.45).toFixed(3)})`);

      ctx.beginPath();
      for (let x = 0; x <= width + stepX; x += stepX) {
        const y =
          w.baseY +
          Math.sin(x * w.freq + t * w.speed + w.phase) * w.amp +
          Math.cos(x * w.freq * 0.55 - t * w.speed * 0.7) * (w.amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Soft outer glow pass
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = w.width * 3.5;
      ctx.globalAlpha = 0.22;
      ctx.stroke();

      // Core wave pass
      ctx.lineWidth = w.width;
      ctx.globalAlpha = 1;
      ctx.stroke();
    }
  };

  resize();
  drawFrame(1.2);

  const onResize = () => {
    resize();
    if (reducedMotion) {
      drawFrame(1.2);
    }
  };
  window.addEventListener('resize', onResize);

  if (!reducedMotion) {
    const loop = (time: number) => {
      if (disposed) return;
      if (!startTime) startTime = time;
      drawFrame((time - startTime) / 1000);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
  }

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
  };
}

export function BackgroundVideo({ src, enabled, intensity, theme }: BackgroundVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Manage original video playback + prefers-reduced-motion
  useEffect(() => {
    if (!enabled || theme !== 'original') return;
    const video = videoRef.current;
    if (!video) return;

    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = () => {
      if (mql.matches) {
        video.pause();
      } else {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay may be deferred until user interaction in strict browsers
          });
        }
      }
    };

    syncPlayback();
    mql.addEventListener('change', syncPlayback);
    return () => {
      mql.removeEventListener('change', syncPlayback);
      video.pause();
    };
  }, [enabled, theme]);

  // Manage procedural canvas themes + clean teardown + prefers-reduced-motion
  useEffect(() => {
    if (!enabled || theme === 'original') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup: (() => void) | undefined;

    const start = () => {
      cleanup?.();
      const reduced = mql.matches;
      if (theme === 'matrix-emerald') {
        cleanup = setupMatrixCanvas(canvas, ctx, reduced);
      } else if (theme === 'neon-circuits') {
        cleanup = setupCircuitsCanvas(canvas, ctx, reduced);
      } else if (theme === 'holographic-waves') {
        cleanup = setupHolographicWavesCanvas(canvas, ctx, reduced);
      }
    };

    start();
    mql.addEventListener('change', start);

    return () => {
      mql.removeEventListener('change', start);
      cleanup?.();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [enabled, theme]);

  if (!enabled) {
    return null;
  }

  const radialTint =
    theme === 'matrix-emerald'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(16,185,129,0.12),transparent_60%)]'
      : theme === 'neon-circuits'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(139,92,246,0.12),transparent_60%)]'
      : theme === 'holographic-waves'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(232,121,249,0.12),transparent_60%)]'
      : 'bg-[radial-gradient(circle_at_50%_20%,rgba(14,165,233,0.14),transparent_60%)]';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-slate-950"
    >
      {theme === 'original' ? (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className={`w-full h-full object-cover object-center transition-opacity duration-300 ${
            intensity === 'vivid'
              ? 'opacity-55 dark:opacity-50'
              : 'opacity-25 dark:opacity-30'
          }`}
        />
      ) : (
        <canvas
          ref={canvasRef}
          className={`w-full h-full block transition-opacity duration-300 ${
            intensity === 'vivid'
              ? 'opacity-90 dark:opacity-85'
              : 'opacity-45 dark:opacity-45'
          }`}
        />
      )}

      <div
        className={`absolute inset-0 transition-colors duration-300 ${
          theme === 'original'
            ? intensity === 'vivid'
              ? 'bg-gradient-to-b from-slate-950/55 via-slate-950/45 to-slate-950/75'
              : 'bg-gradient-to-b from-slate-950/80 via-slate-950/72 to-slate-950/88'
            : intensity === 'vivid'
            ? 'bg-gradient-to-b from-slate-950/32 via-slate-950/24 to-slate-950/52'
            : 'bg-gradient-to-b from-slate-950/65 via-slate-950/58 to-slate-950/78'
        }`}
      />
      <div className={`absolute inset-0 ${radialTint}`} />
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Download,
  Film,
  Image as ImageIcon,
  MessageSquare,
  Play,
  Square,
} from 'lucide-react';

interface CreateStudioViewProps {
  onSendFileToChat: (fileName: string, content: string) => void;
}

type CreateTab = 'image' | 'video' | 'html';
type ArtVariant = 'logo' | 'sticker' | 'imagen';
type HtmlTemplate = 'landing' | 'bio' | 'panel';

function hashText(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickPalette(prompt: string): { bg1: string; bg2: string; accent: string; glow: string } {
  const lower = prompt.toLowerCase();
  if (lower.includes('rojo') || lower.includes('fuego') || lower.includes('cyber')) {
    return { bg1: '#1a060d', bg2: '#3b0718', accent: '#fb7185', glow: '#f97316' };
  }
  if (lower.includes('oro') || lower.includes('dorad') || lower.includes('sol')) {
    return { bg1: '#141004', bg2: '#2e2206', accent: '#facc15', glow: '#fb923c' };
  }
  if (lower.includes('morad') || lower.includes('violet') || lower.includes('magent')) {
    return { bg1: '#120624', bg2: '#240b47', accent: '#e879f9', glow: '#818cf8' };
  }
  if (lower.includes('azul') || lower.includes('agua') || lower.includes('hielo')) {
    return { bg1: '#031226', bg2: '#072a4f', accent: '#38bdf8', glow: '#22d3ee' };
  }
  return { bg1: '#02130f', bg2: '#062b22', accent: '#34d399', glow: '#22d3ee' };
}

function drawLocalArtwork(
  canvas: HTMLCanvasElement,
  prompt: string,
  variant: ArtVariant
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const cleanPrompt = prompt.trim() || 'Scaner Muse SX';
  const seed = hashText(`${variant}:${cleanPrompt}`);
  const palette = pickPalette(cleanPrompt);

  ctx.clearRect(0, 0, w, h);

  if (variant === 'sticker') {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
    // Sticker white outer die-cut badge
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.bg2;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.39, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, palette.bg1);
    grad.addColorStop(1, palette.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle grid background
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Geometric emblem derived from prompt words
  const cx = w / 2;
  const cy = h * 0.44;
  const sides = 5 + (seed % 4);
  const radius = variant === 'logo' ? w * 0.22 : w * 0.25;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((seed % 360) * Math.PI) / 180);
  ctx.strokeStyle = palette.glow;
  ctx.lineWidth = 4;
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const angle = (i / sides) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * 0.72;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner ring
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Prompt initials & title typography
  const words = cleanPrompt.split(/\s+/).filter(Boolean);
  const initials = words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(initials || 'SX', cx, cy);

  const label = cleanPrompt.slice(0, 28);
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.accent;
  ctx.fillText(label, w / 2, h * 0.78);

  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.fillText(`GENERADOR LOCAL · ${variant.toUpperCase()}`, w / 2, h * 0.87);
}

function buildHtmlTemplate(description: string, template: HtmlTemplate): string {
  const cleanTitle = (description.trim() || 'Proyecto SXcaner').slice(0, 60);
  const safeEscaped = cleanTitle
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safeBody = (description.trim() || 'Prototipo HTML generado localmente para pruebas rápidas.')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const subtitle =
    template === 'landing'
      ? 'Página de aterrizaje generada localmente'
      : template === 'bio'
      ? 'Tarjeta digital de enlaces y presentación'
      : 'Panel interactivo de estado local';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeEscaped}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at top, #082f49, #020617 70%);
      color: #e2e8f0;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 640px;
      border: 1px solid rgba(34, 211, 238, 0.45);
      border-radius: 16px;
      background: rgba(2, 12, 27, 0.82);
      padding: 28px;
      box-shadow: 0 0 32px rgba(16, 185, 129, 0.22);
    }
    .kicker {
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #34d399;
      margin-bottom: 8px;
    }
    h1 { margin: 0 0 12px; font-size: 26px; color: #f8fafc; }
    p { margin: 0 0 20px; line-height: 1.6; color: #cbd5e1; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    button {
      border: 1px solid #34d399;
      background: #065f46;
      color: #ecfdf5;
      padding: 10px 16px;
      border-radius: 10px;
      font-weight: 600;
      cursor: pointer;
    }
    .status {
      margin-top: 16px;
      font-size: 13px;
      color: #38bdf8;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="kicker">${subtitle}</div>
    <h1>${safeEscaped}</h1>
    <p>${safeBody}</p>
    <div class="actions">
      <button type="button" onclick="document.getElementById('msg').textContent = 'Acción local ejecutada correctamente.'">
        Probar interacción
      </button>
    </div>
    <div id="msg" class="status">Listo para descargar como .html</div>
  </main>
</body>
</html>`;
}

export function CreateStudioView({ onSendFileToChat }: CreateStudioViewProps) {
  const [tab, setTab] = useState<CreateTab>('image');

  // Image / Sticker / Logo state
  const [artPrompt, setArtPrompt] = useState('Scaner Muse Neo Matrix');
  const [artVariant, setArtVariant] = useState<ArtVariant>('logo');
  const artCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Video state
  const [videoPrompt, setVideoPrompt] = useState('Presentación Neón SXcaner');
  const [videoSeconds, setVideoSeconds] = useState<5 | 10 | 15>(5);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [recordedWebmUrl, setRecordedWebmUrl] = useState<string | null>(null);
  const [videoUnsupported, setVideoUnsupported] = useState(false);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  // HTML state
  const [htmlPrompt, setHtmlPrompt] = useState('Portal interactivo WWBookscaner');
  const [htmlTemplate, setHtmlTemplate] = useState<HtmlTemplate>('landing');

  const generatedHtml = useMemo(
    () => buildHtmlTemplate(htmlPrompt, htmlTemplate),
    [htmlPrompt, htmlTemplate]
  );

  // Render local artwork whenever prompt/variant changes
  useEffect(() => {
    if (tab !== 'image' || !artCanvasRef.current) return;
    drawLocalArtwork(artCanvasRef.current, artPrompt, artVariant);
  }, [tab, artPrompt, artVariant]);

  // Animate local video canvas preview
  useEffect(() => {
    if (tab !== 'video') return;
    const canvas = videoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let frame = 0;
    const palette = pickPalette(videoPrompt);

    const draw = () => {
      frame += 1;
      const w = canvas.width;
      const h = canvas.height;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, palette.bg1);
      grad.addColorStop(1, palette.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated horizon & wave
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1;
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 24, h * 0.55);
        ctx.lineTo(w / 2 + i * 110, h);
        ctx.stroke();
      }

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = h * 0.45 + Math.sin(x * 0.02 + frame * 0.07) * 34;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText((videoPrompt.trim() || 'Clip SXcaner').slice(0, 32), w / 2, h * 0.28);

      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillStyle = palette.accent;
      ctx.fillText(`CLIP LOCAL ANIMADO · ${videoSeconds}s`, w / 2, h * 0.85);

      rafId = window.requestAnimationFrame(draw);
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [tab, videoPrompt, videoSeconds]);

  useEffect(() => {
    return () => {
      if (recordedWebmUrl) {
        URL.revokeObjectURL(recordedWebmUrl);
      }
    };
  }, [recordedWebmUrl]);

  const handleDownloadPng = () => {
    const canvas = artCanvasRef.current;
    if (!canvas) return;
    drawLocalArtwork(canvas, artPrompt, artVariant);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `scaner-${artVariant}-${Date.now()}.png`;
    a.click();
  };

  const handleRecordVideo = () => {
    const canvas = videoCanvasRef.current;
    if (
      !canvas ||
      typeof MediaRecorder === 'undefined' ||
      typeof canvas.captureStream !== 'function'
    ) {
      setVideoUnsupported(true);
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      if (!mimeType) {
        setVideoUnsupported(true);
        return;
      }

      if (recordedWebmUrl) {
        URL.revokeObjectURL(recordedWebmUrl);
        setRecordedWebmUrl(null);
      }

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedWebmUrl(url);
        setIsRecording(false);
        setRecordingProgress(100);
      };

      setVideoUnsupported(false);
      setIsRecording(true);
      setRecordingProgress(0);
      recorder.start(250);

      const startedAt = Date.now();
      const totalMs = videoSeconds * 1000;
      const timer = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
        setRecordingProgress(pct);
        if (elapsed >= totalMs) {
          window.clearInterval(timer);
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }
      }, 200);
    } catch {
      setVideoUnsupported(true);
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creacion-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Crear (Imagen, Video y HTML)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Estudio gratuito en navegador: generador local de PNG, clips WebM con Canvas + MediaRecorder y páginas HTML en iframe sandbox.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('image')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn ${
              tab === 'image' ? 'neon-btn-active' : ''
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Imagen / Sticker / Logo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('video')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn ${
              tab === 'video' ? 'neon-btn-active' : ''
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Video</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('html')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn ${
              tab === 'html' ? 'neon-btn-active' : ''
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>HTML</span>
          </button>
        </div>
      </div>

      {/* TAB 1: Imagen / Sticker / Logo */}
      {tab === 'image' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="rounded-xl border neon-card-surface p-6 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                generador local (Canvas / SVG · sin API de pago)
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Generar Imagen, Sticker o Logo en PNG
              </h2>
            </div>

            <label className="block space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>Texto o palabras clave (incluye colores como azul, rojo, oro, morado)</span>
              <input
                type="text"
                value={artPrompt}
                onChange={(e) => setArtPrompt(e.target.value)}
                placeholder="Ej. Logo Cyber Azul Scaner"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs text-slate-600 dark:text-slate-300 block">Formato</span>
              <div className="flex flex-wrap gap-2">
                {(['logo', 'sticker', 'imagen'] as ArtVariant[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setArtVariant(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer neon-btn ${
                      artVariant === v ? 'neon-btn-active' : ''
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn-primary"
            >
              <Download className="w-4 h-4" />
              <span>Descargar PNG</span>
            </button>
          </div>

          <div className="rounded-xl border neon-card-surface p-6 flex flex-col items-center gap-3">
            <canvas
              ref={artCanvasRef}
              width={512}
              height={512}
              className="w-full max-w-[360px] aspect-square rounded-xl border border-cyan-400/40 bg-slate-950"
            />
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              512 × 512 px · generador local
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: Video */}
      {tab === 'video' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="rounded-xl border neon-card-surface p-6 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                Canvas animado + MediaRecorder (hasta 15 s)
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Clip de video local (.webm)
              </h2>
            </div>

            <label className="block space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>Título del clip</span>
              <input
                type="text"
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs text-slate-600 dark:text-slate-300 block">Duración máxima</span>
              <div className="flex gap-2">
                {([5, 10, 15] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={isRecording}
                    onClick={() => setVideoSeconds(sec)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums cursor-pointer neon-btn ${
                      videoSeconds === sec ? 'neon-btn-active' : ''
                    }`}
                  >
                    {sec} s
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isRecording ? (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn-primary"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Detener ({recordingProgress}%)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRecordVideo}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn-primary"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Grabar clip ({videoSeconds} s)</span>
                </button>
              )}

              {recordedWebmUrl && (
                <a
                  href={recordedWebmUrl}
                  download={`clip-scaner-${videoSeconds}s.webm`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar .webm</span>
                </a>
              )}
            </div>

            {videoUnsupported && (
              <div className="p-3 rounded-lg border border-amber-400/50 bg-amber-950/30 text-xs text-amber-200">
                Storyboard DEMO: este navegador no admite MediaRecorder sobre Canvas. Usa la vista previa animada o captura de pantalla.
              </div>
            )}
          </div>

          <div className="rounded-xl border neon-card-surface p-6 space-y-3">
            <canvas
              ref={videoCanvasRef}
              width={640}
              height={360}
              className="w-full aspect-video rounded-xl border border-cyan-400/40 bg-slate-950"
            />
            {recordedWebmUrl && (
              <video
                src={recordedWebmUrl}
                controls
                className="w-full rounded-xl border border-emerald-400/40"
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 3: HTML */}
      {tab === 'html' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="rounded-xl border neon-card-surface p-6 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                Vista previa en iframe sandbox · descarga local .html
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Generar archivo HTML
              </h2>
            </div>

            <label className="block space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>Descripción o propósito del HTML</span>
              <textarea
                rows={4}
                value={htmlPrompt}
                onChange={(e) => setHtmlPrompt(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'landing', label: 'Landing Neón' },
                  { id: 'bio', label: 'Tarjeta / Bio' },
                  { id: 'panel', label: 'Panel / App' },
                ] as const
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setHtmlTemplate(tpl.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer neon-btn ${
                    htmlTemplate === tpl.id ? 'neon-btn-active' : ''
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn-primary"
              >
                <Download className="w-4 h-4" />
                <span>Descargar .html</span>
              </button>
              <button
                type="button"
                onClick={() => onSendFileToChat('pagina-generada.html', generatedHtml)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Mejorar en chat</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border neon-card-surface p-4 space-y-2">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Vista previa aislada (iframe sandbox)
            </div>
            <iframe
              title="Vista previa HTML generada"
              sandbox="allow-scripts"
              srcDoc={generatedHtml}
              className="w-full h-80 rounded-lg border border-cyan-400/30 bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}

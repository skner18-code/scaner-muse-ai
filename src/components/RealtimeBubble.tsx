import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Image as ImageIcon,
  Mic,
  MicOff,
  Monitor,
  PhoneCall,
  Square,
  X,
} from 'lucide-react';
import { VOICE_STYLE_OPTIONS } from '../data/models';
import type { GeminiModelId, VoiceStyleId } from '../types';
import {
  getSpeechRecognitionCtor,
  speakSpanish,
  type SpeechRecognitionLike,
} from '../utils/speech';

const DEFAULT_AVATAR = '/icon.webp';

interface RealtimeBubbleProps {
  systemInstruction: string;
  voiceStyle: VoiceStyleId;
  selectedModel: GeminiModelId;
}

export function RealtimeBubble({
  systemInstruction,
  voiceStyle,
  selectedModel,
}: RealtimeBubbleProps) {
  const [open, setOpen] = useState(false);
  const [loopActive, setLoopActive] = useState(false);
  const [loopStatus, setLoopStatus] = useState('Listo para conversación en bucle');
  const [lastExchange, setLastExchange] = useState<{ user: string; ai: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Local media preview state (nothing uploaded)
  const [cameraActive, setCameraActive] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR);
  const [avatarIsVideo, setAvatarIsVideo] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const loopActiveRef = useRef(false);

  useEffect(() => {
    loopActiveRef.current = loopActive;
  }, [loopActive]);

  const stopMediaStream = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setScreenActive(false);
  };

  const stopLoop = () => {
    loopActiveRef.current = false;
    setLoopActive(false);
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setLoopStatus('Bucle detenido');
  };

  useEffect(() => {
    return () => {
      stopMediaStream();
      stopLoop();
      if (avatarUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarUrl);
      }
    };
  }, []);

  const runVoiceTurn = async (spokenText: string) => {
    setLoopStatus('Consultando Gemini...');
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          thinkingLevel: 'LOW',
          systemInstruction,
          history: [],
          message: spokenText,
          attachments: [],
          useSearch: false,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Error al conectar con el chat.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let reply = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';
        for (const frame of frames) {
          let eventType = 'message';
          let dataRaw = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
          }
          if (!dataRaw) continue;
          try {
            const parsed = JSON.parse(dataRaw);
            if (eventType === 'chunk' && typeof parsed.text === 'string') {
              reply += parsed.text;
            }
          } catch {
            // ignore partial frame
          }
        }
      }

      const finalReply = reply.trim() || 'No recibí respuesta de texto.';
      setLastExchange({ user: spokenText, ai: finalReply });

      if (!loopActiveRef.current) return;
      setLoopStatus('Hablando respuesta...');

      speakSpanish(finalReply, voiceStyle, {
        onEnd: () => {
          if (loopActiveRef.current) {
            listenOnce();
          }
        },
        onError: () => {
          if (loopActiveRef.current) {
            listenOnce();
          }
        },
      });
    } catch {
      setNotice('No se pudo responder desde /api/chat en el bucle de voz.');
      stopLoop();
    }
  };

  const listenOnce = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setNotice('Reconocimiento de voz (es-MX) no compatible con este navegador.');
      stopLoop();
      return;
    }

    const recognition = new Ctor();
    recognition.lang = 'es-MX';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;
    setLoopStatus('Escuchando (es-MX)...');

    let captured = '';
    recognition.onresult = (event) => {
      for (let i = 0; i < event.results.length; i++) {
        captured += event.results[i][0]?.transcript || '';
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setNotice('Permiso de micrófono denegado.');
        stopLoop();
      } else if (ev.error !== 'aborted' && loopActiveRef.current) {
        setLoopStatus('Sin voz detectada, reintentando...');
        window.setTimeout(() => {
          if (loopActiveRef.current) listenOnce();
        }, 600);
      }
    };

    recognition.onend = () => {
      if (!loopActiveRef.current) return;
      const clean = captured.trim();
      if (clean) {
        void runVoiceTurn(clean);
      } else {
        window.setTimeout(() => {
          if (loopActiveRef.current) listenOnce();
        }, 450);
      }
    };

    try {
      recognition.start();
    } catch {
      stopLoop();
    }
  };

  const toggleVoiceLoop = () => {
    setNotice(null);
    if (loopActive) {
      stopLoop();
    } else {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setNotice('Hablar/Escuchar en bucle requiere SpeechRecognition (es-MX), no disponible aquí.');
        return;
      }
      loopActiveRef.current = true;
      setLoopActive(true);
      listenOnce();
    }
  };

  const startCamera = async () => {
    setNotice(null);
    if (cameraActive) {
      stopMediaStream();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice('Este navegador no permite acceso local a cámara (getUserMedia).');
      return;
    }
    stopMediaStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      mediaStreamRef.current = stream;
      setCameraActive(true);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
    } catch {
      setNotice('Permiso de cámara denegado o cámara no disponible.');
    }
  };

  const startScreenShare = async () => {
    setNotice(null);
    if (screenActive) {
      stopMediaStream();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setNotice('Este navegador no permite compartir pantalla (getDisplayMedia).');
      return;
    }
    stopMediaStream();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      mediaStreamRef.current = stream;
      setScreenActive(true);
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopMediaStream();
      });
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
    } catch {
      setNotice('Compartir pantalla cancelado o no permitido.');
    }
  };

  const handleCapturePng = () => {
    setNotice(null);
    const video = previewVideoRef.current;
    const canvas = document.createElement('canvas');

    if ((cameraActive || screenActive) && video && video.videoWidth > 0 && video.videoHeight > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
    } else {
      const bgCanvas = document.querySelector('canvas');
      if (bgCanvas && bgCanvas.width > 0 && bgCanvas.height > 0) {
        canvas.width = bgCanvas.width;
        canvas.height = bgCanvas.height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(bgCanvas, 0, 0);
      } else {
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#020617';
          ctx.fillRect(0, 0, 640, 360);
          ctx.fillStyle = '#34d399';
          ctx.font = '600 20px sans-serif';
          ctx.fillText('Captura local Scaner Muse', 32, 180);
        }
      }
    }

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `scaner-captura-${Date.now()}.png`;
    a.click();
    setNotice('Captura descargada como PNG (el navegador no guarda directo en la galería).');
  };

  const handleAvatarSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarUrl.startsWith('blob:')) {
      URL.revokeObjectURL(avatarUrl);
    }
    const url = URL.createObjectURL(file);
    setAvatarIsVideo(file.type.startsWith('video/'));
    setAvatarUrl(url);
    e.target.value = '';
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-cyan-400/50 bg-slate-950/95 text-slate-100 shadow-2xl p-4 space-y-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-cyan-500/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-emerald-400/70 shrink-0">
                {avatarIsVideo ? (
                  <video src={avatarUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                ) : (
                  <img src={avatarUrl} alt="Avatar IA" className="w-full h-full object-cover object-center" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  Interacción en tiempo real
                </div>
                <div className="text-[11px] text-emerald-300 truncate">{loopStatus}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar burbuja"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Local Camera / Screen Video Preview */}
          <div className={cameraActive || screenActive ? 'block' : 'hidden'}>
            <video
              ref={previewVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-36 rounded-xl border border-cyan-400/40 bg-black object-cover"
            />
          </div>

          {/* Main Voice Loop Toggle */}
          <button
            type="button"
            onClick={toggleVoiceLoop}
            className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              loopActive ? 'neon-btn-primary' : 'neon-btn'
            }`}
          >
            {loopActive ? <Square className="w-3.5 h-3.5" /> : <PhoneCall className="w-3.5 h-3.5" />}
            <span>{loopActive ? 'Detener hablar/escuchar' : 'Hablar / Escuchar en bucle'}</span>
          </button>

          {/* Local Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={startCamera}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer neon-btn ${
                cameraActive ? 'neon-btn-active' : ''
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{cameraActive ? 'Cerrar cámara' : 'Cámara'}</span>
            </button>

            <button
              type="button"
              onClick={startScreenShare}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer neon-btn ${
                screenActive ? 'neon-btn-active' : ''
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{screenActive ? 'Dejar pantalla' : 'Pantalla'}</span>
            </button>

            <button
              type="button"
              onClick={handleCapturePng}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer neon-btn"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Captura PNG</span>
            </button>

            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer neon-btn"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Avatar</span>
            </button>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleAvatarSelected}
            className="hidden"
          />

          {lastExchange && (
            <div className="p-2.5 rounded-lg border border-cyan-500/20 bg-slate-900/80 space-y-1 text-[11px] max-h-28 overflow-y-auto">
              <div className="text-slate-300">
                <strong className="text-cyan-300">Tú:</strong> {lastExchange.user}
              </div>
              <div className="text-slate-200">
                <strong className="text-emerald-300">Gemini:</strong> {lastExchange.ai}
              </div>
            </div>
          )}

          {notice && (
            <div className="text-[11px] text-amber-300 leading-snug">{notice}</div>
          )}

          <p className="text-[10px] text-slate-400 leading-snug">
            Voz: {VOICE_STYLE_OPTIONS.find((v) => v.id === voiceStyle)?.label || 'Hombre natural'} (estilo de voz, no clonación). Todo local, nada se sube; la captura se descarga como PNG.
          </p>
        </div>
      )}

      {/* Circular Floating AI Bubble Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir burbuja de interacción en tiempo real"
        className={`relative w-14 h-14 rounded-full overflow-hidden border-2 shadow-[0_0_24px_rgba(34,211,238,0.55)] cursor-pointer transition-transform hover:scale-105 ${
          loopActive ? 'border-emerald-400 animate-pulse' : 'border-cyan-400'
        }`}
      >
        {avatarIsVideo ? (
          <video
            src={avatarUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={avatarUrl}
            alt="Burbuja IA"
            className="w-full h-full object-cover object-center"
          />
        )}
        <span className="sr-only">Burbuja IA</span>
        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-950/90 border border-emerald-400 flex items-center justify-center">
          {loopActive ? <Mic className="w-2.5 h-2.5 text-emerald-400" /> : <MicOff className="w-2.5 h-2.5 text-cyan-300" />}
        </span>
      </button>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ExternalLink,
  FileCode2,
  FolderKanban,
  GitBranch,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACTIVE_CHAT_MODELS,
  VOICE_STYLE_OPTIONS,
  WWBOOKSCANER_DOOR_URL,
} from '../data/models';
import type {
  AttachmentItem,
  ChatMessage,
  ChatSession,
  GeminiModelId,
  ThinkingLevelOption,
  VoiceStyleId,
  WorkspaceView,
} from '../types';
import {
  getSpeechRecognitionCtor,
  speakSpanish,
  type SpeechRecognitionLike,
} from '../utils/speech';
import { MessageContent } from './MessageContent';
import { WWBookscanerPromo } from './WWBookscanerPromo';
import HENRY_AVATAR from '../assets/images/avatar_henry_owner_1796277380614.jpg';

const SCANER_AVATAR = '/icon.webp';

interface ChatViewProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  selectedModel: GeminiModelId;
  setSelectedModel: (model: GeminiModelId) => void;
  systemInstruction: string;
  onNavigate: (view: WorkspaceView) => void;
  chatSessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearHistory: () => void;
  onNewConversation: () => void;
  voiceStyle: VoiceStyleId;
  setVoiceStyle: (style: VoiceStyleId) => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Arquitectura modular React y Express',
    prompt:
      'Propón una estructura limpia de carpetas y contratos de API en TypeScript para una aplicación React 19 con backend Express y Gemini.',
  },
  {
    title: 'Revisión y limpieza de componentes',
    prompt:
      '¿Qué criterios prácticos recomiendas para dividir un componente grande de React en módulos mantenibles sin perder rendimiento?',
  },
  {
    title: 'Estructura JSON y código listo para copiar',
    prompt:
      'Dame un ejemplo en JSON con la configuración limpia de un proyecto React + Vite + Express.',
  },
];

const QUICK_FORMAT_ACTIONS: Array<{ label: string; promptPrefix: string }> = [
  {
    label: 'Generar JSON',
    promptPrefix: 'Genera la respuesta en un bloque ```json válido y bien indentado sobre: ',
  },
  {
    label: 'Generar TXT',
    promptPrefix: 'Genera el contenido como texto plano limpio dentro de un bloque ```txt sobre: ',
  },
  {
    label: 'Generar JS',
    promptPrefix: 'Genera código limpio en JavaScript moderno dentro de un bloque ```javascript para: ',
  },
  {
    label: 'Generar Python',
    promptPrefix: 'Genera un script limpio en Python 3 dentro de un bloque ```python para: ',
  },
];

export function ChatView({
  messages,
  setMessages,
  selectedModel,
  setSelectedModel,
  systemInstruction,
  onNavigate,
  chatSessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onClearHistory,
  onNewConversation,
  voiceStyle,
  setVoiceStyle,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevelOption>('LOW');
  const [useSearch, setUseSearch] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeModelMeta =
    ACTIVE_CHAT_MODELS.find((m) => m.id === selectedModel) || ACTIVE_CHAT_MODELS[0];

  useEffect(() => {
    if (!activeModelMeta.supportsXHigh && thinkingLevel === 'XHIGH') {
      setThinkingLevel('HIGH');
    }
  }, [activeModelMeta.supportsXHigh, thinkingLevel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isStreaming]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (msgId: string, rawText: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setMicNotice('La síntesis de voz (speechSynthesis) no es compatible con este navegador.');
      return;
    }
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    speakSpanish(rawText, voiceStyle, {
      onEnd: () => setSpeakingMsgId(null),
      onError: () => setSpeakingMsgId(null),
    });
  };

  const toggleMicrophone = () => {
    setMicNotice(null);
    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicNotice(
        'Dictado no compatible: este navegador no soporta Web Speech Recognition (es-MX).'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'es-MX';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || '';
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          setInput((prev) => (prev.trim() ? `${prev.trim()} ${cleaned}` : cleaned));
          textareaRef.current?.focus();
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setMicNotice('Permiso de micrófono denegado en el navegador.');
        } else if (event.error !== 'aborted') {
          setMicNotice(`Error de micrófono (${event.error}). Intenta nuevamente.`);
        }
        setIsListeningMic(false);
      };

      recognition.onend = () => {
        setIsListeningMic(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListeningMic(true);
      recognition.start();
    } catch {
      setIsListeningMic(false);
      setMicNotice('No se pudo iniciar el micrófono en este dispositivo.');
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`No se pudo leer ${file.name}.`));
      reader.readAsDataURL(file);
    });

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadError(null);
    setAttachMenuOpen(false);
    if (files.length === 0) return;

    const nextItems: AttachmentItem[] = [];
    for (const file of files.slice(0, 4)) {
      if (file.size > 12 * 1024 * 1024) {
        setUploadError(`El archivo ${file.name} supera el límite de 12 MB.`);
        continue;
      }

      if (file.type.startsWith('image/')) {
        const dataUrl = await readFileAsDataUrl(file);
        nextItems.push({
          id: `${Date.now()}-${file.name}`,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: 'image',
          data: dataUrl,
        });
      } else if (file.type.startsWith('video/')) {
        const dataUrl = await readFileAsDataUrl(file);
        nextItems.push({
          id: `${Date.now()}-${file.name}`,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: 'video',
          data: dataUrl,
        });
      } else {
        const textContent = await file.text();
        nextItems.push({
          id: `${Date.now()}-${file.name}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          kind: 'text',
          data: textContent,
        });
      }
    }

    setAttachments((prev) => [...prev, ...nextItems].slice(0, 6));
    e.target.value = '';
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleQuickFormat = (promptPrefix: string) => {
    const topic = input.trim();
    if (topic) {
      sendMessage(`${promptPrefix}${topic}`);
    } else {
      setInput(promptPrefix);
      textareaRef.current?.focus();
    }
  };

  const sendMessage = async (overrideText?: string, forceSearch?: boolean) => {
    const textToSend = (overrideText ?? input).trim();
    if ((!textToSend && attachments.length === 0) || isStreaming) return;

    const nowTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: nowTime,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const assistantId = `model-${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'model',
      text: '',
      timestamp: nowTime,
      model: selectedModel,
    };

    // Strip heavy binary payloads from older turns to prevent request bloat/timeouts
    const historyPayload = messages
      .filter((m) => !m.error && (m.text.trim().length > 0 || (m.attachments?.length ?? 0) > 0))
      .slice(-16)
      .map((m) => ({
        role: m.role,
        text: m.text,
        attachments: m.attachments?.filter(
          (att) => att.kind === 'text' || (att.data && att.data.length < 350000)
        ),
      }));

    const pendingAttachments = [...attachments];

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    if (!overrideText) setInput('');
    setAttachments([]);
    setUploadError(null);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const clientTimeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 58000);

    let accumulatedText = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: selectedModel,
          thinkingLevel,
          systemInstruction,
          history: historyPayload,
          message: textToSend,
          attachments: pendingAttachments,
          useSearch: forceSearch ?? useSearch,
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Error del servidor (${response.status}).`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let eventType = 'message';
          let dataRaw = '';
          for (const line of lines) {
            if (line.startsWith(':')) continue;
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataRaw += line.slice(5).trim();
            }
          }
          if (!dataRaw) continue;

          try {
            const parsed = JSON.parse(dataRaw);
            if (eventType === 'chunk' && typeof parsed.text === 'string') {
              accumulatedText += parsed.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: m.text + parsed.text } : m
                )
              );
            } else if (eventType === 'done') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        sources: parsed.sources?.length ? parsed.sources : undefined,
                        usage: parsed.usage,
                      }
                    : m
                )
              );
              if (voiceMode && accumulatedText) {
                speakText(assistantId, accumulatedText);
              }
            } else if (eventType === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, error: parsed.error || 'No se pudo generar la respuesta.' }
                    : m
                )
              );
            }
          } catch {
            // ignore incomplete JSON frame
          }
        }
      }
    } catch (err) {
      if (timedOut) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  error:
                    'La consulta superó el tiempo límite (58 s). Intenta una pregunta más concreta con Gemini 3.1 Flash-Lite.',
                }
              : m
          )
        );
      } else if ((err as Error).name !== 'AbortError') {
        const rawMsg = err instanceof Error ? err.message : '';
        const friendly =
          rawMsg.toLowerCase().includes('failed to fetch') ||
          rawMsg.toLowerCase().includes('networkerror')
            ? 'No se pudo completar la conexión con /api/chat. Verifica que el servidor siga activo o reduce el tamaño de los archivos adjuntos.'
            : rawMsg || 'Error de conexión con el servidor.';
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, error: friendly } : m))
        );
      }
    } finally {
      clearTimeout(clientTimeout);
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full">
      {/* Workspace Configuration Bar */}
      <div className="border-b neon-bar-surface px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="model-select"
              className="text-xs font-medium text-slate-500 dark:text-slate-300 whitespace-nowrap"
            >
              Modelo gratuito
            </label>
            <select
              id="model-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as GeminiModelId)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-emerald-500/40 bg-slate-50 dark:bg-slate-900/90 text-xs font-medium text-slate-900 dark:text-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {ACTIVE_CHAT_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.tierLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-300 whitespace-nowrap">
              Razonamiento
            </span>
            <div className="inline-flex items-center gap-1">
              {(['LOW', 'MEDIUM', 'HIGH', 'XHIGH'] as ThinkingLevelOption[]).map((lvl) => {
                const disabled = lvl === 'XHIGH' && !activeModelMeta.supportsXHigh;
                const labels: Record<ThinkingLevelOption, string> = {
                  LOW: 'Bajo',
                  MEDIUM: 'Medio',
                  HIGH: 'Alto',
                  XHIGH: 'Máximo',
                };
                const active = thinkingLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={disabled}
                    onClick={() => setThinkingLevel(lvl)}
                    className={`px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed neon-btn ${
                      active ? 'neon-btn-active' : ''
                    }`}
                  >
                    {labels[lvl]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <label htmlFor="voice-style-select" className="sr-only">
              Estilo de voz
            </label>
            <select
              id="voice-style-select"
              value={voiceStyle}
              onChange={(e) => setVoiceStyle(e.target.value as VoiceStyleId)}
              title="estilo de voz, no clonación"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-emerald-500/40 bg-slate-50 dark:bg-slate-900/90 text-xs font-medium text-slate-900 dark:text-emerald-100 focus:outline-none"
            >
              {VOICE_STYLE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                speakText('voice-preview', 'Hola, soy Scaner Muse, esta es la voz elegida')
              }
              title="Reproducir muestra con la voz seleccionada"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
                speakingMsgId === 'voice-preview' ? 'neon-btn-active' : ''
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{speakingMsgId === 'voice-preview' ? 'Detener' : 'Probar voz'}</span>
            </button>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              estilo de voz, no clonación
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setHistoryOpen((v) => !v);
              setConfirmClearHistory(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn tabular-nums ${
              historyOpen ? 'neon-btn-active' : ''
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Historial ({chatSessions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !voiceMode;
              setVoiceMode(next);
              if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                setSpeakingMsgId(null);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
              voiceMode ? 'neon-btn-active' : ''
            }`}
          >
            {voiceMode ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceMode ? 'Modo voz activo' : 'Modo voz'}</span>
          </button>

          <button
            type="button"
            onClick={() => setUseSearch((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
              useSearch ? 'neon-btn-active' : ''
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{useSearch ? 'Web activa' : 'Búsqueda web'}</span>
          </button>
        </div>
      </div>

      {/* Local-Only Chat History Panel (Never sent to Google Drive) */}
      {historyOpen && (
        <div className="border-b neon-bar-surface px-6 py-4">
          <div className="max-w-4xl mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Historial local en este navegador
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Guardado en localStorage · nada se envía a Google Drive · estilo de voz, no clonación.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onNewConversation();
                    setHistoryOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer neon-btn"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva sesión</span>
                </button>
                {chatSessions.length > 0 && !confirmClearHistory && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer neon-btn text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Borrar historial</span>
                  </button>
                )}
                {confirmClearHistory && (
                  <div className="inline-flex items-center gap-1.5">
                    <span className="text-xs text-red-600 dark:text-red-300 font-medium">
                      ¿Borrar todo?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClearHistory(false);
                      }}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                    >
                      Sí, borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="px-2.5 py-1 rounded-md text-xs font-medium neon-btn cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>

            {chatSessions.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
                Aún no hay conversaciones guardadas en este navegador.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {chatSessions.map((session) => {
                  const isCurrent = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors ${
                        isCurrent
                          ? 'border-emerald-400/70 bg-emerald-500/10'
                          : 'border-slate-200 dark:border-cyan-500/20 bg-slate-50/70 dark:bg-slate-900/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSession(session.id);
                          setHistoryOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {session.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                          {session.messages.length} mensajes · {session.updatedAt}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label={`Eliminar sesión ${session.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Conversation Viewport */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-5">
        <div className="max-w-4xl mx-auto space-y-5">
          {messages.length === 0 ? (
            <div className="py-2 space-y-5">
              <div className="rounded-xl border neon-card-surface p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-cyan-500/20">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-cyan-400/55 bg-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)] shrink-0">
                      <img
                        src={SCANER_AVATAR}
                        alt="Logo oficial Scaner Muse AI — sxcaner GIA Gadrael"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
                        Chat Gemini en español · Scaner Muse
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                        Motor Gemini gratuito (Flash-Lite por defecto, razonamiento Bajo). Tus archivos SOUL, MEMORY e historial viven localmente en tu navegador.
                      </p>
                    </div>
                  </div>

                  <a
                    href={WWBOOKSCANER_DOOR_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
                  >
                    <span>Entrar a WWBookscaner</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Functional Neon Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('create')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Crear (Imagen, Video, HTML)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('refactor')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>Limpiar archivo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ecosystem')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>Puertas SXcaner y GitHub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('workspace')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                  >
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>Ajustes Memoria y Alma</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('catalog')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Catálogo gratuito</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-medium text-slate-500 dark:text-slate-300">
                  Puntos de partida recomendados
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="text-left p-3.5 rounded-xl cursor-pointer space-y-1 neon-btn"
                    >
                      <div className="text-sm font-semibold">{item.title}</div>
                      <p className="text-xs opacity-85 leading-relaxed line-clamp-3">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <article
                  key={msg.id}
                  className={`flex items-start gap-4 rounded-xl border p-4 sm:p-5 ${
                    isUser ? 'neon-card-surface' : 'neon-bar-surface'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 dark:border-cyan-500/40 bg-slate-200 dark:bg-slate-800 shrink-0">
                    <img
                      src={isUser ? HENRY_AVATAR : SCANER_AVATAR}
                      alt={isUser ? 'Usuario' : 'Gemini'}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${isUser ? '' : 'object-center'}`}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {isUser ? 'Tú' : 'Gemini'}
                        </span>
                        {msg.model && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.model}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{msg.timestamp}</span>
                        {msg.usage?.totalTokens !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {msg.usage.totalTokens.toLocaleString('es-ES')} tokens
                            </span>
                          </>
                        )}
                      </div>

                      {!isUser && msg.text && !msg.error && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.id, msg.text)}
                          title="estilo de voz, no clonación"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer neon-btn ${
                            speakingMsgId === msg.id ? 'neon-btn-active' : ''
                          }`}
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>{speakingMsgId === msg.id ? 'Detener' : 'Escuchar'}</span>
                        </button>
                      )}
                    </div>

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.attachments.map((att) =>
                          att.kind === 'image' && att.data ? (
                            <div
                              key={att.id}
                              className="w-32 h-24 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                            >
                              <img
                                src={att.data}
                                alt={att.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : att.kind === 'video' && att.data ? (
                            <div
                              key={att.id}
                              className="w-44 h-28 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-black"
                            >
                              <video
                                src={att.data}
                                controls
                                className="w-full h-full object-contain"
                              />
                            </div>
                          ) : (
                            <div
                              key={att.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300"
                            >
                              <FileCode2 className="w-3.5 h-3.5 text-slate-500" />
                              <span className="truncate max-w-[180px]">{att.name}</span>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {msg.error ? (
                      <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{msg.error}</span>
                      </div>
                    ) : msg.text ? (
                      <MessageContent text={msg.text} />
                    ) : (
                      <div className="text-sm text-slate-500 dark:text-slate-300 py-1">
                        Procesando con Gemini...
                      </div>
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Fuentes consultadas
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {msg.sources.map((src, idx) => (
                            <a
                              key={idx}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                            >
                              <span>{src.title}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* WWBookscaner Animated Promo Box below Conversation Viewport */}
      <div className="px-4 sm:px-8 py-2 border-t border-cyan-500/20 bg-slate-950/35 shrink-0">
        <div className="max-w-4xl mx-auto">
          <WWBookscanerPromo />
        </div>
      </div>

      {/* Composer */}
      <div className="border-t neon-bar-surface px-4 sm:px-8 py-3 shrink-0">
        <div className="max-w-4xl mx-auto space-y-2">
          {/* Quick Clean-Code Format Prompts */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_FORMAT_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => handleQuickFormat(action.promptPrefix)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  {action.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Voz: estilo de voz, no clonación
            </span>
          </div>

          {(uploadError || micNotice) && (
            <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadError || micNotice}</span>
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-emerald-500/30 bg-slate-50 dark:bg-slate-900/80 text-xs text-slate-700 dark:text-slate-200"
                >
                  {att.kind === 'image' ? (
                    <img
                      src={att.data}
                      alt={att.name}
                      className="w-7 h-7 rounded object-cover border border-emerald-500/30"
                    />
                  ) : att.kind === 'video' ? (
                    <Video className="w-4 h-4 text-cyan-400" />
                  ) : (
                    <FileCode2 className="w-4 h-4 text-slate-500" />
                  )}
                  <span className="font-mono max-w-[160px] truncate">{att.name}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${att.name}`}
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2 rounded-xl border border-slate-200 dark:border-emerald-500/35 bg-slate-50/90 dark:bg-slate-950/75 p-2 focus-within:border-emerald-400 transition-colors">
            {/* Hidden file & camera inputs */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.ts,.tsx,.js,.jsx,.json,.css,.html,.md,.txt,.py,.sql,.csv"
              onChange={handleFilesSelected}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilesSelected}
              className="hidden"
            />

            {/* '+' Attach Menu */}
            <div ref={attachMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setAttachMenuOpen((v) => !v)}
                aria-label="Adjuntar archivo, foto, video o cámara"
                title="Adjuntar archivos, fotos, videos o cámara"
                className={`p-2.5 rounded-lg cursor-pointer neon-btn ${
                  attachMenuOpen ? 'neon-btn-active' : ''
                }`}
              >
                <Plus className="w-4 h-4" />
              </button>

              {attachMenuOpen && (
                <div className="absolute bottom-full left-0 mb-2 w-60 rounded-xl border border-cyan-400/50 bg-white dark:bg-slate-950/95 shadow-xl p-1.5 space-y-1 z-40">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left text-slate-800 dark:text-slate-100 hover:bg-emerald-500/15 cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Archivo, foto o video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left text-slate-800 dark:text-slate-100 hover:bg-emerald-500/15 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Tomar foto con cámara</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      onNavigate('create');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left text-slate-800 dark:text-slate-100 hover:bg-emerald-500/15 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Ir al panel Crear</span>
                  </button>
                </div>
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Escribe a Gemini o dicta con el micrófono..."
              className="flex-1 bg-transparent resize-none text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1.5 leading-relaxed"
            />

            {/* Microphone Dictation Button */}
            <button
              type="button"
              onClick={toggleMicrophone}
              title={isListeningMic ? 'Detener dictado' : 'Dictar por micrófono (es-MX)'}
              aria-label="Dictar por micrófono"
              className={`p-2.5 rounded-lg shrink-0 cursor-pointer neon-btn ${
                isListeningMic ? 'neon-btn-active' : ''
              }`}
            >
              {isListeningMic ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Detener</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!input.trim() && attachments.length === 0}
                onClick={() => sendMessage()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileCode2,
  FolderKanban,
  GitBranch,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { BackgroundVideo, isValidBackgroundTheme } from './components/BackgroundVideo';
import { MusicPlayer } from './components/MusicPlayer';
import { ChatView } from './components/ChatView';
import { CreateStudioView } from './components/CreateStudioView';
import { RefactorView } from './components/RefactorView';
import { EcosystemView } from './components/EcosystemView';
import { CatalogView } from './components/CatalogView';
import { WorkspaceView as WorkspacePanel } from './components/WorkspaceView';
import { RealtimeBubble } from './components/RealtimeBubble';
import {
  CONNECTED_DOCUMENTS,
  DEFAULT_FREE_MODEL_ID,
  DEFAULT_SYSTEM_INSTRUCTION,
  INITIAL_BLUEPRINTS,
  INITIAL_ECOSYSTEM_APPS,
  composeSystemInstruction,
} from './data/models';
import type {
  BackgroundThemeId,
  ChatMessage,
  ChatSession,
  ConnectedDocument,
  EcosystemApp,
  GeminiModelId,
  ProjectBlueprint,
  VoiceStyleId,
  WorkspaceView,
} from './types';

const PLATFORM_ICON = '/icon.webp';
const MEDIA_SRC = '/assets/aistudio/2026-11-28-194756322_27e570b0.mp4';

const HISTORY_STORAGE_KEY = 'scaner_muse_chat_history';
const ACTIVE_SESSION_KEY = 'scaner_muse_active_session';
const DOCS_STORAGE_KEY = 'scaner_muse_connected_docs';
const EXTERNAL_MEMORY_KEY = 'scaner_muse_external_memory';
const VOICE_STYLE_KEY = 'scaner_muse_voice_style';

const VIEW_LABELS: Record<WorkspaceView, string> = {
  chat: 'Chat de Arquitectura',
  create: 'Crear (Imagen, Video y HTML)',
  refactor: 'Limpieza de Archivos',
  ecosystem: 'Ecosistema y GitHub',
  catalog: 'Catálogo Gemini',
  workspace: 'Espacio Colaborativo',
};

function sanitizeFreeModel(model?: string): GeminiModelId {
  return model === 'gemini-4-hydrogen' ? 'gemini-4-hydrogen' : DEFAULT_FREE_MODEL_ID;
}

function sanitizeMessagesForLocalHistory(msgs: ChatMessage[]): ChatMessage[] {
  return msgs.map((m) => {
    if (!m.attachments || m.attachments.length === 0) return m;
    return {
      ...m,
      attachments: m.attachments.map((att) =>
        (att.kind === 'image' || att.kind === 'video') && att.data.length > 150000
          ? { ...att, data: '' }
          : { ...att, data: att.data.slice(0, 40000) }
      ),
    };
  });
}

function buildSessionTitle(msgs: ChatMessage[]): string {
  const firstUser = msgs.find((m) => m.role === 'user' && m.text.trim().length > 0);
  if (!firstUser) return 'Sesión de arquitectura';
  const cleaned = firstUser.text.replace(/\s+/g, ' ').trim();
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}…` : cleaned;
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>(DEFAULT_FREE_MODEL_ID);

  const [chatSessions, setChatSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return (parsed as ChatSession[]).map((s) => ({
        ...s,
        model: sanitizeFreeModel(s.model),
      }));
    } catch {
      return [];
    }
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_SESSION_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore storage read errors
    }
    return `session-${Date.now()}`;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      const savedId = localStorage.getItem(ACTIVE_SESSION_KEY);
      if (saved && savedId) {
        const parsed = JSON.parse(saved) as ChatSession[];
        const found = Array.isArray(parsed) ? parsed.find((s) => s.id === savedId) : undefined;
        if (found && Array.isArray(found.messages)) {
          return found.messages;
        }
      }
    } catch {
      // ignore storage read errors
    }
    return [];
  });

  const [bgEnabled, setBgEnabled] = useState(true);
  const [bgIntensity, setBgIntensity] = useState<'subtle' | 'vivid'>('vivid');
  const [bgTheme, setBgTheme] = useState<BackgroundThemeId>(() => {
    try {
      const saved = localStorage.getItem('scaner_muse_bg_theme');
      return isValidBackgroundTheme(saved) ? saved : 'original';
    } catch {
      return 'original';
    }
  });

  const [systemInstruction, setSystemInstruction] = useState<string>(() => {
    try {
      return localStorage.getItem('scaner_muse_system_instruction') || DEFAULT_SYSTEM_INSTRUCTION;
    } catch {
      return DEFAULT_SYSTEM_INSTRUCTION;
    }
  });

  const [docs, setDocs] = useState<ConnectedDocument[]>(() => {
    try {
      const saved = localStorage.getItem(DOCS_STORAGE_KEY);
      if (!saved) return CONNECTED_DOCUMENTS;
      const parsed = JSON.parse(saved) as ConnectedDocument[];
      if (!Array.isArray(parsed) || parsed.length === 0) return CONNECTED_DOCUMENTS;
      return CONNECTED_DOCUMENTS.map((def) => parsed.find((p) => p.id === def.id) || def);
    } catch {
      return CONNECTED_DOCUMENTS;
    }
  });

  const [externalMemory, setExternalMemory] = useState<string>(() => {
    try {
      return localStorage.getItem(EXTERNAL_MEMORY_KEY) || '';
    } catch {
      return '';
    }
  });

  const [voiceStyle, setVoiceStyle] = useState<VoiceStyleId>(() => {
    try {
      const saved = localStorage.getItem(VOICE_STYLE_KEY);
      if (saved === 'hombre-grave' || saved === 'hombre-natural' || saved === 'mujer') {
        return saved;
      }
      if (saved === 'masculina-grave') return 'hombre-grave';
      if (saved === 'femenina') return 'mujer';
    } catch {
      // ignore
    }
    return 'hombre-natural';
  });

  const [blueprints, setBlueprints] = useState<ProjectBlueprint[]>(() => {
    try {
      const saved = localStorage.getItem('scaner_muse_blueprints');
      return saved ? (JSON.parse(saved) as ProjectBlueprint[]) : INITIAL_BLUEPRINTS;
    } catch {
      return INITIAL_BLUEPRINTS;
    }
  });

  const [ecosystemApps, setEcosystemApps] = useState<EcosystemApp[]>(() => {
    try {
      const saved = localStorage.getItem('scaner_muse_ecosystem');
      if (!saved) return INITIAL_ECOSYSTEM_APPS;
      const parsed = JSON.parse(saved) as EcosystemApp[];
      if (!Array.isArray(parsed)) return INITIAL_ECOSYSTEM_APPS;

      const defaultsById = new Map(INITIAL_ECOSYSTEM_APPS.map((a) => [a.id, a]));
      const mergedExisting = parsed.map((item) => {
        const def = defaultsById.get(item.id);
        if (!def) return item;
        return {
          ...item,
          url: item.url ?? def.url,
          launcherPath: item.launcherPath ?? def.launcherPath,
        };
      });
      const existingIds = new Set(mergedExisting.map((a) => a.id));
      const newOnes = INITIAL_ECOSYSTEM_APPS.filter((a) => !existingIds.has(a.id));
      return [...mergedExisting, ...newOnes];
    } catch {
      return INITIAL_ECOSYSTEM_APPS;
    }
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('scaner_muse_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('scaner_muse_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('scaner_muse_system_instruction', systemInstruction);
    } catch {
      // ignore storage quota
    }
  }, [systemInstruction]);

  useEffect(() => {
    try {
      localStorage.setItem('scaner_muse_blueprints', JSON.stringify(blueprints));
    } catch {
      // ignore storage quota
    }
  }, [blueprints]);

  useEffect(() => {
    try {
      localStorage.setItem('scaner_muse_ecosystem', JSON.stringify(ecosystemApps));
    } catch {
      // ignore storage quota
    }
  }, [ecosystemApps]);

  useEffect(() => {
    try {
      localStorage.setItem('scaner_muse_bg_theme', bgTheme);
    } catch {
      // ignore storage quota
    }
  }, [bgTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    } catch {
      // ignore storage quota
    }
  }, [docs]);

  useEffect(() => {
    try {
      localStorage.setItem(EXTERNAL_MEMORY_KEY, externalMemory);
    } catch {
      // ignore storage quota
    }
  }, [externalMemory]);

  useEffect(() => {
    try {
      localStorage.setItem(VOICE_STYLE_KEY, voiceStyle);
    } catch {
      // ignore storage quota
    }
  }, [voiceStyle]);

  const effectiveSystemInstruction = useMemo(() => {
    const soulText = docs.find((d) => d.id === 'soul')?.content || '';
    const memoryText = docs.find((d) => d.id === 'memory')?.content || '';
    return composeSystemInstruction({
      baseInstruction: systemInstruction,
      soulText,
      memoryText,
      externalMemoryText: externalMemory,
    });
  }, [systemInstruction, docs, externalMemory]);

  // Persist active chat messages strictly in localStorage (zero Google Drive sync)
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, activeSessionId);
    } catch {
      // ignore storage quota
    }
  }, [activeSessionId]);

  useEffect(() => {
    if (messages.length === 0) return;
    const sanitized = sanitizeMessagesForLocalHistory(messages);
    const updatedSession: ChatSession = {
      id: activeSessionId,
      title: buildSessionTitle(sanitized),
      updatedAt: new Date().toLocaleString('es-ES', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      model: selectedModel,
      messages: sanitized,
    };

    setChatSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== activeSessionId);
      const next = [updatedSession, ...filtered].slice(0, 30);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Fallback: keep fewer sessions if storage quota is tight
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next.slice(0, 8)));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, [messages, activeSessionId, selectedModel]);

  const handleSelectSession = (sessionId: string) => {
    const target = chatSessions.find((s) => s.id === sessionId);
    if (!target) return;
    setActiveSessionId(target.id);
    setSelectedModel(sanitizeFreeModel(target.model));
    setMessages(target.messages);
    setActiveView('chat');
  };

  const handleDeleteSession = (sessionId: string) => {
    setChatSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (sessionId === activeSessionId) {
      setActiveSessionId(`session-${Date.now()}`);
      setMessages([]);
    }
  };

  const handleClearHistory = () => {
    setChatSessions([]);
    setActiveSessionId(`session-${Date.now()}`);
    setMessages([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSaveCleanFile = (fileName: string, content: string) => {
    setBlueprints((prev) => {
      if (prev.length === 0) return prev;
      const [first, ...rest] = prev;
      const filtered = first.files.filter((f) => f.name !== fileName);
      return [
        {
          ...first,
          updatedAt: 'Actualizado ahora',
          files: [
            {
              name: fileName,
              language: fileName.endsWith('.tsx') || fileName.endsWith('.ts') ? 'typescript' : 'text',
              content,
            },
            ...filtered,
          ],
        },
        ...rest,
      ];
    });
  };

  const handleSendFileToChat = (fileName: string, content: string) => {
    const nowTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setMessages((prev) => [
      ...prev,
      {
        id: `ctx-${Date.now()}`,
        role: 'user',
        text: `Revisemos este archivo del proyecto (${fileName}) para seguir construyéndolo o mejorarlo:`,
        timestamp: nowTime,
        attachments: [
          {
            id: `att-${Date.now()}`,
            name: fileName,
            mimeType: 'text/plain',
            size: content.length,
            kind: 'text',
            data: content,
          },
        ],
      },
    ]);
    setActiveView('chat');
  };

  const handleOpenAppInChat = (app: EcosystemApp) => {
    const nowTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setMessages((prev) => [
      ...prev,
      {
        id: `eco-${Date.now()}`,
        role: 'user',
        text: `Trabajemos en la aplicación "${app.name}" (${app.category}, origen: ${app.origin}, estado: ${app.decision}).\nContexto actual: ${app.notes}\nSiguiente paso previsto: ${app.nextStep}\nPropón el plan técnico concreto para llevarla a producción real.`,
        timestamp: nowTime,
      },
    ]);
    setActiveView('chat');
  };

  const navItems: Array<{ id: WorkspaceView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chat', label: 'Chat de Arquitectura', icon: MessageSquare },
    { id: 'create', label: 'Crear', icon: Sparkles },
    { id: 'refactor', label: 'Limpieza de Archivos', icon: FileCode2 },
    { id: 'ecosystem', label: 'Ecosistema y GitHub', icon: GitBranch },
    { id: 'catalog', label: 'Catálogo Gemini', icon: Layers },
    { id: 'workspace', label: 'Espacio Colaborativo', icon: FolderKanban },
  ];

  const handleTopAction = () => {
    if (activeView === 'chat') {
      setActiveSessionId(`session-${Date.now()}`);
      setMessages([]);
    } else {
      setActiveView('chat');
    }
  };

  return (
    <div className="relative h-screen overflow-hidden flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <BackgroundVideo
        src={MEDIA_SRC}
        enabled={bgEnabled}
        intensity={bgIntensity}
        theme={bgTheme}
      />

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:relative inset-y-0 left-0 z-40 w-64 shrink-0 border-r neon-bar-surface flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between px-1 h-10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/50 bg-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.4)] shrink-0">
                <img
                  src={PLATFORM_ICON}
                  alt="Icono oficial de Scaner Muse — sxcaner GIA Gadrael"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-sky-100 whitespace-nowrap shrink-0">
                Scaner Muse
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="lg:hidden p-1.5 rounded-lg neon-btn cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="Navegación principal">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
                    active ? 'neon-btn-active' : ''
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-cyan-500/20 space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 dark:border-cyan-500/30 bg-slate-950 shrink-0">
              <img
                src={PLATFORM_ICON}
                alt="Scaner Muse"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                Henry Bojorquez
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                skner18@gmail.com
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium cursor-pointer neon-btn"
          >
            <span>{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col h-full">
        <header className="h-14 border-b neon-bar-surface px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegación"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 text-sm truncate">
              <img
                src={PLATFORM_ICON}
                alt="Logo Scaner Muse"
                className="w-7 h-7 rounded-lg object-cover object-center border border-cyan-400/40 bg-slate-950 shrink-0"
              />
              <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Estudio
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTopAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{activeView === 'chat' ? 'Nueva conversación' : 'Ir al chat'}</span>
          </button>
        </header>

        {/* Dedicated Music Player Bar */}
        <div className="relative z-30 px-4 sm:px-6 py-2 border-b neon-bar-surface shrink-0">
          <MusicPlayer
            compact
            src={MEDIA_SRC}
            title="Versos del Escáner"
            subtitle="Pista de audio del video"
            bgEnabled={bgEnabled}
            onToggleBg={() => setBgEnabled((v) => !v)}
            bgIntensity={bgIntensity}
            onToggleIntensity={() =>
              setBgIntensity((prev) => (prev === 'vivid' ? 'subtle' : 'vivid'))
            }
            bgTheme={bgTheme}
            onSelectBgTheme={(nextTheme) => {
              setBgTheme(nextTheme);
              if (!bgEnabled) setBgEnabled(true);
            }}
          />
        </div>

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto flex flex-col">
          {activeView === 'chat' && (
            <ChatView
              messages={messages}
              setMessages={setMessages}
              selectedModel={selectedModel}
              setSelectedModel={setSelectedModel}
              systemInstruction={effectiveSystemInstruction}
              onNavigate={setActiveView}
              chatSessions={chatSessions}
              activeSessionId={activeSessionId}
              onSelectSession={handleSelectSession}
              onDeleteSession={handleDeleteSession}
              onClearHistory={handleClearHistory}
              onNewConversation={() => {
                setActiveSessionId(`session-${Date.now()}`);
                setMessages([]);
              }}
              voiceStyle={voiceStyle}
              setVoiceStyle={setVoiceStyle}
            />
          )}
          {activeView === 'create' && (
            <CreateStudioView onSendFileToChat={handleSendFileToChat} />
          )}
          {activeView === 'refactor' && (
            <RefactorView
              selectedModel={selectedModel}
              onSaveCleanFile={handleSaveCleanFile}
            />
          )}
          {activeView === 'ecosystem' && (
            <EcosystemView
              apps={ecosystemApps}
              setApps={setEcosystemApps}
              onOpenAppInChat={handleOpenAppInChat}
            />
          )}
          {activeView === 'catalog' && (
            <CatalogView
              onSelectChatModel={(modelId) => {
                setSelectedModel(sanitizeFreeModel(modelId));
                setActiveView('chat');
              }}
            />
          )}
          {activeView === 'workspace' && (
            <WorkspacePanel
              blueprints={blueprints}
              setBlueprints={setBlueprints}
              systemInstruction={systemInstruction}
              setSystemInstruction={setSystemInstruction}
              onSendFileToChat={handleSendFileToChat}
              docs={docs}
              setDocs={setDocs}
              externalMemory={externalMemory}
              setExternalMemory={setExternalMemory}
            />
          )}
        </main>
      </div>

      <RealtimeBubble
        systemInstruction={effectiveSystemInstruction}
        voiceStyle={voiceStyle}
        selectedModel={selectedModel}
      />
    </div>
  );
}

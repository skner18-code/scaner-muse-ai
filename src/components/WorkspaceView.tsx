import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  FolderPlus,
  Mail,
  MessageSquare,
  Rocket,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CONNECTED_DOCUMENTS,
  CONNECTED_PLATFORMS,
  DEFAULT_SYSTEM_INSTRUCTION,
  WWBOOKSCANER_DOOR_URL,
} from '../data/models';
import type { ConnectedDocument, ProjectBlueprint } from '../types';
import HENRY_AVATAR from '../assets/images/avatar_henry_owner_1796277380614.jpg';

const SCANER_AVATAR = '/icon.webp';

interface WorkspaceViewProps {
  blueprints: ProjectBlueprint[];
  setBlueprints: React.Dispatch<React.SetStateAction<ProjectBlueprint[]>>;
  systemInstruction: string;
  setSystemInstruction: (val: string) => void;
  onSendFileToChat: (fileName: string, content: string) => void;
  docs: ConnectedDocument[];
  setDocs: React.Dispatch<React.SetStateAction<ConnectedDocument[]>>;
  externalMemory: string;
  setExternalMemory: (val: string) => void;
}

export function WorkspaceView({
  blueprints,
  setBlueprints,
  systemInstruction,
  setSystemInstruction,
  onSendFileToChat,
  docs,
  setDocs,
  externalMemory,
  setExternalMemory,
}: WorkspaceViewProps) {
  const [selectedId, setSelectedId] = useState<string>(blueprints[0]?.id || '');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectStack, setNewProjectStack] = useState('React · TypeScript · Express');
  const [draftInstruction, setDraftInstruction] = useState(systemInstruction);
  const [savedPrompt, setSavedPrompt] = useState(false);

  const [activeDocId, setActiveDocId] = useState<ConnectedDocument['id']>('soul');
  const [docNotice, setDocNotice] = useState<string | null>(null);
  const externalFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftInstruction(systemInstruction);
  }, [systemInstruction]);

  const activeDoc = docs.find((d) => d.id === activeDocId) || docs[0];

  const selectedBlueprint =
    blueprints.find((b) => b.id === selectedId) || blueprints[0] || null;

  const handleSaveInstruction = () => {
    setSystemInstruction(draftInstruction.trim() || DEFAULT_SYSTEM_INSTRUCTION);
    setSavedPrompt(true);
    setTimeout(() => setSavedPrompt(false), 1800);
  };

  const handleResetInstruction = () => {
    setDraftInstruction(DEFAULT_SYSTEM_INSTRUCTION);
    setSystemInstruction(DEFAULT_SYSTEM_INSTRUCTION);
  };

  const handleUpdateDocContent = (docId: ConnectedDocument['id'], nextContent: string) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, content: nextContent } : d))
    );
  };

  const handleResetDoc = (docId: ConnectedDocument['id']) => {
    const original = CONNECTED_DOCUMENTS.find((d) => d.id === docId);
    if (!original) return;
    handleUpdateDocContent(docId, original.content);
    setDocNotice(`${original.title} restaurado al contenido conectado.`);
    setTimeout(() => setDocNotice(null), 2600);
  };

  const handleSyncDocsToInstruction = () => {
    const soulDoc = docs.find((d) => d.id === 'soul')?.content.trim() || '';
    const memoryDoc = docs.find((d) => d.id === 'memory')?.content.trim() || '';
    const merged = [DEFAULT_SYSTEM_INSTRUCTION, soulDoc, memoryDoc].filter(Boolean).join('\n\n');
    const bounded = merged.slice(0, 7500);
    setDraftInstruction(bounded);
    setSystemInstruction(bounded);
    setDocNotice('SOUL.md y MEMORY.md sincronizados con las directrices del chat (solo local).');
    setTimeout(() => setDocNotice(null), 3000);
  };

  const handleExternalMemoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setExternalMemory(text.slice(0, 20000));
    setDocNotice(`Archivo ${file.name} cargado en memoria local.`);
    setTimeout(() => setDocNotice(null), 2600);
    e.target.value = '';
  };

  const handleCreateBlueprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const created: ProjectBlueprint = {
      id: `bp-${Date.now()}`,
      name: newProjectName.trim(),
      ownerEmail: 'skner18@gmail.com',
      companionEmail: 'scaner@muse.ai',
      stack: newProjectStack.trim() || 'React · TypeScript',
      status: 'En construcción',
      updatedAt: 'Ahora mismo',
      notes: 'Proyecto creado para arquitectura colaborativa con Scaner Muse.',
      files: [],
    };
    setBlueprints((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewProjectName('');
  };

  const handleDownloadFile = (name: string, content: string) => {
    const cleanName = name.split('/').pop() || 'archivo.txt';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = cleanName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteFile = (blueprintId: string, fileName: string) => {
    setBlueprints((prev) =>
      prev.map((bp) =>
        bp.id === blueprintId
          ? { ...bp, files: bp.files.filter((f) => f.name !== fileName) }
          : bp
      )
    );
  };

  const handleCycleStatus = (blueprintId: string) => {
    const order: ProjectBlueprint['status'][] = ['En construcción', 'Revisión', 'Limpio'];
    setBlueprints((prev) =>
      prev.map((bp) => {
        if (bp.id !== blueprintId) return bp;
        const nextStatus = order[(order.indexOf(bp.status) + 1) % order.length];
        return { ...bp, status: nextStatus, updatedAt: 'Actualizado ahora' };
      })
    );
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Espacio de colaboración y arquitectura
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Administra los proyectos compartidos, plataformas Mobile Store conectadas y archivos de identidad (SOUL, MEMORY y AGENTS) en almacenamiento local.
        </p>
      </div>

      {/* Collaborator Pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex items-center gap-4 p-5 rounded-xl border neon-card-surface">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
            <img
              src={HENRY_AVATAR}
              alt="Henry Bojorquez"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Propietario de la cuenta · Control principal
            </div>
            <div className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Henry Bojorquez / Andrea
            </div>
            <div className="text-xs font-mono text-slate-600 dark:text-slate-400 truncate">
              skner18@gmail.com · henrybojorquez24 · 38
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 p-5 rounded-xl border neon-card-surface">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
            <img
              src={SCANER_AVATAR}
              alt="Scaner Muse"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Asistente y compañero de desarrollo
            </div>
            <div className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Scaner Muse · Minomus✹
            </div>
            <div className="text-xs font-mono text-slate-600 dark:text-slate-400 truncate">
              scaner@muse.ai
            </div>
          </div>
        </div>
      </div>

      {/* Connected Mobile Store Platforms */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Plataformas Mobile Store conectadas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Lanzadores HTML vinculados directamente desde tus archivos adjuntos para abrir cada plataforma al instante.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CONNECTED_PLATFORMS.map((platform) => (
            <div
              key={platform.id}
              className="rounded-xl border neon-card-surface p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                  {platform.family}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {platform.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {platform.description}
                </p>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  Cuenta: {platform.accountNote}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-cyan-500/20">
                <a
                  href={platform.launcherPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Abrir lanzador</span>
                </a>
                <a
                  href={platform.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir plataforma</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Connected SOUL / MEMORY / AGENTS Files */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Archivos conectados: SOUL, MEMORY y AGENTS
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Documentos vinculados en almacenamiento local (sin envío a Google Drive). Puedes consultar el PDF original o sincronizarlos con el chat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setActiveDocId(doc.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn ${
                  activeDoc.id === doc.id ? 'neon-btn-active' : ''
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{doc.title}</span>
              </button>
            ))}
          </div>
        </div>

        {activeDoc && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-cyan-500/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeDoc.title}
                </strong>{' '}
                · {activeDoc.subtitle}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeDoc.pdfPath && (
                  <a
                    href={activeDoc.pdfPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Ver PDF</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleResetDoc(activeDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendFileToChat(activeDoc.fileName, activeDoc.content)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Abrir en chat</span>
                </button>
                <button
                  type="button"
                  onClick={handleSyncDocsToInstruction}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Sincronizar con directrices</span>
                </button>
              </div>
            </div>

            {docNotice && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {docNotice}
              </div>
            )}

            <textarea
              rows={7}
              value={activeDoc.content}
              onChange={(e) => handleUpdateDocContent(activeDoc.id, e.target.value)}
              className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
        )}
      </section>

      {/* Pegar memoria de otra IA */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pegar memoria de otra IA
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pega texto o sube un archivo .md / .txt. Se guarda en localStorage y su resumen se incluye automáticamente en la instrucción del sistema del chat.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={externalFileInputRef}
              type="file"
              accept=".md,.txt,text/markdown,text/plain"
              onChange={handleExternalMemoryUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => externalFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Subir .md / .txt</span>
            </button>
            {externalMemory && (
              <button
                type="button"
                onClick={() => setExternalMemory('')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn text-red-600 dark:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-lg border border-amber-400/50 bg-amber-950/25 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>No pegues contraseñas ni claves. Todo se mantiene localmente en tu navegador.</span>
        </div>

        <textarea
          rows={4}
          value={externalMemory}
          onChange={(e) => setExternalMemory(e.target.value)}
          placeholder="Pega aquí preferencias, reglas o contexto exportado desde otra IA..."
          className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
      </section>

      {/* Gmail / Google / WWBookscaner Doors */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Puertas de acceso directo
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gmail y Google: puerta de acceso, sin integración de cuenta dentro de la app (sin OAuth ni secretos).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Abrir Gmail</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <a
            href="https://www.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Abrir Google</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <a
            href={WWBOOKSCANER_DOOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
          >
            <span>Entrar a WWBookscaner</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <span className="text-xs font-mono text-amber-600 dark:text-amber-300">
            Editor en AI Studio · aún no publicado
          </span>
        </div>
      </section>

      {/* System Instruction Editor */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Directrices base del chat (Gemini)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Se combinan automáticamente con el resumen de SOUL, MEMORY y Memoria pegada de otra IA.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetInstruction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>
            <button
              type="button"
              onClick={handleSaveInstruction}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
            >
              {savedPrompt ? <Check className="w-3.5 h-3.5" /> : null}
              <span>{savedPrompt ? 'Guardado' : 'Guardar directrices'}</span>
            </button>
          </div>
        </div>

        <textarea
          rows={5}
          value={draftInstruction}
          onChange={(e) => setDraftInstruction(e.target.value)}
          className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/30"
        />
      </section>

      {/* Projects & Saved Clean Files */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="space-y-4">
          <form
            onSubmit={handleCreateBlueprint}
            className="rounded-xl border neon-card-surface p-4 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nuevo proyecto en construcción
            </h2>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Nombre de la app o módulo"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <input
              type="text"
              value={newProjectStack}
              onChange={(e) => setNewProjectStack(e.target.value)}
              placeholder="Stack técnico"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newProjectName.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-40 cursor-pointer neon-btn-primary"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Crear proyecto</span>
            </button>
          </form>

          <div className="rounded-xl border neon-card-surface divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {blueprints.map((bp) => {
              const active = bp.id === selectedBlueprint?.id;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => setSelectedId(bp.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer space-y-1 ${
                    active
                      ? 'bg-slate-100/80 dark:bg-slate-800/70'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {bp.name}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {bp.files.length} archivos
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {bp.status} · {bp.stack}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border neon-card-surface p-6 space-y-5">
          {selectedBlueprint ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedBlueprint.name}
                  </h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedBlueprint.stack} · {selectedBlueprint.updatedAt}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCycleStatus(selectedBlueprint.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Estado: {selectedBlueprint.status}
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {selectedBlueprint.notes}
              </p>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Archivos limpios guardados
                </h4>
                {selectedBlueprint.files.length === 0 ? (
                  <div className="p-6 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
                    Aún no hay archivos guardados en este proyecto. Usa la vista de{' '}
                    <strong className="font-medium text-slate-700 dark:text-slate-300">
                      Limpieza de Archivos
                    </strong>{' '}
                    para guardar módulos refactorizados aquí.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedBlueprint.files.map((file) => (
                      <div
                        key={file.name}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
                      >
                        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2 text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                            <FileCode2 className="w-3.5 h-3.5 text-slate-500" />
                            <span>{file.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onSendFileToChat(file.name, file.content)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Abrir en chat</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadFile(file.name, file.content)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Descargar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFile(selectedBlueprint.id, file.name)}
                              aria-label={`Eliminar ${file.name}`}
                              className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <pre className="p-4 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-60">
                          <code>{file.content}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

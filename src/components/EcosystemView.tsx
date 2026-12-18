import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FolderGit2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { SXCANER_ECOSYSTEM_DOORS } from '../data/models';
import type { AppDecision, EcosystemApp, GitHubRepoSummary } from '../types';

interface EcosystemViewProps {
  apps: EcosystemApp[];
  setApps: React.Dispatch<React.SetStateAction<EcosystemApp[]>>;
  onOpenAppInChat: (app: EcosystemApp) => void;
}

const QUICK_REPOS = [
  { label: 'skner18-code / MSNcorreodigital', owner: 'skner18-code', repo: 'MSNcorreodigital' },
  { label: 'henrybojorquez24-sys / IA-WebLevo', owner: 'henrybojorquez24-sys', repo: 'IA-WebLevo' },
];

const DECISIONS: AppDecision[] = ['Se queda', 'Se fusiona', 'Pendiente', 'Se borra'];

export function EcosystemView({ apps, setApps, onOpenAppInChat }: EcosystemViewProps) {
  const [filter, setFilter] = useState<'Todas' | AppDecision>('Todas');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newOrigin, setNewOrigin] = useState<EcosystemApp['origin']>('Google AI Studio');
  const [newNotes, setNewNotes] = useState('');

  // GitHub Repo Inspector state
  const [repoInput, setRepoInput] = useState('skner18-code/MSNcorreodigital');
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [repoSummary, setRepoSummary] = useState<GitHubRepoSummary | null>(null);

  const counts = useMemo(() => {
    return {
      total: apps.length,
      keep: apps.filter((a) => a.decision === 'Se queda').length,
      merge: apps.filter((a) => a.decision === 'Se fusiona').length,
      pending: apps.filter((a) => a.decision === 'Pendiente').length,
      remove: apps.filter((a) => a.decision === 'Se borra').length,
    };
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      if (filter !== 'Todas' && app.decision !== filter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.notes.toLowerCase().includes(q) ||
        app.origin.toLowerCase().includes(q)
      );
    });
  }, [apps, filter, query]);

  const inspectRepo = async (ownerRepo: string) => {
    const parts = ownerRepo.trim().split('/').filter(Boolean);
    if (parts.length !== 2) {
      setRepoError('Ingresa el formato propietario/repositorio (ej. skner18-code/MSNcorreodigital).');
      return;
    }
    const [owner, repo] = parts;
    setRepoLoading(true);
    setRepoError(null);

    try {
      const response = await fetch(
        `/api/github/repo?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudo consultar el repositorio.');
      }
      setRepoSummary(data as GitHubRepoSummary);
    } catch (err) {
      setRepoSummary(null);
      setRepoError(err instanceof Error ? err.message : 'Error al consultar GitHub.');
    } finally {
      setRepoLoading(false);
    }
  };

  const handleDecisionChange = (id: string, decision: AppDecision) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, decision } : a)));
  };

  const handleAddApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: EcosystemApp = {
      id: `app-${Date.now()}`,
      name: newName.trim(),
      category: newCategory.trim() || 'Prototipo',
      origin: newOrigin,
      decision: 'Pendiente',
      notes: newNotes.trim() || 'Registrada en inventario para evaluación arquitectónica.',
      nextStep: 'Definir si permanece independiente, se fusiona o se archiva.',
    };
    setApps((prev) => [item, ...prev]);
    setNewName('');
    setNewCategory('');
    setNewNotes('');
    setShowAddForm(false);
  };

  const exportMarkdown = () => {
    const lines = [
      '# Inventario de Arquitectura Scaner Muse',
      '',
      `Total registradas: ${counts.total} | Se queda: ${counts.keep} | Se fusiona: ${counts.merge} | Pendiente: ${counts.pending} | Se borra: ${counts.remove}`,
      '',
      '| Aplicación | Categoría | Origen | Decisión | Siguiente paso |',
      '| --- | --- | --- | --- | --- |',
      ...apps.map(
        (a) =>
          `| ${a.name} | ${a.category} | ${a.origin} | ${a.decision} | ${a.nextStep} |`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'inventario-scaner-muse.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  const decisionTextClass = (decision: AppDecision) => {
    if (decision === 'Se queda') return 'text-emerald-700 dark:text-emerald-400';
    if (decision === 'Se fusiona') return 'text-blue-700 dark:text-blue-400';
    if (decision === 'Se borra') return 'text-red-700 dark:text-red-400';
    return 'text-amber-700 dark:text-amber-400';
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Ecosistema SXcaner y GitHub
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Puertas directas del ecosistema SXcaner, clasificación de apps y verificador en vivo de GitHub.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar app</span>
          </button>
          <button
            type="button"
            onClick={exportMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar .md</span>
          </button>
        </div>
      </div>

      {/* Puertas del Ecosistema SXcaner */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Puertas del ecosistema SXcaner ({SXCANER_ECOSYSTEM_DOORS.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cada puerta abre en una pestaña nueva. Gmail y Google son puertas externas sin integración de cuenta dentro de la app.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer neon-btn"
              title="Puerta de acceso, sin integración de cuenta dentro de la app"
            >
              <span>Abrir Gmail</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer neon-btn"
              title="Puerta de acceso, sin integración de cuenta dentro de la app"
            >
              <span>Abrir Google</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {SXCANER_ECOSYSTEM_DOORS.map((door) => (
            <a
              key={door.id}
              href={door.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left cursor-pointer neon-btn"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{door.name}</div>
                <div className="text-[11px] font-mono opacity-75 truncate">
                  {door.note || door.url.replace(/^https?:\/\//, '')}
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </a>
          ))}
        </div>
      </section>

      {/* Live GitHub Repo Inspector */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Verificador de repositorios en GitHub
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Consulta en vivo la rama principal, el último commit y los archivos subidos en tus cuentas skner18-code y henrybojorquez24-sys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {QUICK_REPOS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  const full = `${item.owner}/${item.repo}`;
                  setRepoInput(full);
                  inspectRepo(full);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer neon-btn"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            inspectRepo(repoInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <FolderGit2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="propietario/repositorio (ej. skner18-code/MSNcorreodigital)"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
          <button
            type="submit"
            disabled={repoLoading}
            className="inline-flex items-center justify-center gap-2 px-4 h-9 rounded-lg text-xs font-semibold disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${repoLoading ? 'animate-spin' : ''}`} />
            <span>{repoLoading ? 'Consultando...' : 'Verificar en GitHub'}</span>
          </button>
        </form>

        {repoError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{repoError}</span>
          </div>
        )}

        {repoSummary && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <a
                  href={repoSummary.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <span>{repoSummary.fullName}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {repoSummary.description}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Rama: {repoSummary.defaultBranch} · {repoSummary.private ? 'Privado' : 'Público'}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Último commit en {repoSummary.defaultBranch}
              </div>
              {repoSummary.latestCommit ? (
                <div className="space-y-1 text-xs">
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {repoSummary.latestCommit.message}
                  </div>
                  <div className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {repoSummary.latestCommit.sha} · {repoSummary.latestCommit.author} ·{' '}
                    {new Date(repoSummary.latestCommit.date).toLocaleDateString('es-ES')}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Sin commits visibles.
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Archivos raíz detectados ({repoSummary.rootFiles.length})
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                {repoSummary.rootFiles.map((f) => (
                  <span key={f.name}>
                    {f.type === 'dir' ? `${f.name}/` : f.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {showAddForm && (
        <form
          onSubmit={handleAddApp}
          className="rounded-xl border neon-card-surface p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <label className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span>Nombre de la app</span>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej. Analizador BUILD.gn"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span>Categoría</span>
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Ej. Diagnóstico / IA"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span>Origen</span>
            <select
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value as EcosystemApp['origin'])}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="Google AI Studio">Google AI Studio</option>
              <option value="skner18-code">skner18-code</option>
              <option value="henrybojorquez24-sys">henrybojorquez24-sys</option>
            </select>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Nota breve"
              className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* Inventory Filters & Unboxed Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            <strong className="text-slate-900 dark:text-slate-100">{counts.total}</strong> registradas
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
            {counts.keep} se quedan
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-blue-700 dark:text-blue-400 font-medium">
            {counts.merge} se fusionan
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 dark:text-amber-400 font-medium">
            {counts.pending} pendientes
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-red-700 dark:text-red-400 font-medium">
            {counts.remove} se borran
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar apps..."
              className="h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none w-48"
            />
          </div>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-x-auto">
            {(['Todas', ...DECISIONS] as Array<'Todas' | AppDecision>).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rounded-xl border neon-card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Aplicación</th>
                <th className="py-3 px-4">Origen</th>
                <th className="py-3 px-4">Decisión</th>
                <th className="py-3 px-4">Siguiente paso arquitectónico</th>
                <th className="py-3 px-4 text-right">Asistencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filteredApps.map((app) => (
                <tr
                  key={app.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-4 align-top max-w-xs">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {app.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {app.category}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {app.notes}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                      {app.origin}
                    </div>
                    {app.repo && (
                      <button
                        type="button"
                        onClick={() => {
                          setRepoInput(app.repo!);
                          inspectRepo(app.repo!);
                        }}
                        className="text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:underline mt-1 cursor-pointer"
                      >
                        Inspeccionar repo
                      </button>
                    )}
                  </td>
                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                    <select
                      aria-label={`Decisión para ${app.name}`}
                      value={app.decision}
                      onChange={(e) =>
                        handleDecisionChange(app.id, e.target.value as AppDecision)
                      }
                      className={`h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold cursor-pointer ${decisionTextClass(
                        app.decision
                      )}`}
                    >
                      {DECISIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 align-top max-w-sm">
                    <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {app.nextStep}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      {app.launcherPath && (
                        <a
                          href={app.launcherPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer neon-btn"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Lanzador</span>
                        </a>
                      )}
                      {app.url && (
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer neon-btn"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Abrir</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenAppInChat(app)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Planear en chat</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

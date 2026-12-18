import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FolderPlus,
  Play,
  Upload,
} from 'lucide-react';
import { ACTIVE_CHAT_MODELS } from '../data/models';
import type { GeminiModelId, RefactorMode, RefactorResult } from '../types';

interface RefactorViewProps {
  selectedModel: GeminiModelId;
  onSaveCleanFile: (fileName: string, content: string) => void;
}

const SAMPLE_FILE_NAME = 'src/components/OrderList.tsx';
const SAMPLE_MESSY_CODE = `import React, { useState, useEffect } from 'react';

export function OrderList(props: any) {
  const [items, setItems] = useState<any[]>([]);
  const [tmp, setTmp] = useState('');
  const unusedFlag = true;

  useEffect(() => {
    fetch('/api/orders?filter=' + props.query)
      .then(r => r.json())
      .then(d => {
        console.log('orders loaded', d);
        setItems(d);
      });
  }, [props.query]);

  return (
    <div>
      {items.map((x: any, idx: number) => (
        <div key={idx} onClick={() => props.onPick(x)}>
          <span>{x.title}</span> - <b>{x.total}</b>
        </div>
      ))}
    </div>
  );
}`;

export function RefactorView({ selectedModel, onSaveCleanFile }: RefactorViewProps) {
  const [fileName, setFileName] = useState(SAMPLE_FILE_NAME);
  const [sourceCode, setSourceCode] = useState(SAMPLE_MESSY_CODE);
  const [mode, setMode] = useState<RefactorMode>('clean');
  const [model, setModel] = useState<GeminiModelId>(selectedModel);
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RefactorResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setSourceCode(text);
    setError(null);
    e.target.value = '';
  };

  const runRefactor = async () => {
    if (!sourceCode.trim() || loading) return;
    setLoading(true);
    setError(null);
    setSavedNotice(false);

    try {
      const response = await fetch('/api/refactor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          content: sourceCode,
          mode,
          instructions,
          model,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudo completar el análisis.');
      }
      setResult(data as RefactorResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el archivo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.cleanCode) return;
    await navigator.clipboard.writeText(result.cleanCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!result?.cleanCode) return;
    const targetName = (result.suggestedFileName || fileName || 'archivo-limpio.ts').split('/').pop() || 'archivo-limpio.ts';
    const blob = new Blob([result.cleanCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = targetName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToWorkspace = () => {
    if (!result?.cleanCode) return;
    onSaveCleanFile(result.suggestedFileName || fileName, result.cleanCode);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const modes: Array<{ id: RefactorMode; label: string }> = [
    { id: 'clean', label: 'Limpiar' },
    { id: 'audit', label: 'Auditar' },
    { id: 'types', label: 'Tipado TS' },
    { id: 'performance', label: 'Rendimiento' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Limpieza y refactorización de archivos
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Entrega un archivo en construcción para que Scaner Muse elimine código redundante, refuerce tipos y devuelva una versión limpia.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value as GeminiModelId)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-slate-100"
          >
            {ACTIVE_CHAT_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={loading || !sourceCode.trim()}
            onClick={runRefactor}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{loading ? 'Procesando...' : 'Limpiar archivo'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Input Column */}
        <section className="flex flex-col rounded-xl border neon-card-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Ruta del archivo"
              className="flex-1 min-w-[160px] bg-transparent text-xs font-mono font-medium text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".ts,.tsx,.js,.jsx,.json,.css,.html,.md,.txt,.py"
              onChange={handleLoadFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Cargar archivo</span>
            </button>
          </div>

          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === m.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Indicaciones opcionales (ej. separar tipos, usar fetch con AbortController)"
              className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <textarea
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            spellCheck={false}
            className="flex-1 min-h-[420px] p-4 bg-slate-50/40 dark:bg-slate-950/60 font-mono text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
          />
        </section>

        {/* Output Column */}
        <section className="flex flex-col rounded-xl border neon-card-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-300 truncate">
              {result?.suggestedFileName || 'Resultado arquitectónico'}
            </span>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveToWorkspace}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>{savedNotice ? 'Guardado en proyecto' : 'Guardar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer neon-btn-primary"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 p-5 overflow-y-auto space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                <div className="h-64 bg-slate-100 dark:bg-slate-800/70 rounded-lg" />
              </div>
            ) : result ? (
              <>
                <div className="space-y-1.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Resumen de cambios
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {result.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Aspectos detectados
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {result.issuesFound.map((issue, idx) => (
                        <li key={idx} className="leading-relaxed">
                          · {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Mejoras aplicadas
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {result.improvements.map((imp, idx) => (
                        <li key={idx} className="leading-relaxed">
                          · {imp}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 font-mono text-[13px] leading-relaxed overflow-x-auto border border-slate-800">
                  <code>{result.cleanCode}</code>
                </pre>
              </>
            ) : (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Archivo listo para inspección
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                  Presiona <strong className="font-medium text-slate-700 dark:text-slate-300">Limpiar archivo</strong> para generar una versión ordenada, tipada y lista para guardar en tu proyecto.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

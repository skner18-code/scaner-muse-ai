import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { GEMINI_CATALOG } from '../data/models';
import type { GeminiModelId } from '../types';

interface CatalogViewProps {
  onSelectChatModel: (model: GeminiModelId) => void;
}

const TOKEN_RATES: Array<{
  id: GeminiModelId;
  name: string;
  note: string;
}> = [
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash-Lite',
    note: 'Gratuito por defecto · baja latencia',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    note: 'Nivel gratuito · arquitectura y código extenso',
  },
];

export function CatalogView({ onSelectChatModel }: CatalogViewProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [query, setQuery] = useState('');
  const [inputKTokens, setInputKTokens] = useState(250);
  const [outputKTokens, setOutputKTokens] = useState(100);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GEMINI_CATALOG.filter((item) => {
      if (tierFilter === 'free' && !item.freeTier) return false;
      if (tierFilter === 'paid' && item.freeTier) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.family.toLowerCase().includes(q) ||
        item.bestFor.toLowerCase().includes(q)
      );
    });
  }, [tierFilter, query]);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Catálogo de modelos Gemini
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Referencia técnica de la familia Gemini 4, modelos Flash, voz en tiempo real, video y generación de mundos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar modelo o uso..."
              className="h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 w-56"
            />
          </div>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'free', label: 'Nivel gratuito' },
              { id: 'paid', label: 'Nivel de pago' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTierFilter(tab.id as 'all' | 'free' | 'paid')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="rounded-xl border neon-card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Modelo</th>
                <th className="py-3 px-4">Disponibilidad</th>
                <th className="py-3 px-4">Uso recomendado</th>
                <th className="py-3 px-4 text-right">Entrada (pago)</th>
                <th className="py-3 px-4 text-right">Salida (pago)</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filteredModels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No hay modelos que coincidan con tu búsqueda actual.
                  </td>
                </tr>
              ) : (
                filteredModels.map((model) => (
                  <tr
                    key={model.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {model.displayName}
                      </div>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {model.id} · {model.contextWindow}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          model.freeTier
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {model.freeTier ? 'Nivel gratuito y pago' : 'Solo nivel de pago'}
                      </span>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Búsqueda: {model.searchGrounding}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {model.bestFor}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {model.inputPricePaid}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {model.outputPricePaid}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      {model.chatModelId ? (
                        <button
                          type="button"
                          onClick={() => onSelectChatModel(model.chatModelId!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer neon-btn"
                        >
                          <span>Usar en chat</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Referencia
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Token Estimator */}
      <section className="rounded-xl border neon-card-surface p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Estimador de consumo por volumen
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calcula el costo proyectado en nivel de pago (USD) o verifica elegibilidad en nivel gratuito según miles de tokens procesados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Entrada (k tokens)</span>
              <input
                type="number"
                min={0}
                max={100000}
                step={50}
                value={inputKTokens}
                onChange={(e) => setInputKTokens(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs tabular-nums text-right text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Salida (k tokens)</span>
              <input
                type="number"
                min={0}
                max={100000}
                step={25}
                value={outputKTokens}
                onChange={(e) => setOutputKTokens(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs tabular-nums text-right text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {TOKEN_RATES.map((rate) => {
            const totalTokens = (inputKTokens + outputKTokens) * 1000;
            return (
              <div
                key={rate.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2"
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {rate.name}
                </div>
                <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  $0.0000
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {rate.note} · {totalTokens.toLocaleString('es-ES')} tokens estimados
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

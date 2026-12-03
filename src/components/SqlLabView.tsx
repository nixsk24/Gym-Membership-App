import { useEffect, useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import type { SqlPreset, SqlQueryResult } from '../types.ts';

interface SqlLabViewProps {
  presets: SqlPreset[];
  activePresetId: string | null;
  onSelectPresetId: (id: string) => void;
  onDatabaseReset: () => void;
}

export function SqlLabView({
  presets,
  activePresetId,
  onSelectPresetId,
  onDatabaseReset,
}: SqlLabViewProps) {
  const [sql, setSql] = useState<string>('');
  const [selectedPreset, setSelectedPreset] = useState<SqlPreset | null>(null);
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function executeQuery(sqlToRun: string) {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/dbms/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: sqlToRun }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Query execution failed.');
        setResult(null);
      } else {
        setResult(json);
      }
    } catch {
      setError('Network error executing query against /api/dbms/query.');
      setResult(null);
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    if (presets.length === 0) return;
    const target = presets.find((p) => p.id === activePresetId) || presets[0];
    setSelectedPreset(target);
    setSql(target.sql);
    void executeQuery(target.sql);
  }, [presets, activePresetId]);

  function handleSelectPreset(preset: SqlPreset) {
    onSelectPresetId(preset.id);
    setSelectedPreset(preset);
    setSql(preset.sql);
    void executeQuery(preset.sql);
  }

  function handleExplainPlan() {
    const clean = sql.trim().replace(/^EXPLAIN\s+QUERY\s+PLAN\s+/i, '');
    const explainSql = `EXPLAIN QUERY PLAN\n${clean}`;
    setSql(explainSql);
    void executeQuery(explainSql);
  }

  async function handleResetDb() {
    setResetting(true);
    try {
      const res = await fetch('/api/dbms/reset', { method: 'POST' });
      if (res.ok) {
        onDatabaseReset();
        if (sql.trim()) {
          await executeQuery(sql);
        }
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            SQL &amp; Analytics Query Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Run read-only <span className="font-mono text-slate-800">SELECT</span>, <span className="font-mono text-slate-800">WITH</span>, or <span className="font-mono text-slate-800">EXPLAIN QUERY PLAN</span> queries directly against the SQLite engine.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDb}
          disabled={resetting}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 self-start"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {resetting ? 'Restoring Seed Data...' : 'Reset Demo Database'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Preset Library Sidebar */}
        <aside className="lg:col-span-4 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-xs font-semibold text-slate-900">Analytical Query Library ({presets.length})</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
            {presets.map((p) => {
              const isActive = selectedPreset?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isActive ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="text-[11px] font-medium text-teal-700">
                    {p.category} · {p.concept}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-slate-900">{p.title}</div>
                  <div className="mt-1 text-xs text-slate-500 line-clamp-2">{p.description}</div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* SQL Editor & Tabular Results */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Terminal className="h-3.5 w-3.5 text-slate-500" />
                <span className="font-medium">
                  {selectedPreset ? selectedPreset.title : 'Custom Read-Only SQL'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExplainPlan}
                  disabled={running}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Explain Query Plan
                </button>
                <button
                  type="button"
                  onClick={() => void executeQuery(sql)}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3 w-3" />
                  {running ? 'Running...' : 'Run Query'}
                </button>
              </div>
            </div>

            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void executeQuery(sql);
                }
              }}
              rows={10}
              spellCheck={false}
              aria-label="SQL Query Editor"
              className="w-full resize-y bg-white p-4 font-mono text-xs leading-relaxed text-slate-900 focus:outline-none"
            />
            <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Press Ctrl+Enter (or Cmd+Enter) to execute · Read-only SQLite connection enforced</span>
              {result && (
                <span className="font-mono tabular-nums text-slate-700">
                  {result.rowCount} rows · {result.elapsedMs} ms
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs font-mono text-red-800">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Query Result Set</h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {result.rowCount} {result.rowCount === 1 ? 'row' : 'rows'} returned
                  {result.truncated ? ' (showing first 500)' : ''}
                </span>
              </div>

              {result.rows.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Query executed cleanly and returned 0 rows.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-mono text-slate-600 sticky top-0">
                        {result.columns.map((col) => (
                          <th key={col} className="px-4 py-2.5 font-medium whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {result.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {result.columns.map((col) => {
                            const val = row[col];
                            return (
                              <td key={col} className="px-4 py-2.5 text-slate-800 whitespace-nowrap">
                                {val === null || val === undefined ? (
                                  <span className="text-slate-400">NULL</span>
                                ) : (
                                  String(val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import type { DashboardData, NavTab, SchemaMetadata, SqlPreset } from './types.ts';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { OperationsWorkspace } from './components/OperationsWorkspace.tsx';
import { ErSchemaView } from './components/ErSchemaView.tsx';
import { SqlLabView } from './components/SqlLabView.tsx';
import { VivaGuideView } from './components/VivaGuideView.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [opsSubTab, setOpsSubTab] = useState<'members' | 'attendance' | 'payments' | 'sessions'>('members');
  const [registerSignal, setRegisterSignal] = useState(0);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [schema, setSchema] = useState<SchemaMetadata | null>(null);
  const [schemaLoading, setSchemaLoading] = useState(true);

  const [presets, setPresets] = useState<SqlPreset[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load dashboard metrics.');
      const json = (await res.json()) as DashboardData;
      setDashboard(json);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Unable to fetch dashboard.');
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const fetchSchema = useCallback(async () => {
    setSchemaLoading(true);
    try {
      const res = await fetch('/api/dbms/schema');
      if (res.ok) {
        const json = (await res.json()) as SchemaMetadata;
        setSchema(json);
      }
    } finally {
      setSchemaLoading(false);
    }
  }, []);

  const fetchPresets = useCallback(async () => {
    const res = await fetch('/api/dbms/presets');
    if (res.ok) {
      const json = (await res.json()) as SqlPreset[];
      setPresets(json);
      if (json.length > 0) {
        setActivePresetId((prev) => prev || json[0].id);
      }
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
    void fetchSchema();
    void fetchPresets();
  }, [fetchDashboard, fetchSchema, fetchPresets]);

  function handleRunPresetSql(presetId: string) {
    setActivePresetId(presetId);
    setActiveTab('sql-lab');
  }

  function handleOpenOperationsTab(subTab: 'members' | 'attendance' | 'payments' | 'sessions') {
    setOpsSubTab(subTab);
    setActiveTab('operations');
  }

  function handleRegisterShortcut() {
    setOpsSubTab('members');
    setActiveTab('operations');
    setRegisterSignal((s) => s + 1);
  }

  function handleDataChanged() {
    void fetchDashboard();
    void fetchSchema();
  }

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'operations', label: 'Operations' },
    { id: 'schema', label: 'ER & Schema' },
    { id: 'sql-lab', label: 'SQL Lab' },
    { id: 'viva', label: 'Viva Guide' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            IronLedger
          </button>

          {/* Zone 2: 5 Single-line Navigation Links */}
          <nav aria-label="Primary Navigation" className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'border-teal-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleRegisterShortcut}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Register Member
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewDashboard
            data={dashboard}
            loading={dashboardLoading}
            error={dashboardError}
            onNavigate={setActiveTab}
            onRunPresetSql={handleRunPresetSql}
          />
        )}

        {activeTab === 'operations' && (
          <OperationsWorkspace
            onDataChanged={handleDataChanged}
            initialSubTab={opsSubTab}
            openRegisterModalSignal={registerSignal}
          />
        )}

        {activeTab === 'schema' && <ErSchemaView schema={schema} loading={schemaLoading} />}

        {activeTab === 'sql-lab' && (
          <SqlLabView
            presets={presets}
            activePresetId={activePresetId}
            onSelectPresetId={setActivePresetId}
            onDatabaseReset={handleDataChanged}
          />
        )}

        {activeTab === 'viva' && (
          <VivaGuideView
            onNavigate={setActiveTab}
            onOpenSqlPreset={handleRunPresetSql}
            onOpenOperationsTab={handleOpenOperationsTab}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-6 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>IronLedger — Gym Membership &amp; Operations Relational DBMS</span>
          <div className="flex items-center gap-4">
            <a href="/api/dbms/download/schema.sql" className="hover:text-slate-800">
              schema.sql
            </a>
            <a href="/api/dbms/download/seed.sql" className="hover:text-slate-800">
              seed.sql
            </a>
            <button type="button" onClick={() => setActiveTab('viva')} className="hover:text-slate-800">
              Viva Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

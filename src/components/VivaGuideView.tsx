import type { NavTab } from '../types.ts';

interface VivaGuideViewProps {
  onNavigate: (tab: NavTab) => void;
  onOpenSqlPreset: (presetId: string) => void;
  onOpenOperationsTab: (subTab: 'members' | 'attendance' | 'payments' | 'sessions') => void;
}

interface RubricItem {
  rubricTopic: string;
  implementation: string;
  files: string;
  demoActionLabel: string;
  onDemo: () => void;
}

export function VivaGuideView({
  onNavigate,
  onOpenSqlPreset,
  onOpenOperationsTab,
}: VivaGuideViewProps) {
  const rubricItems: RubricItem[] = [
    {
      rubricTopic: '01. ER Model & Referential Integrity',
      implementation:
        '8 relational tables with Primary Keys, Foreign Keys, CHECK constraints, UNIQUE constraints, and ON DELETE CASCADE / RESTRICT / SET NULL policies.',
      files: 'db/schema.sql · src/components/ErSchemaView.tsx',
      demoActionLabel: 'Inspect ER Diagram',
      onDemo: () => onNavigate('schema'),
    },
    {
      rubricTopic: '02. Normalization (1NF → 2NF → 3NF)',
      implementation:
        'Atomic columns (1NF), single-key functional dependencies (2NF), and elimination of transitive plan pricing / trainer specialization dependencies (3NF).',
      files: 'db/schema.sql (membership_plans, subscriptions, payments)',
      demoActionLabel: 'View 3NF Breakdown',
      onDemo: () => onNavigate('schema'),
    },
    {
      rubricTopic: '03. Joins (INNER & LEFT JOIN)',
      implementation:
        'Reconstructs member, plan, subscription, and trainer data via multi-table INNER JOIN and LEFT JOIN (preserving trainers with 0 active clients).',
      files: 'src/db/presets.ts · server.ts (/api/members)',
      demoActionLabel: 'Run LEFT JOIN Query',
      onDemo: () => onOpenSqlPreset('left-join-trainer-load'),
    },
    {
      rubricTopic: '04. Subqueries (Scalar, IN, NOT EXISTS)',
      implementation:
        'Scalar subquery for above-average plan fees, correlated NOT EXISTS for 14+ day inactive members, and IN subquery for repeat payers.',
      files: 'src/db/presets.ts',
      demoActionLabel: 'Run NOT EXISTS Subquery',
      onDemo: () => onOpenSqlPreset('subquery-not-exists-churn'),
    },
    {
      rubricTopic: '05. Aggregations, GROUP BY & HAVING',
      implementation:
        'Revenue rollups (COUNT, SUM, AVG, MIN, MAX) with HAVING > $600 filter and peak check-in hour grouping via strftime().',
      files: 'src/db/presets.ts · server.ts (/api/dashboard)',
      demoActionLabel: 'Run HAVING Query',
      onDemo: () => onOpenSqlPreset('having-high-revenue-plans'),
    },
    {
      rubricTopic: '06. SQL Views',
      implementation:
        '4 persistent SQLite views: v_active_member_subscriptions, v_monthly_revenue_by_plan, v_trainer_workload, and v_churn_risk_members.',
      files: 'db/schema.sql · server.ts (/api/dashboard)',
      demoActionLabel: 'Query Churn Risk View',
      onDemo: () => onOpenSqlPreset('view-churn-risk'),
    },
    {
      rubricTopic: '07. Indexes & Query Execution Plan',
      implementation:
        '5 composite B-Tree indexes on foreign keys and date ranges, verified live using EXPLAIN QUERY PLAN.',
      files: 'db/schema.sql · src/db/presets.ts',
      demoActionLabel: 'Verify Index Usage',
      onDemo: () => onOpenSqlPreset('explain-index-usage'),
    },
    {
      rubricTopic: '08. ACID Transactions',
      implementation:
        'Recording a payment executes BEGIN IMMEDIATE -> INSERT INTO payments -> UPDATE subscriptions -> COMMIT, with automatic ROLLBACK on constraint failure.',
      files: 'server.ts (POST /api/payments, POST /api/members)',
      demoActionLabel: 'Test Atomic Payment',
      onDemo: () => onOpenOperationsTab('payments'),
    },
    {
      rubricTopic: '09. SQL Triggers',
      implementation:
        '4 BEFORE triggers: prevents overlapping trainer workout sessions (INSERT/UPDATE), validates check-out >= check-in, and blocks payments on cancelled subscriptions.',
      files: 'db/schema.sql (trg_prevent_trainer_overlap_insert)',
      demoActionLabel: 'Test Overlap Trigger',
      onDemo: () => onOpenOperationsTab('sessions'),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          DBMS Viva &amp; Demonstration Guide
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete rubric mapping, project architecture, and step-by-step setup instructions for a 3–4 student team presentation.
        </p>
      </div>

      {/* Rubric Checklist Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Rubric-to-Implementation Map</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {rubricItems.map((item) => (
            <div
              key={item.rubricTopic}
              className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1 max-w-2xl">
                <h3 className="text-sm font-semibold text-slate-900">{item.rubricTopic}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{item.implementation}</p>
                <p className="text-[11px] font-mono text-slate-500">{item.files}</p>
              </div>
              <button
                type="button"
                onClick={item.onDemo}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {item.demoActionLabel}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Folder Structure & Run Instructions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Project Folder Structure</h2>
          <pre className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs font-mono leading-relaxed text-slate-800 overflow-x-auto">{`ironledger-dbms/
├── db/
│   ├── schema.sql          # 8 3NF tables, 5 indexes, 4 triggers, 4 views
│   ├── seed.sql            # 32 members, 5 plans, 6 trainers, 72 payments
│   └── gym_ops.db          # Auto-initialized SQLite database file
├── src/
│   ├── db/
│   │   ├── database.ts     # node:sqlite connection, reset & read-only guard
│   │   └── presets.ts      # 10 rubric-tagged analytical SQL queries
│   ├── components/
│   │   ├── OverviewDashboard.tsx
│   │   ├── OperationsWorkspace.tsx
│   │   ├── ErSchemaView.tsx
│   │   ├── SqlLabView.tsx
│   │   └── VivaGuideView.tsx
│   ├── types.ts
│   └── App.tsx
├── server.ts               # Express REST API + ACID transactions + Vite
├── README.md               # Team setup & viva documentation
└── package.json`}</pre>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Local Setup &amp; Run Steps</h2>
          <ol className="space-y-3 text-sm text-slate-700 list-decimal list-inside">
            <li>
              <span className="font-medium text-slate-900">Verify Node.js 22+</span> (includes built-in{' '}
              <span className="font-mono text-xs">node:sqlite</span> with zero native C++ build tools needed).
            </li>
            <li>
              <span className="font-medium text-slate-900">Install packages:</span>
              <pre className="mt-1.5 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800">
                npm install
              </pre>
            </li>
            <li>
              <span className="font-medium text-slate-900">Start the full-stack server (port 3000):</span>
              <pre className="mt-1.5 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800">
                npm run dev
              </pre>
              <p className="mt-1 text-xs text-slate-500">
                On boot, <span className="font-mono">server.ts</span> executes <span className="font-mono">db/schema.sql</span> and <span className="font-mono">db/seed.sql</span> if <span className="font-mono">db/gym_ops.db</span> does not exist.
              </p>
            </li>
            <li>
              <span className="font-medium text-slate-900">Production build &amp; run:</span>
              <pre className="mt-1.5 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800">
                npm run build &amp;&amp; NODE_ENV=production npm start
              </pre>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}

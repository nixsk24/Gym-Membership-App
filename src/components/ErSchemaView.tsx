import { useState } from 'react';
import { Download } from 'lucide-react';
import type { SchemaMetadata } from '../types.ts';

interface ErSchemaViewProps {
  schema: SchemaMetadata | null;
  loading: boolean;
}

interface EntityNode {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  role: string;
  keyFields: string[];
}

const ENTITY_NODES: EntityNode[] = [
  {
    name: 'membership_plans',
    x: 24,
    y: 28,
    width: 210,
    height: 120,
    role: 'Catalog (1NF–3NF)',
    keyFields: ['PK plan_id', 'UK plan_name', 'monthly_fee', 'duration_days'],
  },
  {
    name: 'subscriptions',
    x: 295,
    y: 28,
    width: 230,
    height: 142,
    role: 'Associative Entity',
    keyFields: ['PK subscription_id', 'FK member_id', 'FK plan_id', 'FK assigned_trainer_id', 'start_date / end_date'],
  },
  {
    name: 'payments',
    x: 590,
    y: 28,
    width: 210,
    height: 120,
    role: 'Audit Ledger',
    keyFields: ['PK payment_id', 'FK subscription_id', 'UK invoice_ref', 'amount_paid'],
  },
  {
    name: 'trainers',
    x: 24,
    y: 224,
    width: 210,
    height: 120,
    role: 'Staff Directory',
    keyFields: ['PK trainer_id', 'UK email / phone', 'specialization', 'hourly_rate'],
  },
  {
    name: 'members',
    x: 295,
    y: 224,
    width: 230,
    height: 130,
    role: 'Core Entity',
    keyFields: ['PK member_id', 'UK email / phone', 'full_name', 'member_status'],
  },
  {
    name: 'attendance_logs',
    x: 590,
    y: 224,
    width: 210,
    height: 112,
    role: 'Event Stream',
    keyFields: ['PK attendance_id', 'FK member_id', 'check_in_at', 'zone_accessed'],
  },
  {
    name: 'workout_sessions',
    x: 160,
    y: 400,
    width: 230,
    height: 122,
    role: 'Trigger-Guarded PT',
    keyFields: ['PK session_id', 'FK trainer_id', 'FK member_id', 'session_date / time'],
  },
  {
    name: 'equipment_maintenance',
    x: 460,
    y: 400,
    width: 235,
    height: 122,
    role: 'Asset Registry',
    keyFields: ['PK equipment_id', 'UK serial_number', 'zone', 'condition_status'],
  },
];

const RELATIONS = [
  { from: 'membership_plans', to: 'subscriptions', label: '1 : N (RESTRICT)', x1: 234, y1: 88, x2: 295, y2: 88 },
  { from: 'subscriptions', to: 'payments', label: '1 : N (CASCADE)', x1: 525, y1: 88, x2: 590, y2: 88 },
  { from: 'members', to: 'subscriptions', label: '1 : N (CASCADE)', x1: 410, y1: 224, x2: 410, y2: 170 },
  { from: 'trainers', to: 'subscriptions', label: '1 : N (SET NULL)', x1: 234, y1: 256, x2: 295, y2: 140 },
  { from: 'members', to: 'attendance_logs', label: '1 : N (CASCADE)', x1: 525, y1: 280, x2: 590, y2: 280 },
  { from: 'trainers', to: 'workout_sessions', label: '1 : N (RESTRICT)', x1: 129, y1: 344, x2: 215, y2: 400 },
  { from: 'members', to: 'workout_sessions', label: '1 : N (CASCADE)', x1: 380, y1: 354, x2: 340, y2: 400 },
];

export function ErSchemaView({ schema, loading }: ErSchemaViewProps) {
  const [selectedTable, setSelectedTable] = useState<string>('subscriptions');
  const [ddlTab, setDdlTab] = useState<'views' | 'triggers' | 'indexes'>('views');

  const activeTable = schema?.tables.find((t) => t.name === selectedTable) || schema?.tables[0] || null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            ER Diagram, 3NF Schema &amp; Constraints
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Click any entity in the ER diagram below to inspect primary keys, foreign keys, <span className="font-mono text-slate-800">ON DELETE</span> actions, and indexes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/dbms/download/schema.sql"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download schema.sql
          </a>
          <a
            href="/api/dbms/download/seed.sql"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download seed.sql
          </a>
        </div>
      </div>

      {/* Interactive ER Diagram + Live Table Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-7 rounded-lg border border-slate-200 bg-white p-4 overflow-x-auto">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-slate-900">Interactive Entity-Relationship Diagram (8 Tables)</h2>
            <span className="text-xs text-slate-500">Selected: <span className="font-mono text-teal-700">{selectedTable}</span></span>
          </div>
          <svg viewBox="0 0 825 545" className="w-full min-w-[680px] h-auto select-none">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
              </marker>
            </defs>

            {/* Relationship Lines */}
            {RELATIONS.map((rel, idx) => {
              const isHighlighted = rel.from === selectedTable || rel.to === selectedTable;
              const midX = (rel.x1 + rel.x2) / 2;
              const midY = (rel.y1 + rel.y2) / 2;
              return (
                <g key={idx}>
                  <line
                    x1={rel.x1}
                    y1={rel.y1}
                    x2={rel.x2}
                    y2={rel.y2}
                    stroke={isHighlighted ? '#0D9488' : '#CBD5E1'}
                    strokeWidth={isHighlighted ? 2 : 1.25}
                    markerEnd="url(#arrow)"
                  />
                  <rect
                    x={midX - 44}
                    y={midY - 9}
                    width="88"
                    height="18"
                    rx="3"
                    fill={isHighlighted ? '#F0FDFA' : '#F8FAFC'}
                    stroke={isHighlighted ? '#99F6E4' : '#E2E8F0'}
                  />
                  <text
                    x={midX}
                    y={midY + 3}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fill={isHighlighted ? '#0F766E' : '#64748B'}
                  >
                    {rel.label}
                  </text>
                </g>
              );
            })}

            {/* Entity Boxes */}
            {ENTITY_NODES.map((node) => {
              const isSelected = node.name === selectedTable;
              return (
                <g
                  key={node.name}
                  onClick={() => setSelectedTable(node.name)}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.width}
                    height={node.height}
                    rx="6"
                    fill="#FFFFFF"
                    stroke={isSelected ? '#0D9488' : '#CBD5E1'}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.width}
                    height="30"
                    rx="6"
                    fill={isSelected ? '#0F172A' : '#F1F5F9'}
                  />
                  <rect
                    x={node.x}
                    y={node.y + 22}
                    width={node.width}
                    height="8"
                    fill={isSelected ? '#0F172A' : '#F1F5F9'}
                  />
                  <text
                    x={node.x + 10}
                    y={node.y + 19}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    fill={isSelected ? '#FFFFFF' : '#0F172A'}
                  >
                    {node.name}
                  </text>
                  <text
                    x={node.x + 10}
                    y={node.y + 45}
                    fontSize="9.5"
                    fill="#64748B"
                  >
                    {node.role}
                  </text>
                  {node.keyFields.map((kf, i) => (
                    <text
                      key={kf}
                      x={node.x + 10}
                      y={node.y + 62 + i * 14}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#334155"
                    >
                      {kf}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Live PRAGMA Table Inspector */}
        <div className="xl:col-span-5 rounded-lg border border-slate-200 bg-white overflow-hidden">
          {loading || !activeTable ? (
            <div className="p-6 text-sm text-slate-500">Loading table metadata...</div>
          ) : (
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <div>
                  <h3 className="font-mono text-sm font-semibold text-slate-900">{activeTable.name}</h3>
                  <p className="text-xs text-slate-500 tabular-nums">{activeTable.rowCount} seeded rows</p>
                </div>
                <span className="font-mono text-xs text-teal-700">
                  {activeTable.foreignKeys.length} FK · {activeTable.indexes.length} Indexes
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {activeTable.columns.map((col) => {
                  const fk = activeTable.foreignKeys.find((f) => f.from === col.name);
                  return (
                    <div key={col.cid} className="flex items-center justify-between px-5 py-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-slate-900">{col.name}</span>
                        {col.pk > 0 && <span className="font-mono text-[11px] font-semibold text-teal-700">PK</span>}
                        {fk && (
                          <span className="font-mono text-[11px] text-amber-700">
                            FK &rarr; {fk.table}({fk.to}) [{fk.on_delete}]
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-slate-500">
                        {col.type}
                        {col.notnull ? ' NOT NULL' : ''}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-700 mb-2">Exact DDL Statement</p>
                <pre className="max-h-52 overflow-auto rounded border border-slate-200 bg-white p-3 text-[11px] font-mono text-slate-800">
                  {activeTable.sql}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1NF -> 2NF -> 3NF Normalization Proof */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Normalization Progression (1NF &rarr; 2NF &rarr; 3NF)</h2>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">1NF — Atomic Columns &amp; Keys</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Every attribute holds a single atomic value with no comma-separated lists or repeating payment/visit columns. Multi-valued events (check-ins, payments, PT sessions) live in dedicated child tables (<span className="font-mono">attendance_logs</span>, <span className="font-mono">payments</span>, <span className="font-mono">workout_sessions</span>).
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">2NF — Full Key Dependency</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Every table uses a single-column surrogate integer primary key (<span className="font-mono">subscription_id</span>, <span className="font-mono">attendance_id</span>), and non-key attributes depend on the whole primary key rather than part of a composite key (no partial dependencies).
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">3NF — Zero Transitive Dependencies</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Plan pricing (<span className="font-mono">monthly_fee</span>, <span className="font-mono">duration_days</span>) is isolated in <span className="font-mono">membership_plans</span> rather than duplicated in <span className="font-mono">subscriptions</span> or <span className="font-mono">members</span>. Trainer specialization lives solely in <span className="font-mono">trainers</span>. Calculated totals are served via SQL Views, never stored.
            </p>
          </div>
        </div>
      </section>

      {/* Views, Triggers & Indexes DDL Explorer */}
      {schema && (
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Views, Triggers &amp; Indexes</h2>
              <p className="text-xs text-slate-500">Database objects registered in SQLite system catalog</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
              {(
                [
                  ['views', `Views (${schema.views.length})`],
                  ['triggers', `Triggers (${schema.triggers.length})`],
                  ['indexes', `Indexes (${schema.indexes.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDdlTab(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    ddlTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {ddlTab === 'views' &&
              schema.views.map((v) => (
                <div key={v.name} className="p-5 space-y-2">
                  <div className="font-mono text-xs font-semibold text-teal-700">{v.name}</div>
                  <pre className="overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-800">
                    {v.sql}
                  </pre>
                </div>
              ))}
            {ddlTab === 'triggers' &&
              schema.triggers.map((tr) => (
                <div key={tr.name} className="p-5 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 font-mono">
                    {tr.name} <span className="font-normal text-slate-500">ON {tr.tbl_name}</span>
                  </div>
                  <pre className="overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-800">
                    {tr.sql}
                  </pre>
                </div>
              ))}
            {ddlTab === 'indexes' &&
              schema.indexes.map((ix) => (
                <div key={ix.name} className="p-5 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 font-mono">
                    {ix.name} <span className="font-normal text-slate-500">ON {ix.tbl_name}</span>
                  </div>
                  <pre className="overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-800">
                    {ix.sql}
                  </pre>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}

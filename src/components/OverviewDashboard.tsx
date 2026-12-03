import { ArrowUpRight } from 'lucide-react';
import type { DashboardData, NavTab } from '../types.ts';

interface OverviewDashboardProps {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  onNavigate: (tab: NavTab) => void;
  onRunPresetSql: (presetId: string) => void;
}

function formatCurrency(val: number): string {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function OverviewDashboard({
  data,
  loading,
  error,
  onNavigate,
  onRunPresetSql,
}: OverviewDashboardProps) {
  if (loading && !data) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-lg border border-slate-200 bg-white p-5 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-lg border border-slate-200 bg-white animate-pulse" />
          <div className="h-72 rounded-lg border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-white p-6 text-sm text-red-700">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const maxMonthRev = Math.max(...data.monthlyRevenue.map((m) => m.month_total), 1);
  const maxHourVisits = Math.max(...data.peakHours.map((h) => h.visits), 1);

  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Facility &amp; Membership Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live metrics computed directly from SQL views and 3NF relational aggregations across {data.kpis.total_members} members.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sql-lab')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Inspect SQL Queries
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Subscriptions</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {data.kpis.active_subscriptions}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {data.kpis.total_members} registered members
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Monthly Recurring</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {formatCurrency(data.kpis.active_mrr)}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Nov settled: {formatCurrency(data.kpis.nov_revenue)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">6-Month Settled Revenue</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-teal-700 font-mono tabular-nums">
            {formatCurrency(data.kpis.total_settled_revenue)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Sum of completed invoices
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Churn &amp; Renewal Watchlist</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-amber-700 font-mono tabular-nums">
            {data.kpis.at_risk_count}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {data.kpis.equipment_attention_count} equipment units due service
          </p>
        </div>
      </section>

      {/* Revenue Trend + Peak Check-in Hours */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Monthly Settled Revenue</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Powered by SQL view <span className="font-mono text-slate-700">v_monthly_revenue_by_plan</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRunPresetSql('view-monthly-revenue')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Run View SQL
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {data.monthlyRevenue.map((row) => {
              const pct = Math.max((row.month_total / maxMonthRev) * 100, 4);
              return (
                <div key={row.billing_month} className="grid grid-cols-[72px_1fr_92px] items-center gap-3 text-xs">
                  <span className="font-mono text-slate-600 tabular-nums">{row.billing_month}</span>
                  <div className="h-6 w-full rounded bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded bg-teal-600 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-right font-mono font-medium text-slate-900 tabular-nums">
                    {formatCurrency(row.month_total)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Peak Check-in Hours */}
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Peak Check-In Hours</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Aggregated from <span className="font-mono text-slate-700">attendance_logs</span> via <span className="font-mono text-slate-700">GROUP BY strftime(&apos;%H&apos;)</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRunPresetSql('peak-checkin-hours')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Run Aggregate SQL
            </button>
          </div>

          <div className="mt-6 flex h-44 items-end gap-2 border-b border-slate-200 pb-2">
            {data.peakHours.map((slot) => {
              const heightPct = Math.max((slot.visits / maxHourVisits) * 100, 6);
              const isPeak = slot.visits >= maxHourVisits * 0.65;
              return (
                <div key={slot.hour_24} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-mono text-slate-600 tabular-nums">{slot.visits}</span>
                  <div
                    className={`w-full max-w-[32px] rounded-t transition-colors ${
                      isPeak ? 'bg-slate-900' : 'bg-slate-300'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${slot.hour_label}: ${slot.visits} check-ins`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            {data.peakHours.map((slot) => (
              <div key={slot.hour_24} className="flex-1 text-center text-[11px] font-mono text-slate-500 tabular-nums">
                {slot.hour_24}h
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plan Revenue & Zone Distribution */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Membership Plan Performance</h2>
              <p className="text-xs text-slate-500">3NF join across plans, subscriptions, and payments</p>
            </div>
            <button
              type="button"
              onClick={() => onRunPresetSql('having-high-revenue-plans')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Run HAVING Query
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-6 py-3">Plan Name</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3 text-right">Monthly Fee</th>
                  <th className="px-4 py-3 text-right">Active Members</th>
                  <th className="px-6 py-3 text-right">Settled Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.revenueByPlan.map((plan) => (
                  <tr key={plan.plan_name} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-slate-900">{plan.plan_name}</td>
                    <td className="px-4 py-3 text-slate-600">{plan.tier_level}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(plan.monthly_fee)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {plan.active_subscribers}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                      {formatCurrency(plan.total_revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Zone Popularity */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Facility Zone Usage</h2>
            <p className="text-xs text-slate-500">Check-ins by gym floor zone</p>
          </div>
          <div className="divide-y divide-slate-100 px-6">
            {data.zoneDistribution.map((z) => (
              <div key={z.zone} className="flex items-center justify-between py-3.5 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{z.zone}</p>
                  <p className="text-xs text-slate-500 tabular-nums">{z.unique_members} unique members</p>
                </div>
                <span className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                  {z.check_ins} visits
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trainer Load & Churn Risk Watchlist */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Trainer Workload */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Trainer Client Load</h2>
              <p className="text-xs text-slate-500">
                View <span className="font-mono text-slate-700">v_trainer_workload</span> (LEFT JOIN)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRunPresetSql('left-join-trainer-load')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Run LEFT JOIN
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-6 py-3">Trainer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Clients</th>
                  <th className="px-6 py-3 text-right">PT Done / Upcoming</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.trainerWorkload.map((tr) => (
                  <tr key={tr.trainer_id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <div className="font-medium text-slate-900">{tr.trainer_name}</div>
                      <div className="text-xs text-slate-500">{tr.specialization}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium ${
                          tr.trainer_status === 'Active' ? 'text-green-700' : 'text-amber-700'
                        }`}
                      >
                        {tr.trainer_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {tr.active_clients}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700">
                      {tr.completed_sessions} / {tr.scheduled_sessions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Churn & Renewal Risk */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Renewal &amp; Inactivity Watchlist</h2>
              <p className="text-xs text-slate-500">
                View <span className="font-mono text-slate-700">v_churn_risk_members</span> (HAVING expiry &le; 14d or gap &ge; 14d)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRunPresetSql('view-churn-risk')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              Run Watchlist SQL
            </button>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-6 py-3">Member</th>
                  <th className="px-4 py-3">Risk Signal</th>
                  <th className="px-4 py-3 text-right">Expiry</th>
                  <th className="px-6 py-3 text-right">Days Absent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.churnRisk.map((row) => (
                  <tr key={row.member_id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <div className="font-medium text-slate-900">{row.member_name}</div>
                      <div className="text-xs text-slate-500">{row.plan_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium ${
                          row.risk_reason.includes('&')
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {row.risk_reason}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.days_until_expiry}d ({row.end_date})
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-900">
                      {row.days_since_last_visit === 999 ? 'No visits' : `${row.days_since_last_visit}d`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

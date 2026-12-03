import React, { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import type { AdminAttendanceData, AdminOverviewData } from '../types';

export const AdminDashboardView: React.FC = () => {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [attendance, setAttendance] = useState<AdminAttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'attendance'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'frozen' | 'inactive'>('all');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ovRes, attRes] = await Promise.all([
        fetch('/api/admin/overview'),
        fetch('/api/admin/attendance'),
      ]);
      const [ovData, attData] = await Promise.all([ovRes.json(), attRes.json()]);
      setOverview(ovData);
      setAttendance(attData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRenew = async (memberId: number, memberName: string) => {
    setActionMsg(null);
    const res = await fetch('/api/admin/renew', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: memberId, payment_method: 'desk' }),
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(
        `Renewed ${memberName} (${data.member.plan_name}) · Receipt ${data.receipt_code} ($${data.amount.toFixed(2)})`,
      );
      await loadData();
    } else {
      setActionMsg(data.error || 'Renewal failed.');
    }
  };

  const filteredMembers = (overview?.members ?? []).filter((m) => {
    const matchesStatus = statusFilter === 'all' || m.member_status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.full_name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      (m.plan_name ?? '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading && !overview) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-6 py-12">
        <div className="h-28 animate-pulse rounded-xl border border-white/10 bg-[#14161A]" />
        <div className="h-96 animate-pulse rounded-xl border border-white/10 bg-[#14161A]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-6 py-12 pb-24">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-amber-400">Club Operations</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white">
            Staff Operations Console
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Real-time membership KPIs, revenue by tier, trainer workload, renewals, and floor
            attendance.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#14161A] p-1">
          {[
            { id: 'overview', label: 'Overview & Revenue' },
            { id: 'members', label: 'Member Directory' },
            { id: 'attendance', label: 'Attendance Roster' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'overview' | 'members' | 'attendance')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {actionMsg}
        </div>
      )}

      {/* KPI Strip */}
      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-5">
            <p className="text-xs text-zinc-400">Active Members</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
              {overview.kpis.active_members}{' '}
              <span className="text-sm font-normal text-zinc-500">
                / {overview.kpis.total_members}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-5">
            <p className="text-xs text-zinc-400">Current Cycle Revenue</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-amber-400 tabular-nums">
              ${overview.kpis.monthly_revenue.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-5">
            <p className="text-xs text-zinc-400">Expiring Within 14 Days</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
              {overview.kpis.expiring_soon_count}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-5">
            <p className="text-xs text-zinc-400">Class Utilization · Today Check-Ins</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
              {overview.kpis.class_utilization_pct}%{' '}
              <span className="text-sm font-normal text-zinc-500">
                · {overview.kpis.today_checkins} in
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Tab 1: Overview & Revenue */}
      {activeTab === 'overview' && overview && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-white">
              Monthly Revenue by Plan
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400">
                    <th className="pb-2.5 font-medium">Month</th>
                    <th className="pb-2.5 font-medium">Plan</th>
                    <th className="pb-2.5 text-right font-medium">Payments</th>
                    <th className="pb-2.5 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.revenue_by_plan.slice(0, 8).map((row) => (
                    <tr key={`${row.billing_month}-${row.plan_id}`}>
                      <td className="py-3 font-mono text-zinc-400 tabular-nums">
                        {row.billing_month}
                      </td>
                      <td className="py-3 font-medium text-white">{row.plan_name}</td>
                      <td className="py-3 text-right font-mono text-zinc-300 tabular-nums">
                        {row.payment_count}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-white tabular-nums">
                        ${row.total_revenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-white">Trainer Workload</h2>
            <div className="mt-4 divide-y divide-white/10">
              {overview.trainer_workload.map((t) => {
                const util =
                  t.total_capacity && t.total_capacity > 0
                    ? Math.round(((t.total_bookings ?? 0) / t.total_capacity) * 100)
                    : 0;
                return (
                  <div key={t.trainer_id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{t.full_name}</p>
                      <p className="text-xs text-zinc-400">
                        {t.scheduled_sessions ?? 0} sessions · {t.specialty}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <p className="text-white">
                        {t.total_bookings ?? 0} / {t.total_capacity ?? 0}
                      </p>
                      <p className="text-amber-400">{util}% fill</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Expiring Subscriptions */}
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-12">
            <h2 className="font-display text-2xl font-bold text-white">
              Subscriptions Expiring Soon
            </h2>
            {overview.expiring_subscriptions.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-400">No active subscriptions expiring within 14 days.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-zinc-400">
                      <th className="pb-2.5 font-medium">Member</th>
                      <th className="pb-2.5 font-medium">Plan</th>
                      <th className="pb-2.5 font-medium">End Date</th>
                      <th className="pb-2.5 text-right font-medium">Days Left</th>
                      <th className="pb-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {overview.expiring_subscriptions.map((exp) => (
                      <tr key={exp.subscription_id}>
                        <td className="py-3">
                          <span className="font-medium text-white">{exp.full_name}</span>
                          <span className="ml-2 text-zinc-500">{exp.email}</span>
                        </td>
                        <td className="py-3 text-zinc-300">{exp.plan_name}</td>
                        <td className="py-3 font-mono text-zinc-300 tabular-nums">{exp.end_date}</td>
                        <td className="py-3 text-right font-mono text-amber-400 tabular-nums">
                          {exp.days_remaining}d
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRenew(exp.member_id, exp.full_name)}
                            className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Renew Cycle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Member Directory */}
      {activeTab === 'members' && overview && (
        <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search member name, email, or plan..."
                className="w-full rounded-lg border border-white/10 bg-[#0A0B0D] pl-9 pr-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0A0B0D] p-1">
              {(['all', 'active', 'frozen', 'inactive'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="pb-2.5 font-medium">Member</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Plan</th>
                  <th className="pb-2.5 font-medium">Valid Through</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredMembers.map((m) => (
                  <tr key={m.member_id} className="hover:bg-white/[0.02]">
                    <td className="py-3">
                      <p className="font-medium text-white">{m.full_name}</p>
                      <p className="text-zinc-500">{m.email}</p>
                    </td>
                    <td className="py-3">
                      <span
                        className={`font-medium capitalize ${
                          m.member_status === 'active'
                            ? 'text-emerald-400'
                            : m.member_status === 'frozen'
                              ? 'text-amber-400'
                              : 'text-red-400'
                        }`}
                      >
                        {m.member_status}
                      </span>
                    </td>
                    <td className="py-3 text-zinc-300">{m.plan_name ?? '—'}</td>
                    <td className="py-3 font-mono text-zinc-400 tabular-nums">
                      {m.end_date ?? '—'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRenew(m.member_id, m.full_name)}
                        className="rounded border border-white/15 px-3 py-1 text-xs font-medium text-zinc-200 hover:border-amber-500 hover:text-amber-400"
                      >
                        Renew Plan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Attendance Roster */}
      {activeTab === 'attendance' && attendance && (
        <div className="rounded-xl border border-white/10 bg-[#14161A] p-6">
          <h2 className="font-display text-2xl font-bold text-white">Recent Floor Check-Ins</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="pb-2.5 font-medium">Member</th>
                  <th className="pb-2.5 font-medium">Tier</th>
                  <th className="pb-2.5 font-medium">Zone Entered</th>
                  <th className="pb-2.5 font-medium">Method</th>
                  <th className="pb-2.5 text-right font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {attendance.recent_logs.map((log) => (
                  <tr key={log.attendance_id}>
                    <td className="py-3 font-medium text-white">{log.member_name}</td>
                    <td className="py-3 text-zinc-300">{log.plan_name}</td>
                    <td className="py-3 text-zinc-200">{log.zone_entered}</td>
                    <td className="py-3 font-mono text-zinc-400">{log.check_in_method}</td>
                    <td className="py-3 text-right font-mono text-zinc-400 tabular-nums">
                      {new Date(log.check_in_time).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, Search, UserCheck } from 'lucide-react';
import type {
  AdminAttendanceData,
  AdminMemberRow,
  AdminOverviewData,
  MembershipPlan,
} from '../types.ts';

type AdminSubTab = 'overview' | 'directory' | 'attendance';

interface AdminDashboardViewProps {
  plans: MembershipPlan[];
  onDataMutated: () => void;
}

export function AdminDashboardView({ plans, onDataMutated }: AdminDashboardViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [members, setMembers] = useState<AdminMemberRow[]>([]);
  const [attendance, setAttendance] = useState<AdminAttendanceData | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Walk-in registration modal
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInForm, setWalkInForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '1996-08-20',
    emergency_contact: '',
    plan_id: String(plans[0]?.plan_id || 2),
    payment_method: 'Card',
  });

  // Renew / Upgrade modal
  const [renewTarget, setRenewTarget] = useState<AdminMemberRow | null>(null);
  const [renewPlanId, setRenewPlanId] = useState<string>(String(plans[1]?.plan_id || 2));
  const [renewMethod, setRenewMethod] = useState('Card');

  // Quick check-in select
  const [checkInMemberId, setCheckInMemberId] = useState<string>('');

  const loadOverview = useCallback(async () => {
    const res = await fetch('/api/admin/overview');
    if (res.ok) {
      setOverview(await res.json());
    }
  }, []);

  const loadMembers = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter !== 'All') params.set('status', statusFilter);
    const res = await fetch(`/api/admin/members?${params.toString()}`);
    if (res.ok) {
      const list = (await res.json()) as AdminMemberRow[];
      setMembers(list);
      if (!checkInMemberId && list.length > 0) {
        setCheckInMemberId(String(list[0].member_id));
      }
    }
  }, [search, statusFilter, checkInMemberId]);

  const loadAttendance = useCallback(async () => {
    const res = await fetch('/api/admin/attendance');
    if (res.ok) {
      setAttendance(await res.json());
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadOverview(), loadMembers(), loadAttendance()]).finally(() => setLoading(false));
  }, [loadOverview, loadMembers, loadAttendance]);

  async function handleWalkInSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(walkInForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: 'error', text: json.error || 'Could not register member.' });
        return;
      }
      setShowWalkInModal(false);
      setWalkInForm({
        full_name: '',
        email: '',
        phone: '',
        date_of_birth: '1996-08-20',
        emergency_contact: '',
        plan_id: String(plans[0]?.plan_id || 2),
        payment_method: 'Card',
      });
      setNotice({
        type: 'success',
        text: `Walk-in member ${json.full_name} enrolled on ${json.plan_name} (${json.transaction_ref}).`,
      });
      await Promise.all([loadOverview(), loadMembers()]);
      onDataMutated();
    } catch {
      setNotice({ type: 'error', text: 'Network error while registering walk-in member.' });
    }
  }

  async function handleRenewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!renewTarget) return;
    setNotice(null);
    try {
      const res = await fetch('/api/admin/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          member_id: renewTarget.member_id,
          plan_id: Number(renewPlanId),
          payment_method: renewMethod,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: 'error', text: json.error || 'Renewal transaction failed.' });
        return;
      }
      setRenewTarget(null);
      setNotice({
        type: 'success',
        text: `Renewed ${renewTarget.full_name} on ${json.plan_name} through ${json.end_date} (Receipt ${json.transaction_ref}).`,
      });
      await Promise.all([loadOverview(), loadMembers()]);
      onDataMutated();
    } catch {
      setNotice({ type: 'error', text: 'Network error while renewing plan.' });
    }
  }

  async function handleStaffCheckIn() {
    if (!checkInMemberId) return;
    setNotice(null);
    const res = await fetch('/api/admin/attendance/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: Number(checkInMemberId) }),
    });
    if (res.ok) {
      setNotice({ type: 'success', text: 'Member checked in at front desk.' });
      await Promise.all([loadOverview(), loadAttendance()]);
    }
  }

  async function handleStaffCheckOut(logId: number) {
    setNotice(null);
    const res = await fetch(`/api/admin/attendance/${logId}/checkout`, { method: 'PATCH' });
    if (res.ok) {
      setNotice({ type: 'success', text: 'Member checked out.' });
      await Promise.all([loadOverview(), loadAttendance()]);
    }
  }

  async function handleRemoveBooking(bookingId: number) {
    setNotice(null);
    const res = await fetch(`/api/admin/bookings/${bookingId}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice({ type: 'success', text: 'Session booking cancelled and spot released.' });
      await Promise.all([loadOverview(), loadAttendance()]);
      onDataMutated();
    }
  }

  const maxMonthRev = overview
    ? Math.max(...overview.monthlyRevenue.map((m) => m.revenue), 1)
    : 1;

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
      {/* Staff Console Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-zinc-200 pb-5">
        <div>
          <p className="text-xs font-medium text-orange-600">Club Staff Operations</p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
            Staff &amp; Operations Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start">
          {(
            [
              ['overview', 'Overview & Insights'],
              ['directory', 'Member Directory'],
              ['attendance', 'Attendance & Sessions'],
            ] as Array<[AdminSubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === id ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW & INSIGHTS */}
      {subTab === 'overview' && (
        <div className="space-y-8">
          {loading && !overview ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-lg border border-zinc-200 bg-white animate-pulse" />
              ))}
            </div>
          ) : overview ? (
            <>
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-medium text-zinc-500">Total Active Members</p>
                  <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-zinc-950">
                    {overview.kpis.active_members}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500 tabular-nums">
                    {overview.kpis.open_checkins} currently checked in
                  </p>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-medium text-zinc-500">Current Month Revenue</p>
                  <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-zinc-950">
                    ${overview.kpis.monthly_revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">Settled membership collections</p>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-medium text-zinc-500">Most Popular Plan</p>
                  <p className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                    {overview.kpis.most_popular_plan}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500 tabular-nums">
                    {overview.kpis.most_popular_count} active subscribers
                  </p>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-medium text-zinc-500">Expiring Within 7 Days</p>
                  <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-amber-700">
                    {overview.kpis.expiring_count}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">Members needing renewal outreach</p>
                </div>
              </div>

              {/* Monthly Revenue & Plan Breakdown */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-lg border border-zinc-200 bg-white p-6">
                  <h2 className="text-base font-semibold text-zinc-950">Monthly Revenue Trend</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Settled membership and renewal receipts</p>
                  <div className="mt-6 space-y-3">
                    {overview.monthlyRevenue.map((row) => {
                      const pct = Math.max((row.revenue / maxMonthRev) * 100, 4);
                      return (
                        <div key={row.billing_month} className="grid grid-cols-[72px_1fr_92px] items-center gap-3 text-xs">
                          <span className="font-mono text-zinc-600 tabular-nums">{row.billing_month}</span>
                          <div className="h-6 w-full rounded bg-zinc-100 overflow-hidden">
                            <div className="h-full rounded bg-orange-600" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-right font-mono font-medium tabular-nums text-zinc-950">
                            ${row.revenue.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
                  <div className="border-b border-zinc-200 px-6 py-4">
                    <h2 className="text-base font-semibold text-zinc-950">Revenue by Membership Tier</h2>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-stone-50 text-xs font-medium text-zinc-600">
                        <th className="px-6 py-3">Plan</th>
                        <th className="px-4 py-3 text-right">Price</th>
                        <th className="px-4 py-3 text-right">Active</th>
                        <th className="px-6 py-3 text-right">Cumulative</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {overview.revenueByPlan.map((p) => (
                        <tr key={p.plan_name} className="hover:bg-stone-50">
                          <td className="px-6 py-3 font-medium text-zinc-950">{p.plan_name}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-600">
                            ${p.unit_price.toFixed(0)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-950">
                            {p.active_members}
                          </td>
                          <td className="px-6 py-3 text-right font-mono font-medium tabular-nums text-zinc-950">
                            ${p.cumulative_revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Trainer Utilization & Expiring Subscriptions */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
                  <div className="border-b border-zinc-200 px-6 py-4">
                    <h2 className="text-base font-semibold text-zinc-950">Trainer Utilization</h2>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-stone-50 text-xs font-medium text-zinc-600">
                        <th className="px-6 py-3">Coach</th>
                        <th className="px-4 py-3 text-right">Classes</th>
                        <th className="px-4 py-3 text-right">Booked / Seats</th>
                        <th className="px-6 py-3 text-right">Fill Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {overview.trainerWorkload.map((tr) => (
                        <tr key={tr.trainer_id} className="hover:bg-stone-50">
                          <td className="px-6 py-3">
                            <div className="font-medium text-zinc-950">{tr.trainer_name}</div>
                            <div className="text-xs text-zinc-500">{tr.specialty}</div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-700">
                            {tr.total_sessions}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-700">
                            {tr.total_bookings} / {tr.total_capacity_seats}
                          </td>
                          <td className="px-6 py-3 text-right font-mono font-medium tabular-nums text-zinc-950">
                            {tr.utilization_pct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
                  <div className="border-b border-zinc-200 px-6 py-4">
                    <h2 className="text-base font-semibold text-zinc-950">Members Expiring Within 7 Days</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-stone-50 text-xs font-medium text-zinc-600">
                          <th className="px-6 py-3">Member</th>
                          <th className="px-4 py-3">Plan</th>
                          <th className="px-4 py-3 text-right">Ends</th>
                          <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {overview.expiringSoon.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-8 text-center text-xs text-zinc-500">
                              No memberships expiring in the next 7 days.
                            </td>
                          </tr>
                        ) : (
                          overview.expiringSoon.map((ex) => (
                            <tr key={ex.subscription_id} className="hover:bg-stone-50">
                              <td className="px-6 py-3">
                                <div className="font-medium text-zinc-950">{ex.full_name}</div>
                                <div className="text-xs text-zinc-500 font-mono">{ex.email}</div>
                              </td>
                              <td className="px-4 py-3 text-zinc-700">{ex.plan_name}</td>
                              <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-amber-700">
                                {ex.days_remaining}d ({ex.end_date})
                              </td>
                              <td className="px-6 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const match = members.find((m) => m.member_id === ex.member_id);
                                    if (match) {
                                      setRenewTarget(match);
                                      setRenewPlanId(String(match.plan_id || plans[0]?.plan_id || 2));
                                    }
                                  }}
                                  className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                                >
                                  Renew
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 2: MEMBER DIRECTORY */}
      {subTab === 'directory' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search member name, email, or phone..."
                  className="w-full rounded border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1">
                {['All', 'Active', 'Expiring', 'Expired', 'Pending', 'Cancelled'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowWalkInModal(true)}
              className="inline-flex items-center gap-1.5 rounded bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Walk-In
            </button>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-stone-50 text-xs font-medium text-zinc-600">
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Period End</th>
                    <th className="px-4 py-3">Last Check-In</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {members.map((m) => (
                    <tr key={m.member_id} className="hover:bg-stone-50">
                      <td className="px-5 py-3">
                        <div className="font-medium text-zinc-950">{m.full_name}</div>
                        <div className="text-xs font-mono text-zinc-500">
                          {m.email} · {m.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-zinc-900">{m.plan_name || 'None'}</div>
                        {m.plan_price !== null && (
                          <div className="text-xs font-mono tabular-nums text-zinc-500">
                            ${m.plan_price.toFixed(0)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-700">
                        {m.end_date || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-500">
                        {m.last_check_in || 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-medium ${
                            m.subscription_status === 'Active'
                              ? 'text-emerald-700'
                              : m.subscription_status === 'Pending'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {m.subscription_status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setRenewTarget(m);
                            setRenewPlanId(String(m.plan_id || plans[0]?.plan_id || 2));
                          }}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap"
                        >
                          Renew / Upgrade
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE & SESSION OPERATIONS */}
      {subTab === 'attendance' && attendance && (
        <div className="space-y-8">
          {/* Front Desk Quick Check-In */}
          <div className="rounded-lg border border-zinc-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-950">
              <UserCheck className="h-4 w-4 text-orange-600" />
              <span>Front Desk Member Check-In</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={checkInMemberId}
                onChange={(e) => setCheckInMemberId(e.target.value)}
                className="rounded border border-zinc-200 bg-white px-3 py-2 text-sm min-w-[240px]"
              >
                {members.map((m) => (
                  <option key={m.member_id} value={m.member_id}>
                    {m.full_name} ({m.subscription_status})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleStaffCheckIn}
                className="rounded bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                Check In
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Live Floor Check-In Log */}
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
              <div className="border-b border-zinc-200 bg-stone-50 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-zinc-950">Live Club Check-In Log</h2>
              </div>
              <div className="overflow-x-auto max-h-[520px]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-white text-xs font-medium text-zinc-600 sticky top-0">
                      <th className="px-5 py-3">Member</th>
                      <th className="px-4 py-3">Check-In</th>
                      <th className="px-5 py-3 text-right">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {attendance.logs.map((log) => (
                      <tr key={log.log_id} className="hover:bg-stone-50">
                        <td className="px-5 py-3">
                          <div className="font-medium text-zinc-950">{log.full_name}</div>
                          <div className="text-xs text-zinc-500">{log.plan_name}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-700">
                          {log.check_in_time}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {log.check_out_time ? (
                            <span className="font-mono text-xs text-zinc-500">
                              Out {log.check_out_time.slice(11)}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStaffCheckOut(log.log_id)}
                              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                            >
                              Check Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Session Attendance Rosters */}
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
              <div className="border-b border-zinc-200 bg-stone-50 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-zinc-950">Trainer Session Attendance Rosters</h2>
              </div>
              <div className="divide-y divide-zinc-200 max-h-[520px] overflow-y-auto">
                {attendance.sessionRosters.map((sr) => (
                  <div key={sr.session_id} className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-950">{sr.title}</h3>
                        <p className="text-xs text-zinc-500 font-mono tabular-nums">
                          {sr.session_date} · {sr.start_time}–{sr.end_time} · Coach {sr.trainer_name}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-medium tabular-nums text-zinc-700">
                        {sr.attendees.length} / {sr.max_capacity}
                      </span>
                    </div>

                    {sr.attendees.length === 0 ? (
                      <p className="text-xs text-zinc-400">No members booked yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                        {sr.attendees.map((att) => (
                          <div key={att.booking_id} className="inline-flex items-center gap-1.5 text-xs text-zinc-700">
                            <span>{att.full_name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveBooking(att.booking_id)}
                              title="Cancel booking"
                              className="text-zinc-400 hover:text-red-700 font-mono"
                            >
                              &times;
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Walk-In Registration Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                Register Walk-In Member
              </h2>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleWalkInSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={walkInForm.full_name}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, full_name: e.target.value }))}
                    className="w-full rounded border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={walkInForm.email}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Phone</label>
                  <input
                    required
                    type="text"
                    value={walkInForm.phone}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full rounded border border-zinc-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Date of Birth</label>
                  <input
                    required
                    type="date"
                    value={walkInForm.date_of_birth}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                    className="w-full rounded border border-zinc-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Emergency Contact</label>
                  <input
                    required
                    type="text"
                    value={walkInForm.emergency_contact}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, emergency_contact: e.target.value }))}
                    className="w-full rounded border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Plan</label>
                  <select
                    value={walkInForm.plan_id}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, plan_id: e.target.value }))}
                    className="w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm"
                  >
                    {plans.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.plan_name} (${p.price.toFixed(0)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Payment Method</label>
                  <select
                    value={walkInForm.payment_method}
                    onChange={(e) => setWalkInForm((f) => ({ ...f, payment_method: e.target.value }))}
                    className="w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="rounded border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-orange-600 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-500"
                >
                  Register &amp; Activate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renew / Upgrade Plan Modal */}
      {renewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                  Renew / Upgrade Plan
                </h2>
                <p className="text-xs text-zinc-500">{renewTarget.full_name} · {renewTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleRenewSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Select Plan</label>
                <select
                  value={renewPlanId}
                  onChange={(e) => setRenewPlanId(e.target.value)}
                  className="w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm"
                >
                  {plans.map((p) => (
                    <option key={p.plan_id} value={p.plan_id}>
                      {p.plan_name} — ${p.price.toFixed(2)} ({p.duration_days} days)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Payment Method</label>
                <select
                  value={renewMethod}
                  onChange={(e) => setRenewMethod(e.target.value)}
                  className="w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="rounded border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Confirm &amp; Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

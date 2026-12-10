import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Search, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import type {
  AdminAttendanceData,
  AdminMemberRow,
  AdminOverviewData,
  AuthUser,
  MembershipPlan,
} from '../types.ts';
import { formatINR } from '../utils/currency.ts';
import { formatBillingMonth } from '../utils/date.ts';

interface AdminDashboardViewProps {
  authToken: string;
  authUser: AuthUser;
  plans: MembershipPlan[];
  onDataMutated: () => void;
}

type AdminTab = 'overview' | 'members' | 'attendance';

export function AdminDashboardView({
  authToken,
  authUser,
  plans,
  onDataMutated,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [members, setMembers] = useState<AdminMemberRow[]>([]);
  const [attendance, setAttendance] = useState<AdminAttendanceData | null>(null);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Member directory filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Expiring' | 'Expired'>('All');

  // Renew / Upgrade modal
  const [renewTarget, setRenewTarget] = useState<{
    member_id: number;
    full_name: string;
    currentPlanId?: number | null;
  } | null>(null);
  const [renewPlanId, setRenewPlanId] = useState<number>(plans[0]?.plan_id ?? 1);
  const [renewMethod, setRenewMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Cash'>('UPI');
  const [renewSaving, setRenewSaving] = useState(false);

  // Add Member / Customer registration modal
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDob, setNewDob] = useState('12-05-1994');
  const [newEmergency, setNewEmergency] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPlanId, setNewPlanId] = useState<string>(
    plans[0]?.plan_id ? String(plans[0].plan_id) : ''
  );
  const [newMethod, setNewMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Cash'>('UPI');
  const [addMemberSaving, setAddMemberSaving] = useState(false);

  // Front-desk manual check-in
  const [checkInMemberId, setCheckInMemberId] = useState<string>('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  useEffect(() => {
    if (plans.length > 0) {
      setRenewPlanId((prev) => (plans.some((p) => p.plan_id === prev) ? prev : plans[0].plan_id));
      setNewPlanId((prev) =>
        prev === '' || plans.some((p) => String(p.plan_id) === prev) ? prev : String(plans[0].plan_id)
      );
    }
  }, [plans]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) setOverview((await res.json()) as AdminOverviewData);
    } finally {
      setLoadingOverview(false);
    }
  }, [authToken]);

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'All') qs.set('status', statusFilter);
      const res = await fetch(`/api/admin/members?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const rows = (await res.json()) as AdminMemberRow[];
        setMembers(rows);
        if (!checkInMemberId && rows.length > 0) {
          setCheckInMemberId(String(rows[0].member_id));
        }
      }
    } finally {
      setLoadingMembers(false);
    }
  }, [authToken, search, statusFilter, checkInMemberId]);

  const loadAttendance = useCallback(async () => {
    setLoadingAttendance(true);
    try {
      const res = await fetch('/api/admin/attendance', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) setAttendance((await res.json()) as AdminAttendanceData);
    } finally {
      setLoadingAttendance(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadOverview();
    void loadAttendance();
  }, [loadOverview, loadAttendance]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  function refreshAll() {
    void loadOverview();
    void loadMembers();
    void loadAttendance();
    onDataMutated();
  }

  function openRenewModal(memberId: number, fullName: string, currentPlanId?: number | null) {
    setRenewTarget({ member_id: memberId, full_name: fullName, currentPlanId });
    if (currentPlanId && plans.some((p) => p.plan_id === currentPlanId)) {
      setRenewPlanId(currentPlanId);
    } else if (plans[0]) {
      setRenewPlanId(plans[0].plan_id);
    }
    setBanner(null);
  }

  async function handleRenewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!renewTarget) return;
    setRenewSaving(true);
    setBanner(null);

    try {
      const res = await fetch('/api/admin/renew', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          member_id: renewTarget.member_id,
          plan_id: renewPlanId,
          payment_method: renewMethod,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', message: body.error || 'Renewal transaction failed.' });
        return;
      }

      setBanner({
        kind: 'success',
        message: `Renewed ${renewTarget.full_name} onto ${body.plan_name} (${formatINR(body.amount)}) through ${body.end_date} · Receipt ${body.transaction_ref}`,
      });
      setRenewTarget(null);
      refreshAll();
    } catch {
      setBanner({ kind: 'error', message: 'Network error while processing renewal.' });
    } finally {
      setRenewSaving(false);
    }
  }

  async function handleAddMemberSubmit(e: FormEvent) {
    e.preventDefault();
    setAddMemberSaving(true);
    setBanner(null);

    try {
      const res = await fetch('/api/admin/members', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          full_name: newName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim(),
          date_of_birth: newDob,
          emergency_contact: newEmergency.trim(),
          password: newPassword,
          plan_id: newPlanId ? Number(newPlanId) : null,
          payment_method: newMethod,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', message: body.error || 'Could not add member.' });
        return;
      }

      const summaryParts = [`Added ${body.full_name} (${body.email})`];
      if (body.plan_name) {
        summaryParts.push(`${body.plan_name} · ${formatINR(body.amount_paid)}`);
      }
      if (body.login_created) {
        summaryParts.push('Customer login enabled');
      }

      setBanner({
        kind: 'success',
        message: summaryParts.join(' · '),
      });
      setAddMemberOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewEmergency('');
      setNewPassword('');
      refreshAll();
    } catch {
      setBanner({ kind: 'error', message: 'Network error while adding member.' });
    } finally {
      setAddMemberSaving(false);
    }
  }

  async function handleManualCheckIn(e: FormEvent) {
    e.preventDefault();
    if (!checkInMemberId) return;
    setBusyActionId('manual-checkin');
    setBanner(null);

    try {
      const res = await fetch('/api/admin/attendance/checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ member_id: Number(checkInMemberId) }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', message: body.error || 'Unable to log check-in.' });
        return;
      }
      setBanner({ kind: 'success', message: 'Front-desk check-in recorded.' });
      refreshAll();
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleCheckOut(logId: number) {
    setBusyActionId(`checkout-${logId}`);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/attendance/${logId}/checkout`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', message: body.error || 'Unable to close attendance visit.' });
        return;
      }
      setBanner({ kind: 'success', message: 'Member checked out.' });
      refreshAll();
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleCancelBooking(bookingId: number, memberName: string) {
    setBusyActionId(`booking-${bookingId}`);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({ kind: 'error', message: body.error || 'Unable to cancel booking.' });
        return;
      }
      setBanner({ kind: 'success', message: `Removed ${memberName} from class roster.` });
      refreshAll();
    } finally {
      setBusyActionId(null);
    }
  }

  const maxMonthlyRevenue = Math.max(
    1,
    ...(overview?.monthlyRevenue.map((m) => m.revenue) ?? [1])
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
      {/* Staff Workspace Header + Sub-Navigation */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-zinc-500">
            Staff Operations Console · Signed in as {authUser.full_name} (
            {authUser.staff_title || 'Staff'})
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
            Club Administration
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-200/70 p-1">
            {(
              [
                { id: 'overview', label: 'Overview & Insights' },
                { id: 'members', label: 'Member Directory' },
                { id: 'attendance', label: 'Attendance & Rosters' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setBanner(null);
              setAddMemberOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Member
          </button>
        </div>
      </div>

      {banner && (
        <div
          role={banner.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
            banner.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & INSIGHTS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {loadingOverview || !overview ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-lg border border-zinc-200 bg-white p-5 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {/* 4-Column KPI Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Members Overview</div>
                  <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-zinc-950">
                    {overview.kpis.active_members}{' '}
                    <span className="text-base font-normal text-zinc-400">
                      / {overview.kpis.total_members}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 tabular-nums">
                    Active of {overview.kpis.total_members} registered ·{' '}
                    {overview.kpis.open_checkins} in club now
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Current Month Revenue</div>
                  <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-zinc-950">
                    {formatINR(overview.kpis.monthly_revenue)}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500">
                    Settled INR membership receipts
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Active Staff &amp; Coaches</div>
                  <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-zinc-950">
                    {overview.kpis.active_staff_count + overview.kpis.active_trainers_count}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 tabular-nums">
                    {overview.kpis.active_staff_count} admin staff ·{' '}
                    {overview.kpis.active_trainers_count} active trainers
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-5">
                  <div className="text-xs font-medium text-zinc-500">Expiring Within 7 Days</div>
                  <div
                    className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                      overview.kpis.expiring_count > 0 ? 'text-amber-700' : 'text-zinc-950'
                    }`}
                  >
                    {overview.kpis.expiring_count}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500">
                    Top tier: {overview.kpis.most_popular_plan} ({overview.kpis.most_popular_count})
                  </div>
                </div>
              </div>

              {/* Monthly Revenue & Revenue by Plan */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-6">
                  <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                    Monthly Revenue Trend (INR)
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Aggregated billing ledger across all active and renewed tiers.
                  </p>

                  <div className="mt-6 space-y-4">
                    {overview.monthlyRevenue.map((row) => {
                      const pct = Math.max(6, Math.round((row.revenue / maxMonthlyRevenue) * 100));
                      return (
                        <div key={row.billing_month}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-medium tabular-nums text-zinc-900">
                              {formatBillingMonth(row.billing_month)}
                            </span>
                            <span className="font-mono tabular-nums text-zinc-600">
                              {row.transactions} txns ·{' '}
                              <strong className="text-zinc-950">{formatINR(row.revenue)}</strong>
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className="h-full bg-zinc-900"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-6">
                  <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                    Performance by Membership Tier
                  </h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-zinc-200 text-zinc-500">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Plan</th>
                          <th className="py-2 pr-3 text-right font-medium">Price</th>
                          <th className="py-2 pr-3 text-right font-medium">Active</th>
                          <th className="py-2 text-right font-medium">Cumulative Rev</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {overview.revenueByPlan.map((tier) => (
                          <tr key={tier.plan_name} className="hover:bg-stone-50">
                            <td className="py-2.5 pr-3 font-medium text-zinc-950">
                              {tier.plan_name}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-zinc-600">
                              {formatINR(tier.unit_price)}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-zinc-900">
                              {tier.active_members}
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-zinc-950">
                              {formatINR(tier.cumulative_revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Active Staff, Coach Utilization & Expiring Renewal Queue */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7 space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                      Active Staff &amp; Coach Roster
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Authorized club operations staff and coaching specialists with live class load.
                    </p>
                  </div>

                  {/* Active Staff Table */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Operations Staff ({overview.activeStaff.length} Active)
                    </h3>
                    <div className="mt-2 divide-y divide-zinc-100 rounded border border-zinc-200">
                      {overview.activeStaff.map((staff) => (
                        <div
                          key={staff.account_id}
                          className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <ShieldCheck className="h-4 w-4 text-zinc-700" aria-hidden="true" />
                            <div>
                              <div className="font-semibold text-zinc-950">{staff.full_name}</div>
                              <div className="font-mono text-[11px] text-zinc-500">
                                {staff.email}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium text-zinc-800">{staff.staff_title}</div>
                            <div className="text-[11px] font-semibold text-emerald-700">Active</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Active Coaches Utilization Table */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Coaching Staff ({overview.trainerWorkload.length} Active)
                    </h3>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-zinc-200 text-zinc-500">
                          <tr>
                            <th className="py-2 pr-3 font-medium">Coach</th>
                            <th className="py-2 pr-3 text-right font-medium">1:1 Rate</th>
                            <th className="py-2 pr-3 text-right font-medium">Classes</th>
                            <th className="py-2 pr-3 text-right font-medium">Booked / Cap</th>
                            <th className="py-2 text-right font-medium">Fill Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {overview.trainerWorkload.map((tr) => (
                            <tr key={tr.trainer_id} className="hover:bg-stone-50">
                              <td className="py-2.5 pr-3">
                                <div className="font-medium text-zinc-950">{tr.trainer_name}</div>
                                <div className="text-[11px] text-zinc-500">{tr.specialty}</div>
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-zinc-700">
                                {formatINR(tr.hourly_rate)}/hr
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-zinc-700">
                                {tr.total_sessions}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-zinc-700">
                                {tr.total_bookings} / {tr.total_capacity_seats}
                              </td>
                              <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-zinc-950">
                                {tr.utilization_pct.toFixed(1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

                <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5">
                  <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                    Expiring Subscriptions (Next 7 Days)
                  </h2>
                  {overview.expiringSoon.length === 0 ? (
                    <p className="mt-4 text-sm text-zinc-500">
                      No active subscriptions are expiring within the next 7 days.
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-zinc-100">
                      {overview.expiringSoon.map((item) => (
                        <div
                          key={item.subscription_id}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-zinc-950">
                              {item.full_name}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {item.plan_name} · {formatINR(item.renewal_price)} · Ends{' '}
                              <span className="font-mono tabular-nums">{item.end_date}</span> (
                              <span className="font-semibold text-amber-700 tabular-nums">
                                {item.days_remaining}d left
                              </span>
                              )
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openRenewModal(item.member_id, item.full_name)}
                            className="inline-flex items-center gap-1 rounded bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 whitespace-nowrap shrink-0"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            Renew
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: MEMBER DIRECTORY */}
      {activeTab === 'members' && (
        <section className="rounded-lg border border-zinc-200 bg-white">
          <div className="flex flex-col gap-4 border-b border-zinc-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, or phone..."
                className="w-full rounded border border-zinc-300 pl-9 pr-3 py-2 text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Active', 'Expiring', 'Expired'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-zinc-950 text-white'
                      : 'bg-stone-100 text-zinc-700 hover:bg-stone-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-stone-50 text-zinc-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Member &amp; Registration Details</th>
                  <th className="px-4 py-3 font-medium">Emergency / DOB</th>
                  <th className="px-4 py-3 font-medium">Current Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Renewal Date</th>
                  <th className="px-4 py-3 font-medium">Last Check-In</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {loadingMembers ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-zinc-500">
                      Loading member directory...
                    </td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-zinc-500">
                      No members match your current search or filter.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => (
                    <tr key={m.member_id} className="hover:bg-stone-50">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-zinc-950">
                          {m.full_name}{' '}
                          {m.has_login_account && (
                            <span className="ml-1 text-[10px] font-medium text-emerald-700">
                              · Portal Login
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          {m.email} · {m.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-zinc-600">
                        <div>{m.emergency_contact}</div>
                        <div className="font-mono tabular-nums text-zinc-400">
                          DOB {m.date_of_birth} · Joined {m.join_date}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-900">
                          {m.plan_name ?? 'No Plan'}
                        </div>
                        {m.plan_price !== null && (
                          <div className="font-mono text-[11px] tabular-nums text-zinc-500">
                            {formatINR(m.plan_price)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${
                            m.subscription_status === 'Active'
                              ? 'text-emerald-700'
                              : m.subscription_status === 'Expired'
                                ? 'text-red-700'
                                : 'text-zinc-600'
                          }`}
                        >
                          {m.subscription_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-zinc-700">
                        {m.end_date ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-zinc-600">
                        {m.last_check_in ?? 'No visits'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openRenewModal(m.member_id, m.full_name, m.plan_id)}
                          className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:border-zinc-950 whitespace-nowrap"
                        >
                          Renew / Upgrade
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: ATTENDANCE & CLASS ROSTERS */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Front Desk Check-In + Recent Attendance Log */}
          <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                Front Desk Check-In Log
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Log walk-in arrivals or close open club sessions.
              </p>
            </div>

            <form onSubmit={handleManualCheckIn} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="admin-checkin-select" className="sr-only">
                Select member to check in
              </label>
              <select
                id="admin-checkin-select"
                value={checkInMemberId}
                onChange={(e) => setCheckInMemberId(e.target.value)}
                className="flex-1 rounded border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.member_id} value={m.member_id}>
                    {m.full_name} ({m.subscription_status})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busyActionId === 'manual-checkin' || !checkInMemberId}
                className="inline-flex items-center justify-center gap-1.5 rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Log Check-In
              </button>
            </form>

            {loadingAttendance || !attendance ? (
              <p className="text-sm text-zinc-500">Loading attendance logs...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 text-zinc-500">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Member</th>
                      <th className="py-2 pr-3 font-medium">Check-In</th>
                      <th className="py-2 text-right font-medium">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {attendance.logs.slice(0, 18).map((log) => (
                      <tr key={log.log_id} className="hover:bg-stone-50">
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-zinc-950">{log.full_name}</div>
                          <div className="text-[11px] text-zinc-500">{log.plan_name}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-zinc-700">
                          {log.check_in_time}
                        </td>
                        <td className="py-2.5 text-right">
                          {log.check_out_time ? (
                            <span className="font-mono tabular-nums text-zinc-500">
                              Out {log.check_out_time.slice(11)}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyActionId === `checkout-${log.log_id}`}
                              onClick={() => handleCheckOut(log.log_id)}
                              className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:border-zinc-950 whitespace-nowrap"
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
            )}
          </section>

          {/* Upcoming Class Rosters */}
          <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                Upcoming Class Rosters
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Live athlete counts and booking management for scheduled sessions.
              </p>
            </div>

            {loadingAttendance || !attendance ? (
              <p className="text-sm text-zinc-500">Loading class rosters...</p>
            ) : (
              <div className="divide-y divide-zinc-200 border-t border-zinc-200">
                {attendance.sessionRosters.map((roster) => (
                  <div key={roster.session_id} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-zinc-950">{roster.title}</div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {roster.trainer_name} ·{' '}
                          <span className="font-mono tabular-nums">
                            {roster.session_date} {roster.start_time}–{roster.end_time}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-zinc-800 whitespace-nowrap">
                        {roster.attendees.length} / {roster.max_capacity}
                      </span>
                    </div>

                    {roster.attendees.length === 0 ? (
                      <p className="mt-2 text-xs text-zinc-400">No bookings yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-1.5">
                        {roster.attendees.map((att) => (
                          <li
                            key={att.booking_id}
                            className="flex items-center justify-between text-xs text-zinc-700"
                          >
                            <span>
                              {att.full_name}{' '}
                              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                ({att.booked_at})
                              </span>
                            </span>
                            <button
                              type="button"
                              disabled={busyActionId === `booking-${att.booking_id}`}
                              onClick={() => handleCancelBooking(att.booking_id, att.full_name)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 hover:text-red-900"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Renew / Upgrade Modal */}
      {renewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="renew-modal-title"
        >
          <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-xs text-zinc-500">Atomic Subscription Renewal (INR)</p>
                <h3
                  id="renew-modal-title"
                  className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950"
                >
                  {renewTarget.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                aria-label="Close renewal dialog"
                className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="renew-plan" className="block text-xs font-medium text-zinc-700">
                  Target Membership Plan
                </label>
                <select
                  id="renew-plan"
                  value={renewPlanId}
                  onChange={(e) => setRenewPlanId(Number(e.target.value))}
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                >
                  {plans.map((p) => (
                    <option key={p.plan_id} value={p.plan_id}>
                      {p.plan_name} — {formatINR(p.price)} ({p.duration_days} days)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="renew-method" className="block text-xs font-medium text-zinc-700">
                  Payment Method
                </label>
                <select
                  id="renew-method"
                  value={renewMethod}
                  onChange={(e) =>
                    setRenewMethod(e.target.value as 'UPI' | 'Card' | 'NetBanking' | 'Cash')
                  }
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="rounded border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renewSaving}
                  className="rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
                >
                  {renewSaving ? 'Processing...' : 'Confirm Renewal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member / Customer Registration Modal */}
      {addMemberOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-modal-title"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-xs text-zinc-500">Customer Registration &amp; Onboarding</p>
                <h3
                  id="add-member-modal-title"
                  className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950"
                >
                  Add New Member
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                aria-label="Close add member dialog"
                className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMemberSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="add-member-name" className="block text-xs font-medium text-zinc-700">
                    Full Name
                  </label>
                  <input
                    id="add-member-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Riya Deshmukh"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="add-member-email" className="block text-xs font-medium text-zinc-700">
                    Email
                  </label>
                  <input
                    id="add-member-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="riya.deshmukh@example.com"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="add-member-phone" className="block text-xs font-medium text-zinc-700">
                    Mobile Number
                  </label>
                  <input
                    id="add-member-phone"
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 98201 55110"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="add-member-dob" className="block text-xs font-medium text-zinc-700">
                    Date of Birth (DD-MM-YYYY)
                  </label>
                  <input
                    id="add-member-dob"
                    type="text"
                    inputMode="numeric"
                    required
                    value={newDob}
                    onChange={(e) => setNewDob(e.target.value)}
                    placeholder="DD-MM-YYYY"
                    pattern="\d{2}-\d{2}-\d{4}"
                    title="Enter date in DD-MM-YYYY format"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="add-member-emergency"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Emergency Contact
                  </label>
                  <input
                    id="add-member-emergency"
                    type="text"
                    required
                    value={newEmergency}
                    onChange={(e) => setNewEmergency(e.target.value)}
                    placeholder="Vikram Deshmukh (+91 98201 55111)"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="add-member-password"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Portal Password (optional)
                  </label>
                  <input
                    id="add-member-password"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enable customer sign-in"
                    className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="add-member-plan" className="block text-xs font-medium text-zinc-700">
                    Starting Plan (INR)
                  </label>
                  <select
                    id="add-member-plan"
                    value={newPlanId}
                    onChange={(e) => setNewPlanId(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.plan_name} ({formatINR(p.price)})
                      </option>
                    ))}
                    <option value="">No plan yet (Directory only)</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="add-member-method"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Payment Method
                  </label>
                  <select
                    id="add-member-method"
                    disabled={!newPlanId}
                    value={newMethod}
                    onChange={(e) =>
                      setNewMethod(e.target.value as 'UPI' | 'Card' | 'NetBanking' | 'Cash')
                    }
                    className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-50 focus:border-zinc-950 focus:outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="NetBanking">NetBanking</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(false)}
                  className="rounded border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMemberSaving}
                  className="rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
                >
                  {addMemberSaving ? 'Saving...' : 'Save Member to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

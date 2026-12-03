import { useEffect, useState, type FormEvent } from 'react';
import { Search, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import type {
  AttendanceRow,
  EquipmentRow,
  MemberRow,
  PaymentRow,
  PlanRow,
  SessionRow,
  SubscriptionRow,
  TrainerRow,
} from '../types.ts';

type OpsSubTab = 'members' | 'attendance' | 'payments' | 'sessions';

interface OperationsWorkspaceProps {
  onDataChanged: () => void;
  initialSubTab?: OpsSubTab;
  openRegisterModalSignal?: number;
}

export function OperationsWorkspace({
  onDataChanged,
  initialSubTab = 'members',
  openRegisterModalSignal = 0,
}: OperationsWorkspaceProps) {
  const [subTab, setSubTab] = useState<OpsSubTab>(initialSubTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [members, setMembers] = useState<MemberRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [trainers, setTrainers] = useState<TrainerRow[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; details?: string[] } | null>(
    null
  );

  // Modals / Forms
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showSessionForm, setShowSessionForm] = useState(false);

  // New Member Form State
  const [memberForm, setMemberForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '1998-05-15',
    gender: 'Female',
    emergency_contact: '+1-555-9999',
    plan_id: '2',
    trainer_id: '1',
    payment_method: 'UPI',
  });

  // Check-In Form State
  const [checkInForm, setCheckInForm] = useState({
    member_id: '1',
    zone_accessed: 'Free Weights',
    check_in_at: '2026-12-02 19:20',
  });

  // Payment Transaction Form State
  const [paymentForm, setPaymentForm] = useState({
    subscription_id: '',
    amount_paid: '99',
    payment_method: 'UPI',
    extend_days: '30',
  });

  // Session Form State (for testing Overlap Trigger)
  const [sessionForm, setSessionForm] = useState({
    trainer_id: '1',
    member_id: '1',
    session_date: '2026-12-03',
    start_time: '17:30',
    end_time: '18:30',
    focus_area: 'Barbell Strength Technique',
  });

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (openRegisterModalSignal > 0) {
      setShowMemberModal(true);
    }
  }, [openRegisterModalSignal]);

  async function loadAll() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const [mRes, pRes, tRes, sRes, payRes, aRes, sesRes, eqRes] = await Promise.all([
        fetch(`/api/members?${params.toString()}`),
        fetch('/api/plans'),
        fetch('/api/trainers'),
        fetch('/api/subscriptions'),
        fetch('/api/payments'),
        fetch('/api/attendance'),
        fetch('/api/sessions'),
        fetch('/api/equipment'),
      ]);

      const [mData, pData, tData, sData, payData, aData, sesData, eqData] = await Promise.all([
        mRes.json(),
        pRes.json(),
        tRes.json(),
        sRes.json(),
        payRes.json(),
        aRes.json(),
        sesRes.json(),
        eqRes.json(),
      ]);

      setMembers(mData);
      setPlans(pData);
      setTrainers(tData);
      setSubscriptions(sData);
      setPayments(payData);
      setAttendance(aData);
      setSessions(sesData);
      setEquipment(eqData);

      if (!paymentForm.subscription_id && sData.length > 0) {
        const pending = sData.find((sub: SubscriptionRow) => sub.status === 'Pending_Payment') || sData[0];
        setPaymentForm((prev) => ({
          ...prev,
          subscription_id: String(pending.subscription_id),
          amount_paid: String(pending.monthly_fee),
          extend_days: String(pending.duration_days),
        }));
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load operational tables from database.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, [search, statusFilter]);

  async function handleCreateMember(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: json.error || 'Failed to register member.' });
        return;
      }
      setShowMemberModal(false);
      setMemberForm({
        full_name: '',
        email: '',
        phone: '',
        date_of_birth: '1998-05-15',
        gender: 'Female',
        emergency_contact: '+1-555-9999',
        plan_id: '2',
        trainer_id: '1',
        payment_method: 'UPI',
      });
      setFeedback({
        type: 'success',
        message: `Registered member #${json.member_id} and activated subscription #${json.subscription_id} in a single atomic transaction.`,
      });
      await loadAll();
      onDataChanged();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while registering member.' });
    }
  }

  async function handleCheckIn(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkInForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: json.error || 'Check-in failed.' });
        return;
      }
      setShowCheckInForm(false);
      setFeedback({ type: 'success', message: `Logged attendance #${json.attendance_id}.` });
      await loadAll();
      onDataChanged();
    } catch {
      setFeedback({ type: 'error', message: 'Network error logging attendance.' });
    }
  }

  async function handleCheckOut(attendanceId: number) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/attendance/${attendanceId}/checkout`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ check_out_at: '2026-12-02 20:45' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: json.error || 'Check-out blocked by constraint/trigger.' });
        return;
      }
      setFeedback({ type: 'success', message: `Checked out attendance #${attendanceId} at ${json.check_out_at}.` });
      await loadAll();
      onDataChanged();
    } catch {
      setFeedback({ type: 'error', message: 'Network error updating check-out.' });
    }
  }

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: json.error || 'Payment transaction rolled back.' });
        return;
      }
      setShowPaymentForm(false);
      setFeedback({
        type: 'success',
        message: `Atomic transaction committed: Invoice ${json.invoice_ref} settled and subscription extended to ${json.new_end_date}.`,
        details: json.transaction_steps,
      });
      await loadAll();
      onDataChanged();
    } catch {
      setFeedback({ type: 'error', message: 'Network error executing payment transaction.' });
    }
  }

  async function handleScheduleSession(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: `SQL Trigger Enforced: ${json.error}`,
        });
        return;
      }
      setShowSessionForm(false);
      setFeedback({
        type: 'success',
        message: `Scheduled PT session #${json.session_id} (passed overlap trigger check).`,
      });
      await loadAll();
      onDataChanged();
    } catch {
      setFeedback({ type: 'error', message: 'Network error scheduling session.' });
    }
  }

  async function handleEquipmentToggle(eq: EquipmentRow) {
    const nextStatus = eq.condition_status === 'Operational' ? 'Maintenance Due' : 'Operational';
    try {
      const res = await fetch(`/api/equipment/${eq.equipment_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ condition_status: nextStatus }),
      });
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Updated ${eq.equipment_name} (${eq.serial_number}) to ${nextStatus}.`,
        });
        await loadAll();
        onDataChanged();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to update equipment status.' });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Gym Operations &amp; Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage members, subscriptions, attendance check-ins, atomic billing transactions, and trainer schedules.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
          {(
            [
              ['members', 'Members & Plans'],
              ['attendance', 'Attendance'],
              ['payments', 'Billing'],
              ['sessions', 'PT & Assets'],
            ] as Array<[OpsSubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            feedback.type === 'success'
              ? 'border-teal-200 bg-teal-50 text-teal-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            )}
            <div className="space-y-1.5">
              <p className="font-medium">{feedback.message}</p>
              {feedback.details && (
                <pre className="rounded border border-teal-200 bg-white p-2.5 text-xs font-mono text-slate-800 overflow-x-auto">
                  {feedback.details.join('\n')}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 1: MEMBERS & PLANS */}
      {subTab === 'members' && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search member name, email, or phone..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {['All', 'Active', 'Expiring', 'Paused', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMemberModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              New Member
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Active Plan</th>
                    <th className="px-4 py-3">Trainer</th>
                    <th className="px-4 py-3">Subscription End</th>
                    <th className="px-4 py-3">Last Visit</th>
                    <th className="px-4 py-3 text-right">Visits</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && members.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                        Loading member directory...
                      </td>
                    </tr>
                  ) : members.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                        No members match your current search filter.
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => (
                      <tr key={m.member_id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{m.full_name}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            {m.email} · {m.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-900">{m.plan_name || 'No Plan'}</div>
                          {m.monthly_fee !== null && (
                            <div className="text-xs text-slate-500 font-mono tabular-nums">
                              ${m.monthly_fee.toFixed(2)}/mo · {m.subscription_status}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{m.trainer_name}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700">
                          {m.end_date || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                          {m.last_check_in || 'Never'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {m.total_visits}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span
                            className={`text-xs font-medium ${
                              m.member_status === 'Active'
                                ? 'text-green-700'
                                : m.member_status === 'Paused'
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }`}
                          >
                            {m.member_status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ATTENDANCE */}
      {subTab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600">
              Recent check-ins indexed by <span className="font-mono text-slate-800">idx_attendance_member_checkin</span>.
            </p>
            <button
              type="button"
              onClick={() => setShowCheckInForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Check-In
            </button>
          </div>

          {showCheckInForm && (
            <form
              onSubmit={handleCheckIn}
              className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-4 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Member</label>
                <select
                  value={checkInForm.member_id}
                  onChange={(e) => setCheckInForm((f) => ({ ...f, member_id: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {members.map((m) => (
                    <option key={m.member_id} value={m.member_id}>
                      #{m.member_id} — {m.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Floor Zone</label>
                <select
                  value={checkInForm.zone_accessed}
                  onChange={(e) => setCheckInForm((f) => ({ ...f, zone_accessed: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Cardio">Cardio</option>
                  <option value="Free Weights">Free Weights</option>
                  <option value="Functional">Functional</option>
                  <option value="Group Studio">Group Studio</option>
                  <option value="Recovery">Recovery</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Check-In Timestamp</label>
                <input
                  type="text"
                  value={checkInForm.check_in_at}
                  onChange={(e) => setCheckInForm((f) => ({ ...f, check_in_at: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
                >
                  Save Entry
                </button>
                <button
                  type="button"
                  onClick={() => setShowCheckInForm(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="px-5 py-3">Log ID</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Zone Accessed</th>
                    <th className="px-4 py-3">Check-In</th>
                    <th className="px-4 py-3">Check-Out</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.map((a) => (
                    <tr key={a.attendance_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">#{a.attendance_id}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{a.member_name}</td>
                      <td className="px-4 py-3 text-slate-700">{a.zone_accessed}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700">{a.check_in_at}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                        {a.check_out_at || 'In Facility'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {!a.check_out_at ? (
                          <button
                            type="button"
                            onClick={() => handleCheckOut(a.attendance_id)}
                            className="text-xs font-medium text-teal-700 hover:text-teal-800"
                          >
                            Log Check-Out
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PAYMENTS & ATOMIC TRANSACTIONS */}
      {subTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Recording a payment executes an atomic <span className="font-mono text-slate-800">BEGIN IMMEDIATE ... COMMIT</span> transaction updating both <span className="font-mono text-slate-800">payments</span> and <span className="font-mono text-slate-800">subscriptions</span>.
            </p>
            <button
              type="button"
              onClick={() => setShowPaymentForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 self-start"
            >
              <Plus className="h-3.5 w-3.5" />
              Record Payment Transaction
            </button>
          </div>

          {showPaymentForm && (
            <form
              onSubmit={handleRecordPayment}
              className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-5 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Subscription</label>
                <select
                  value={paymentForm.subscription_id}
                  onChange={(e) => {
                    const sub = subscriptions.find((s) => String(s.subscription_id) === e.target.value);
                    setPaymentForm((f) => ({
                      ...f,
                      subscription_id: e.target.value,
                      amount_paid: sub ? String(sub.monthly_fee) : f.amount_paid,
                      extend_days: sub ? String(sub.duration_days) : f.extend_days,
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {subscriptions.map((s) => (
                    <option key={s.subscription_id} value={s.subscription_id}>
                      #{s.subscription_id} · {s.member_name} ({s.plan_name} · {s.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={paymentForm.amount_paid}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, amount_paid: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Method</label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, payment_method: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                  <option value="NetBanking">NetBanking</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
                >
                  Commit Tx
                </button>
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="px-5 py-3">Invoice</th>
                    <th className="px-4 py-3">Member &amp; Plan</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.slice(0, 35).map((pay) => (
                    <tr key={pay.payment_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs text-slate-700">{pay.invoice_ref}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{pay.member_name}</div>
                        <div className="text-xs text-slate-500">
                          {pay.plan_name} · Sub #{pay.subscription_id} ({pay.subscription_status})
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{pay.payment_method}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">{pay.payment_date}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                        ${pay.amount_paid.toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`text-xs font-medium ${
                            pay.payment_status === 'Completed' ? 'text-green-700' : 'text-amber-700'
                          }`}
                        >
                          {pay.payment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TRAINER SESSIONS (TRIGGER TEST) & EQUIPMENT */}
      {subTab === 'sessions' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Personal Training Schedule</h2>
                <p className="text-xs text-slate-500">
                  Protected by SQL trigger <span className="font-mono text-slate-700">trg_prevent_trainer_overlap_insert</span>. Try booking Arjun Mehta on 2026-12-03 at 17:30–18:30 to test overlap rejection.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSessionForm({
                      trainer_id: '1',
                      member_id: '2',
                      session_date: '2026-12-03',
                      start_time: '17:30',
                      end_time: '18:30',
                      focus_area: 'Overlap Trigger Verification Test',
                    });
                    setShowSessionForm(true);
                  }}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  Test Overlap Trigger
                </button>
                <button
                  type="button"
                  onClick={() => setShowSessionForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Book PT Session
                </button>
              </div>
            </div>

            {showSessionForm && (
              <form
                onSubmit={handleScheduleSession}
                className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-6 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Trainer</label>
                  <select
                    value={sessionForm.trainer_id}
                    onChange={(e) => setSessionForm((f) => ({ ...f, trainer_id: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {trainers.map((t) => (
                      <option key={t.trainer_id} value={t.trainer_id}>
                        {t.trainer_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Member</label>
                  <select
                    value={sessionForm.member_id}
                    onChange={(e) => setSessionForm((f) => ({ ...f, member_id: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {members.map((m) => (
                      <option key={m.member_id} value={m.member_id}>
                        {m.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={sessionForm.session_date}
                    onChange={(e) => setSessionForm((f) => ({ ...f, session_date: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start / End</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={sessionForm.start_time}
                      onChange={(e) => setSessionForm((f) => ({ ...f, start_time: e.target.value }))}
                      className="w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={sessionForm.end_time}
                      onChange={(e) => setSessionForm((f) => ({ ...f, end_time: e.target.value }))}
                      className="w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Focus Area</label>
                  <input
                    type="text"
                    value={sessionForm.focus_area}
                    onChange={(e) => setSessionForm((f) => ({ ...f, focus_area: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800"
                  >
                    Insert
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSessionForm(false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="px-5 py-3">Date &amp; Slot</th>
                      <th className="px-4 py-3">Trainer</th>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Focus Area</th>
                      <th className="px-5 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.map((s) => (
                      <tr key={s.session_id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-900">
                          {s.session_date} · {s.start_time}–{s.end_time}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{s.trainer_name}</td>
                        <td className="px-4 py-3 text-slate-700">{s.member_name}</td>
                        <td className="px-4 py-3 text-slate-600">{s.focus_area}</td>
                        <td className="px-5 py-3 text-right">
                          <span
                            className={`text-xs font-medium ${
                              s.session_status === 'Completed'
                                ? 'text-green-700'
                                : s.session_status === 'Scheduled'
                                ? 'text-teal-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {s.session_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Equipment Maintenance Table */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Equipment Maintenance Registry</h2>
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="px-5 py-3">Asset &amp; Serial</th>
                      <th className="px-4 py-3">Zone</th>
                      <th className="px-4 py-3">Next Service Due</th>
                      <th className="px-4 py-3 text-right">Service Cost</th>
                      <th className="px-4 py-3">Condition</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {equipment.map((eq) => (
                      <tr key={eq.equipment_id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{eq.equipment_name}</div>
                          <div className="text-xs font-mono text-slate-500">{eq.serial_number}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{eq.zone}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700">
                          {eq.next_service_due}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          ${eq.service_cost.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium ${
                              eq.condition_status === 'Operational'
                                ? 'text-green-700'
                                : eq.condition_status === 'Maintenance Due'
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }`}
                          >
                            {eq.condition_status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleEquipmentToggle(eq)}
                            className="text-xs font-medium text-teal-700 hover:text-teal-800"
                          >
                            {eq.condition_status === 'Operational' ? 'Flag Maintenance' : 'Mark Operational'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Register Member Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">Register Member &amp; Activate Plan</h2>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleCreateMember} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={memberForm.full_name}
                    onChange={(e) => setMemberForm((f) => ({ ...f, full_name: e.target.value }))}
                    placeholder="e.g. Kabir Sharma"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email (UNIQUE)</label>
                  <input
                    required
                    type="email"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="kabir@mail.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone (UNIQUE)</label>
                  <input
                    required
                    type="text"
                    value={memberForm.phone}
                    onChange={(e) => setMemberForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+1-555-2040"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth</label>
                  <input
                    required
                    type="date"
                    value={memberForm.date_of_birth}
                    onChange={(e) => setMemberForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
                  <select
                    value={memberForm.gender}
                    onChange={(e) => setMemberForm((f) => ({ ...f, gender: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-Binary">Non-Binary</option>
                    <option value="Prefer Not to Say">Prefer Not to Say</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    required
                    type="text"
                    value={memberForm.emergency_contact}
                    onChange={(e) => setMemberForm((f) => ({ ...f, emergency_contact: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Membership Plan</label>
                  <select
                    value={memberForm.plan_id}
                    onChange={(e) => setMemberForm((f) => ({ ...f, plan_id: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {plans.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.plan_name} (${p.monthly_fee})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Trainer</label>
                  <select
                    value={memberForm.trainer_id}
                    onChange={(e) => setMemberForm((f) => ({ ...f, trainer_id: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Self-Guided</option>
                    {trainers.map((t) => (
                      <option key={t.trainer_id} value={t.trainer_id}>
                        {t.trainer_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Initial Payment</label>
                  <select
                    value={memberForm.payment_method}
                    onChange={(e) => setMemberForm((f) => ({ ...f, payment_method: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="NetBanking">NetBanking</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Commit Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

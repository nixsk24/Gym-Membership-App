import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calendar, CreditCard, LogIn, LogOut, Search } from 'lucide-react';
import type { MemberPortalData } from '../types.ts';

interface MemberPortalViewProps {
  initialEmail: string;
  onPortalAction: () => void;
}

const SAMPLE_MEMBERS = [
  { label: 'Maya Lin (Expiring Soon)', email: 'maya.lin@example.com' },
  { label: 'Claire Bennett (Annual)', email: 'claire.bennett@example.com' },
  { label: 'Caleb Ross (Expired)', email: 'caleb.ross@example.com' },
];

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

export function MemberPortalView({ initialEmail, onPortalAction }: MemberPortalViewProps) {
  const [emailInput, setEmailInput] = useState(initialEmail || 'maya.lin@example.com');
  const [portal, setPortal] = useState<MemberPortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [checkInNotice, setCheckInNotice] = useState<string | null>(null);

  const loadPortal = useCallback(async (targetEmail: string) => {
    const trimmed = targetEmail.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setCheckInNotice(null);

    try {
      const res = await fetch(`/api/portal?email=${encodeURIComponent(trimmed)}`);
      const body = await res.json();
      if (!res.ok) {
        setPortal(null);
        setError(body.error || 'Could not find member account.');
        return;
      }
      setPortal(body as MemberPortalData);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const target = initialEmail || 'maya.lin@example.com';
    setEmailInput(target);
    void loadPortal(target);
  }, [initialEmail, loadPortal]);

  function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    void loadPortal(emailInput);
  }

  async function handleToggleCheckIn() {
    if (!portal) return;
    setCheckInBusy(true);
    setCheckInNotice(null);

    try {
      const res = await fetch('/api/portal/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ member_id: portal.member.member_id }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || 'Unable to update attendance.');
        return;
      }

      setCheckInNotice(
        body.action === 'checked_in'
          ? `Checked in at ${body.check_in_time}. Have a strong session.`
          : `Checked out at ${body.check_out_time}. Visit logged.`
      );
      await loadPortal(portal.member.email);
      onPortalAction();
    } catch {
      setError('Network error while recording check-in.');
    } finally {
      setCheckInBusy(false);
    }
  }

  const isCurrentlyCheckedIn = Boolean(
    portal?.attendance.some((entry) => entry.check_out_time === null)
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
      {/* Lookup Bar */}
      <section className="rounded-lg border border-zinc-200 bg-white p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Self-Service Account Access</p>
            <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
              Member Portal
            </h1>
          </div>

          <form onSubmit={handleLookupSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="portal-email-lookup" className="sr-only">
              Member email address
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="portal-email-lookup"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Enter registered email"
                className="w-full sm:w-72 rounded border border-zinc-300 pl-9 pr-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-zinc-950 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? 'Loading...' : 'Load Account'}
            </button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-200 pt-4 text-xs text-zinc-500">
          <span>Quick lookup:</span>
          {SAMPLE_MEMBERS.map((sample) => (
            <button
              key={sample.email}
              type="button"
              onClick={() => {
                setEmailInput(sample.email);
                void loadPortal(sample.email);
              }}
              className="font-medium text-zinc-800 underline underline-offset-4 hover:text-orange-600"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading && !portal && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="h-56 rounded-lg border border-zinc-200 bg-white p-6 animate-pulse lg:col-span-2" />
          <div className="h-56 rounded-lg border border-zinc-200 bg-white p-6 animate-pulse" />
        </div>
      )}

      {portal && (
        <>
          {/* Member Identity + Club Check-In Action */}
          <section className="flex flex-col justify-between gap-6 rounded-lg border border-zinc-200 bg-white p-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-medium text-zinc-500">
                Member #{portal.member.member_id} · Joined {portal.member.join_date}
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
                {portal.member.full_name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600">
                <span className="font-mono">{portal.member.email}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{portal.member.phone}</span>
                <span aria-hidden="true">·</span>
                <span>Emergency: {portal.member.emergency_contact}</span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <button
                type="button"
                disabled={checkInBusy}
                onClick={handleToggleCheckIn}
                className={`inline-flex items-center gap-2 rounded px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  isCurrentlyCheckedIn
                    ? 'bg-zinc-950 text-white hover:bg-zinc-800'
                    : 'bg-orange-600 text-white hover:bg-orange-500'
                }`}
              >
                {isCurrentlyCheckedIn ? (
                  <>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {checkInBusy ? 'Updating...' : 'Check Out Now'}
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    {checkInBusy ? 'Updating...' : 'Check In to Club'}
                  </>
                )}
              </button>
              <span className="text-xs text-zinc-500">
                {isCurrentlyCheckedIn
                  ? 'Currently checked in at 740 Brannan St'
                  : 'Tap when arriving at the front desk'}
              </span>
            </div>
          </section>

          {checkInNotice && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {checkInNotice}
            </div>
          )}

          {/* Subscription & Upcoming Classes */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5">
              <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                Membership Plan
              </h3>

              {portal.subscription ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-zinc-200 pb-4">
                    <div>
                      <div className="text-lg font-semibold text-zinc-950">
                        {portal.subscription.plan_name}
                      </div>
                      <div
                        className={`mt-0.5 text-xs font-semibold ${
                          portal.subscription.status === 'Active'
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        Status: {portal.subscription.status}
                      </div>
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-zinc-950">
                      {formatCurrency(portal.subscription.price)}
                    </div>
                  </div>

                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-zinc-500">Start Date</dt>
                      <dd className="font-mono tabular-nums text-zinc-900">
                        {portal.subscription.start_date}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-500">Renewal / End Date</dt>
                      <dd className="font-mono tabular-nums text-zinc-900">
                        {portal.subscription.end_date}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-500">Days Remaining</dt>
                      <dd
                        className={`font-mono font-semibold tabular-nums ${
                          portal.subscription.days_remaining <= 0
                            ? 'text-red-700'
                            : portal.subscription.days_remaining <= 7
                              ? 'text-amber-700'
                              : 'text-zinc-950'
                        }`}
                      >
                        {portal.subscription.days_remaining > 0
                          ? `${portal.subscription.days_remaining} days`
                          : 'Expired'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-zinc-500">Included 1:1 Coaching</dt>
                      <dd className="font-mono tabular-nums text-zinc-900">
                        {portal.subscription.personal_training_sessions} sessions
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="mt-4 text-sm text-zinc-600">
                  No subscription found on this profile. Visit Home &amp; Plans or speak with the
                  front desk to activate a tier.
                </p>
              )}
            </section>

            <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                  Upcoming Booked Classes
                </h3>
                <span className="font-mono text-xs tabular-nums text-zinc-500">
                  {portal.bookings.length} reserved
                </span>
              </div>

              {portal.bookings.length === 0 ? (
                <div className="mt-6 rounded border border-zinc-200 bg-stone-50 p-6 text-center">
                  <Calendar className="mx-auto h-5 w-5 text-zinc-400" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-zinc-800">
                    No upcoming classes reserved.
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Head to Trainers &amp; Classes to reserve a spot on the schedule.
                  </p>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-zinc-200 border-t border-zinc-200">
                  {portal.bookings.map((booking) => (
                    <div
                      key={booking.booking_id}
                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="text-sm font-semibold text-zinc-950">{booking.title}</div>
                        <div className="text-xs text-zinc-500">Coach: {booking.trainer_name}</div>
                      </div>
                      <div className="font-mono text-xs tabular-nums text-zinc-700">
                        {booking.session_date} · {booking.start_time}–{booking.end_time}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Payment Receipts & Attendance History */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                  Payment Receipts
                </h3>
                <CreditCard className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              </div>

              {portal.payments.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-500">No recorded payments yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 text-zinc-500">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Date</th>
                        <th className="py-2 pr-4 font-medium">Plan</th>
                        <th className="py-2 pr-4 font-medium">Method</th>
                        <th className="py-2 pr-4 font-medium">Reference</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {portal.payments.map((pay) => (
                        <tr key={pay.payment_id} className="hover:bg-stone-50">
                          <td className="py-2.5 pr-4 font-mono tabular-nums text-zinc-700">
                            {pay.payment_date}
                          </td>
                          <td className="py-2.5 pr-4 font-medium text-zinc-900">{pay.plan_name}</td>
                          <td className="py-2.5 pr-4 text-zinc-600">{pay.payment_method}</td>
                          <td className="py-2.5 pr-4 font-mono text-zinc-500">
                            {pay.transaction_ref}
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-zinc-950">
                            {formatCurrency(pay.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5">
              <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                Recent Club Visits
              </h3>

              {portal.attendance.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-500">No club check-ins recorded yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 text-zinc-500">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Check-In</th>
                        <th className="py-2 text-right font-medium">Check-Out</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {portal.attendance.map((log) => (
                        <tr key={log.log_id} className="hover:bg-stone-50">
                          <td className="py-2.5 pr-3 font-mono tabular-nums text-zinc-800">
                            {log.check_in_time}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {log.check_out_time ? (
                              <span className="text-zinc-600">{log.check_out_time}</span>
                            ) : (
                              <span className="font-semibold text-emerald-700">In Club Now</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

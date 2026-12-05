import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calendar, Clock, CreditCard, LogIn, LogOut, Trash2, User } from 'lucide-react';
import type { MemberPortalData, MembershipPlan, SitePage } from '../types.ts';
import { formatINR } from '../utils/currency.ts';

interface MemberPortalViewProps {
  authToken: string;
  plans: MembershipPlan[];
  onPortalAction: () => void;
  onNavigate: (page: SitePage) => void;
}

export function MemberPortalView({
  authToken,
  plans,
  onPortalAction,
  onNavigate,
}: MemberPortalViewProps) {
  const [portal, setPortal] = useState<MemberPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [subscribePlanId, setSubscribePlanId] = useState<number>(plans[0]?.plan_id ?? 1);
  const [subscribeMethod, setSubscribeMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Cash'>('UPI');
  const [subscribeBusy, setSubscribeBusy] = useState(false);
  const [cancellingBookingId, setCancellingBookingId] = useState<number | null>(null);

  useEffect(() => {
    if (plans.length > 0) {
      setSubscribePlanId((prev) => (plans.some((p) => p.plan_id === prev) ? prev : plans[0].plan_id));
    }
  }, [plans]);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/portal', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (!res.ok) {
        setPortal(null);
        setError(body.error || 'Could not load your member portal.');
        return;
      }
      setPortal(body as MemberPortalData);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  async function handleToggleCheckIn() {
    if (!portal) return;
    setCheckInBusy(true);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch('/api/portal/checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || 'Unable to update attendance.');
        return;
      }

      setNotice(
        body.action === 'checked_in'
          ? `Checked in at ${body.check_in_time}. Have a strong session.`
          : `Checked out at ${body.check_out_time}. Visit logged.`
      );
      await loadPortal();
      onPortalAction();
    } catch {
      setError('Network error while recording check-in.');
    } finally {
      setCheckInBusy(false);
    }
  }

  async function handleSubscribePlan(e: FormEvent) {
    e.preventDefault();
    setSubscribeBusy(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch('/api/portal/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          plan_id: subscribePlanId,
          payment_method: subscribeMethod,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || 'Unable to activate membership plan.');
        return;
      }

      setNotice(
        `Activated ${body.plan_name} through ${body.end_date} · Paid ${formatINR(body.amount_paid)} (${body.transaction_ref})`
      );
      await loadPortal();
      onPortalAction();
    } catch {
      setError('Network error while updating subscription plan.');
    } finally {
      setSubscribeBusy(false);
    }
  }

  async function handleCancelBooking(bookingId: number, title: string) {
    setCancellingBookingId(bookingId);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/portal/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || 'Unable to cancel class reservation.');
        return;
      }
      setNotice(`Cancelled reservation for ${title}.`);
      await loadPortal();
      onPortalAction();
    } catch {
      setError('Network error while cancelling class reservation.');
    } finally {
      setCancellingBookingId(null);
    }
  }

  const isCurrentlyCheckedIn = Boolean(
    portal?.attendance.some((entry) => entry.check_out_time === null)
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-zinc-500">Personal Member Account</p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
            My Member Portal
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('classes')}
          className="rounded border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:border-zinc-950 whitespace-nowrap shrink-0"
        >
          Browse &amp; Book Classes
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </div>
      )}

      {loading && !portal ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="h-56 rounded-lg border border-zinc-200 bg-white p-6 animate-pulse lg:col-span-2" />
          <div className="h-56 rounded-lg border border-zinc-200 bg-white p-6 animate-pulse" />
        </div>
      ) : (
        portal && (
          <>
            {/* 1. Registration Details + Self Check-In */}
            <section className="rounded-lg border border-zinc-200 bg-white p-6">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                    <User className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                    Registration Details · Member #{portal.member.member_id}
                  </div>
                  <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
                    {portal.member.full_name}
                  </h2>

                  <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <dt className="text-zinc-500">Email Address</dt>
                      <dd className="mt-1 font-mono font-medium text-zinc-900 break-all">
                        {portal.member.email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Mobile Number</dt>
                      <dd className="mt-1 font-mono tabular-nums font-medium text-zinc-900">
                        {portal.member.phone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Date of Birth</dt>
                      <dd className="mt-1 font-mono tabular-nums font-medium text-zinc-900">
                        {portal.member.date_of_birth}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Join Date</dt>
                      <dd className="mt-1 font-mono tabular-nums font-medium text-zinc-900">
                        {portal.member.join_date}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Emergency Contact</dt>
                      <dd className="mt-1 font-medium text-zinc-900">
                        {portal.member.emergency_contact}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col items-start gap-2 lg:items-end shrink-0">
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
                      ? 'Currently checked in at Indiranagar Club'
                      : 'Tap when arriving at the front desk'}
                  </span>
                </div>
              </div>
            </section>

            {/* 2. Subscription Plan & Registered Classes + Timing Slots */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5 space-y-5">
                <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                  My Subscription Plan
                </h3>

                {portal.subscription ? (
                  <div className="space-y-4">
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
                        {formatINR(portal.subscription.price)}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-zinc-600">
                      {portal.subscription.description}
                    </p>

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
                  <p className="text-sm text-zinc-600">
                    You have not activated a membership tier yet. Select a plan below to activate
                    access.
                  </p>
                )}

                {plans.length > 0 && (
                  <form
                    onSubmit={handleSubscribePlan}
                    className="space-y-3 border-t border-zinc-200 pt-4"
                  >
                    <div className="text-xs font-semibold text-zinc-900">
                      {portal.subscription ? 'Renew or Switch Plan (INR)' : 'Activate a Plan (INR)'}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        aria-label="Choose membership plan"
                        value={subscribePlanId}
                        onChange={(e) => setSubscribePlanId(Number(e.target.value))}
                        className="rounded border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                      >
                        {plans.map((p) => (
                          <option key={p.plan_id} value={p.plan_id}>
                            {p.plan_name} — {formatINR(p.price)}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Payment method"
                        value={subscribeMethod}
                        onChange={(e) =>
                          setSubscribeMethod(
                            e.target.value as 'UPI' | 'Card' | 'NetBanking' | 'Cash'
                          )
                        }
                        className="rounded border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                      >
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="NetBanking">NetBanking</option>
                        <option value="Cash">Cash</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={subscribeBusy}
                      className="w-full rounded bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {subscribeBusy ? 'Processing...' : 'Activate Selected Plan'}
                    </button>
                  </form>
                )}
              </section>

              <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                    My Registered Classes &amp; Timing Slots
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-zinc-500">
                    {portal.bookings.length} registered
                  </span>
                </div>

                {portal.bookings.length === 0 ? (
                  <div className="mt-6 rounded border border-zinc-200 bg-stone-50 p-6 text-center">
                    <Calendar className="mx-auto h-5 w-5 text-zinc-400" aria-hidden="true" />
                    <p className="mt-2 text-sm font-medium text-zinc-800">
                      No workout classes registered yet.
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Visit Trainers &amp; Classes to reserve a training slot.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('classes')}
                      className="mt-4 rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
                    >
                      Explore Class Schedule
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 divide-y divide-zinc-200 border-t border-zinc-200">
                    {portal.bookings.map((booking) => (
                      <div
                        key={booking.booking_id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="text-sm font-semibold text-zinc-950">{booking.title}</div>
                          <div className="mt-0.5 text-xs text-zinc-500">
                            Coach: {booking.trainer_name} · {booking.trainer_specialty}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums text-zinc-900">
                              <Clock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                              {booking.session_date} · {booking.start_time}–{booking.end_time}
                            </div>
                            <div className="text-[11px] text-zinc-400 font-mono tabular-nums">
                              Booked {booking.booked_at}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={cancellingBookingId === booking.booking_id}
                            onClick={() =>
                              void handleCancelBooking(booking.booking_id, booking.title)
                            }
                            className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* 3. Payment Receipts (INR) & Personal Attendance History */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950">
                    My INR Payment Receipts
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
                              {formatINR(pay.amount)}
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
                  My Attendance History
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
        )
      )}
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { LogIn, LogOut, Search } from 'lucide-react';
import type { MemberPortalData } from '../types.ts';

interface MemberPortalViewProps {
  initialEmail?: string;
  onPortalAction: () => void;
}

export function MemberPortalView({ initialEmail = '', onPortalAction }: MemberPortalViewProps) {
  const [emailQuery, setEmailQuery] = useState(initialEmail || 'aarav.sharma@ironpulse-demo.com');
  const [portal, setPortal] = useState<MemberPortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInNotice, setCheckInNotice] = useState<string | null>(null);

  async function lookupMember(targetEmail: string) {
    if (!targetEmail.trim()) return;
    setLoading(true);
    setError(null);
    setCheckInNotice(null);
    try {
      const res = await fetch(`/api/portal?email=${encodeURIComponent(targetEmail.trim())}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Member account not found.');
        setPortal(null);
        return;
      }
      setPortal(json);
    } catch {
      setError('Network error while looking up member profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (emailQuery) {
      void lookupMember(emailQuery);
    }
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    void lookupMember(emailQuery);
  }

  async function handleCheckInToggle() {
    if (!portal) return;
    setCheckInNotice(null);
    try {
      const res = await fetch('/api/portal/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ member_id: portal.member.member_id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Check-in update failed.');
        return;
      }
      setCheckInNotice(
        json.action === 'checked_in'
          ? `Checked in to the club at ${json.check_in_time}.`
          : `Checked out of the club at ${json.check_out_time}.`
      );
      await lookupMember(portal.member.email);
      onPortalAction();
    } catch {
      setError('Network error logging check-in.');
    }
  }

  const isCurrentlyCheckedIn = portal?.attendance.some((a) => a.check_out_time === null) ?? false;

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-10">
      {/* Header & Email Lookup Bar */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-zinc-200 pb-6">
        <div>
          <p className="text-xs font-medium text-orange-600">Member Self-Service</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
            Member Portal
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Enter your registered club email to check your renewal date, class bookings, receipts, and floor check-in.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="email"
              required
              value={emailQuery}
              onChange={(e) => setEmailQuery(e.target.value)}
              placeholder="Enter member email..."
              className="w-full rounded border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-zinc-950 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            {loading ? 'Loading...' : 'View Profile'}
          </button>
        </form>
      </div>

      {/* Quick Demo Switcher */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
        <span>Quick profile lookup:</span>
        {[
          'aarav.sharma@ironpulse-demo.com',
          'sofia.alvarez@ironpulse-demo.com',
          'liam.oconnor@ironpulse-demo.com',
          'elena.novak@ironpulse-demo.com',
        ].map((demoEmail) => (
          <button
            key={demoEmail}
            type="button"
            onClick={() => {
              setEmailQuery(demoEmail);
              void lookupMember(demoEmail);
            }}
            className="font-mono text-zinc-700 underline hover:text-orange-600"
          >
            {demoEmail.split('@')[0]}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
      )}

      {checkInNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          {checkInNotice}
        </div>
      )}

      {portal && (
        <div className="space-y-8">
          {/* Top Membership Summary Card */}
          <div className="rounded-lg border border-zinc-200 bg-white p-6">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono">
                  <span>MEMBER #{String(portal.member.member_id).padStart(4, '0')}</span>
                  <span aria-hidden="true">·</span>
                  <span>Joined {portal.member.join_date}</span>
                </div>
                <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
                  {portal.member.full_name}
                </h2>
                <p className="text-sm text-zinc-600">
                  {portal.member.email} · {portal.member.phone}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                {portal.subscription ? (
                  <div className="text-left md:text-right">
                    <div className="text-xs text-zinc-500">Current Tier</div>
                    <div className="text-base font-semibold text-zinc-950">
                      {portal.subscription.plan_name}{' '}
                      <span
                        className={`ml-1 text-xs font-medium ${
                          portal.subscription.status === 'Active' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        ({portal.subscription.status})
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-zinc-600">
                      Renews / Ends: {portal.subscription.end_date} (
                      {portal.subscription.days_remaining >= 0
                        ? `${portal.subscription.days_remaining}d remaining`
                        : 'Expired'}
                      )
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-zinc-500">No subscription on file</div>
                )}

                <button
                  type="button"
                  onClick={handleCheckInToggle}
                  className={`inline-flex items-center gap-2 rounded px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isCurrentlyCheckedIn
                      ? 'border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50'
                      : 'bg-orange-600 text-white hover:bg-orange-500'
                  }`}
                >
                  {isCurrentlyCheckedIn ? (
                    <>
                      <LogOut className="h-3.5 w-3.5" />
                      Check Out of Club
                    </>
                  ) : (
                    <>
                      <LogIn className="h-3.5 w-3.5" />
                      Log Gym Check-In
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3 Data Sections */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Booked Sessions */}
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
              <div className="border-b border-zinc-200 bg-stone-50 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-zinc-950">Upcoming Booked Sessions</h3>
              </div>
              <div className="divide-y divide-zinc-100">
                {portal.bookings.length === 0 ? (
                  <div className="p-5 text-xs text-zinc-500">No upcoming classes booked yet.</div>
                ) : (
                  portal.bookings.map((b) => (
                    <div key={b.booking_id} className="px-5 py-3.5 space-y-1">
                      <div className="text-sm font-medium text-zinc-950">{b.title}</div>
                      <div className="text-xs font-mono text-zinc-500 tabular-nums">
                        {b.session_date} · {b.start_time}–{b.end_time}
                      </div>
                      <div className="text-xs text-zinc-600">Coach {b.trainer_name}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Payment History */}
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
              <div className="border-b border-zinc-200 bg-stone-50 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-zinc-950">Payment History</h3>
              </div>
              <div className="divide-y divide-zinc-100">
                {portal.payments.length === 0 ? (
                  <div className="p-5 text-xs text-zinc-500">No payment receipts found.</div>
                ) : (
                  portal.payments.map((pay) => (
                    <div key={pay.payment_id} className="flex items-center justify-between px-5 py-3.5 text-xs">
                      <div>
                        <div className="font-medium text-zinc-950">{pay.plan_name}</div>
                        <div className="font-mono text-zinc-500 mt-0.5">
                          {pay.payment_date} · {pay.payment_method}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-semibold text-zinc-950">${pay.amount.toFixed(2)}</div>
                        <div className="text-[11px] text-zinc-400">{pay.transaction_ref}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Club Check-Ins */}
            <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
              <div className="border-b border-zinc-200 bg-stone-50 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-zinc-950">Recent Club Check-Ins</h3>
              </div>
              <div className="divide-y divide-zinc-100">
                {portal.attendance.length === 0 ? (
                  <div className="p-5 text-xs text-zinc-500">No check-in history recorded yet.</div>
                ) : (
                  portal.attendance.map((log) => (
                    <div key={log.log_id} className="flex items-center justify-between px-5 py-3 text-xs font-mono tabular-nums">
                      <span className="text-zinc-900">{log.check_in_time}</span>
                      <span className={log.check_out_time ? 'text-zinc-500' : 'text-emerald-700 font-medium'}>
                        {log.check_out_time ? `Out ${log.check_out_time.slice(11)}` : 'On Floor'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

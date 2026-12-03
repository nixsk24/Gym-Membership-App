import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, LogIn, Search } from 'lucide-react';
import type { MemberPortalData } from '../types';

interface MemberPortalViewProps {
  initialEmail: string;
  onEmailChange: (email: string) => void;
}

const SAMPLE_EMAILS = [
  'jordan.mercer@example.com',
  'maya.lin@example.com',
  'leo.takahashi@example.com',
];

export const MemberPortalView: React.FC<MemberPortalViewProps> = ({
  initialEmail,
  onEmailChange,
}) => {
  const [emailInput, setEmailInput] = useState(initialEmail || 'jordan.mercer@example.com');
  const [portalData, setPortalData] = useState<MemberPortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkInZone, setCheckInZone] = useState('Strength Floor');
  const [checkInNotice, setCheckInNotice] = useState<string | null>(null);

  const loadMember = async (targetEmail: string) => {
    if (!targetEmail.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setCheckInNotice(null);
    try {
      const res = await fetch(
        `/api/member/lookup?email=${encodeURIComponent(targetEmail.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Member not found.');
      }
      setPortalData(data);
      onEmailChange(targetEmail.trim());
    } catch (err) {
      setPortalData(null);
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMember(emailInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadMember(emailInput);
  };

  const handleCheckIn = async () => {
    if (!portalData) return;
    setErrorMsg(null);
    setCheckInNotice(null);
    try {
      const res = await fetch('/api/member/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: portalData.member.email,
          zone_entered: checkInZone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Check-in failed.');
      setCheckInNotice(`Checked into ${data.zone_entered} via Portal Pass.`);
      await loadMember(portalData.member.email);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!portalData) return;
    try {
      const res = await fetch(`/api/member/bookings/${bookingId}/cancel`, { method: 'POST' });
      if (!res.ok) throw new Error('Could not cancel booking.');
      await loadMember(portalData.member.email);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-6 py-12 pb-24">
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-amber-400">Member Self-Service</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white">
            Member Portal &amp; Digital Pass
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Look up your membership profile by email to verify renewal dates, check in at the
            turnstile, manage class bookings, and download payment receipts.
          </p>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex w-full max-w-md flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Enter member email..."
              aria-label="Member email lookup"
              className="flex-1 rounded-lg border border-white/15 bg-[#14161A] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              Lookup
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span>Quick load:</span>
            {SAMPLE_EMAILS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setEmailInput(sample);
                  loadMember(sample);
                }}
                className="underline decoration-white/20 underline-offset-4 hover:text-amber-400"
              >
                {sample.split('@')[0]}
              </button>
            ))}
          </div>
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {errorMsg}
        </div>
      )}

      {checkInNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{checkInNotice}</span>
        </div>
      )}

      {loading && !portalData && (
        <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#14161A]" />
      )}

      {portalData && (
        <div className="space-y-8">
          {/* Profile Summary & Turnstile Check-In */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-400">
                    Member #{portalData.member.member_id} · {portalData.member.email}
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold text-white">
                    {portalData.member.full_name}
                  </h2>
                </div>
                <span
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    portalData.member.member_status === 'active'
                      ? 'text-emerald-400'
                      : portalData.member.member_status === 'frozen'
                        ? 'text-amber-400'
                        : 'text-red-400'
                  }`}
                >
                  Status: {portalData.member.member_status}
                </span>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-white/10 pt-5 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-zinc-400">Plan Tier</dt>
                  <dd className="mt-1 text-sm font-semibold text-white">
                    {portalData.member.plan_name ?? 'None'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Cycle Rate</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {portalData.member.monthly_price
                      ? `$${portalData.member.monthly_price.toFixed(2)}`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Renewal Date</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {portalData.member.end_date ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">Auto-Renew</dt>
                  <dd className="mt-1 text-sm font-semibold text-white">
                    {portalData.member.auto_renew ? 'Enabled' : 'Manual'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-5">
              <div>
                <p className="text-xs font-medium text-amber-400">Digital Club Access</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  Instant Floor Check-In
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Log your entry directly into the club attendance ledger.
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <select
                  value={checkInZone}
                  onChange={(e) => setCheckInZone(e.target.value)}
                  aria-label="Zone entered"
                  className="flex-1 rounded-lg border border-white/15 bg-[#0A0B0D] px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="Strength Floor">Strength Floor</option>
                  <option value="Olympic Platforms">Olympic Platforms</option>
                  <option value="Sprint Turf Track">Sprint Turf Track</option>
                  <option value="Recovery Suite">Recovery Suite</option>
                  <option value="Studio B">Studio B</option>
                </select>
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={portalData.member.member_status !== 'active'}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4" />
                  Check In Now
                </button>
              </div>
            </div>
          </div>

          {/* Bookings, Receipts, Attendance */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bookings */}
            <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-6">
              <h3 className="font-display text-2xl font-bold text-white">Class Bookings</h3>
              {portalData.bookings.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-400">
                  No studio sessions booked yet. Visit Trainers &amp; Classes to reserve a spot.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-white/10">
                  {portalData.bookings.map((b) => (
                    <div key={b.booking_id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-white">{b.title}</p>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          <span className="font-mono tabular-nums">
                            {b.session_date} · {b.start_time}
                          </span>{' '}
                          · {b.trainer_name} · {b.studio_zone}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-medium ${
                            b.booking_status === 'confirmed'
                              ? 'text-emerald-400'
                              : 'text-zinc-500'
                          }`}
                        >
                          {b.booking_status}
                        </span>
                        {b.booking_status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(b.booking_id)}
                            className="rounded border border-white/15 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/10"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Receipts */}
            <div className="rounded-xl border border-white/10 bg-[#14161A] p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-white">Payment Receipts</h3>
                <CreditCard className="h-4 w-4 text-zinc-400" />
              </div>
              {portalData.payments.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-400">No payment records found.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-zinc-400">
                        <th className="pb-2.5 font-medium">Receipt</th>
                        <th className="pb-2.5 font-medium">Plan</th>
                        <th className="pb-2.5 font-medium">Date</th>
                        <th className="pb-2.5 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {portalData.payments.map((pay) => (
                        <tr key={pay.payment_id}>
                          <td className="py-3 font-mono text-zinc-200">{pay.receipt_code}</td>
                          <td className="py-3 text-zinc-300">
                            {pay.plan_name} · {pay.payment_method}
                          </td>
                          <td className="py-3 font-mono text-zinc-400 tabular-nums">
                            {pay.paid_at.slice(0, 10)}
                          </td>
                          <td className="py-3 text-right font-mono font-semibold text-white tabular-nums">
                            ${pay.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Recent Attendance */}
          <div className="rounded-xl border border-white/10 bg-[#14161A] p-6">
            <h3 className="font-display text-2xl font-bold text-white">Recent Check-In History</h3>
            {portalData.attendance.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-400">No club check-ins recorded yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {portalData.attendance.slice(0, 8).map((log) => (
                  <div
                    key={log.attendance_id}
                    className="rounded-lg border border-white/10 bg-[#0A0B0D] px-4 py-3"
                  >
                    <p className="text-sm font-medium text-white">{log.zone_entered}</p>
                    <p className="mt-1 font-mono text-xs text-zinc-400 tabular-nums">
                      {new Date(log.check_in_time).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

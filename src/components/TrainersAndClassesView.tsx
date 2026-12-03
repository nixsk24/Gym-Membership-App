import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Users, X } from 'lucide-react';
import type { Trainer, WorkoutSession } from '../types';
import coachSpotlightImg from '../assets/images/coach_strength_studio_1796270294711.jpg';

interface TrainersAndClassesViewProps {
  activeMemberEmail: string;
}

export const TrainersAndClassesView: React.FC<TrainersAndClassesViewProps> = ({
  activeMemberEmail,
}) => {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [bookingTarget, setBookingTarget] = useState<WorkoutSession | null>(null);
  const [bookingEmail, setBookingEmail] = useState(activeMemberEmail || 'jordan.mercer@example.com');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const fetchData = async () => {
    try {
      const [tRes, sRes] = await Promise.all([fetch('/api/trainers'), fetch('/api/sessions')]);
      const [tData, sData] = await Promise.all([tRes.json(), sRes.json()]);
      setTrainers(tData);
      setSessions(sData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeMemberEmail) {
      setBookingEmail(activeMemberEmail);
    }
  }, [activeMemberEmail]);

  const categories = ['All', ...Array.from(new Set(sessions.map((s) => s.category)))];
  const filteredSessions =
    selectedCategory === 'All'
      ? sessions
      : sessions.filter((s) => s.category === selectedCategory);

  const handleBookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/sessions/${bookingTarget.session_id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: bookingEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Booking rejected.');
      }
      setFeedback({
        type: 'success',
        message: `Spot confirmed for ${data.session_title} (${bookingEmail}).`,
      });
      await fetchData();
      setBookingTarget(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: (err as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-20 px-6 py-12 pb-24">
      {/* Coaching Roster Header + Editorial Spotlight */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#14161A] p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-amber-400">Coaching Staff</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Specialists in force, speed, and longevity
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">
              Every class is programmed and coached by credentialed strength and conditioning
              specialists. Class rosters are strictly capped and enforced at booking time so coaches
              can cue mechanics individually.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
            {trainers.map((trainer) => (
              <div key={trainer.trainer_id} className="space-y-1.5 border-b border-white/5 pb-4 sm:border-b-0 sm:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">{trainer.full_name}</h2>
                  <span className="font-mono text-xs text-zinc-400 tabular-nums">
                    {trainer.years_experience} yrs
                  </span>
                </div>
                <p className="text-xs text-amber-400">
                  {trainer.specialty} · {trainer.certification}
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">{trainer.bio}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#14161A] lg:col-span-5">
          <img
            src={coachSpotlightImg}
            alt="Strength coach chalking hands beside competition barbell rack"
            referrerPolicy="no-referrer"
            className="h-full min-h-[320px] w-full object-cover"
          />
        </div>
      </section>

      {/* Class Schedule & Capacity-Enforced Booking */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-amber-400">Weekly Timetable</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Reserve your training session
            </h2>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#14161A] p-1 border border-white/10">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/30 bg-red-500/10 text-red-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-20 animate-pulse rounded-xl border border-white/10 bg-[#14161A]" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-[#14161A]">
            {filteredSessions.map((session) => {
              const isFull = session.spots_remaining <= 0;
              return (
                <div
                  key={session.session_id}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-white/[0.02] md:flex-row md:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono text-zinc-300 tabular-nums">
                        {session.session_date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-zinc-300 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-amber-400" />
                        {session.start_time} ({session.duration_minutes}m)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{session.studio_zone}</span>
                      <span aria-hidden="true">·</span>
                      <span>{session.intensity_level}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-white">{session.title}</h3>
                    <p className="text-xs text-zinc-400">
                      Coach: <span className="text-zinc-200">{session.trainer_name}</span> ·{' '}
                      {session.category}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-6 md:justify-end">
                    <div className="text-right">
                      <p className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-white tabular-nums">
                        <Users className="h-3.5 w-3.5 text-zinc-400" />
                        {session.booked_count} / {session.max_capacity}
                      </p>
                      <p
                        className={`text-xs ${
                          isFull
                            ? 'font-medium text-red-400'
                            : session.spots_remaining <= 3
                              ? 'text-amber-400'
                              : 'text-zinc-400'
                        }`}
                      >
                        {isFull ? 'Full Capacity' : `${session.spots_remaining} spots open`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setFeedback(null);
                        setBookingTarget(session);
                      }}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isFull
                          ? 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                          : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      }`}
                    >
                      {isFull ? 'Class Full' : 'Reserve Spot'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Booking Modal */}
      {bookingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#14161A] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-amber-400">Session Booking</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {bookingTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                aria-label="Close booking dialog"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-1 border-y border-white/10 py-3 text-xs text-zinc-300">
              <p className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono tabular-nums">
                  {bookingTarget.session_date} at {bookingTarget.start_time}
                </span>
              </p>
              <p>
                Coach {bookingTarget.trainer_name} · {bookingTarget.studio_zone}
              </p>
              <p className="font-mono text-zinc-400 tabular-nums">
                Roster: {bookingTarget.booked_count} / {bookingTarget.max_capacity} booked
              </p>
            </div>

            <form onSubmit={handleBookSession} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300" htmlFor="booking-email">
                  Member Email
                </label>
                <input
                  id="booking-email"
                  type="email"
                  required
                  value={bookingEmail}
                  onChange={(e) => setBookingEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-zinc-400">
                  Sample active member: jordan.mercer@example.com or maya.lin@example.com
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingTarget(null)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

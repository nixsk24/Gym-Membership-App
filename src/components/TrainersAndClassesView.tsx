import { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Users } from 'lucide-react';
import type { AuthUser, SitePage, TrainerProfile, WorkoutSession } from '../types.ts';
import { formatINR } from '../utils/currency.ts';

interface TrainersAndClassesViewProps {
  trainers: TrainerProfile[];
  sessions: WorkoutSession[];
  loading: boolean;
  authUser: AuthUser | null;
  authToken: string | null;
  onSessionBooked: () => void;
  onNavigate: (page: SitePage) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function TrainersAndClassesView({
  trainers,
  sessions,
  loading,
  authUser,
  authToken,
  onSessionBooked,
  onNavigate,
}: TrainersAndClassesViewProps) {
  const [selectedTrainerId, setSelectedTrainerId] = useState<number | 'all'>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [feedbackBySession, setFeedbackBySession] = useState<
    Record<number, { kind: 'success' | 'error'; message: string }>
  >({});

  const availableDates = useMemo(() => {
    return Array.from(new Set(sessions.map((s) => s.session_date)));
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (selectedTrainerId !== 'all' && s.trainer_id !== selectedTrainerId) return false;
      if (selectedDate !== 'all' && s.session_date !== selectedDate) return false;
      return true;
    });
  }, [sessions, selectedTrainerId, selectedDate]);

  async function handleBookSession(sessionId: number) {
    if (!authUser || authUser.role !== 'customer' || !authToken) {
      onNavigate('auth');
      return;
    }

    setSubmittingId(sessionId);
    setFeedbackBySession((prev) => {
      const next = { ...prev };
      delete next[sessionId];
      return next;
    });

    try {
      const res = await fetch(`/api/sessions/${sessionId}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });
      const body = await res.json();

      if (!res.ok) {
        setFeedbackBySession((prev) => ({
          ...prev,
          [sessionId]: {
            kind: 'error',
            message: body.error || 'Unable to reserve a spot for this session.',
          },
        }));
        return;
      }

      setFeedbackBySession((prev) => ({
        ...prev,
        [sessionId]: {
          kind: 'success',
          message: `Confirmed for ${body.member_name} · Booking #${body.booking_id}`,
        },
      }));
      onSessionBooked();
    } catch {
      setFeedbackBySession((prev) => ({
        ...prev,
        [sessionId]: { kind: 'error', message: 'Network error while booking session.' },
      }));
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-14">
      {/* Section 1: Coaching Roster */}
      <section>
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-zinc-500">IRONPULSE Coaching Staff</p>
            <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
              Trainers &amp; Live Class Schedule
            </h1>
          </div>
          <p className="max-w-md text-sm text-zinc-600">
            Every group session is capped between 6 and 12 seats with real-time capacity enforcement
            so coaches give individual technical feedback.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-52 rounded-lg border border-zinc-200 bg-white p-5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {trainers.map((trainer) => {
              const isSelected = selectedTrainerId === trainer.trainer_id;
              return (
                <article
                  key={trainer.trainer_id}
                  className={`flex flex-col justify-between rounded-lg border p-5 transition-colors ${
                    isSelected
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-950'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded font-display text-lg font-bold tracking-wide ${
                          isSelected
                            ? 'bg-orange-600 text-white'
                            : 'bg-zinc-900 text-white'
                        }`}
                      >
                        {getInitials(trainer.full_name)}
                      </div>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isSelected ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        {formatINR(trainer.hourly_rate)}/hr 1:1
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-xl font-bold uppercase tracking-tight">
                      {trainer.full_name}
                    </h2>
                    <p
                      className={`mt-1 text-xs leading-relaxed ${
                        isSelected ? 'text-zinc-300' : 'text-zinc-600'
                      }`}
                    >
                      {trainer.specialty}
                    </p>
                  </div>

                  <div
                    className={`mt-5 flex items-center justify-between border-t pt-3 text-xs ${
                      isSelected ? 'border-zinc-800' : 'border-zinc-200'
                    }`}
                  >
                    <span
                      className={`font-mono tabular-nums ${
                        isSelected ? 'text-zinc-400' : 'text-zinc-500'
                      }`}
                    >
                      {trainer.total_sessions} classes · {trainer.total_bookings} booked
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTrainerId(isSelected ? 'all' : trainer.trainer_id)
                      }
                      className={`font-semibold whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'text-orange-400 hover:text-orange-300'
                          : 'text-zinc-900 hover:text-orange-600'
                      }`}
                    >
                      {isSelected ? 'Show All' : 'Filter'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Interactive Schedule & Seat Reservation */}
      <section>
        <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Date Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate('all')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDate === 'all'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-stone-100 text-zinc-700 hover:bg-stone-200'
              }`}
            >
              All Upcoming Dates
            </button>
            {availableDates.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  selectedDate === d
                    ? 'bg-zinc-950 text-white'
                    : 'bg-stone-100 text-zinc-700 hover:bg-stone-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="text-xs text-zinc-600">
            {authUser?.role === 'customer' ? (
              <span>
                Booking as <strong className="text-zinc-950">{authUser.full_name}</strong> (
                <span className="font-mono">{authUser.email}</span>)
              </span>
            ) : authUser?.role === 'staff' ? (
              <span>Viewing live schedule in Staff mode</span>
            ) : (
              <span>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="font-semibold text-orange-600 underline underline-offset-4 hover:text-orange-500"
                >
                  Member Sign In / Sign Up
                </button>{' '}
                to reserve timing slots
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-zinc-500">Loading class schedule...</div>
          ) : filteredSessions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-zinc-900">
                No classes match the active filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTrainerId('all');
                  setSelectedDate('all');
                }}
                className="mt-3 text-xs font-semibold text-orange-600 hover:text-orange-500"
              >
                Reset schedule filters
              </button>
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isFull = session.spots_remaining <= 0;
              const fillPct = Math.min(
                100,
                Math.round((session.booked_count / Math.max(1, session.max_capacity)) * 100)
              );
              const feedback = feedbackBySession[session.session_id];
              const isCustomer = authUser?.role === 'customer';

              return (
                <div key={session.session_id} className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-800">
                          <Calendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                          {session.session_date}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-800">
                          <Clock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                          {session.start_time}–{session.end_time}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.trainer_specialty}</span>
                      </div>

                      <h3 className="mt-1.5 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                        {session.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        Coach: <span className="font-medium text-zinc-900">{session.trainer_name}</span>
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                      {/* Capacity Indicator */}
                      <div className="w-44">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 text-zinc-600">
                            <Users className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                            <span className="font-mono tabular-nums">
                              {session.booked_count} / {session.max_capacity}
                            </span>
                          </span>
                          <span
                            className={`font-medium tabular-nums ${
                              isFull
                                ? 'text-red-700'
                                : session.spots_remaining <= 2
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {isFull
                              ? 'Class Full'
                              : `${session.spots_remaining} ${
                                  session.spots_remaining === 1 ? 'spot' : 'spots'
                                } left`}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className={`h-full transition-all ${
                              isFull
                                ? 'bg-red-600'
                                : fillPct >= 75
                                  ? 'bg-amber-500'
                                  : 'bg-zinc-900'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      {authUser?.role !== 'staff' && (
                        <button
                          type="button"
                          disabled={submittingId === session.session_id || (isCustomer && isFull)}
                          onClick={() => void handleBookSession(session.session_id)}
                          className={`rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                            isFull && isCustomer
                              ? 'border border-zinc-300 bg-white text-zinc-500 cursor-not-allowed'
                              : isCustomer
                                ? 'bg-orange-600 text-white hover:bg-orange-500'
                                : 'bg-zinc-950 text-white hover:bg-zinc-800'
                          }`}
                        >
                          {submittingId === session.session_id
                            ? 'Reserving...'
                            : !isCustomer
                              ? 'Sign In to Reserve'
                              : isFull
                                ? 'Class Full'
                                : 'Reserve Spot'}
                        </button>
                      )}
                    </div>
                  </div>

                  {feedback && (
                    <div
                      role={feedback.kind === 'error' ? 'alert' : 'status'}
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                        feedback.kind === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {feedback.kind === 'success' && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                        )}
                        <span>{feedback.message}</span>
                      </span>
                      {feedback.kind === 'error' &&
                        feedback.message.toLowerCase().includes('active membership plan') && (
                          <button
                            type="button"
                            onClick={() => onNavigate('portal')}
                            className="rounded bg-red-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                          >
                            Activate a Plan
                          </button>
                        )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

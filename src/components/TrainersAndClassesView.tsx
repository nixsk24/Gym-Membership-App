import { useState, type FormEvent } from 'react';
import { Calendar, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { TrainerProfile, WorkoutSession } from '../types.ts';

interface TrainersAndClassesViewProps {
  trainers: TrainerProfile[];
  sessions: WorkoutSession[];
  loading: boolean;
  defaultMemberEmail: string;
  onSessionBooked: () => void;
}

const TRAINER_IMAGES: Record<string, string> = {
  'Marcus Vance': '/src/assets/images/trainer_strength_coach_1796268785854.jpg',
  'Elena Rostova': '/src/assets/images/trainer_hiit_coach_1796268784196.jpg',
  'Maya Chen': '/src/assets/images/trainer_mobility_coach_1796268786957.jpg',
};

export function TrainersAndClassesView({
  trainers,
  sessions,
  loading,
  defaultMemberEmail,
  onSessionBooked,
}: TrainersAndClassesViewProps) {
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('all');
  const [bookingSession, setBookingSession] = useState<WorkoutSession | null>(null);
  const [emailInput, setEmailInput] = useState(defaultMemberEmail || '');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMessage, setBookingMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredSessions =
    selectedTrainerId === 'all'
      ? sessions
      : sessions.filter((s) => String(s.trainer_id) === selectedTrainerId);

  async function handleBookSession(e: FormEvent) {
    e.preventDefault();
    if (!bookingSession) return;
    setBookingLoading(true);
    setBookingMessage(null);

    try {
      const res = await fetch(`/api/sessions/${bookingSession.session_id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBookingMessage({ type: 'error', text: json.error || 'Could not reserve session spot.' });
        return;
      }
      setBookingMessage({
        type: 'success',
        text: `Spot confirmed for ${json.member_name} in ${bookingSession.title}.`,
      });
      onSessionBooked();
    } catch {
      setBookingMessage({ type: 'error', text: 'Network error while booking session.' });
    } finally {
      setBookingLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-16">
      {/* Coaching Staff Section */}
      <section className="space-y-8">
        <div className="border-b border-zinc-200 pb-6">
          <p className="text-xs font-medium text-orange-600">Performance Coaching Staff</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-zinc-950">
            Trainers &amp; Class Schedule
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            Specialist coaches across Olympic lifting, metabolic intervals, mobility rehabilitation, and aerobic endurance.
          </p>
        </div>

        {loading && trainers.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-96 rounded-lg border border-zinc-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5 items-stretch">
            {trainers.map((tr) => {
              const photo = TRAINER_IMAGES[tr.full_name];
              return (
                <article
                  key={tr.trainer_id}
                  className="flex flex-col justify-between overflow-hidden rounded-lg border border-zinc-200 bg-white"
                >
                  <div>
                    {photo ? (
                      <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-100">
                        <img
                          src={photo}
                          alt={`${tr.full_name} — ${tr.specialty}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[3/4] w-full bg-zinc-900 p-5 flex flex-col justify-between text-white">
                        <span className="font-mono text-xs text-zinc-400">
                          COACH #{String(tr.trainer_id).padStart(2, '0')}
                        </span>
                        <div>
                          <p className="font-display text-3xl font-bold uppercase leading-none">
                            {tr.full_name}
                          </p>
                          <p className="mt-2 text-xs text-zinc-300">{tr.specialty}</p>
                        </div>
                      </div>
                    )}
                    <div className="p-4 space-y-1">
                      <h2 className="text-base font-semibold text-zinc-950">{tr.full_name}</h2>
                      <p className="text-xs text-zinc-600">{tr.specialty}</p>
                    </div>
                  </div>
                  <div className="border-t border-zinc-100 px-4 py-3 flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
                    <span>${tr.hourly_rate.toFixed(0)}/hr PT</span>
                    <span>{tr.total_sessions} classes</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming Class Schedule */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-zinc-200 pb-5">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
              Upcoming Sessions
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Live class availability enforced by real-time spot counts. Reserve with your club email.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setSelectedTrainerId('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedTrainerId === 'all' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              All Coaches
            </button>
            {trainers.map((t) => (
              <button
                key={t.trainer_id}
                type="button"
                onClick={() => setSelectedTrainerId(String(t.trainer_id))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedTrainerId === String(t.trainer_id)
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {t.full_name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {filteredSessions.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              No upcoming sessions scheduled for this coach.
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isFull = session.spots_remaining <= 0;
              return (
                <div
                  key={session.session_id}
                  className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-stone-50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-zinc-800 font-medium">
                        <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                        {session.session_date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-zinc-400" />
                        {session.start_time} – {session.end_time}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Coach {session.trainer_name}</span>
                    </div>
                    <h3 className="text-base font-semibold text-zinc-950">{session.title}</h3>
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-xs font-medium tabular-nums text-zinc-900">
                        {session.booked_count} / {session.max_capacity} enrolled
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          isFull
                            ? 'text-red-700'
                            : session.spots_remaining <= 2
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {isFull ? 'Session Full' : `${session.spots_remaining} spots open`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setBookingSession(session);
                        setBookingMessage(null);
                        if (!emailInput && defaultMemberEmail) setEmailInput(defaultMemberEmail);
                      }}
                      className={`rounded px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isFull
                          ? 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                          : 'bg-zinc-950 text-white hover:bg-zinc-800'
                      }`}
                    >
                      {isFull ? 'Check Waitlist / Book' : 'Book Spot'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Reserve Spot Modal */}
      {bookingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                  Reserve Session Spot
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {bookingSession.title} · {bookingSession.session_date} at {bookingSession.start_time}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingSession(null)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleBookSession} className="mt-4 space-y-4">
              {bookingMessage && (
                <div
                  className={`flex items-start gap-2 rounded border p-3 text-xs ${
                    bookingMessage.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  {bookingMessage.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  )}
                  <span>{bookingMessage.text}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Registered Member Email
                </label>
                <input
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="aarav.sharma@ironpulse-demo.com"
                  className="w-full rounded border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Demo accounts:{' '}
                  <button
                    type="button"
                    onClick={() => setEmailInput('aarav.sharma@ironpulse-demo.com')}
                    className="underline hover:text-zinc-800"
                  >
                    aarav.sharma@ironpulse-demo.com
                  </button>{' '}
                  or{' '}
                  <button
                    type="button"
                    onClick={() => setEmailInput('sofia.alvarez@ironpulse-demo.com')}
                    className="underline hover:text-zinc-800"
                  >
                    sofia.alvarez@ironpulse-demo.com
                  </button>
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingSession(null)}
                  className="rounded border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="rounded bg-orange-600 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
                >
                  {bookingLoading ? 'Confirming...' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

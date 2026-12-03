import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { MembershipPlan, SitePage } from '../types.ts';

interface HomeAndPlansViewProps {
  plans: MembershipPlan[];
  loadingPlans: boolean;
  onJoinSuccess: (email: string) => void;
  onNavigate: (page: SitePage) => void;
  joinTriggerCount: number;
}

export function HomeAndPlansView({
  plans,
  loadingPlans,
  onJoinSuccess,
  onNavigate,
}: HomeAndPlansViewProps) {
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [deckImgError, setDeckImgError] = useState(false);
  const [recoveryImgError, setRecoveryImgError] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '1997-06-15',
    emergency_contact: '',
    payment_method: 'Card',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    full_name: string;
    email: string;
    plan_name: string;
    amount_paid: number;
    start_date: string;
    end_date: string;
    transaction_ref: string;
  } | null>(null);

  function openJoinForPlan(plan: MembershipPlan) {
    setSelectedPlan(plan);
    setFormError(null);
    setConfirmation(null);
  }

  async function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          plan_id: selectedPlan.plan_id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || 'Unable to complete registration.');
        return;
      }
      setConfirmation(json);
      setForm({
        full_name: '',
        email: '',
        phone: '',
        date_of_birth: '1997-06-15',
        emergency_contact: '',
        payment_method: 'Card',
      });
      onJoinSuccess(json.email);
    } catch {
      setFormError('Network error while processing membership registration.');
    } finally {
      setSubmitting(false);
    }
  }

  const featuredPlan = plans.find((p) => p.plan_name.toLowerCase().includes('pro')) || plans[1] || plans[0];

  return (
    <div className="space-y-20 pb-16">
      {/* 1. Architectural Hero Section */}
      <section className="relative overflow-hidden bg-zinc-950 text-white">
        <div className="relative mx-auto max-w-[1280px]">
          <div className="relative min-h-[540px] lg:min-h-[600px] flex items-center">
            {!heroImgError ? (
              <img
                src="/src/assets/images/hero_ironpulse_gym_1796268785785.jpg"
                alt="IRONPULSE ATHLETICS calibrated strength floor and squat racks"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-stone-900" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/92 via-zinc-950/75 to-zinc-950/30" />

            <div className="relative z-10 max-w-2xl px-6 py-20 lg:py-24">
              <p className="text-xs font-medium tracking-wide text-orange-400">
                San Francisco Performance Club · Open 05:00 – 23:00 Daily
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-white uppercase leading-[0.98]"
                style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)', textWrap: 'balance' }}
              >
                Built for Measurable Strength &amp; Daily Conditioning
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-200">
                Calibrated Olympic platforms, a 40-meter indoor turf track, contrast sauna recovery, and small-group coaching capped at 14 athletes per floor session.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#membership-plans"
                  className="inline-flex items-center gap-2 rounded bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Choose Membership
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('classes')}
                  className="inline-flex items-center rounded border border-zinc-600 bg-zinc-950/50 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0"
                >
                  View Class Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Facility Highlights (Asymmetric Bento Grid) */}
      <section className="mx-auto max-w-[1280px] px-6 space-y-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between border-b border-zinc-200 pb-6">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950 sm:text-4xl">
              Three Training Zones Under One Roof
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">
              Every square foot is engineered around progressive barbell training, threshold conditioning, and thermal recovery.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            18,400 sq ft · 14 lifting platforms · 4°C plunge
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Asymmetric Wide Card */}
          <div className="lg:col-span-7 overflow-hidden rounded-lg border border-zinc-200 bg-white flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
              {!deckImgError ? (
                <img
                  src="/src/assets/images/facility_lifting_deck_1796268784811.jpg"
                  alt="Calibrated Eleiko and Rogue lifting platforms at IRONPULSE ATHLETICS"
                  referrerPolicy="no-referrer"
                  onError={() => setDeckImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-zinc-900 text-sm text-zinc-400">
                  Olympic Lifting Deck
                </div>
              )}
            </div>
            <div className="p-6 space-y-2">
              <div className="text-xs font-medium text-zinc-500">01 · Strength &amp; Olympic Platforms</div>
              <h3 className="text-lg font-semibold text-zinc-950">Calibrated Steel &amp; Half-Rack Bays</h3>
              <p className="text-sm leading-relaxed text-zinc-600">
                Fourteen competition-spec oak and rubber platforms stocked with calibrated kilo plates, specialty trap bars, and velocity-tracking racks.
              </p>
            </div>
          </div>

          {/* Right Column Stacked Photo + Editorial Capabilities */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white flex-1 flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                {!recoveryImgError ? (
                  <img
                    src="/src/assets/images/facility_recovery_suite_1796268786501.jpg"
                    alt="Cedar sauna, cold plunge, and indoor sprint turf track"
                    referrerPolicy="no-referrer"
                    onError={() => setRecoveryImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-zinc-900 text-sm text-zinc-400">
                    Contrast Recovery &amp; Sprint Turf
                  </div>
                )}
              </div>
              <div className="p-6 space-y-2">
                <div className="text-xs font-medium text-zinc-500">02 · Conditioning Turf &amp; Contrast Suite</div>
                <h3 className="text-lg font-semibold text-zinc-950">Sprint Lanes, Cedar Sauna &amp; Cold Plunge</h3>
                <p className="text-sm leading-relaxed text-zinc-600">
                  Transition directly from sled pushes and ergometer intervals to a 90°C dry cedar sauna and 4°C filtered cold plunge.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Dynamic Membership Tiers */}
      <section id="membership-plans" className="mx-auto max-w-[1280px] px-6 space-y-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between border-b border-zinc-200 pb-6">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950 sm:text-4xl">
              Membership Tiers
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Transparent pricing with zero initiation fees. Select a tier to enroll immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('portal')}
            className="text-xs font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            Already a member? Open Member Portal &rarr;
          </button>
        </div>

        {loadingPlans ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-lg border border-zinc-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 items-stretch">
            {plans.map((plan) => {
              const isHighlighted = featuredPlan?.plan_id === plan.plan_id;
              return (
                <div
                  key={plan.plan_id}
                  className={`flex flex-col justify-between rounded-lg border p-6 transition-colors ${
                    isHighlighted
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-950'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold uppercase tracking-tight">
                        {plan.plan_name}
                      </h3>
                      {isHighlighted && (
                        <span className="text-xs font-medium text-orange-400">Most Popular</span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-semibold tabular-nums">
                        ${plan.price.toFixed(0)}
                      </span>
                      <span className={`text-xs ${isHighlighted ? 'text-zinc-400' : 'text-zinc-500'}`}>
                        / {plan.duration_days === 365 ? 'year' : `${plan.duration_days} days`}
                      </span>
                    </div>

                    <p
                      className={`mt-4 text-sm leading-relaxed ${
                        isHighlighted ? 'text-zinc-300' : 'text-zinc-600'
                      }`}
                    >
                      {plan.description}
                    </p>

                    <ul
                      className={`mt-6 space-y-2.5 border-t pt-5 text-xs ${
                        isHighlighted ? 'border-zinc-800 text-zinc-200' : 'border-zinc-100 text-zinc-700'
                      }`}
                    >
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                        <span>{plan.duration_days}-day club access pass</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                        <span>
                          {plan.personal_training_sessions > 0
                            ? `${plan.personal_training_sessions} coaching sessions included`
                            : 'Full strength & cardio floor access'}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                        <span>Digital check-in &amp; class booking</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openJoinForPlan(plan)}
                    className={`mt-8 w-full rounded py-2.5 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isHighlighted
                        ? 'bg-orange-600 text-white hover:bg-orange-500'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                  >
                    Join {plan.plan_name}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Join Now Sign-Up Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                  Join IRONPULSE — {selectedPlan.plan_name}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 font-mono tabular-nums">
                  ${selectedPlan.price.toFixed(2)} · {selectedPlan.duration_days} days ·{' '}
                  {selectedPlan.personal_training_sessions} PT sessions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Close
              </button>
            </div>

            {confirmation ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                  <p className="font-semibold">Welcome to IRONPULSE ATHLETICS, {confirmation.full_name}.</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Your {confirmation.plan_name} membership is active from{' '}
                    <span className="font-mono">{confirmation.start_date}</span> through{' '}
                    <span className="font-mono">{confirmation.end_date}</span>.
                  </p>
                  <p className="mt-2 font-mono text-xs text-emerald-900">
                    Receipt: {confirmation.transaction_ref} · ${confirmation.amount_paid.toFixed(2)} settled
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="rounded border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(null);
                      onNavigate('portal');
                    }}
                    className="rounded bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    Open Member Portal
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleJoinSubmit} className="mt-5 space-y-4">
                {formError && (
                  <div className="rounded border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
                    <input
                      required
                      type="text"
                      value={form.full_name}
                      onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                      placeholder="Jordan Mercer"
                      className="w-full rounded border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Email Address</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="jordan@example.com"
                      className="w-full rounded border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Phone Number</label>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="+1-415-555-0199"
                      className="w-full rounded border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Date of Birth</label>
                    <input
                      required
                      type="date"
                      value={form.date_of_birth}
                      onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                      className="w-full rounded border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Emergency Contact</label>
                    <input
                      required
                      type="text"
                      value={form.emergency_contact}
                      onChange={(e) => setForm((f) => ({ ...f, emergency_contact: e.target.value }))}
                      placeholder="Sam Mercer (+1-415-555-9199)"
                      className="w-full rounded border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Payment Method</label>
                    <select
                      value={form.payment_method}
                      onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value }))}
                      className="w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-zinc-950 focus:outline-none"
                    >
                      <option value="Card">Credit / Debit Card</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-zinc-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="rounded border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded bg-orange-600 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
                  >
                    {submitting ? 'Activating...' : `Complete Sign-Up ($${selectedPlan.price.toFixed(0)})`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

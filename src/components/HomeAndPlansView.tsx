import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Dumbbell, Flame, Snowflake, X } from 'lucide-react';
import type { AuthUser, MembershipPlan, SitePage } from '../types.ts';
import { formatINR } from '../utils/currency.ts';

interface HomeAndPlansViewProps {
  plans: MembershipPlan[];
  loadingPlans: boolean;
  authUser: AuthUser | null;
  authToken: string | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onPlanActivated: () => void;
  onNavigate: (page: SitePage) => void;
  joinTriggerCount: number;
}

interface JoinReceipt {
  full_name: string;
  email: string;
  plan_name: string;
  amount_paid: number;
  start_date: string;
  end_date: string;
  transaction_ref: string;
}

const HERO_IMAGE = '/src/assets/images/hero_athletic_club_1796273153334.jpg';

const FACILITY_ZONES = [
  {
    index: '01.',
    title: 'Calibrated Strength Floor',
    spec: '12 Competition Platforms · Eleiko & Rogue Bars · 2.5–55 kg Dumbbells',
    summary:
      'Dedicated Olympic lifting bays and calibrated steel racks spaced for uninterrupted compound work, even during peak morning and evening training blocks.',
    image: '/src/assets/images/zone_strength_floor_1796273153940.jpg',
    alt: 'Calibrated barbell strength floor with competition steel power racks and oak lifting platforms',
    spanClass: 'lg:col-span-2',
    fallbackIcon: Dumbbell,
  },
  {
    index: '02.',
    title: 'Conditioning & Sled Turf',
    spec: '35-Meter Sprint Lane · Concept2 Ergs · Weighted Sleds',
    summary:
      'Skylit indoor turf built for interval pacing, Hyrox engine work, and small-group metabolic sessions capped at 12 athletes.',
    image: '/src/assets/images/zone_conditioning_turf_1796273154648.jpg',
    alt: 'Metabolic conditioning studio with charcoal sprint turf lane, Concept2 rowers, and assault bikes',
    spanClass: 'lg:col-span-1',
    fallbackIcon: Flame,
  },
  {
    index: '03.',
    title: 'Contrast Recovery Suite',
    spec: '90°C Nordic Cedar Sauna · 7°C Basalt Cold Plunge · Mobility Alcove',
    summary:
      'Purpose-built post-session recovery combining dry heat, chilled plunge immersion, and quiet breathwork space included with Performance and Annual tiers.',
    image: '/src/assets/images/zone_recovery_suite_1796273154078.jpg',
    alt: 'Nordic cedar sauna alongside a dark basalt stone cold plunge pool in the recovery suite',
    spanClass: 'lg:col-span-3',
    fallbackIcon: Snowflake,
  },
];

const PLAN_AUDIENCE: Record<string, string> = {
  'Open Floor': 'For self-guided strength athletes',
  'Performance Club': 'Most chosen · Full classes & recovery',
  'Quarterly Athlete': 'For 12-week structured training blocks',
  'Founders Annual': 'All-access priority & year-round coaching',
};

export function HomeAndPlansView({
  plans,
  loadingPlans,
  authUser,
  authToken,
  onAuthSuccess,
  onPlanActivated,
  onNavigate,
  joinTriggerCount,
}: HomeAndPlansViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [zoneImgErrors, setZoneImgErrors] = useState<Record<string, boolean>>({});

  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('15-06-1995');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [password, setPassword] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Cash'>('UPI');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<JoinReceipt | null>(null);

  useEffect(() => {
    if (plans.length > 0 && selectedPlanId === null) {
      const preferred = plans.find((p) => p.plan_name === 'Performance Club') ?? plans[0];
      setSelectedPlanId(preferred.plan_id);
    }
  }, [plans, selectedPlanId]);

  useEffect(() => {
    if (joinTriggerCount > 0 && plans.length > 0) {
      const preferred = plans.find((p) => p.plan_name === 'Performance Club') ?? plans[0];
      setSelectedPlanId(preferred.plan_id);
    }
  }, [joinTriggerCount, plans]);

  const selectedPlan = plans.find((p) => p.plan_id === selectedPlanId) ?? plans[0] ?? null;
  const isLoggedInCustomer = authUser?.role === 'customer' && Boolean(authToken);

  function openCheckoutForPlan(planId: number) {
    setSelectedPlanId(planId);
    setSubmitError(null);
    setReceipt(null);
    setCheckoutOpen(true);
  }

  async function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      if (isLoggedInCustomer && authToken) {
        const res = await fetch('/api/portal/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            plan_id: selectedPlan.plan_id,
            payment_method: paymentMethod,
          }),
        });
        const body = await res.json();
        if (!res.ok) {
          setSubmitError(body.error || 'Could not activate membership plan.');
          return;
        }
        setReceipt({
          full_name: authUser!.full_name,
          email: authUser!.email,
          plan_name: body.plan_name,
          amount_paid: body.amount_paid,
          start_date: body.start_date,
          end_date: body.end_date,
          transaction_ref: body.transaction_ref,
        });
        onPlanActivated();
        return;
      }

      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          date_of_birth: dob,
          emergency_contact: emergencyContact.trim(),
          password,
          plan_id: selectedPlan.plan_id,
          payment_method: paymentMethod,
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        setSubmitError(body.error || 'Could not complete membership registration.');
        return;
      }

      onAuthSuccess(body.token as string, body.user as AuthUser);
      setReceipt({
        full_name: body.user.full_name,
        email: body.user.email,
        plan_name: body.receipt.plan_name,
        amount_paid: body.receipt.amount_paid,
        start_date: body.receipt.start_date,
        end_date: body.receipt.end_date,
        transaction_ref: body.receipt.transaction_ref,
      });
    } catch {
      setSubmitError('Network error while processing enrollment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-stone-50 text-zinc-950">
      {/* 1. Hero Section — Asymmetric Editorial Split */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="text-xs font-medium tracking-wide text-zinc-500">
                  100 Feet Rd, Indiranagar, Bengaluru · Open Daily 05:00–23:00
                </p>
                <h1
                  className="mt-4 font-display font-bold uppercase tracking-tight text-zinc-950 leading-[0.96] text-balance"
                  style={{ fontSize: 'clamp(2.75rem, 4.8vw, 4.25rem)' }}
                >
                  Built for Serious Strength &amp; Engine Work.
                </h1>
                <p className="mt-6 max-w-md text-base leading-relaxed text-zinc-600">
                  Calibrated competition racks, coach-led small-group conditioning, and Nordic
                  contrast recovery under one roof in Indiranagar. Capped membership keeps every
                  platform ready when you walk in.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('membership-plans')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-2 rounded bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                  >
                    Compare Memberships
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('classes')}
                    className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-zinc-800 hover:text-orange-600 transition-colors whitespace-nowrap shrink-0"
                  >
                    Browse Class Schedule
                  </button>
                </div>
              </div>

              <div className="mt-10 border-t border-zinc-200 pt-6">
                <p className="text-xs text-zinc-500">
                  Already a member?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate(isLoggedInCustomer ? 'portal' : 'auth')}
                    className="font-semibold text-zinc-900 underline underline-offset-4 hover:text-orange-600"
                  >
                    {isLoggedInCustomer
                      ? 'Open your Member Portal'
                      : 'Sign in to check in, book classes, or view receipts'}
                  </button>
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[320px] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-900">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE}
                    alt="IRONPULSE ATHLETICS strength floor with Olympic squat racks, walnut platforms, and sled turf"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[360px] flex-col items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-800 p-8 text-center text-zinc-200">
                    <Dumbbell className="h-10 w-10 text-orange-500" aria-hidden="true" />
                    <p className="mt-3 font-display text-2xl font-bold uppercase tracking-tight">
                      IRONPULSE ATHLETICS · Indiranagar Flagship
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/30 to-transparent p-6">
                  <p className="text-xs font-medium text-zinc-200">
                    Main Training Hall · 12 Calibrated Platforms · 35m Indoor Sled Turf
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Quantified Proof Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-zinc-200 pt-8 lg:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                18,500 sq ft
              </div>
              <div className="mt-1 text-xs text-zinc-500">Single-level concrete training hall</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                12 Racks
              </div>
              <div className="mt-1 text-xs text-zinc-500">Competition Olympic &amp; power bays</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                6–12 Cap
              </div>
              <div className="mt-1 text-xs text-zinc-500">Strict class limit enforced live</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums">
                90°C / 7°C
              </div>
              <div className="mt-1 text-xs text-zinc-500">Cedar sauna &amp; basalt plunge suite</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Facility Zones — Asymmetric Bento Grid */}
      <section className="mx-auto max-w-[1280px] px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950 sm:text-4xl">
            Three Purpose-Built Training Environments
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            Every square foot is organized by modality so heavy barbell sessions, high-output erg
            intervals, and thermal recovery never collide.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {FACILITY_ZONES.map((zone) => {
            const FallbackIcon = zone.fallbackIcon;
            const isWideRecovery = zone.spanClass === 'lg:col-span-3';
            return (
              <article
                key={zone.title}
                className={`overflow-hidden rounded-lg border border-zinc-200 bg-white ${zone.spanClass} ${
                  isWideRecovery ? 'grid grid-cols-1 lg:grid-cols-12' : 'flex flex-col'
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-zinc-900 ${
                    isWideRecovery ? 'lg:col-span-7 min-h-[260px]' : 'aspect-[4/3]'
                  }`}
                >
                  {!zoneImgErrors[zone.title] ? (
                    <img
                      src={zone.image}
                      alt={zone.alt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setZoneImgErrors((prev) => ({ ...prev, [zone.title]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-[220px] flex-col items-center justify-center bg-zinc-900 p-6 text-zinc-300">
                      <FallbackIcon className="h-8 w-8 text-orange-500" aria-hidden="true" />
                      <span className="mt-2 font-display text-lg uppercase">{zone.title}</span>
                    </div>
                  )}
                </div>

                <div
                  className={`flex flex-col justify-between p-6 ${
                    isWideRecovery ? 'lg:col-span-5 lg:p-8' : 'flex-1'
                  }`}
                >
                  <div>
                    <p className="text-xs font-medium text-zinc-500">{zone.spec}</p>
                    <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950">
                      {zone.index} {zone.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-600">{zone.summary}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Dynamic Membership Tiers in INR */}
      <section id="membership-plans" className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-zinc-950 sm:text-4xl">
                Transparent Membership Tiers (INR)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                No initiation gimmicks or hidden annual facility surcharges. Select a tier to
                create your member account, activate your plan, and receive an instant INR receipt.
              </p>
            </div>
            <p className="text-xs text-zinc-500">
              All memberships include locker service, towel program, and digital check-in.
            </p>
          </div>

          {loadingPlans ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-[340px] rounded-lg border border-zinc-200 bg-stone-50 p-6 animate-pulse"
                />
              ))}
            </div>
          ) : plans.length === 0 ? (
            <div className="mt-10 rounded-lg border border-zinc-200 bg-stone-50 p-10 text-center">
              <p className="text-sm font-medium text-zinc-900">
                Membership tiers are currently unavailable.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Please refresh the page in a moment to reload club pricing.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {plans.map((plan) => {
                const isFeatured = plan.plan_name === 'Performance Club';
                const dailyRate = Math.round(plan.price / plan.duration_days);
                const audience = PLAN_AUDIENCE[plan.plan_name] ?? `${plan.duration_days}-day club pass`;

                return (
                  <div
                    key={plan.plan_id}
                    className={`flex flex-col justify-between rounded-lg border p-6 transition-colors ${
                      isFeatured
                        ? 'border-zinc-950 bg-zinc-950 text-white'
                        : 'border-zinc-200 bg-stone-50 text-zinc-950'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-xs font-medium ${
                          isFeatured ? 'text-orange-400' : 'text-zinc-500'
                        }`}
                      >
                        {audience}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight">
                        {plan.plan_name}
                      </h3>

                      <div className="mt-5 flex items-baseline gap-2">
                        <span className="font-mono text-3xl font-semibold tabular-nums">
                          {formatINR(plan.price)}
                        </span>
                        <span
                          className={`text-xs tabular-nums ${
                            isFeatured ? 'text-zinc-400' : 'text-zinc-500'
                          }`}
                        >
                          / {plan.duration_days} days
                        </span>
                      </div>
                      <p
                        className={`mt-1 font-mono text-xs tabular-nums ${
                          isFeatured ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {formatINR(dailyRate)} per day
                      </p>

                      <p
                        className={`mt-5 border-t pt-5 text-sm leading-relaxed ${
                          isFeatured
                            ? 'border-zinc-800 text-zinc-300'
                            : 'border-zinc-200 text-zinc-600'
                        }`}
                      >
                        {plan.description}
                      </p>

                      <dl
                        className={`mt-5 space-y-2 border-t pt-4 text-xs ${
                          isFeatured ? 'border-zinc-800' : 'border-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <dt className={isFeatured ? 'text-zinc-400' : 'text-zinc-500'}>
                            Term Length
                          </dt>
                          <dd className="font-mono font-medium tabular-nums">
                            {plan.duration_days} days
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className={isFeatured ? 'text-zinc-400' : 'text-zinc-500'}>
                            1-on-1 Coaching
                          </dt>
                          <dd className="font-mono font-medium tabular-nums">
                            {plan.personal_training_sessions > 0
                              ? `${plan.personal_training_sessions} sessions`
                              : 'Add-on available'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className={isFeatured ? 'text-zinc-400' : 'text-zinc-500'}>
                            Open Floor Hours
                          </dt>
                          <dd className="font-mono font-medium tabular-nums">05:00–23:00</dd>
                        </div>
                      </dl>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCheckoutForPlan(plan.plan_id)}
                      className={`mt-8 w-full rounded px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                        isFeatured
                          ? 'bg-orange-600 text-white hover:bg-orange-500'
                          : 'bg-zinc-950 text-white hover:bg-zinc-800'
                      }`}
                    >
                      {isLoggedInCustomer ? `Switch to ${plan.plan_name}` : `Join ${plan.plan_name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Join Now / Activate Plan Checkout Modal */}
      {checkoutOpen && selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  {isLoggedInCustomer ? 'Account Subscription Update' : 'New Member Account & Enrollment'}
                </p>
                <h3
                  id="join-modal-title"
                  className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-zinc-950"
                >
                  {receipt
                    ? 'Membership Activated'
                    : isLoggedInCustomer
                      ? `Activate ${selectedPlan.plan_name}`
                      : `Join ${selectedPlan.plan_name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close enrollment dialog"
                className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {receipt ? (
              <div className="mt-6 space-y-6">
                <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">
                      Welcome to IRONPULSE ATHLETICS, {receipt.full_name}.
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                      Your membership and INR payment have been recorded. You are signed in and can
                      now reserve class slots or view your portal.
                    </p>
                  </div>
                </div>

                <dl className="divide-y divide-zinc-200 border-y border-zinc-200 text-sm">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-zinc-500">Plan</dt>
                    <dd className="font-medium text-zinc-950">{receipt.plan_name}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-zinc-500">Member Email</dt>
                    <dd className="font-mono text-xs text-zinc-900">{receipt.email}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-zinc-500">Active Period</dt>
                    <dd className="font-mono text-xs tabular-nums text-zinc-900">
                      {receipt.start_date} to {receipt.end_date}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-zinc-500">Amount Charged</dt>
                    <dd className="font-mono font-semibold tabular-nums text-zinc-950">
                      {formatINR(receipt.amount_paid)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-zinc-500">Receipt Reference</dt>
                    <dd className="font-mono text-xs text-zinc-900">{receipt.transaction_ref}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      onNavigate('classes');
                    }}
                    className="rounded border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
                  >
                    Book First Class
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      onNavigate('portal');
                    }}
                    className="rounded bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-500 whitespace-nowrap shrink-0"
                  >
                    Open My Portal
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleJoinSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="join-plan" className="block text-xs font-medium text-zinc-700">
                    Membership Tier
                  </label>
                  <select
                    id="join-plan"
                    value={selectedPlan.plan_id}
                    onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                    className="mt-1.5 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.plan_name} — {formatINR(p.price)} ({p.duration_days} days)
                      </option>
                    ))}
                  </select>
                </div>

                {!isLoggedInCustomer && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="join-name" className="block text-xs font-medium text-zinc-700">
                          Full Name
                        </label>
                        <input
                          id="join-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Sharma"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="join-email" className="block text-xs font-medium text-zinc-700">
                          Email Address
                        </label>
                        <input
                          id="join-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="aarav.sharma@example.com"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="join-phone" className="block text-xs font-medium text-zinc-700">
                          Mobile Number
                        </label>
                        <input
                          id="join-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98450 12345"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="join-dob" className="block text-xs font-medium text-zinc-700">
                          Date of Birth (DD-MM-YYYY)
                        </label>
                        <input
                          id="join-dob"
                          type="text"
                          inputMode="numeric"
                          required
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          placeholder="DD-MM-YYYY"
                          pattern="\d{2}-\d{2}-\d{4}"
                          title="Enter date in DD-MM-YYYY format"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-950 tabular-nums focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="join-emergency"
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Emergency Contact
                        </label>
                        <input
                          id="join-emergency"
                          type="text"
                          required
                          value={emergencyContact}
                          onChange={(e) => setEmergencyContact(e.target.value)}
                          placeholder="Meera Sharma (+91 98450 54321)"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="join-password"
                          className="block text-xs font-medium text-zinc-700"
                        >
                          Portal Password (min 6 chars)
                        </label>
                        <input
                          id="join-password"
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Create password"
                          className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <span className="block text-xs font-medium text-zinc-700">Payment Method</span>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {(['UPI', 'Card', 'NetBanking', 'Cash'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`rounded border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          paymentMethod === method
                            ? 'border-zinc-950 bg-zinc-950 text-white'
                            : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  >
                    {submitError}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
                  <div>
                    <div className="text-xs text-zinc-500">Total Due Today</div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-zinc-950">
                      {formatINR(selectedPlan.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                      className="rounded border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-50 whitespace-nowrap"
                    >
                      {submitting
                        ? 'Activating...'
                        : isLoggedInCustomer
                          ? 'Confirm Plan Change'
                          : 'Create Account & Join'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

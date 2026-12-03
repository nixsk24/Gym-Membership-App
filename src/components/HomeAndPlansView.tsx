import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Dumbbell, ShieldCheck } from 'lucide-react';
import type { MemberProfile, MembershipPlan } from '../types';
import heroImg from '../assets/images/hero_ironpulse_gym_1796270293127.jpg';
import strengthImg from '../assets/images/zone_strength_barbell_1796270293364.jpg';
import turfImg from '../assets/images/zone_conditioning_turf_1796270293850.jpg';
import saunaImg from '../assets/images/zone_recovery_sauna_1796270294117.jpg';

interface HomeAndPlansViewProps {
  onJoined: (member: MemberProfile) => void;
  onNavigateClasses: () => void;
  focusCheckoutSignal: number;
}

const FACILITY_ZONES = [
  {
    index: '01',
    title: 'Olympic Barbell & Rack Floor',
    meta: '12 Calibrated Platforms · Eleiko Competition Steel · Velocity Trackers',
    description:
      'Eight competition oak platforms paired with matte-black power racks, calibrated kilogram discs, and overhead bar-path sensors.',
    image: strengthImg,
    alt: 'Olympic lifting platforms with calibrated steel plates at IronPulse Athletics',
  },
  {
    index: '02',
    title: 'Sprint Turf & Engine Lab',
    meta: '40m Sprint Track · Prowler Sleds · Concept2 & Wattbike Fleet',
    description:
      'Dedicated indoor sprint lane, heavy sleds, competition kettlebells, and ergometers built for threshold intervals and Hyrox prep.',
    image: turfImg,
    alt: 'Indoor black sprint turf track with sleds and kettlebells',
  },
  {
    index: '03',
    title: 'Contrast Recovery Suite',
    meta: '190°F Cedar Infrared Sauna · 39°F Cold Plunge · Force-Plate Lab',
    description:
      'Post-session parasympathetic reset featuring full-spectrum cedar saunas, twin stainless cold plunges, and travertine seating.',
    image: saunaImg,
    alt: 'Cedar infrared sauna and stainless cold plunge recovery suite',
  },
];

export const HomeAndPlansView: React.FC<HomeAndPlansViewProps> = ({
  onJoined,
  onNavigateClasses,
  focusCheckoutSignal,
}) => {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<number>(2);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'ach' | 'apple_pay'>('card');
  const [autoRenew, setAutoRenew] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    member: MemberProfile;
    receipt_code: string;
    amount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/plans')
      .then((res) => res.json())
      .then((data: MembershipPlan[]) => {
        if (!active) return;
        setPlans(data);
        const featured = data.find((p) => p.is_featured) ?? data[0];
        if (featured) setSelectedPlanId(featured.plan_id);
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to load membership plans.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (focusCheckoutSignal > 0) {
      const el = document.getElementById('membership-checkout');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusCheckoutSignal]);

  const selectedPlan = plans.find((p) => p.plan_id === selectedPlanId) ?? plans[0];

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!fullName.trim() || !email.includes('@') || !phone.trim()) {
      setErrorMsg('Please enter your full name, a valid email address, and phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          emergency_contact: emergencyContact || phone,
          plan_id: selectedPlanId,
          payment_method: paymentMethod,
          auto_renew: autoRenew,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Enrollment failed.');
      }
      setReceipt(data);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-24 pb-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="relative min-h-[560px] lg:min-h-[640px] flex items-end">
          <div className="absolute inset-0 bg-[#14161A]">
            <img
              src={heroImg}
              alt="IronPulse Athletics strength floor with squat racks and ambient lighting"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0D] via-[#0A0B0D]/65 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0D]/90 via-[#0A0B0D]/45 to-transparent" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-16 lg:py-24">
            <div className="max-w-2xl space-y-6">
              <p className="text-xs font-medium tracking-wider text-amber-400">
                San Francisco Flagship · 18,400 sq ft Training Floor · Open 24/7
              </p>
              <h1
                className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl leading-[0.98]"
                style={{ textWrap: 'balance' }}
              >
                Strength engineered for measurable output.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-zinc-300">
                Calibrated barbell platforms, coach-led metabolic conditioning, and contrast recovery
                suites under one roof. No overcrowding, no long-term lock-in traps.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#membership-plans"
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  Choose Membership Tier
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={onNavigateClasses}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  View Class Schedule
                </button>
              </div>
            </div>

            {/* Proof Metrics Strip adjacent to Hero */}
            <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">12</p>
                <p className="mt-1 text-xs text-zinc-400">Eleiko Lifting Platforms</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">14 max</p>
                <p className="mt-1 text-xs text-zinc-400">Capped Studio Class Size</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">39°F / 190°F</p>
                <p className="mt-1 text-xs text-zinc-400">Cold Plunge &amp; Cedar Sauna</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">24/7</p>
                <p className="mt-1 text-xs text-zinc-400">Digital Portal &amp; NFC Entry</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Facility Zones (Asymmetric Editorial Grid) */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-amber-400">Training Architecture</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Three specialized performance zones
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Every square foot is zoned by energy system so heavy barbell sets, turf sprints, and
            recovery protocols never compete for floor space.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {FACILITY_ZONES.map((zone, idx) => (
            <article
              key={zone.index}
              className={`group overflow-hidden rounded-xl border border-white/10 bg-[#14161A] ${
                idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3'
              } flex flex-col`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1C1F26]">
                <img
                  src={zone.image}
                  alt={zone.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14161A] via-transparent to-transparent" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-xs text-zinc-400">{zone.meta}</p>
                  <h3 className="mt-2 font-display text-2xl font-bold text-white">
                    {zone.index}. {zone.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">{zone.description}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Membership Plans & Checkout */}
      <section id="membership-plans" className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-amber-400">Membership Tiers</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Transparent access with instant activation
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Select a plan below to activate your club pass immediately. All memberships include
            digital portal check-in and booking access.
          </p>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-xl border border-white/10 bg-[#14161A]" />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const isSelected = plan.plan_id === selectedPlanId;
              return (
                <div
                  key={plan.plan_id}
                  className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                    isSelected
                      ? 'border-amber-500 bg-[#181B20]'
                      : 'border-white/10 bg-[#14161A] hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-zinc-400">{plan.plan_code}</span>
                      {plan.is_featured && (
                        <span className="font-medium text-amber-400">Most Popular</span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-bold text-white">
                      {plan.plan_name}
                    </h3>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                        ${plan.monthly_price.toLocaleString()}
                      </span>
                      <span className="text-xs text-zinc-400">
                        / {plan.duration_days === 365 ? 'year' : '30 days'}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-400">{plan.description}</p>

                    <dl className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-zinc-400">Floor Access</dt>
                        <dd className="text-right font-medium text-zinc-200">
                          {plan.access_level.split('+')[0].trim()}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-zinc-400">Studio Classes</dt>
                        <dd className="font-mono text-zinc-200 tabular-nums">
                          {plan.class_credits_per_month >= 99
                            ? 'Unlimited'
                            : `${plan.class_credits_per_month} / month`}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-zinc-400">Guest Passes</dt>
                        <dd className="font-mono text-zinc-200 tabular-nums">
                          {plan.guest_passes_per_month} / month
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlanId(plan.plan_id);
                      setReceipt(null);
                      document.getElementById('membership-checkout')?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      });
                    }}
                    className={`mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                        : 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    {isSelected ? 'Selected for Checkout' : 'Select Plan'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Join Now Checkout Panel */}
        <div
          id="membership-checkout"
          className="mt-12 rounded-xl border border-white/10 bg-[#14161A] p-6 sm:p-10"
        >
          {receipt ? (
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <Check className="h-4 w-4" />
                  <span>Membership Activated · Receipt {receipt.receipt_code}</span>
                </div>
                <h3 className="font-display text-3xl font-bold text-white">
                  Welcome to IronPulse, {receipt.member.full_name}
                </h3>
                <p className="text-sm text-zinc-400">
                  Plan: {receipt.member.plan_name} · Paid{' '}
                  <span className="font-mono text-zinc-200 tabular-nums">
                    ${receipt.amount.toFixed(2)}
                  </span>{' '}
                  · Active through{' '}
                  <span className="font-mono text-zinc-200 tabular-nums">
                    {receipt.member.end_date}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onJoined(receipt.member)}
                  className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 whitespace-nowrap"
                >
                  Open My Member Portal
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 whitespace-nowrap"
                >
                  Enroll Another Member
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
                  <Dumbbell className="h-4 w-4" />
                  <span>Instant Member Activation</span>
                </div>
                <h3 className="font-display text-3xl font-bold text-white">
                  Complete your enrollment
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Your subscription and payment receipt are recorded atomically. Once enrolled,
                  use your email in the Member Portal for instant digital floor entry or class
                  booking.
                </p>
                {selectedPlan && (
                  <div className="border-t border-white/10 pt-4 space-y-1.5">
                    <p className="text-xs text-zinc-400">Selected Tier</p>
                    <p className="text-lg font-semibold text-white">
                      {selectedPlan.plan_name} —{' '}
                      <span className="font-mono text-amber-400 tabular-nums">
                        ${selectedPlan.monthly_price.toFixed(2)}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-400">{selectedPlan.access_level}</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-name">
                    Full Name
                  </label>
                  <input
                    id="join-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-email">
                    Email Address
                  </label>
                  <input
                    id="join-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex.rivera@example.com"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-phone">
                    Phone Number
                  </label>
                  <input
                    id="join-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(415) 555-0188"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-emergency">
                    Emergency Contact
                  </label>
                  <input
                    id="join-emergency"
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Sam Rivera · (415) 555-0199"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-plan">
                    Membership Plan
                  </label>
                  <select
                    id="join-plan"
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.plan_name} (${p.monthly_price})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300" htmlFor="join-method">
                    Payment Method
                  </label>
                  <select
                    id="join-method"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as 'card' | 'ach' | 'apple_pay')
                    }
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="card">Credit / Debit Card</option>
                    <option value="apple_pay">Apple Pay</option>
                    <option value="ach">ACH Bank Transfer</option>
                  </select>
                </div>

                <div className="sm:col-span-2 flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoRenew}
                      onChange={(e) => setAutoRenew(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-[#0A0B0D] accent-amber-500"
                    />
                    <span>Enable automatic cycle renewal</span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {submitting
                      ? 'Activating Membership...'
                      : `Activate Membership · $${selectedPlan ? selectedPlan.monthly_price : ''}`}
                  </button>
                </div>

                {errorMsg && (
                  <p className="sm:col-span-2 text-sm text-red-400" role="alert">
                    {errorMsg}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ShieldCheck, UserPlus } from 'lucide-react';
import type { AuthUser, MembershipPlan, SitePage } from '../types.ts';
import { formatINR } from '../utils/currency.ts';

interface AuthViewProps {
  mode: 'customer' | 'staff';
  plans: MembershipPlan[];
  initialTab?: 'signin' | 'signup';
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onNavigate: (page: SitePage) => void;
}

export function AuthView({
  mode,
  plans,
  initialTab = 'signin',
  onAuthSuccess,
  onNavigate,
}: AuthViewProps) {
  const [tab, setTab] = useState<'signin' | 'signup'>(initialTab);

  // Sign In state (shared between customer sign-in & staff login)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Customer Sign Up state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('15-05-1996');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    plans[1]?.plan_id ? String(plans[1].plan_id) : plans[0]?.plan_id ? String(plans[0].plan_id) : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking' | 'Cash'>('UPI');
  const [signupBusy, setSignupBusy] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);

  useEffect(() => {
    setLoginError(null);
    setSignupError(null);
    setLoginEmail('');
    setLoginPassword('');
  }, [mode]);

  useEffect(() => {
    if (plans.length > 0 && !selectedPlanId) {
      const preferred = plans.find((p) => p.plan_name === 'Performance Club') ?? plans[0];
      setSelectedPlanId(String(preferred.plan_id));
    }
  }, [plans, selectedPlanId]);

  const chosenPlan = plans.find((p) => String(p.plan_id) === selectedPlanId) ?? null;

  async function submitLogin(emailVal: string, passwordVal: string) {
    setLoginBusy(true);
    setLoginError(null);
    const endpoint = mode === 'staff' ? '/api/auth/staff-login' : '/api/auth/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal.trim(), password: passwordVal }),
      });
      const body = await res.json();
      if (!res.ok) {
        setLoginError(body.error || 'Authentication failed. Check your credentials.');
        return;
      }
      onAuthSuccess(body.token as string, body.user as AuthUser);
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  }

  function handleLoginForm(e: FormEvent) {
    e.preventDefault();
    void submitLogin(loginEmail, loginPassword);
  }

  async function handleSignupForm(e: FormEvent) {
    e.preventDefault();
    setSignupBusy(true);
    setSignupError(null);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: signupEmail.trim(),
          phone: phone.trim(),
          date_of_birth: dob,
          emergency_contact: emergencyContact.trim(),
          password: signupPassword,
          plan_id: selectedPlanId ? Number(selectedPlanId) : null,
          payment_method: paymentMethod,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setSignupError(body.error || 'Unable to create member account.');
        return;
      }
      onAuthSuccess(body.token as string, body.user as AuthUser);
    } catch {
      setSignupError('Network error while creating your account. Please try again.');
    } finally {
      setSignupBusy(false);
    }
  }

  // STAFF LOGIN MODE (No Staff Sign Up anywhere)
  if (mode === 'staff') {
    return (
      <div className="mx-auto max-w-[1280px] px-6 py-12">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Club Home
          </button>

          <div className="mt-4 rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <ShieldCheck className="h-4 w-4 text-zinc-900" aria-hidden="true" />
              Internal Club Administration
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-zinc-950">
              Staff Login
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600">
              Sign in with an authorized club staff account to view revenue, member stats, active
              coaches, and floor attendance.
            </p>

            <form onSubmit={handleLoginForm} className="mt-6 space-y-4">
              <div>
                <label htmlFor="staff-email" className="block text-xs font-medium text-zinc-700">
                  Staff Email
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="staff@ironpulse.club"
                  className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="staff-password" className="block text-xs font-medium text-zinc-700">
                  Password
                </label>
                <input
                  id="staff-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full rounded bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {loginBusy ? 'Verifying...' : 'Sign In to Staff Console'}
              </button>
            </form>

            <div className="mt-6 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-500">
              Looking for your personal workout schedule?{' '}
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="font-semibold text-zinc-900 underline underline-offset-4 hover:text-orange-600"
              >
                Member Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CUSTOMER SIGN IN / SIGN UP PAGE
  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Editorial Column */}
        <div className="flex flex-col justify-between rounded-lg border border-zinc-200 bg-zinc-950 p-8 text-white lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-orange-400">IRONPULSE ATHLETICS · Bengaluru</p>
            <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight leading-[0.98]">
              {tab === 'signin'
                ? 'Member Sign In & Training Access.'
                : 'Create Your Member Account.'}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">
              Access your personal registration profile, active subscription plan in INR, reserved
              class timing slots, and club check-in attendance logs.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-zinc-800 pt-6">
            <div className="text-xs font-medium text-zinc-200">
              Open Daily · 05:00–23:00 · 100 Feet Rd, Indiranagar
            </div>
            <p className="text-xs text-zinc-400">
              All memberships are billed in Indian Rupees (INR) with instant UPI, Card, or
              NetBanking confirmation.
            </p>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="rounded-lg border border-zinc-200 bg-white p-8 shadow-sm lg:col-span-7">
          {/* Tab Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setSignupError(null);
              }}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                tab === 'signin'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setLoginError(null);
              }}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                tab === 'signup'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Create Account (Sign Up)
            </button>
          </div>

          {tab === 'signin' ? (
            <form onSubmit={handleLoginForm} className="mt-6 space-y-5">
              <div>
                <label htmlFor="member-login-email" className="block text-xs font-medium text-zinc-700">
                  Registered Email Address
                </label>
                <input
                  id="member-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="member-login-password"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Password
                </label>
                <input
                  id="member-login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2.5 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full rounded bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-50"
              >
                {loginBusy ? 'Signing In...' : 'Sign In to My Portal'}
              </button>

              <p className="text-center text-xs text-zinc-500">
                New to IRONPULSE ATHLETICS?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="font-semibold text-zinc-900 underline underline-offset-4 hover:text-orange-600"
                >
                  Create a new member account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignupForm} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-medium text-zinc-700">
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-zinc-700">
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="aarav.sharma@example.com"
                    className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="signup-phone" className="block text-xs font-medium text-zinc-700">
                    Mobile Number
                  </label>
                  <input
                    id="signup-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 12345"
                    className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="signup-dob" className="block text-xs font-medium text-zinc-700">
                    Date of Birth (DD-MM-YYYY)
                  </label>
                  <input
                    id="signup-dob"
                    type="text"
                    inputMode="numeric"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    placeholder="DD-MM-YYYY"
                    pattern="\d{2}-\d{2}-\d{4}"
                    title="Enter date in DD-MM-YYYY format"
                    className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="signup-emergency"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Emergency Contact
                  </label>
                  <input
                    id="signup-emergency"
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
                    htmlFor="signup-password"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Account Password (min 6 chars)
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    required
                    minLength={6}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Create a password"
                    className="mt-1.5 w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-zinc-200 pt-4">
                <label htmlFor="signup-plan" className="block text-xs font-medium text-zinc-700">
                  Starting Membership Plan (INR)
                </label>
                <select
                  id="signup-plan"
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="mt-1.5 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
                >
                  {plans.map((plan) => (
                    <option key={plan.plan_id} value={plan.plan_id}>
                      {plan.plan_name} — {formatINR(plan.price)} ({plan.duration_days} days)
                    </option>
                  ))}
                  <option value="">Register profile first (choose plan later)</option>
                </select>
              </div>

              {chosenPlan && (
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
              )}

              {signupError && (
                <p
                  role="alert"
                  className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {signupError}
                </p>
              )}

              <div className="flex flex-col gap-3 border-t border-zinc-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs text-zinc-500">
                    {chosenPlan ? 'Total Payable Today' : 'Registration Fee'}
                  </div>
                  <div className="font-mono text-xl font-semibold tabular-nums text-zinc-950">
                    {chosenPlan ? formatINR(chosenPlan.price) : formatINR(0)}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={signupBusy}
                  className="inline-flex items-center justify-center gap-2 rounded bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-50 whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {signupBusy ? 'Creating Account...' : 'Create Member Account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

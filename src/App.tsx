import { useCallback, useEffect, useState } from 'react';
import type {
  AuthUser,
  MembershipPlan,
  SitePage,
  TrainerProfile,
  WorkoutSession,
} from './types.ts';
import { HomeAndPlansView } from './components/HomeAndPlansView.tsx';
import { TrainersAndClassesView } from './components/TrainersAndClassesView.tsx';
import { MemberPortalView } from './components/MemberPortalView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AuthView } from './components/AuthView.tsx';

export default function App() {
  const [page, setPage] = useState<SitePage>('home');
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [joinTriggerCount, setJoinTriggerCount] = useState(0);

  // Authentication state held strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [pRes, tRes, sRes] = await Promise.all([
        fetch('/api/plans'),
        fetch('/api/trainers'),
        fetch('/api/sessions'),
      ]);
      if (pRes.ok) setPlans(await pRes.json());
      if (tRes.ok) setTrainers(await tRes.json());
      if (sRes.ok) setSessions(await sRes.json());
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  function handleAuthSuccess(token: string, user: AuthUser) {
    setAuthToken(token);
    setAuthUser(user);
    void loadPublicData();
    if (user.role === 'staff') {
      setPage('admin');
    } else {
      setPage('portal');
    }
  }

  function handleSignOut() {
    setAuthToken(null);
    setAuthUser(null);
    setPage('home');
  }

  function handleJoinClubCta() {
    setPage('home');
    setJoinTriggerCount((c) => c + 1);
    setTimeout(() => {
      document.getElementById('membership-plans')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  const navItems: Array<{ id: SitePage; label: string }> = [
    { id: 'home', label: 'Home & Plans' },
    { id: 'classes', label: 'Trainers & Classes' },
    ...(authUser?.role === 'customer'
      ? [{ id: 'portal' as const, label: 'My Portal' }]
      : authUser?.role === 'staff'
        ? [{ id: 'admin' as const, label: 'Admin Dashboard' }]
        : [{ id: 'auth' as const, label: 'Sign In / Sign Up' }]),
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-950 flex flex-col">
      {/* 3-Zone Top Navigation Bar with Separate Corner Staff Login */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6 px-6 py-3.5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setPage('home')}
            className="font-display text-xl font-bold uppercase tracking-tight text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            IRONPULSE ATHLETICS
          </button>

          {/* Zone 2: Single-Line Navigation Links */}
          <nav aria-label="Main Navigation" className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-orange-600 text-zinc-950'
                      : 'border-transparent text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action & Separate Corner Staff Login Link */}
          <div className="flex items-center gap-4 shrink-0">
            {authUser ? (
              <>
                <span className="hidden sm:inline text-xs font-medium text-zinc-600 whitespace-nowrap">
                  {authUser.full_name} ·{' '}
                  <span className="text-zinc-950 font-semibold">
                    {authUser.role === 'staff' ? authUser.staff_title || 'Staff' : 'Member'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-900 hover:border-zinc-950 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleJoinClubCta}
                  className="rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Join Club
                </button>
                <button
                  type="button"
                  onClick={() => setPage('staff-login')}
                  className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    page === 'staff-login'
                      ? 'text-zinc-950 underline underline-offset-4'
                      : 'text-zinc-500 hover:text-zinc-950'
                  }`}
                >
                  Staff Login
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {page === 'home' && (
          <HomeAndPlansView
            plans={plans}
            loadingPlans={loadingPublic}
            authUser={authUser}
            authToken={authToken}
            onAuthSuccess={(token, user) => {
              setAuthToken(token);
              setAuthUser(user);
              void loadPublicData();
            }}
            onPlanActivated={() => void loadPublicData()}
            onNavigate={setPage}
            joinTriggerCount={joinTriggerCount}
          />
        )}

        {page === 'classes' && (
          <TrainersAndClassesView
            trainers={trainers}
            sessions={sessions}
            loading={loadingPublic}
            authUser={authUser}
            authToken={authToken}
            onSessionBooked={() => void loadPublicData()}
            onNavigate={setPage}
          />
        )}

        {page === 'auth' && (
          <AuthView
            mode="customer"
            plans={plans}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={setPage}
          />
        )}

        {page === 'staff-login' && (
          <AuthView
            mode="staff"
            plans={plans}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={setPage}
          />
        )}

        {page === 'portal' &&
          (authUser?.role === 'customer' && authToken ? (
            <MemberPortalView
              authToken={authToken}
              plans={plans}
              onPortalAction={() => void loadPublicData()}
              onNavigate={setPage}
            />
          ) : (
            <AuthView
              mode="customer"
              plans={plans}
              onAuthSuccess={handleAuthSuccess}
              onNavigate={setPage}
            />
          ))}

        {page === 'admin' &&
          (authUser?.role === 'staff' && authToken ? (
            <AdminDashboardView
              authToken={authToken}
              authUser={authUser}
              plans={plans}
              onDataMutated={() => void loadPublicData()}
            />
          ) : (
            <AuthView
              mode="staff"
              plans={plans}
              onAuthSuccess={handleAuthSuccess}
              onNavigate={setPage}
            />
          ))}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-medium text-zinc-700">
            IRONPULSE ATHLETICS · 100 Feet Rd, Indiranagar, Bengaluru · Open Daily 05:00–23:00 ·
            All Plans in INR (₹)
          </div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setPage('home')} className="hover:text-zinc-900">
              Membership Plans
            </button>
            <button type="button" onClick={() => setPage('classes')} className="hover:text-zinc-900">
              Class Schedule
            </button>
            <button
              type="button"
              onClick={() => setPage(authUser?.role === 'customer' ? 'portal' : 'auth')}
              className="hover:text-zinc-900"
            >
              Member Portal
            </button>
            {!authUser && (
              <button
                type="button"
                onClick={() => setPage('staff-login')}
                className="hover:text-zinc-900"
              >
                Staff Login
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

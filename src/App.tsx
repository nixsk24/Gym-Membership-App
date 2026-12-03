import { useCallback, useEffect, useState } from 'react';
import type { MembershipPlan, SitePage, TrainerProfile, WorkoutSession } from './types.ts';
import { HomeAndPlansView } from './components/HomeAndPlansView.tsx';
import { TrainersAndClassesView } from './components/TrainersAndClassesView.tsx';
import { MemberPortalView } from './components/MemberPortalView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';

export default function App() {
  const [page, setPage] = useState<SitePage>('home');
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [portalEmail, setPortalEmail] = useState('');
  const [joinTriggerCount, setJoinTriggerCount] = useState(0);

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
    { id: 'portal', label: 'Member Portal' },
    { id: 'admin', label: 'Staff Admin' },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-950 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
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

          {/* Zone 3: Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleJoinClubCta}
              className="rounded bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
            >
              Join Club
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {page === 'home' && (
          <HomeAndPlansView
            plans={plans}
            loadingPlans={loadingPublic}
            onJoinSuccess={(email) => {
              setPortalEmail(email);
              void loadPublicData();
            }}
            onNavigate={setPage}
            joinTriggerCount={joinTriggerCount}
          />
        )}

        {page === 'classes' && (
          <TrainersAndClassesView
            trainers={trainers}
            sessions={sessions}
            loading={loadingPublic}
            defaultMemberEmail={portalEmail}
            onSessionBooked={() => void loadPublicData()}
          />
        )}

        {page === 'portal' && (
          <MemberPortalView
            initialEmail={portalEmail}
            onPortalAction={() => void loadPublicData()}
          />
        )}

        {page === 'admin' && (
          <AdminDashboardView
            plans={plans}
            onDataMutated={() => void loadPublicData()}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-medium text-zinc-700">
            IRONPULSE ATHLETICS · 740 Brannan St, San Francisco · Open Daily 05:00–23:00
          </div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setPage('home')} className="hover:text-zinc-900">
              Membership Plans
            </button>
            <button type="button" onClick={() => setPage('classes')} className="hover:text-zinc-900">
              Class Schedule
            </button>
            <button type="button" onClick={() => setPage('portal')} className="hover:text-zinc-900">
              Member Portal
            </button>
            <button type="button" onClick={() => setPage('admin')} className="hover:text-zinc-900">
              Staff Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

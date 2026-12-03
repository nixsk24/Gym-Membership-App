import { useState } from 'react';
import { HomeAndPlansView } from './components/HomeAndPlansView';
import { TrainersAndClassesView } from './components/TrainersAndClassesView';
import { MemberPortalView } from './components/MemberPortalView';
import { AdminDashboardView } from './components/AdminDashboardView';
import type { MemberProfile } from './types';

type AppTab = 'home' | 'classes' | 'portal' | 'admin';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeMemberEmail, setActiveMemberEmail] = useState('jordan.mercer@example.com');
  const [focusCheckoutSignal, setFocusCheckoutSignal] = useState(0);

  const handleJoined = (member: MemberProfile) => {
    setActiveMemberEmail(member.email);
    setActiveTab('portal');
  };

  const handleJoinClick = () => {
    setActiveTab('home');
    setFocusCheckoutSignal((s) => s + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0D] text-zinc-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0B0D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors"
          >
            IRONPULSE ATHLETICS
          </button>

          {/* Zone 2: Concise Single-Line Text Nav Links */}
          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
            {[
              { id: 'home', label: 'Home & Plans' },
              { id: 'classes', label: 'Trainers & Classes' },
              { id: 'portal', label: 'Member Portal' },
              { id: 'admin', label: 'Staff Console' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as AppTab)}
                className={`border-b-2 pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-amber-500 text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleJoinClick}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Join Club
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeAndPlansView
            onJoined={handleJoined}
            onNavigateClasses={() => setActiveTab('classes')}
            focusCheckoutSignal={focusCheckoutSignal}
          />
        )}
        {activeTab === 'classes' && (
          <TrainersAndClassesView activeMemberEmail={activeMemberEmail} />
        )}
        {activeTab === 'portal' && (
          <MemberPortalView
            initialEmail={activeMemberEmail}
            onEmailChange={(email) => setActiveMemberEmail(email)}
          />
        )}
        {activeTab === 'admin' && <AdminDashboardView />}
      </main>

      <footer className="border-t border-white/10 bg-[#0A0B0D]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-6 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>IronPulse Athletics · 440 Townsend St, San Francisco · Open 24/7</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setActiveTab('home')} className="hover:text-zinc-300">
              Memberships
            </button>
            <button type="button" onClick={() => setActiveTab('classes')} className="hover:text-zinc-300">
              Classes
            </button>
            <button type="button" onClick={() => setActiveTab('portal')} className="hover:text-zinc-300">
              Member Portal
            </button>
            <button type="button" onClick={() => setActiveTab('admin')} className="hover:text-zinc-300">
              Staff Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

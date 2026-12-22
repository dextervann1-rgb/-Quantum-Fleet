import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Cloud,
  Gift,
  GraduationCap,
  Infinity as InfinityIcon,
  LogIn,
  LogOut,
  Play,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { computeCommanderRating, sanitizeCallsign } from '../game/cloud';
import { APP_ICON_URL, COMMANDER_MEDALS, GameMode, PlayerProfile } from '../game/types';
import { getTodayDateKey, rankTitle, xpForNextRank } from '../game/storage';

interface TitleScreenProps {
  profile: PlayerProfile;
  selectedMode: GameMode;
  canClaimDaily: boolean;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSelectMode: (mode: GameMode) => void;
  onPlay: () => void;
  onStartQuickIntro: () => void;
  onStartTutorial: () => void;
  onClaimDaily: () => void;
  onOpenModal: (modal: 'upgrades' | 'stats' | 'howto' | 'settings' | 'weapons' | 'leaderboard') => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  selectedMode,
  canClaimDaily,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  onSelectMode,
  onPlay,
  onStartQuickIntro,
  onStartTutorial,
  onClaimDaily,
  onOpenModal,
}) => {
  const [iconBroken, setIconBroken] = useState(false);
  const commanderRating = computeCommanderRating(profile);
  const nextXp = xpForNextRank(profile.rank);
  const xpPct = Math.min(100, Math.round((profile.xp / nextXp) * 100));
  const today = getTodayDateKey();
  const dailyBest = profile.dailyBestDate === today ? profile.dailyBestScore : 0;
  const dailyDoneToday = profile.dailyCompletedDate === today;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(4,7,17,0.12) 0%, rgba(4,7,17,0.58) 65%, rgba(4,7,17,0.88) 100%)',
        }}
      />

      {/* Top Commander Telemetry Strip */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-cyan-400/45 bg-[#071022] shadow-[0_0_24px_rgba(34,211,238,0.28)]">
            {!iconBroken ? (
              <img
                src={APP_ICON_URL}
                alt="Quantum's Elite Fleet Emblem"
                referrerPolicy="no-referrer"
                onError={() => setIconBroken(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 64 64" className="h-full w-full p-1.5" aria-hidden="true">
                <circle cx="32" cy="32" r="24" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
                <polygon points="32,8 50,48 32,39 14,48" fill="#38bdf8" />
              </svg>
            )}
          </div>
          <div>
            <div className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/90">
              Rank {profile.rank} · {rankTitle(profile.rank)}
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-300">
              <div className="h-1.5 w-32 overflow-hidden bg-slate-800/90">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-slate-300">
                {profile.xp} / {nextXp} XP
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tracking-wide text-slate-300">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-num">
            <span className="uppercase text-slate-400">Rating</span>
            <span className="text-sm font-bold text-amber-300">{commanderRating.toLocaleString()}</span>
            <span className="text-slate-600">·</span>
            <span className="uppercase text-slate-400">
              {selectedMode === 'endless' ? 'Endless' : selectedMode === 'daily' ? 'Daily' : 'Best'}
            </span>
            <span className="text-sm font-bold text-cyan-300">
              {(selectedMode === 'endless'
                ? profile.endlessHighScore
                : selectedMode === 'daily'
                  ? dailyBest
                  : profile.highScore
              ).toLocaleString()}
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="hidden uppercase text-slate-400 sm:inline">Sectors</span>
            <span className="hidden text-sm font-bold text-fuchsia-300 sm:inline">{profile.clearedSectors.length}/5</span>
            <span className="hidden text-slate-600 md:inline">·</span>
            <span className="hidden uppercase text-slate-400 md:inline">Medals</span>
            <span className="hidden text-sm font-bold text-amber-300 md:inline">
              {profile.unlockedMedals.length}/{COMMANDER_MEDALS.length}
            </span>
          </div>

          {canClaimDaily && (
            <button
              type="button"
              onClick={onClaimDaily}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-500/30"
            >
              <Gift className="h-3.5 w-3.5" />
              Daily +1 PT
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-1.5">
              <span
                title="Cloud Save Synced across devices"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1.5 font-display text-[11px] font-bold text-emerald-200"
              >
                <Cloud className="h-3.5 w-3.5 text-emerald-300" />
                <span className="max-w-[110px] truncate">{sanitizeCallsign(user)}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="qf-btn rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-rose-400 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-cyan-100 hover:border-cyan-300 disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {authBusy ? 'Syncing...' : 'Cloud Sign-In'}
            </button>
          )}
        </div>
      </header>

      {/* Center Hero Lockup, Mode Selector & Primary CTA */}
      <main className="pointer-events-auto mx-auto flex max-w-2xl flex-col items-center text-center">
        <div className="mb-3 flex items-center gap-2.5 text-cyan-300/90">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-cyan-400/80" />
          <span className="font-display text-[11px] font-semibold uppercase tracking-[0.34em]">
            3D Neon Tactical Armada
          </span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-cyan-400/80" />
        </div>

        <h1 className="font-display text-4xl font-extrabold tracking-[0.08em] text-white drop-shadow-[0_4px_28px_rgba(34,211,238,0.45)] sm:text-6xl lg:text-7xl">
          QUANTUM&apos;S{' '}
          <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-fuchsia-400 bg-clip-text text-transparent">
            ELITE FLEET
          </span>
        </h1>

        <p className="mt-3 max-w-xl text-sm font-medium tracking-wide text-slate-200/90 sm:text-base">
          Command 5 dynamic cosmic sectors, track live tactical bonus directives, counter-block pulsing enemy target locks, and outmaneuver an adaptive armada.
        </p>

        {/* Operation Mode Selector */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-cyan-500/25 bg-[#050b18]/90 p-1">
          <button
            type="button"
            onClick={() => onSelectMode('standard')}
            className={`qf-btn flex items-center gap-2 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
              selectedMode === 'standard'
                ? 'border border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                : 'border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Tactical Campaign
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('endless')}
            className={`qf-btn flex items-center gap-2 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
              selectedMode === 'endless'
                ? 'border border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200'
                : 'border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <InfinityIcon className="h-3.5 w-3.5" />
            Endless Surge (+15%)
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('daily')}
            className={`qf-btn flex items-center gap-2 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
              selectedMode === 'daily'
                ? 'border border-amber-400/75 bg-amber-500/20 text-amber-200'
                : 'border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Daily Op (+30%{dailyDoneToday ? ' · Cleared' : ' · +2 PT'})
          </button>
        </div>

        {/* Single Dominant CTA */}
        <div className="mt-5 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={!profile.tutorialSeen ? onStartQuickIntro : onPlay}
            className="qf-btn group relative flex items-center gap-3 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-600 px-10 py-3.5 font-display text-base font-extrabold uppercase tracking-[0.15em] text-white shadow-[0_0_36px_rgba(34,211,238,0.45)] hover:shadow-[0_0_48px_rgba(232,121,249,0.55)] sm:text-lg"
          >
            <Play className="h-5 w-5 fill-current" />
            {!profile.tutorialSeen
              ? 'Play · 3-Step Live Intro'
              : selectedMode === 'endless'
                ? 'Endless Surge Briefing'
                : selectedMode === 'daily'
                  ? 'Daily Tactical Op Briefing'
                  : 'Mission Briefing'}
          </button>

          {!profile.tutorialSeen && (
            <button
              type="button"
              onClick={onPlay}
              className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300/90 hover:text-white hover:underline"
            >
              Skip Intro → Open Mission Briefing
            </button>
          )}

          {/* Secondary Utility Row */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('leaderboard')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg border-amber-400/45 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-amber-200 hover:border-amber-300"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              Leaderboard
            </button>
            <button
              type="button"
              onClick={onStartTutorial}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-emerald-200 hover:border-emerald-400/60"
            >
              <GraduationCap className="h-3.5 w-3.5 text-emerald-300" />
              Flight School
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('upgrades')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-100 hover:border-cyan-400/60"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Upgrades
              {profile.upgradePoints > 0 && (
                <span className="font-mono-num text-amber-300">({profile.upgradePoints})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('stats')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-100 hover:border-cyan-400/60"
            >
              <BarChart3 className="h-3.5 w-3.5 text-cyan-300" />
              Records
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('weapons')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-100 hover:border-cyan-400/60"
            >
              <Swords className="h-3.5 w-3.5 text-rose-300" />
              Weapons
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('howto')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-100 hover:border-cyan-400/60"
            >
              <BookOpen className="h-3.5 w-3.5 text-fuchsia-300" />
              Guide
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-100 hover:border-cyan-400/60"
            >
              <Settings className="h-3.5 w-3.5 text-slate-300" />
              Settings
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Control Hint & Vann Family Ventures LLC Legal Footer */}
      <footer className="pointer-events-auto flex flex-col items-center justify-between gap-2 border-t border-cyan-500/15 pt-3 text-[11px] text-slate-400 sm:flex-row">
        <div className="flex items-center gap-2 font-medium tracking-wide text-slate-300/85">
          <Award className="h-3.5 w-3.5 text-cyan-400" />
          <span>Tap Bottom Grid to drop blocks &amp; place ships · Tap Top Grid to hunt hidden enemy warships</span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <Shield className="h-3.5 w-3.5 text-cyan-500/80" />
          <span>© {new Date().getFullYear()} Vann Family Ventures LLC. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Cloud, Infinity as InfinityIcon, LogIn, RefreshCw, Swords, Trophy, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { LeaderboardEntry, fetchLeaderboard } from '../game/cloud';
import { getTodayDateKey } from '../game/storage';
import { GameMode, getSectorConfig, getSkillTierConfig } from '../game/types';

interface LeaderboardModalProps {
  initialMode?: GameMode;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onClose: () => void;
}

const MODE_TABS: Array<{ id: GameMode; label: string; icon: typeof Swords; accent: string }> = [
  { id: 'standard', label: 'Campaign', icon: Swords, accent: 'border-cyan-400 bg-cyan-500/20 text-cyan-200' },
  { id: 'endless', label: 'Endless Surge', icon: InfinityIcon, accent: 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200' },
  { id: 'daily', label: 'Daily Op', icon: Calendar, accent: 'border-amber-400 bg-amber-500/20 text-amber-200' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  initialMode = 'standard',
  user,
  authBusy,
  onSignIn,
  onClose,
}) => {
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (targetMode: GameMode) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLeaderboard(targetMode, 25);
      const today = getTodayDateKey();
      const filtered =
        targetMode === 'daily'
          ? data.filter((r) => r.dateKey === today)
          : data;
      setRows(filtered);
    } catch {
      setError('Could not load global standings right now. Tap Refresh to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(mode);
  }, [load, mode]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050e]/85 p-4">
      <div className="qf-surface-strong flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl">
        <div className="flex items-center justify-between border-b border-cyan-500/20 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-white sm:text-xl">
                Global Fleet Standings
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Top 25 Commanders ranked by Score &amp; Fleet Combat Rating
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void load(mode)}
              disabled={loading}
              aria-label="Refresh standings"
              className="qf-btn rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-cyan-300 hover:border-cyan-400 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close leaderboard"
              className="qf-btn rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="qf-scroll overflow-y-auto px-5 py-4 sm:px-6">
          {!user && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-cyan-400/40 bg-cyan-950/30 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <Cloud className="h-4 w-4 shrink-0 text-cyan-300" />
                <span>Sign in with Google to sync upgrades across devices and post your high scores globally.</span>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="qf-btn flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-300/75 bg-gradient-to-r from-cyan-500 to-sky-600 px-3 py-1.5 font-display text-[11px] font-extrabold uppercase tracking-wider text-white disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                {authBusy ? 'Connecting...' : 'Sign In'}
              </button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap gap-1.5 border-b border-cyan-500/20 pb-3">
            {MODE_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMode(t.id)}
                  className={`qf-btn flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider ${
                    mode === t.id
                      ? t.accent
                      : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="py-12 text-center font-display text-xs uppercase tracking-widest text-slate-400">
              Scanning Global Fleet Telemetry...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-6 text-center text-xs text-rose-200">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-cyan-500/20 bg-[#081022] px-5 py-8 text-center">
              <Trophy className="mx-auto h-8 w-8 text-amber-300/70" />
              <div className="mt-2 font-display text-sm font-bold uppercase tracking-wider text-white">
                No {mode === 'daily' ? "Today's Daily Op" : mode} Records Yet
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Sign in with Google and complete a match to claim the #1 Commander spot!
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {rows.map((entry, idx) => {
                const isSelf = Boolean(user && entry.uid === user.uid);
                const sector = getSectorConfig(entry.sectorId);
                const tier = getSkillTierConfig(entry.skillTier);
                return (
                  <div
                    key={entry.uid}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                      isSelf
                        ? 'border-cyan-400/75 bg-cyan-500/15'
                        : idx === 0
                          ? 'border-amber-400/55 bg-amber-500/10'
                          : 'border-slate-800 bg-[#070e1d]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-7 text-center font-mono-num text-sm font-extrabold ${
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                              ? 'text-slate-200'
                              : idx === 2
                                ? 'text-orange-300'
                                : 'text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {entry.callsign}
                          </span>
                          {isSelf && (
                            <span className="font-display text-[10px] font-bold uppercase text-cyan-300">
                              (You)
                            </span>
                          )}
                          <span className="font-mono-num text-[10px] text-slate-400">
                            Rk {entry.rank}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono-num text-[10px] text-slate-400">
                          <span style={{ color: sector.accent }}>{sector.code}</span>
                          <span>·</span>
                          <span style={{ color: tier.accent }}>{tier.name}</span>
                          <span>·</span>
                          <span>C{entry.cycle}</span>
                          <span>·</span>
                          <span>{entry.maxCombo}× Combo</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <div className="font-mono-num text-sm font-extrabold text-white">
                          {entry.score.toLocaleString()}
                        </div>
                        <div className="font-mono-num text-[10px] text-cyan-300">
                          CR {entry.rating.toLocaleString()}
                        </div>
                      </div>
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border font-display text-xs font-extrabold ${
                          entry.grade === 'S+' || entry.grade === 'S'
                            ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                            : entry.grade === 'A'
                              ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                              : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {entry.grade}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

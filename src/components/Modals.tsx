import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  GraduationCap,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  MAX_UPGRADE_LEVEL,
  META_UPGRADE_LIST,
  exportProfileJson,
  getTodayDateKey,
  importProfileJson,
  rankTitle,
  upgradeCostForNextLevel,
  xpForNextRank,
} from '../game/storage';
import {
  COMMANDER_MEDALS,
  GameSettings,
  HudSnapshot,
  PlayerProfile,
  SECTORS,
  SectorId,
  SynergyPerk,
  UpgradeLevels,
  getSectorConfig,
  getSkillTierConfig,
} from '../game/types';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050e]/80 p-4">
    <div className={`qf-surface-strong flex max-h-[88vh] w-full flex-col rounded-2xl ${maxWidth}`}>
      <div className="flex items-center justify-between border-b border-cyan-500/20 px-6 py-4">
        <div>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-[0.12em] text-white">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="qf-btn rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="qf-scroll overflow-y-auto px-6 py-5">{children}</div>
    </div>
  </div>
);

export const PauseModal: React.FC<{
  onResume: () => void;
  onRestart: () => void;
  onWeapons: () => void;
  onStartTutorial?: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}> = ({ onResume, onRestart, onWeapons, onStartTutorial, onSettings, onMainMenu }) => (
  <ModalShell title="Command Paused" subtitle="Quantum's Elite Fleet tactical simulation suspended" maxWidth="max-w-md">
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={onResume}
        className="qf-btn flex items-center justify-center gap-2 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-500 to-sky-600 py-3 font-display text-sm font-extrabold uppercase tracking-widest text-white"
      >
        <Play className="h-4 w-4 fill-current" />
        Resume Command
      </button>
      <button
        type="button"
        onClick={onWeapons}
        className="qf-btn rounded-xl border border-cyan-500/40 bg-cyan-500/15 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-cyan-200 hover:border-cyan-300"
      >
        Battlefield Weapons Guide (B)
      </button>
      {onStartTutorial && (
        <button
          type="button"
          onClick={onStartTutorial}
          className="qf-btn flex items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-emerald-200 hover:border-emerald-300"
        >
          <GraduationCap className="h-4 w-4" />
          Interactive Flight School
        </button>
      )}
      <button
        type="button"
        onClick={onRestart}
        className="qf-btn rounded-xl border border-cyan-500/30 bg-slate-900 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-cyan-200 hover:border-cyan-400"
      >
        Restart Operation
      </button>
      <button
        type="button"
        onClick={onSettings}
        className="qf-btn rounded-xl border border-slate-700 bg-slate-900 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-slate-200 hover:border-cyan-400"
      >
        Audio &amp; Graphics Settings
      </button>
      <button
        type="button"
        onClick={onMainMenu}
        className="qf-btn rounded-xl border border-rose-500/35 bg-rose-950/35 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-rose-200 hover:border-rose-400"
      >
        Return to Title Screen
      </button>
    </div>
    <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-slate-800 pt-3 text-[11px] text-slate-500">
      <Shield className="h-3.5 w-3.5 text-cyan-500/70" />
      <span>© {new Date().getFullYear()} Vann Family Ventures LLC</span>
    </div>
  </ModalShell>
);

export const PerkDraftModal: React.FC<{
  perks: SynergyPerk[];
  onPick: (id: string) => void;
}> = ({ perks, onPick }) => (
  <ModalShell
    title="Tectonic Synergy Unlocked"
    subtitle="Choose one tactical enhancement for the remainder of this match"
    maxWidth="max-w-3xl"
  >
    <div className="grid gap-3.5 sm:grid-cols-3">
      {perks.map((perk) => (
        <button
          key={perk.id}
          type="button"
          onClick={() => onPick(perk.id)}
          className="qf-btn flex flex-col justify-between rounded-xl border border-cyan-500/30 bg-[#091225] p-4 text-left hover:border-cyan-300"
        >
          <div>
            <div className="font-display text-[11px] font-bold uppercase tracking-widest" style={{ color: perk.accent }}>
              {perk.tag}
            </div>
            <h3 className="mt-1 font-display text-base font-extrabold text-white">{perk.name}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{perk.description}</p>
          </div>
          <div className="mt-4 font-display text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            Activate Synergy →
          </div>
        </button>
      ))}
    </div>
  </ModalShell>
);

export const UpgradesModal: React.FC<{
  profile: PlayerProfile;
  onUpgrade: (key: keyof UpgradeLevels) => void;
  onReset: () => void;
  onClose: () => void;
}> = ({ profile, onUpgrade, onReset, onClose }) => (
  <ModalShell
    title="Fleet Research & Upgrades"
    subtitle={`Admiral Rank ${profile.rank} · ${profile.upgradePoints} Upgrade Point${profile.upgradePoints === 1 ? '' : 's'} Available · Escalating Tier Costs (1–5 PT)`}
    onClose={onClose}
    maxWidth="max-w-3xl"
  >
    <div className="grid gap-3 sm:grid-cols-2">
      {META_UPGRADE_LIST.map((u) => {
        const level = profile.upgrades[u.key];
        const maxed = level >= MAX_UPGRADE_LEVEL;
        const cost = upgradeCostForNextLevel(level);
        const canBuy = !maxed && profile.upgradePoints >= cost;
        return (
          <div
            key={u.key}
            className={`flex flex-col justify-between rounded-xl border bg-[#081022] p-3.5 ${
              maxed ? 'border-amber-400/50' : 'border-cyan-500/20'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-white">{u.name}</span>
                <span className="font-mono-num text-xs font-bold" style={{ color: u.accent }}>
                  LV {level}/{MAX_UPGRADE_LEVEL}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{u.description}</p>
              <div className="mt-2 font-mono-num text-[11px] font-semibold text-cyan-200">{u.perLevel}</div>
              <div
                className={`mt-1 text-[10px] leading-snug ${
                  maxed ? 'font-semibold text-amber-300' : 'text-slate-500'
                }`}
              >
                {u.masteryBonus}
              </div>
              <div className="mt-2.5 flex gap-1">
                {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => (
                  <div
                    key={i}
                    className="h-1.5 flex-1 rounded-xs"
                    style={{
                      backgroundColor: i < level ? u.accent : 'rgba(30,41,59,0.9)',
                    }}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpgrade(u.key)}
              disabled={!canBuy}
              className="qf-btn mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/15 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-100 disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {maxed ? 'Lv5 Mastery Unlocked' : `Upgrade to Lv ${level + 1} (${cost} PT)`}
            </button>
          </div>
        );
      })}
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 pt-4 text-xs text-slate-400">
      <span>
        Earn Upgrade Points from Rank Ups, First Sector Clears (+1 PT), All 3 Bonus Directives (+1 PT), S+ Admiral/Apex Wins &amp; Daily Bonus.
      </span>
      <button
        type="button"
        onClick={onReset}
        className="qf-btn flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-amber-400 hover:text-amber-200"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Refund All
      </button>
    </div>
  </ModalShell>
);

export const StatsModal: React.FC<{
  profile: PlayerProfile;
  onClose: () => void;
}> = ({ profile, onClose }) => {
  const [tab, setTab] = React.useState<'record' | 'medals'>('record');
  const nextXp = xpForNextRank(profile.rank);
  const winRate = profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : 0;
  const today = getTodayDateKey();
  const dailyBest = profile.dailyBestDate === today ? profile.dailyBestScore : 0;

  return (
    <ModalShell
      title="Commander Service Record"
      subtitle={`${rankTitle(profile.rank)} · Rank ${profile.rank} (${profile.xp}/${nextXp} XP) · ${profile.unlockedMedals.length}/${COMMANDER_MEDALS.length} Medals`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="mb-4 flex gap-2 border-b border-cyan-500/20 pb-3">
        <button
          type="button"
          onClick={() => setTab('record')}
          className={`qf-btn rounded-lg border px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider ${
            tab === 'record'
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          Service Record
        </button>
        <button
          type="button"
          onClick={() => setTab('medals')}
          className={`qf-btn flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider ${
            tab === 'medals'
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Commendations ({profile.unlockedMedals.length}/{COMMANDER_MEDALS.length})
        </button>
      </div>

      {tab === 'medals' ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {COMMANDER_MEDALS.map((m) => {
            const unlocked = profile.unlockedMedals.includes(m.id);
            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  unlocked
                    ? 'border-amber-400/50 bg-[#0b1529]'
                    : 'border-slate-800/90 bg-[#060c19] opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: unlocked ? m.accent : '#94a3b8' }}
                    >
                      <Award className="h-3.5 w-3.5" />
                      {m.name}
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-amber-300">
                      {unlocked ? 'EARNED' : `+${m.rewardPt} PT`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">{m.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Campaign Best', value: profile.highScore.toLocaleString(), tone: 'text-cyan-300' },
              { label: 'Endless Best', value: profile.endlessHighScore.toLocaleString(), tone: 'text-fuchsia-300' },
              { label: 'Daily Op Best', value: dailyBest.toLocaleString(), tone: 'text-amber-300' },
              { label: 'Win Rate', value: `${winRate}% (${profile.wins}/${profile.totalMatches})`, tone: 'text-emerald-300' },
              { label: 'Best Combo', value: `${profile.bestCombo}x`, tone: 'text-orange-300' },
              { label: 'Raiders Slain', value: profile.totalKills.toLocaleString(), tone: 'text-rose-300' },
              { label: 'Lines Cleared', value: profile.totalLinesCleared.toLocaleString(), tone: 'text-sky-300' },
              { label: 'Highest Cycle', value: `C${profile.bestCycle}`, tone: 'text-indigo-300' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-cyan-500/20 bg-[#081022] p-3">
                <div className="font-display text-[10px] uppercase tracking-wider text-slate-400">{stat.label}</div>
                <div className={`mt-1 font-mono-num text-base font-bold ${stat.tone}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Sector Conquest Strip */}
          <div className="mt-4 rounded-xl border border-cyan-500/20 bg-[#081022] p-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                Sector Conquest ({profile.clearedSectors.length}/{SECTORS.length})
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">Campaign &amp; Daily Clears</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {SECTORS.map((s) => {
                const done = profile.clearedSectors.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[10px] ${
                      done
                        ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-200'
                        : 'border-slate-800 bg-[#050b18] text-slate-500'
                    }`}
                  >
                    <span className="font-display font-bold">{s.code}</span>
                    {done ? <CheckCircle2 className="h-3 w-3 text-emerald-400" /> : <span>LV {s.skillLevel}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <div className="font-display text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              Recent Match History
            </div>
            {profile.matchHistory.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">No completed operations yet. Launch your fleet to record scores!</p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {profile.matchHistory.map((m) => {
                  const sec = m.sectorId ? getSectorConfig(m.sectorId) : SECTORS[0];
                  const tier = m.skillTier ? getSkillTierConfig(m.skillTier) : null;
                  return (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070e1d] px-3.5 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-display text-sm font-extrabold ${
                            m.grade === 'S+' || m.grade === 'S'
                              ? 'text-amber-300'
                              : m.grade === 'A'
                                ? 'text-cyan-300'
                                : m.grade === 'B'
                                  ? 'text-emerald-300'
                                  : 'text-slate-400'
                          }`}
                        >
                          {m.grade}
                        </span>
                        <span className={m.victory ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>
                          {m.mode === 'endless'
                            ? 'ENDLESS'
                            : m.mode === 'daily'
                              ? m.victory
                                ? 'DAILY WIN'
                                : 'DAILY OP'
                              : m.victory
                                ? 'VICTORY'
                                : 'DEFEAT'}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="font-display text-[10px] font-bold uppercase" style={{ color: sec.accent }}>
                          {sec.code}
                        </span>
                        {tier && (
                          <span className="font-display text-[10px] font-bold uppercase" style={{ color: tier.accent }}>
                            {tier.name}
                          </span>
                        )}
                        <span className="text-slate-600">·</span>
                        <span className="font-mono-num font-bold text-white">{m.score.toLocaleString()} PTS</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-400">
                        <span>C{m.cycle}</span>
                        <span>·</span>
                        <span>{m.maxCombo}x Combo</span>
                        <span>·</span>
                        <span>{m.date}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </ModalShell>
  );
};

export const HowToPlayModal: React.FC<{
  onClose: () => void;
  onStartTutorial?: () => void;
}> = ({ onClose, onStartTutorial }) => {
  const [tab, setTab] = React.useState<'quickstart' | 'buttons' | 'arsenal'>('quickstart');

  return (
    <ModalShell
      title="How to Play — Quick Guide"
      subtitle="Everything you need to know in 3 simple steps"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      {onStartTutorial && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/50 bg-emerald-950/35 px-4 py-3">
          <div>
            <div className="font-display text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Learn by Playing (Recommended)
            </div>
            <p className="mt-0.5 text-xs text-slate-200">
              Try our guided live practice arena — you&apos;ll try each button once and see what happens immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartTutorial}
            className="qf-btn flex shrink-0 items-center gap-2 rounded-lg border border-emerald-300/75 bg-gradient-to-r from-emerald-500 to-cyan-600 px-3.5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-white"
          >
            <GraduationCap className="h-4 w-4" />
            Start Live Tutorial
          </button>
        </div>
      )}

      {/* Simple 3-Tab Switcher */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-cyan-500/20 pb-3">
        {(
          [
            ['quickstart', '1. 30-Sec Quick Start'],
            ['buttons', '2. What Buttons Do'],
            ['arsenal', '3. Ships & Powers'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`qf-btn rounded-lg border px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider ${
              tab === id
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'quickstart' && (
        <div className="space-y-3 text-xs leading-relaxed text-slate-200">
          <div className="rounded-xl border border-rose-500/35 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-extrabold uppercase tracking-wider text-rose-300">
              Step 1 · Attack the TOP Red Grid to Win
            </div>
            <p className="mt-1 text-slate-300">
              4 enemy warships are hidden under the <strong>Top Red Grid</strong> (9 total parts). Tap <strong>Powers → Scan</strong> to reveal where they are hiding, or tap any red tile directly to blast it. <strong>Destroy all 9 enemy ship parts to WIN!</strong>
            </p>
          </div>

          <div className="rounded-xl border border-cyan-500/35 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              Step 2 · Drop Blocks on the BOTTOM Blue Grid
            </div>
            <p className="mt-1 text-slate-300">
              Tap any empty tile on the <strong>Bottom Blue Grid</strong> to move your glowing block, then <strong>tap it a second time</strong> (or press <strong>Drop Block</strong>) to drop it. Dropping blocks earns <strong>Energy (⚡)</strong>, builds higher towers (+15% ship damage), and filling a full row triggers a huge shockwave + free power-up!
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Step 3 · Place Ships &amp; Tap Warning Counters
            </div>
            <p className="mt-1 text-slate-300">
              Spend Energy (⚡) in the <strong>Ships</strong> tab to place warships on your Bottom Blue Grid — <strong>they aim and fire automatically!</strong> Tap any ship to <strong>Upgrade</strong> its weapons or tap a green tile to move it. Whenever a red warning banner appears at the top, just tap <strong>Shield Now</strong> or <strong>Slam Now</strong>!
            </p>
          </div>
        </div>
      )}

      {tab === 'buttons' && (
        <div className="space-y-3 text-xs text-slate-300">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { name: 'Blocks Tab · Spin / Drop Block', does: 'Rotate your glowing block or drop it on the Bottom Blue Grid to earn Energy (⚡) and build high ground.' },
              { name: 'Tap Bottom Grid Twice', does: 'First tap moves the glowing block there; second tap drops it right away!' },
              { name: 'Ships Tab', does: 'Pick a ship, then tap any empty tile on the Bottom Blue Grid to place it. Ships shoot automatically.' },
              { name: 'Upgrade Button', does: 'Tap any ship (or the gold Upgrade button) to evolve its weapon to Level 2 or Level 3.' },
              { name: 'Powers Tab', does: 'Special attacks & shields. Each button shows TOP (enemy grid), BOTTOM (your grid), or NOW (instant).' },
              { name: 'NOVA! (Top-Right)', does: 'Charges as you fight. When it hits 100%, tap it (or press X) to wipe out enemies and shield all ships!' },
              { name: '1× / 0.5× (Top-Right)', does: 'Slows time to half speed so you can react calmly during big enemy waves.' },
              { name: 'Tactics Menu (Top-Right)', does: 'Opens Bonus Goals, Fleet Stance (Attack/Defend), Camera views, Audio mute & Weapons Guide.' },
            ].map((row) => (
              <div
                key={row.name}
                className="rounded-lg border border-cyan-500/20 bg-[#081022] p-3"
              >
                <div className="font-display text-[11px] font-bold uppercase tracking-wide text-cyan-200">
                  {row.name}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-300">{row.does}</p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#060c19] px-3 py-2 text-[11px] text-slate-400">
            <strong className="text-slate-200">Desktop Shortcuts:</strong> WASD/Arrows move block · R spin · Space drop · 1–8 powers · Tab slow-mo · X Nova · V recenter view · Esc cancel/pause.
          </div>
        </div>
      )}

      {tab === 'arsenal' && (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="rounded-xl border border-cyan-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
              Your Auto-Firing Ships (Place on Bottom Blue Grid)
            </div>
            <ul className="mt-1.5 space-y-1">
              <li><strong className="text-white">Fighter (22⚡):</strong> Rapid blaster — great against small fast drones.</li>
              <li><strong className="text-white">Railgun (38⚡):</strong> Long laser that pierces straight through enemy rows.</li>
              <li><strong className="text-white">Mortar (44⚡):</strong> Exploding plasma shells that burn groups of enemies.</li>
              <li><strong className="text-white">Sniper (48⚡):</strong> Jumps over terrain and deals huge bonus damage to Bosses.</li>
              <li><strong className="text-white">Tesla (54⚡):</strong> Chain-lightning that zaps multiple enemies and breaks shields.</li>
              <li><strong className="text-white">Titan (76⚡):</strong> Heavy flagship cannon + auto-shoots incoming asteroids.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
              Special Powers (Where to Tap)
            </div>
            <ul className="mt-1.5 space-y-1">
              <li><strong className="text-rose-300">TOP Grid · Scan &amp; Strike:</strong> Find hidden enemy ships, then blast them (hits refund Energy!).</li>
              <li><strong className="text-cyan-300">BOTTOM Grid · Shield, Freeze &amp; Gravity:</strong> Block red target locks, freeze enemies 80% slower, or pull them together.</li>
              <li><strong className="text-amber-300">ANY Grid · 3×3 Bomb &amp; Ion Beam:</strong> Huge area explosion or full-column laser on either board.</li>
              <li><strong className="text-emerald-300">INSTANT · Boost All:</strong> Shields every ship and boosts fire rate +45% immediately.</li>
            </ul>
          </div>
        </div>
      )}
    </ModalShell>
  );
};

export const SettingsModal: React.FC<{
  settings: GameSettings;
  profile: PlayerProfile;
  onUpdate: (next: GameSettings) => void;
  onImportProfile: (next: PlayerProfile) => void;
  onResetProfile: () => void;
  onClose: () => void;
}> = ({ settings, profile, onUpdate, onImportProfile, onResetProfile, onClose }) => {
  const [dataNotice, setDataNotice] = React.useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    try {
      const json = exportProfileJson(profile);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quantums-elite-fleet-save-${getTodayDateKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDataNotice({ tone: 'ok', text: 'Admiral profile backup downloaded.' });
    } catch {
      setDataNotice({ tone: 'err', text: 'Export failed in this browser context.' });
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importProfileJson(String(reader.result || ''));
      if (res.ok) {
        onImportProfile(res.profile);
        setDataNotice({ tone: 'ok', text: `Loaded Rank ${res.profile.rank} Admiral profile.` });
      } else {
        setDataNotice({ tone: 'err', text: res.error });
      }
    };
    reader.onerror = () => setDataNotice({ tone: 'err', text: 'Failed to read selected file.' });
    reader.readAsText(file);
  };

  return (
    <ModalShell title="Command Settings" subtitle="Audio, visual quality, camera & save management" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-4 text-xs">
        <div>
          <div className="flex items-center justify-between">
            <span className="font-display font-bold uppercase tracking-wider text-slate-200">Master Volume</span>
            <span className="font-mono-num text-cyan-300">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) => onUpdate({ ...settings, masterVolume: Number(e.target.value), muted: false })}
            className="mt-2 w-full accent-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <div>
            <div className="font-display font-bold uppercase tracking-wider text-slate-200">Graphics Quality</div>
            <div className="text-[11px] text-slate-400">High enables HDR bloom &amp; 2× pixel density</div>
          </div>
          <div className="flex gap-1.5">
            {(['high', 'medium'] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onUpdate({ ...settings, quality: q })}
                className={`qf-btn rounded-md border px-3 py-1 font-display text-[11px] font-bold uppercase ${
                  settings.quality === q
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {[
          { key: 'ambientPulse' as const, label: 'Ambient Space Synth', desc: 'Subtle deep sci-fi synth drone during active combat' },
          { key: 'screenShake' as const, label: 'Impact Camera Shake', desc: 'Tactile micro-shake on slams, railguns & strikes' },
          { key: 'autoEngage' as const, label: 'Fleet Auto-Engage', desc: 'Ships automatically lock onto raiders & asteroids' },
          { key: 'autoBuild' as const, label: 'Casual Auto-Build AI', desc: 'Smart solver drops blocks automatically while you command ships & powers' },
          { key: 'tacticalTips' as const, label: 'Tactical Coach Tips', desc: 'Live single-line counter & ordnance callouts above dock' },
          { key: 'cinematicTitle' as const, label: 'Title Screen Orbit', desc: 'Smooth orbital camera sweep over the live arena' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between border-t border-slate-800 pt-3">
            <div>
              <div className="font-display font-bold uppercase tracking-wider text-slate-200">{item.label}</div>
              <div className="text-[11px] text-slate-400">{item.desc}</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, [item.key]: !settings[item.key] })}
              className={`qf-btn rounded-md border px-3 py-1 font-display text-[11px] font-bold uppercase ${
                settings[item.key]
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {settings[item.key] ? 'ON' : 'OFF'}
            </button>
          </div>
        ))}

        {/* Commercial-Grade Admiral Save Data Management */}
        <div className="border-t border-cyan-500/20 pt-3.5">
          <div className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300">
            Admiral Save Data (Rank {profile.rank} · {profile.wins} Wins)
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-slate-900 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-300"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-200 hover:border-cyan-400"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="qf-btn ml-auto flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-950/30 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-rose-300 hover:border-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetProfile();
                  setConfirmReset(false);
                  setDataNotice({ tone: 'ok', text: 'Admiral profile reset to Rank 1.' });
                }}
                className="qf-btn ml-auto rounded-lg border border-rose-400 bg-rose-600/30 px-2.5 py-1.5 font-display text-[11px] font-extrabold uppercase tracking-wider text-white"
              >
                Confirm Wipe
              </button>
            )}
          </div>
          {dataNotice && (
            <div
              className={`mt-2 text-[11px] font-semibold ${
                dataNotice.tone === 'ok' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {dataNotice.text}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onNextSector?: (sectorId: SectorId) => void;
  onBriefing: () => void;
  onPlayAgain: () => void;
  onUpgrades: () => void;
  onLeaderboard?: () => void;
  onMainMenu: () => void;
}> = ({ hud, onNextSector, onBriefing, onPlayAgain, onUpgrades, onLeaderboard, onMainMenu }) => {
  const data = hud.gameOverData;
  if (!data) return null;
  const { victory, reason, breakdown } = data;
  const sector = getSectorConfig(hud.sectorId);
  const tier = getSkillTierConfig(hud.skillTier);
  const completedObj = hud.objectives.filter((o) => o.completed).length;
  const sectorIdx = SECTORS.findIndex((s) => s.id === hud.sectorId);
  const nextSector = victory && hud.mode === 'standard' && sectorIdx >= 0 && sectorIdx < SECTORS.length - 1
    ? SECTORS[sectorIdx + 1]
    : null;

  return (
    <ModalShell
      title={
        victory
          ? hud.mode === 'daily'
            ? 'Daily Op Victory'
            : 'Sector Victory'
          : hud.mode === 'endless'
            ? 'Endless Surge Ended'
            : hud.mode === 'daily'
              ? 'Daily Op Ended'
              : 'Fleet Defeated'
      }
      subtitle={`${sector.code} ${sector.name} · ${tier.name} Tier — ${reason}`}
      maxWidth="max-w-lg"
    >
      <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-[#081226] p-4">
        <div>
          <div className="flex items-center gap-2 font-display text-xs uppercase tracking-widest text-slate-400">
            <Trophy className="h-4 w-4 text-amber-300" />
            Final Arcade Score
            {breakdown.isNewHighScore && <span className="font-bold text-amber-300">· NEW RECORD!</span>}
          </div>
          <div className="mt-1 font-mono-num text-3xl font-extrabold text-white">
            {breakdown.totalScore.toLocaleString()}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-cyan-300">
            <Award className="h-3.5 w-3.5" />
            <span>+{breakdown.xpEarned} XP</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-num text-amber-300">CR {hud.liveRating.toLocaleString()}</span>
            <span className="text-slate-600">·</span>
            <span className="text-fuchsia-300">
              Directives {completedObj}/{hud.objectives.length}
            </span>
          </div>
        </div>

        <div className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15">
          <span className="font-display text-[9px] uppercase tracking-widest text-amber-200">Grade</span>
          <span className="font-display text-3xl font-extrabold text-amber-300">{breakdown.grade}</span>
        </div>
      </div>

      {breakdown.newMedals && breakdown.newMedals.length > 0 && (
        <div className="mt-3 rounded-xl border border-cyan-400/45 bg-cyan-500/10 px-3.5 py-2 text-xs">
          <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
            New Commendations Awarded
          </div>
          <div className="mt-1 flex flex-wrap gap-2">
            {breakdown.newMedals.map((m) => (
              <span
                key={m.id}
                className="flex items-center gap-1 rounded-md border border-cyan-400/35 bg-[#081226] px-2 py-0.5 font-display text-[11px] font-bold"
                style={{ color: m.accent }}
              >
                <Award className="h-3 w-3" />
                {m.name} (+{m.rewardPt} PT)
              </span>
            ))}
          </div>
        </div>
      )}

      {breakdown.bonusPtReasons.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs">
          <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
            Earned Upgrade Points
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-medium text-amber-100">
            {breakdown.bonusPtReasons.map((r, i) => (
              <span key={r}>
                {i > 0 && <span className="mr-2.5 text-amber-400/50">·</span>}
                {r}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
        {[
          { label: 'Combat Score', val: breakdown.combatScore },
          { label: 'Tectonic Sculpting', val: breakdown.tectonicScore },
          { label: 'Obstacles & Counters', val: breakdown.obstacleScore },
          { label: 'Enemy Fleet Hits', val: breakdown.fleetScore },
          { label: 'Bonus Directives', val: breakdown.objectiveScore },
          { label: 'Survival & Cycle Bonus', val: breakdown.survivalBonus },
          { label: 'Counter-Blocks / Mines', val: `${hud.matchStats.blocksCountered} · ${hud.matchStats.minesDetonated}` },
          { label: 'Counters / Max Combo', val: `${hud.matchStats.perfectCounters} · ${hud.maxCombo}x` },
        ].map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#060c1a] px-3 py-2"
          >
            <span className="text-slate-400">{row.label}</span>
            <span className="font-mono-num font-bold text-slate-100">
              {typeof row.val === 'number' ? row.val.toLocaleString() : row.val}
            </span>
          </div>
        ))}
      </div>

      {nextSector && onNextSector && (
        <button
          type="button"
          onClick={() => onNextSector(nextSector.id)}
          className="qf-btn mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/75 bg-gradient-to-r from-emerald-500 via-cyan-500 to-sky-600 py-3 font-display text-xs font-extrabold uppercase tracking-[0.14em] text-white shadow-[0_0_24px_rgba(16,185,129,0.35)] sm:text-sm"
        >
          <span>
            Advance to {nextSector.code}: {nextSector.name}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onBriefing}
          className={`qf-btn flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 font-display text-xs font-extrabold uppercase tracking-wider sm:text-sm ${
            nextSector
              ? 'border-cyan-500/45 bg-slate-900 text-cyan-200 hover:border-cyan-300'
              : 'border-cyan-300/70 bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-white'
          }`}
        >
          <Compass className="h-4 w-4" />
          Mission Briefing
        </button>
        <button
          type="button"
          onClick={onPlayAgain}
          className="qf-btn flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-slate-900 px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-300"
        >
          <Flame className="h-3.5 w-3.5" />
          Redeploy
        </button>
        <button
          type="button"
          onClick={onUpgrades}
          className="qf-btn rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200"
        >
          Upgrades
        </button>
        {onLeaderboard && (
          <button
            type="button"
            onClick={onLeaderboard}
            className="qf-btn flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-200"
          >
            <Trophy className="h-3.5 w-3.5" />
            Standings
          </button>
        )}
        <button
          type="button"
          onClick={onMainMenu}
          className="qf-btn rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-slate-200"
        >
          Title
        </button>
      </div>
    </ModalShell>
  );
};

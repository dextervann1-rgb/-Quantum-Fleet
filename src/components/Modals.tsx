import React from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Flame,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  MAX_UPGRADE_LEVEL,
  META_UPGRADE_LIST,
  rankTitle,
  upgradeCostForNextLevel,
  xpForNextRank,
} from '../game/storage';
import {
  GameSettings,
  HudSnapshot,
  PlayerProfile,
  SECTORS,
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
  onSettings: () => void;
  onMainMenu: () => void;
}> = ({ onResume, onRestart, onSettings, onMainMenu }) => (
  <ModalShell title="Command Paused" subtitle="Quantum Fleet tactical simulation suspended" maxWidth="max-w-md">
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
  const nextXp = xpForNextRank(profile.rank);
  const winRate = profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : 0;

  return (
    <ModalShell
      title="Commander Service Record"
      subtitle={`${rankTitle(profile.rank)} · Rank ${profile.rank} (${profile.xp}/${nextXp} XP)`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Campaign Best', value: profile.highScore.toLocaleString(), tone: 'text-cyan-300' },
          { label: 'Endless Best', value: profile.endlessHighScore.toLocaleString(), tone: 'text-fuchsia-300' },
          { label: 'Best Combo', value: `${profile.bestCombo}x`, tone: 'text-amber-300' },
          { label: 'Win Rate', value: `${winRate}% (${profile.wins}/${profile.totalMatches})`, tone: 'text-emerald-300' },
          { label: 'Asteroids', value: profile.totalAsteroids.toLocaleString(), tone: 'text-orange-300' },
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
          <span className="font-mono-num text-[10px] text-slate-400">Campaign Clears</span>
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
                      {m.mode === 'endless' ? 'ENDLESS' : m.victory ? 'VICTORY' : 'DEFEAT'}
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
    </ModalShell>
  );
};

export const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = React.useState<'overview' | 'controls' | 'ui' | 'arsenal'>('controls');

  return (
    <ModalShell
      title="Quantum Fleet — Controls & Tactical Manual"
      subtitle="Complete reference for controls, HUD buttons, specialized weapons, and defense tactics"
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      {/* Section Tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-cyan-500/20 pb-3">
        {(
          [
            ['controls', 'Controls & Hotkeys'],
            ['ui', 'HUD & Dock Buttons'],
            ['arsenal', 'Ships, Stances & Arsenal'],
            ['overview', 'Gameplay & Victory'],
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

      {tab === 'controls' && (
        <div className="space-y-3 text-xs text-slate-300">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { key: 'W A S D / Arrows', use: 'Move active tetromino terrain piece across the Allied Grid' },
              { key: 'R', use: 'Rotate active tetromino 90° clockwise' },
              { key: 'C', use: 'Hold / Swap current piece into the reserve slot' },
              { key: 'Space', use: 'Hard Slam terrain (raises stacks, stuns raiders, triggers Perfect Counter-Slam on Asteroids)' },
              { key: 'Left Click (Allied Grid)', use: 'Select ship, move selected ship to green hex, deploy vessel, or position tetromino' },
              { key: 'Left Click (Enemy Grid)', use: 'Fire active Ordnance (or quick Orbital Strike if none armed)' },
              { key: 'Left Drag / Scroll', use: 'Orbit & zoom 3D camera manually (Auto-Director yields smoothly)' },
              { key: '1 / 2 / 3', use: 'Arm Quantum Sonar (1), Orbital Strike (2), or Rift Barrage (3)' },
              { key: '4 / 5 / 6', use: 'Trigger Aegis Overdrive (4), arm Cryo Stasis (5), or Aegis Barrier Dome (6)' },
              { key: 'T', use: 'Cycle Tactical Stance: Balanced · Overclock (+DMG/Crit) · Fortify (+Armor/AE)' },
              { key: 'U / F', use: 'Upgrade selected ship to Mk II/III (U) or toggle Focus-Fire +22% DMG (F)' },
              { key: 'X', use: 'Unleash Sovereign Quantum Nova Ultimate at 100% charge (vaporizes hazards, stuns armada, pings 2 hulls)' },
              { key: 'Q / H / M / P', use: 'Cycle Camera (Q) · Toggle Dock (H) · Mute Audio (M) · Pause (P / Esc)' },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-start justify-between gap-3 rounded-lg border border-cyan-500/20 bg-[#081022] px-3 py-2"
              >
                <span className="shrink-0 rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 font-mono-num text-[11px] font-bold text-cyan-200">
                  {row.key}
                </span>
                <span className="text-right text-[11px] leading-snug text-slate-300">{row.use}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'ui' && (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="rounded-xl border border-cyan-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
              Top Bar Telemetry &amp; Utility Buttons
            </div>
            <ul className="mt-1.5 space-y-1.5">
              <li><strong>Telemetry Strip (Top-Left):</strong> Displays Live Score, Combo Multiplier, Aether Energy (AE), Sovereign Carrier Core HP, Cycle/Phase timer, remaining Enemy Warship Hulls, and Tectonic Lines Cleared.</li>
              <li><strong>Stance Button (T):</strong> Cycles between Balanced, Overclock (Assault), and Fortify (Defense) to adapt instantaneously to incoming threats.</li>
              <li><strong>Next Phase Button:</strong> Accelerates the current phase timer immediately and awards +12 bonus AE.</li>
              <li><strong>Intel Button:</strong> Opens the live Enemy Armada Threat tracker (shows which enemy ship buffs are still active), Mission Objectives, and active Synergy Perks.</li>
              <li><strong>Auto Cam Button (Q):</strong> Cycles Auto-Director (automatic smart framing) and fixed tactical camera presets (Overview, Trench, Top, Tactical, Cinematic).</li>
              <li><strong>Help (?), Audio (M), Fullscreen &amp; Pause (P):</strong> Quick access to this manual, sound mute, fullscreen immersion, and pause menu.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-fuchsia-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-fuchsia-300">
              Bottom Command Dock &amp; Selected Ship Bar
            </div>
            <ul className="mt-1.5 space-y-1.5">
              <li><strong>Hide/Show Command Dock (H):</strong> Collapses the bottom dock to maximize the 3D battlefield view.</li>
              <li><strong>Tab 1 — Sculpt &amp; Counter:</strong> Shows Next &amp; Hold piece previews plus Rotate (R), Hold (C), and Slam Terrain (Space) buttons.</li>
              <li><strong>Tab 2 — Specialized Fleet:</strong> Select any of the 5 combat ship classes to deploy onto an open Allied Grid tile using AE.</li>
              <li><strong>Tab 3 — Ordnance &amp; Defense:</strong> Arms all 6 orbital strikes &amp; defensive constructs (Keys 1–6) plus direct camera view buttons.</li>
              <li><strong>Selected Ship Contextual Bar:</strong> Appears when clicking any allied ship—lets you <em>Upgrade to Mk II/III (U)</em>, <em>Repair (18 AE)</em>, or toggle <em>Focus-Fire +22% (F)</em>.</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'arsenal' && (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="rounded-xl border border-cyan-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
              Allied Fleet Classes &amp; Roles
            </div>
            <ul className="mt-1.5 space-y-1.5">
              <li><strong>Sovereign Carrier (HQ):</strong> Anchors Core HP and emits a glowing Carrier Link Aura (+15% fire rate to adjacent vessels).</li>
              <li><strong>Pulse Interceptor (20 AE):</strong> Rapid twin-bolt salvos with +40% bonus damage vs fast Drones &amp; Bombers.</li>
              <li><strong>Railgun Frigate (35 AE):</strong> Fires a line-piercing railgun that penetrates every raider and asteroid along its entire beam.</li>
              <li><strong>Plasma Cruiser (40 AE):</strong> Launches arcing plasma mortars with explosive AoE splash and 3s Plasma Burn DoT.</li>
              <li><strong>Phase Corsair (45 AE):</strong> L-jumps over high terrain, deals +65% DMG vs Bosses/Siege/Asteroids, and applies a +30% Vulnerability Mark.</li>
              <li><strong>Valkyrie Dreadnought (70 AE):</strong> Omni-directional capital ship with heavy twin quantum cannons plus autonomous anti-asteroid Auto-Flak.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
              6-Slot Ordnance &amp; Defensive Constructs
            </div>
            <ul className="mt-1.5 space-y-1.5">
              <li><strong>[1] Quantum Sonar (18 AE):</strong> Scans a 3×3 Enemy Grid sector to reveal hidden warship hulls for bonus precision score.</li>
              <li><strong>[2] Orbital Strike (28 AE):</strong> Precision Enemy Grid beam; direct hull hits refund +12 AE and halve cooldown.</li>
              <li><strong>[3] Rift Barrage (48 AE):</strong> 3×3 saturation bombardment usable on either grid to crush waves, asteroids, or hidden hulls.</li>
              <li><strong>[4] Aegis Overdrive (38 AE):</strong> Instant fleet-wide shields, purges EMP Storms, and boosts fire rate +45%.</li>
              <li><strong>[5] Cryo Stasis Field (30 AE):</strong> Freezes a 3×3 Allied zone, slowing raiders &amp; asteroids by 80% for easy focus fire.</li>
              <li><strong>[6] Aegis Barrier Dome (25 AE):</strong> Places a 12s Hard-Light Shield on a tile that blocks Rift Laser Sweeps, probes &amp; shatters asteroids on impact.</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="rounded-xl border border-cyan-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
              Pre-Match Briefings, 5 Sectors &amp; Competitive Skill Tiers
            </div>
            <p className="mt-1">
              Before each deployment, choose from <strong>5 unique 3D Sectors</strong> (each with its own nebula environment, deep-space landmark, AI doctrine, and Sector Mutator) and <strong>4 Competitive Skill Tiers</strong> (Standard to Apex). Every match loads <strong>3 live HUD Bonus Directives</strong>—complete all 3 in one mission to earn <strong>+1 Bonus Upgrade Point</strong>!
            </p>
          </div>
          <div className="rounded-xl border border-rose-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-rose-300">
              Enemy Target-Block Glow &amp; Counter-Blocking
            </div>
            <p className="mt-1">
              As hostile raiders, asteroids, or orbital target locks close in on an Allied Grid tile, that block emits an accelerating <strong>crimson/amber pulsing glow</strong> with floating holographic target brackets. Drop an <strong>Aegis Barrier Dome [6]</strong> or raise terrain on locked tiles to trigger a <strong>Counter-Block (+350 PTS &amp; +16 AE)</strong>!
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-[#081022] p-3.5">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-amber-300">
              Expanded Battlefield Features &amp; Earned Upgrades
            </div>
            <p className="mt-1">
              Trigger <strong>Volatile Warp Mines</strong> for massive 3×3 chain-explosions, claim <strong>Quantum Shield Pylons</strong> for area shields +30 AE, perch ships on <strong>Quantum Relays</strong> (+1.6 range &amp; remote Carrier Link) or <strong>Nano-Repair Bays</strong> (+0.38 HP/s heal), and master all 10 Research Tracks with escalating 1→5 PT tiers and Lv5 Mastery capstones.
            </p>
          </div>
        </div>
      )}
    </ModalShell>
  );
};

export const SettingsModal: React.FC<{
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}> = ({ settings, onUpdate, onClose }) => (
  <ModalShell title="Command Settings" subtitle="Audio, visual quality, and camera options" onClose={onClose} maxWidth="max-w-md">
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
    </div>
  </ModalShell>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onBriefing: () => void;
  onPlayAgain: () => void;
  onUpgrades: () => void;
  onMainMenu: () => void;
}> = ({ hud, onBriefing, onPlayAgain, onUpgrades, onMainMenu }) => {
  const data = hud.gameOverData;
  if (!data) return null;
  const { victory, reason, breakdown } = data;
  const sector = getSectorConfig(hud.sectorId);
  const tier = getSkillTierConfig(hud.skillTier);
  const completedObj = hud.objectives.filter((o) => o.completed).length;

  return (
    <ModalShell
      title={victory ? 'Sector Victory' : hud.mode === 'endless' ? 'Endless Surge Ended' : 'Fleet Defeated'}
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
            <span>+{breakdown.xpEarned} Admiral XP</span>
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

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onBriefing}
          className="qf-btn flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-500 to-fuchsia-600 py-3 font-display text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm"
        >
          <Compass className="h-4 w-4" />
          Mission Briefing
        </button>
        <button
          type="button"
          onClick={onPlayAgain}
          className="qf-btn flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-slate-900 px-3.5 py-3 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-300"
        >
          <Flame className="h-3.5 w-3.5" />
          Redeploy
        </button>
        <button
          type="button"
          onClick={onUpgrades}
          className="qf-btn rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-3 font-display text-xs font-bold uppercase tracking-wider text-amber-200"
        >
          Upgrades
        </button>
        <button
          type="button"
          onClick={onMainMenu}
          className="qf-btn rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 font-display text-xs font-bold uppercase tracking-wider text-slate-200"
        >
          Title
        </button>
      </div>
    </ModalShell>
  );
};

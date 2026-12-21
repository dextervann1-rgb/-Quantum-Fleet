import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Crosshair,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import { getTodayDateKey } from '../game/storage';
import {
  BriefingPreview,
  GameMode,
  OPENING_DOCTRINES,
  PlayerProfile,
  SECTORS,
  SKILL_TIERS,
  SectorId,
  SkillTier,
  getSectorConfig,
  getSkillTierConfig,
} from '../game/types';

interface BriefingModalProps {
  briefing: BriefingPreview;
  profile: PlayerProfile;
  onUpdate: (patch: {
    mode?: GameMode;
    sectorId?: SectorId;
    skillTier?: SkillTier;
    doctrineId?: string;
    rerollObjectives?: boolean;
  }) => void;
  onLaunch: () => void;
  onOpenUpgrades: () => void;
  onOpenWeapons: () => void;
  onBack: () => void;
}

export const BriefingModal: React.FC<BriefingModalProps> = ({
  briefing,
  profile,
  onUpdate,
  onLaunch,
  onOpenUpgrades,
  onOpenWeapons,
  onBack,
}) => {
  const sector = getSectorConfig(briefing.sectorId);
  const tier = getSkillTierConfig(briefing.skillTier);
  const isSectorCleared = profile.clearedSectors.includes(sector.id);
  const isDaily = briefing.mode === 'daily';
  const dailyClearedToday = profile.dailyCompletedDate === getTodayDateKey();
  const modeBonus = isDaily ? 1.3 : briefing.mode === 'endless' ? 1.15 : 1.0;
  const totalScoreMult = sector.scoreMult * tier.scoreMult * modeBonus;
  const totalXpMult = sector.xpMult * tier.xpMult;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#02050e]/52 p-3 sm:p-5">
      <div className="qf-surface-strong flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl">
        {/* TOP BRIEFING HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/20 px-5 py-3.5 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              <span>Pre-Match Tactical Briefing</span>
              <span className="text-slate-600">·</span>
              <span style={{ color: sector.accent }}>
                {sector.code} · {sector.name}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono-num text-amber-300">
                {totalScoreMult.toFixed(2)}× Score · {totalXpMult.toFixed(2)}× XP
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-lg font-extrabold uppercase tracking-[0.1em] text-white sm:text-xl">
              Mission Deployment &amp; Tactical Directives
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-cyan-500/25 bg-[#050b18] p-1">
              <button
                type="button"
                onClick={() => onUpdate({ mode: 'standard' })}
                className={`qf-btn flex items-center gap-1.5 rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider ${
                  briefing.mode === 'standard'
                    ? 'border border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Swords className="h-3 w-3" />
                Campaign
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ mode: 'endless' })}
                className={`qf-btn flex items-center gap-1.5 rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider ${
                  briefing.mode === 'endless'
                    ? 'border border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <InfinityIcon className="h-3 w-3" />
                Endless +15%
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ mode: 'daily' })}
                className={`qf-btn flex items-center gap-1.5 rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider ${
                  isDaily
                    ? 'border border-amber-400/75 bg-amber-500/20 text-amber-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Calendar className="h-3 w-3" />
                Daily Op +30%
              </button>
            </div>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="qf-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* DAILY TACTICAL CHALLENGE BANNER */}
          {isDaily && briefing.dailyInfo && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/10 px-4 py-3">
              <div>
                <div className="flex items-center gap-2 font-display text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                  <Calendar className="h-3.5 w-3.5" />
                  Daily Tactical Challenge · {briefing.dailyInfo.dateKey}
                </div>
                <div className="mt-0.5 font-display text-sm font-extrabold uppercase tracking-wider text-white">
                  {briefing.dailyInfo.codeName} — {sector.name} ({tier.name})
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono-num text-xs">
                <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 font-bold text-amber-200">
                  +30% Score Mult
                </span>
                <span
                  className={`rounded-md border px-2.5 py-1 font-bold ${
                    dailyClearedToday
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                  }`}
                >
                  {dailyClearedToday ? 'Daily +2 PT Claimed' : 'First Clear: +2 Upgrade PT'}
                </span>
              </div>
            </div>
          )}

          {/* 1. SECTOR SELECTOR (LIVE 3D WORLD SWITCHER) */}
          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                <span>1. Select Combat Sector (Live 3D Backdrop)</span>
                {isDaily && (
                  <span className="flex items-center gap-1 text-[10px] text-amber-300">
                    <Lock className="h-3 w-3" /> Locked for Daily Op
                  </span>
                )}
              </div>
              <div className="font-mono-num text-[11px] text-slate-400">
                Sectors Cleared: <strong className="text-emerald-300">{profile.clearedSectors.length}/{SECTORS.length}</strong>
                <span className="mx-1.5 text-slate-600">·</span>
                First Clear of any Sector grants <strong className="text-amber-300">+1 Upgrade PT</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {SECTORS.map((sec) => {
                const selected = sec.id === briefing.sectorId;
                const cleared = profile.clearedSectors.includes(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    disabled={isDaily && !selected}
                    onClick={() => !isDaily && onUpdate({ sectorId: sec.id })}
                    className={`qf-btn flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-cyan-300 bg-[#0b1830] shadow-[0_0_20px_rgba(34,211,238,0.22)]'
                        : isDaily
                          ? 'border-slate-900 bg-[#050a16]/60 opacity-40'
                          : 'border-slate-800 bg-[#070e1d]/90 hover:border-cyan-500/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-display text-[10px] font-extrabold uppercase tracking-wider"
                          style={{ color: sec.accent }}
                        >
                          {sec.code} · LV {sec.skillLevel}
                        </span>
                        {cleared ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <span className="font-mono-num text-[10px] font-bold text-amber-300">+1 PT</span>
                        )}
                      </div>
                      <div className="mt-1 font-display text-xs font-bold leading-snug text-white">
                        {sec.name}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-slate-400">
                        {sec.mutatorName}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-slate-800/90 pt-1.5 font-mono-num text-[10px]">
                      <span className="text-cyan-300">{sec.scoreMult.toFixed(2)}× Score</span>
                      <span className="text-slate-400">Rank {sec.recommendedRank}+</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. TWO-COLUMN TACTICAL INTELLIGENCE & BONUS DIRECTIVES */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* LEFT COLUMN: SKILL TIER + TACTICAL INTELLIGENCE + ARMADA MANIFEST */}
            <div className="space-y-3.5 lg:col-span-6">
              {/* Competitive Skill Tier */}
              <div className="rounded-xl border border-cyan-500/20 bg-[#070f20] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                    2. Competitive Skill Tier
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    Enemy HP {Math.round(sector.enemyHpMult * tier.enemyHpMult * 100)}% · Tempo{' '}
                    {Math.round(sector.enemySpeedMult * tier.enemySpeedMult * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SKILL_TIERS.map((t) => {
                    const active = t.id === briefing.skillTier;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isDaily && !active}
                        onClick={() => !isDaily && onUpdate({ skillTier: t.id })}
                        className={`qf-btn flex flex-col items-start rounded-lg border px-2.5 py-2 text-left ${
                          active
                            ? 'border-cyan-300 bg-cyan-500/15'
                            : isDaily
                              ? 'border-slate-900 bg-[#050a16]/50 opacity-40'
                              : 'border-slate-800 bg-[#050a16] hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="font-display text-xs font-extrabold uppercase tracking-wider"
                          style={{ color: t.accent }}
                        >
                          {t.name}
                        </span>
                        <span className="mt-0.5 font-mono-num text-[10px] font-semibold text-slate-300">
                          {t.scoreMult.toFixed(2)}× PTS
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 text-[11px] text-slate-400">
                  <strong style={{ color: tier.accent }}>{tier.name}:</strong> {tier.subtitle}.
                  {(tier.id === 'admiral' || tier.id === 'apex') && (
                    <span className="text-amber-300"> S/S+ Victory awards +1 Bonus Upgrade PT!</span>
                  )}
                </div>
              </div>

              {/* Tactical Sector Intelligence */}
              <div className="rounded-xl border border-cyan-500/20 bg-[#070f20] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                    Tactical Intelligence · {sector.aiDoctrine}
                  </span>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {isSectorCleared ? 'SECTOR CLEARED' : 'FIRST CLEAR BONUS ACTIVE'}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-200">{sector.tacticalBrief}</p>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-amber-500/25 bg-[#0a1020] p-2.5">
                    <div className="font-display text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Sector Mutator · {sector.mutatorName}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">{sector.mutatorDesc}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-[#0a1020] p-2.5">
                    <div className="font-display text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Counter-Tactics Advisory
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">{sector.counterAdvice}</p>
                  </div>
                </div>

                {/* Enemy Warship Threat Manifest */}
                <div className="mt-3 border-t border-cyan-500/15 pt-2.5">
                  <div className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-rose-300">
                    Hostile Armada Signatures (Hidden on Upper Grid)
                  </div>
                  <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
                    {briefing.warshipBlueprint.map((ship) => (
                      <div
                        key={ship.name}
                        className="rounded-lg border border-rose-500/20 bg-[#120714] px-2.5 py-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-white">
                          <span className="truncate">{ship.name}</span>
                          <span className="font-mono-num text-rose-300">{ship.length}H</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-rose-200/80">{ship.roleBonus}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: DYNAMIC HUD BONUS OBJECTIVES + OPENING DOCTRINE */}
            <div className="space-y-3.5 lg:col-span-6">
              {/* Dynamic HUD Bonus Objectives */}
              <div className="rounded-xl border border-cyan-500/25 bg-[#070f20] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-fuchsia-300">
                    <Target className="h-3.5 w-3.5" />
                    3. HUD Bonus Directives (3 Active)
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdate({ rerollObjectives: true })}
                    className="qf-btn flex items-center gap-1 rounded-md border border-cyan-500/35 bg-slate-900 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-300"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reroll Directives
                  </button>
                </div>

                <p className="mt-1 text-[11px] text-slate-400">
                  Tracked live on your HUD during combat. Complete all 3 directives in one operation for{' '}
                  <strong className="text-amber-300">+1 Bonus Upgrade Point</strong>!
                </p>

                <div className="mt-2.5 space-y-2">
                  {briefing.objectives.map((obj, idx) => (
                    <div
                      key={obj.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-cyan-500/20 bg-[#091429] px-3 py-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
                          <span className="font-display text-xs font-bold text-white">
                            Directive {idx + 1}: {obj.label}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{obj.detail}</div>
                      </div>
                      <div className="shrink-0 text-right font-mono-num text-[10px] leading-relaxed">
                        <div className="font-bold text-cyan-300">+{obj.rewardAe} AE</div>
                        <div className="text-amber-300">+{obj.rewardScore} PTS</div>
                        <div className="text-fuchsia-300">+{obj.rewardXp} XP</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Opening Tactical Doctrine */}
              <div className="rounded-xl border border-cyan-500/20 bg-[#070f20] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                  <Zap className="h-3.5 w-3.5" />
                  4. Opening Tactical Doctrine
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {OPENING_DOCTRINES.map((doc) => {
                    const selected = doc.id === briefing.doctrineId;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => onUpdate({ doctrineId: doc.id })}
                        className={`qf-btn flex flex-col justify-between rounded-lg border p-2.5 text-left ${
                          selected
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-slate-800 bg-[#050b18] hover:border-cyan-500/45'
                        }`}
                      >
                        <div>
                          <div
                            className="font-display text-[10px] font-extrabold uppercase tracking-wider"
                            style={{ color: doc.accent }}
                          >
                            {doc.tag}
                          </div>
                          <div className="mt-1 font-display text-xs font-bold text-white">{doc.name}</div>
                          <p className="mt-1 text-[10px] leading-snug text-slate-400">{doc.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM LAUNCH BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cyan-500/20 bg-[#050b18]/95 px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-cyan-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Title
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-amber-200 hover:border-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Research Lab
              {profile.upgradePoints > 0 && (
                <span className="font-mono-num text-white">({profile.upgradePoints} PT)</span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenWeapons}
              className="qf-btn flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-300"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Weapons Guide
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 text-[11px] text-slate-400 md:flex">
              <Shield className="h-3.5 w-3.5 text-cyan-500/75" />
              <span>Watch crimson pulsing target blocks to counter-block enemy strikes</span>
            </div>

            <button
              type="button"
              onClick={onLaunch}
              className="qf-btn flex items-center gap-2.5 rounded-xl border border-cyan-300/80 bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-600 px-7 py-2.5 font-display text-sm font-extrabold uppercase tracking-[0.15em] text-white shadow-[0_0_28px_rgba(34,211,238,0.4)] hover:shadow-[0_0_40px_rgba(232,121,249,0.5)]"
            >
              {briefing.mode === 'endless' ? <Flame className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              Deploy Fleet (Enter)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpCircle,
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  FastForward,
  Gauge,
  HelpCircle,
  Hexagon,
  Lightbulb,
  Maximize2,
  Pause,
  Radar,
  Repeat,
  RotateCw,
  Shield,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { QuantumFleetEngine } from '../game/engine';
import {
  ActiveDockTab,
  CameraPreset,
  HudSnapshot,
  ORDNANCE_SPECS,
  OrdnanceType,
  SHIP_SPECS,
  ShipType,
  TETROMINO_SHAPES,
  TacticalStance,
  TetrominoKey,
  getSectorConfig,
} from '../game/types';
import { TutorialOverlay } from './TutorialOverlay';

interface GameHudProps {
  hud: HudSnapshot;
  engine: QuantumFleetEngine;
  muted: boolean;
  dockOpen: boolean;
  onToggleDock: () => void;
  onResetView: () => void;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onToggleAutoEngage: () => void;
  onToggleAutoBuild: () => void;
  onOpenWeapons: () => void;
  onOpenHelp: () => void;
}

const DEPLOY_ORDER: ShipType[] = ['interceptor', 'frigate', 'cruiser', 'corsair', 'arc_weaver', 'dreadnought'];
const ORDNANCE_ORDER: OrdnanceType[] = ['sonar', 'strike', 'barrier', 'stasis', 'barrage', 'overdrive', 'vortex', 'ion_lance'];
const CAMERA_ORDER: CameraPreset[] = ['auto', 'overview', 'top', 'trench', 'tactical'];

const SIMPLE_SHIP_META: Record<ShipType, { label: string; role: string }> = {
  core: { label: 'Carrier HQ', role: 'Flagship' },
  interceptor: { label: 'Fighter', role: 'Fast Shots' },
  frigate: { label: 'Railgun', role: 'Pierces Line' },
  cruiser: { label: 'Mortar', role: 'Area Blast' },
  corsair: { label: 'Sniper', role: 'Boss Killer' },
  arc_weaver: { label: 'Tesla', role: 'Chain Zap' },
  dreadnought: { label: 'Titan', role: 'Heavy Gun' },
};

const SIMPLE_POWER_META: Record<OrdnanceType, { label: string; where: string; what: string }> = {
  sonar: { label: 'Scan', where: 'TOP', what: 'Find ships' },
  strike: { label: 'Strike', where: 'TOP', what: 'Hit ship' },
  barrier: { label: 'Shield', where: 'BOTTOM', what: 'Block lock' },
  stasis: { label: 'Freeze', where: 'BOTTOM', what: 'Slow 80%' },
  barrage: { label: '3×3 Bomb', where: 'ANY', what: 'Area blast' },
  overdrive: { label: 'Boost All', where: 'NOW', what: 'Shield +45%' },
  vortex: { label: 'Gravity', where: 'BOTTOM', what: 'Pull foes' },
  ion_lance: { label: 'Ion Beam', where: 'ANY', what: 'Line laser' },
};

const STANCE_ORDER: Array<{ key: TacticalStance; label: string; tone: string }> = [
  { key: 'balanced', label: 'Balanced', tone: 'text-cyan-200 border-cyan-400/60 bg-cyan-500/20' },
  { key: 'assault', label: 'Attack', tone: 'text-rose-200 border-rose-400/60 bg-rose-500/20' },
  { key: 'fortify', label: 'Defend', tone: 'text-emerald-200 border-emerald-400/60 bg-emerald-500/20' },
];

const MiniPiece: React.FC<{ piece: TetrominoKey | null; label: string }> = ({ piece, label }) => {
  const cells = piece ? TETROMINO_SHAPES[piece] : [];
  return (
    <div className="flex items-center gap-1.5">
      <div className="grid h-7 w-7 shrink-0 grid-cols-4 grid-rows-4 gap-0.5 rounded border border-cyan-500/30 bg-[#050b18] p-0.5">
        {Array.from({ length: 16 }, (_, i) => {
          const x = (i % 4) - 1;
          const y = Math.floor(i / 4) - 1;
          const filled = cells.some(([cx, cy]) => cx === x && cy === y);
          return (
            <div
              key={i}
              className={filled ? 'rounded-[1px] bg-cyan-400' : 'bg-slate-800/30'}
            />
          );
        })}
      </div>
      <span className="hidden font-display text-[10px] uppercase tracking-wider text-slate-400 sm:inline">{label}</span>
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  engine,
  muted,
  dockOpen,
  onToggleDock,
  onResetView,
  onToggleMute,
  onToggleFullscreen,
  onToggleAutoEngage,
  onToggleAutoBuild,
  onOpenWeapons,
  onOpenHelp,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveDockTab>('sculpt');
  const [showDrawer, setShowDrawer] = useState(false);

  const tutorialStepIdx = hud.tutorial?.active ? hud.tutorial.stepIndex : -1;
  const tutorialSuggestedTab = hud.tutorial?.active ? hud.tutorial.step.suggestedTab : null;
  useEffect(() => {
    if (tutorialSuggestedTab) {
      setActiveTab(tutorialSuggestedTab);
    }
  }, [tutorialStepIdx, tutorialSuggestedTab]);

  const sectorCfg = getSectorConfig(hud.sectorId);
  const completedObjCount = hud.objectives.filter((o) => o.completed).length;
  const topThreat = hud.activeThreats.length > 0 ? hud.activeThreats[0] : null;
  const readyOrdnanceCount = ORDNANCE_ORDER.filter(
    (type) => hud.ordnanceCooldowns[type] <= 0 && hud.ae >= ORDNANCE_SPECS[type].cost
  ).length;
  const canAffordShip = DEPLOY_ORDER.some((type) => hud.ae >= engine.getShipCost(type));
  const quickUpgrade = !hud.selectedShip ? engine.getQuickUpgradeCandidate() : null;

  const alertStyles = {
    cyan: 'border-cyan-400/55 text-cyan-100',
    amber: 'border-amber-400/55 text-amber-100',
    rose: 'border-rose-500/65 text-rose-100',
    emerald: 'border-emerald-400/55 text-emerald-100',
  };

  const criticalHp = hud.coreHp > 0 && hud.coreHp <= 4;
  const crimsonGlow = Math.max(hud.coreDamagePulse, criticalHp ? 0.34 : 0);
  const edgeShadow =
    hud.novaFlashPulse > 0.03
      ? `inset 0 0 ${Math.round(95 * hud.novaFlashPulse)}px rgba(251,191,36,${(0.45 * hud.novaFlashPulse).toFixed(2)})`
      : crimsonGlow > 0.03
        ? `inset 0 0 ${Math.round(85 * crimsonGlow)}px rgba(244,63,94,${(0.48 * crimsonGlow).toFixed(2)})`
        : hud.timeScale < 1
          ? 'inset 0 0 64px rgba(34,211,238,0.22)'
          : 'none';

  const canQuickCounter =
    topThreat && (topThreat.kind === 'lockon' || topThreat.kind === 'asteroid');

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2 sm:p-3">
      {edgeShadow !== 'none' && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 transition-shadow duration-150"
          style={{ boxShadow: edgeShadow }}
        />
      )}

      {/* TOP SLIM SINGLE-ROW BAR + OPTIONAL SINGLE FLOATING STATUS LINE */}
      <div className="flex flex-col gap-1.5">
        <div className="pointer-events-auto flex items-center justify-between gap-2">
          {/* Compact Essential Stats Strip (1 clean row!) */}
          <div className="qf-surface flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 sm:gap-3.5 sm:px-3">
            <div className="flex items-baseline gap-1" title="Your Carrier Base Health — protect it!">
              <span className="font-display text-[10px] font-bold uppercase text-slate-400">HP</span>
              <span
                className={`font-mono-num text-sm font-extrabold leading-none ${
                  hud.coreHp <= 4 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {hud.coreHp}/{hud.coreMaxHp}
              </span>
            </div>

            <span className="h-3.5 w-px bg-cyan-500/20" />

            <div className="flex items-baseline gap-1" title="Energy (AE) — spend to place Ships & Powers">
              <Zap className="h-3 w-3 self-center text-cyan-300" />
              <span className="font-mono-num text-sm font-extrabold leading-none text-cyan-300">{hud.ae}</span>
            </div>

            <span className="h-3.5 w-px bg-cyan-500/20" />

            <div className="flex items-baseline gap-1" title="Hidden Enemy Ship Parts left on the TOP grid">
              <span className="font-display text-[10px] font-bold uppercase text-slate-400">Foes</span>
              <span className="font-mono-num text-sm font-extrabold leading-none text-rose-300">
                {hud.enemySegmentsLeft}/{hud.enemySegmentsTotal}
              </span>
            </div>

            <span className="hidden h-3.5 w-px bg-cyan-500/20 sm:block" />

            <div className="hidden items-baseline gap-1.5 sm:flex" title="Live Score & Combo">
              <span className="font-display text-[10px] font-bold uppercase text-slate-400">Score</span>
              <span className="font-mono-num text-sm font-extrabold leading-none text-white">
                {hud.score.toLocaleString()}
              </span>
              {hud.multiplier > 1 && (
                <span className="font-mono-num text-[11px] font-bold text-amber-300">{hud.multiplier.toFixed(1)}×</span>
              )}
            </div>

            <span className="hidden h-3.5 w-px bg-cyan-500/20 lg:block" />

            <div className="hidden items-center gap-1.5 text-[11px] text-slate-300 lg:flex">
              <span className="font-display font-bold uppercase" style={{ color: sectorCfg.accent }}>
                {sectorCfg.code}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono-num text-cyan-200">
                Rows {hud.linesCleared}/{hud.linesTarget}
              </span>
            </div>
          </div>

          {/* Right Essential Controls (Nova + Slow-Mo + Tools Drawer + Help + Pause) */}
          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engine.activateSovereignNova()}
              title="Super Nova Ultimate (X) — Blasts all enemies & shields your fleet at 100%"
              className={`qf-btn qf-surface relative flex h-9 items-center gap-1 overflow-hidden rounded-lg border px-2.5 font-display text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap ${
                hud.novaCharge >= 100
                  ? 'border-amber-300 bg-gradient-to-r from-amber-500/40 to-fuchsia-600/40 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                  : 'border-cyan-500/30 text-slate-300'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500/25 to-fuchsia-500/25"
                style={{ width: `${Math.min(100, hud.novaCharge)}%` }}
              />
              <Sparkles className={`relative h-3.5 w-3.5 ${hud.novaCharge >= 100 ? 'text-amber-300' : 'text-fuchsia-300'}`} />
              <span className="relative font-mono-num">
                {hud.novaCharge >= 100 ? 'NOVA!' : `${hud.novaCharge}%`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => engine.cycleTimeScale()}
              title="Game Speed (Tab) — Tap for 0.5× Slow-Motion"
              className={`qf-btn qf-surface flex h-9 items-center gap-1 rounded-lg border px-2 font-mono-num text-[11px] font-bold whitespace-nowrap ${
                hud.timeScale < 1
                  ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100'
                  : hud.timeScale > 1
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-cyan-500/30 text-slate-200'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>{hud.timeScale === 1 ? '1×' : `${hud.timeScale}×`}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDrawer((v) => !v)}
              title="Tactics, Objectives, Stances & Camera"
              className={`qf-btn qf-surface flex h-9 items-center gap-1 rounded-lg border px-2 font-display text-[11px] font-bold uppercase whitespace-nowrap ${
                showDrawer ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100' : 'border-cyan-500/30 text-slate-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" />
              <span className="hidden md:inline">Tactics</span>
            </button>

            <button
              type="button"
              onClick={onOpenHelp}
              title="Simple How-to-Play Guide"
              className="qf-btn qf-surface flex h-9 w-9 items-center justify-center rounded-lg text-fuchsia-300 hover:border-cyan-400/60"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => engine.togglePause()}
              title="Pause (P / Esc)"
              className="qf-btn qf-surface flex h-9 w-9 items-center justify-center rounded-lg text-slate-100 hover:border-cyan-400/60"
            >
              <Pause className="h-4 w-4" />
            </button>

            {/* On-Demand Tactics & Intel Popover (zero screen clutter when closed!) */}
            {showDrawer && (
              <div className="qf-surface-strong absolute right-0 top-11 z-30 w-72 rounded-xl border border-cyan-400/40 p-3 text-xs shadow-2xl sm:w-80">
                <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
                  <div>
                    <div className="font-display text-xs font-extrabold uppercase tracking-wider text-white">
                      {sectorCfg.code} · {sectorCfg.name}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-400">
                      Score {hud.score.toLocaleString()} · CR {hud.liveRating.toLocaleString()} · C{hud.cycle} ({Math.ceil(hud.phaseTime)}s)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDrawer(false)}
                    className="rounded p-1 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Stance, Auto-Fire & Casual Auto-Build */}
                <div className="mt-2.5">
                  <div className="font-display text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Fleet Stance (T)
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {STANCE_ORDER.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => engine.setStance(s.key)}
                        className={`qf-btn rounded-lg border py-1.5 font-display text-[11px] font-bold uppercase ${
                          hud.stance === s.key ? s.tone : 'border-slate-800 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleAutoEngage}
                      className={`qf-btn rounded-lg border py-1.5 font-display text-[10px] font-bold uppercase ${
                        hud.autoEngage
                          ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      Auto-Fire: {hud.autoEngage ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAutoBuild}
                      title="Smart AI drops blocks automatically every few seconds while you command ships & powers"
                      className={`qf-btn rounded-lg border py-1.5 font-display text-[10px] font-bold uppercase ${
                        hud.autoBuild
                          ? 'border-cyan-400/65 bg-cyan-500/20 text-cyan-100'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      Auto-Build: {hud.autoBuild ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => engine.advancePhaseEarly()}
                    className="qf-btn mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg border border-cyan-500/35 bg-slate-900 py-1.5 font-display text-[10px] font-bold uppercase text-cyan-200"
                  >
                    <FastForward className="h-3 w-3" />
                    Call Next Wave Early (+12⚡)
                  </button>
                </div>

                {/* Camera & Utilities */}
                <div className="mt-3 border-t border-cyan-500/15 pt-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Camera View (Q / V)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetView();
                        setShowDrawer(false);
                      }}
                      className="font-display text-[10px] font-bold uppercase text-amber-300 hover:underline"
                    >
                      Recenter View
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {CAMERA_ORDER.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => engine.setCameraPreset(preset)}
                        className={`qf-btn rounded px-2 py-1 font-display text-[10px] font-bold uppercase ${
                          hud.cameraPreset === preset
                            ? 'border border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border border-slate-800 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <div className={`mt-2 grid gap-1.5 ${onToggleFullscreen ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDrawer(false);
                        onOpenWeapons();
                      }}
                      className="qf-btn flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 font-display text-[10px] font-bold uppercase text-rose-200"
                    >
                      <Swords className="h-3 w-3" />
                      Weapons
                    </button>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="qf-btn flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 font-display text-[10px] font-bold uppercase text-slate-200"
                    >
                      {muted ? <VolumeX className="h-3 w-3 text-rose-400" /> : <Volume2 className="h-3 w-3 text-cyan-300" />}
                      {muted ? 'Muted' : 'Sound'}
                    </button>
                    {onToggleFullscreen && (
                      <button
                        type="button"
                        onClick={onToggleFullscreen}
                        className="qf-btn flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 font-display text-[10px] font-bold uppercase text-slate-200"
                      >
                        <Maximize2 className="h-3 w-3" />
                        Full
                      </button>
                    )}
                  </div>
                </div>

                {/* Bonus Directives & Enemy Warships */}
                {hud.objectives.length > 0 && (
                  <div className="mt-3 border-t border-cyan-500/15 pt-2.5">
                    <div className="flex items-center justify-between font-display text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                      <span>Bonus Goals ({completedObjCount}/{hud.objectives.length})</span>
                      <span className="text-amber-300">+1 Upgrade PT</span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {hud.objectives.map((o) => (
                        <div key={o.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={`truncate ${o.completed ? 'text-emerald-300 line-through' : 'text-slate-200'}`}>
                            {o.completed && <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-400" />}
                            {o.detail}
                          </span>
                          <span className="shrink-0 font-mono-num font-bold text-cyan-300">
                            {o.progress}/{o.target}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 border-t border-cyan-500/15 pt-2.5">
                  <div className="font-display text-[10px] font-bold uppercase tracking-wider text-rose-300">
                    Hidden Enemy Ships (Top Grid)
                  </div>
                  <div className="mt-1 space-y-1">
                    {hud.enemyWarships.map((w) => (
                      <div key={w.id} className="flex items-center justify-between text-[11px]">
                        <span className={w.sunk ? 'text-slate-500 line-through' : 'text-white'}>{w.name}</span>
                        <span className={w.sunk ? 'text-emerald-400' : 'text-rose-300'}>
                          {w.sunk ? 'SUNK' : `${w.remaining}/${w.length} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SINGLE NON-STACKING PRIORITY CENTER BANNER (Never covers the middle battlefield!) */}
        <div className="pointer-events-none mx-auto flex w-full max-w-xl flex-col items-center gap-1">
          {hud.tutorial?.active ? (
            <TutorialOverlay
              tutorial={hud.tutorial}
              onSkipStep={() => engine.advanceTutorialStep()}
              onExit={(launchCampaign) => engine.exitTutorial(Boolean(launchCampaign))}
            />
          ) : hud.activeBossHp ? (
            <div
              className={`qf-surface w-full max-w-sm rounded-lg border px-3 py-1 ${
                hud.activeBossHp.phase2 ? 'border-amber-400/85' : 'border-rose-500/70'
              }`}
            >
              <div className="flex items-center justify-between font-display text-[10px] font-extrabold uppercase tracking-wider text-rose-200">
                <span>{hud.activeBossHp.phase2 ? 'Boss Overdrive' : 'Enemy Boss Ship'}</span>
                <span className="font-mono-num">
                  {hud.activeBossHp.hp}/{hud.activeBossHp.maxHp} HP
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-xs bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300"
                  style={{ width: `${Math.round((hud.activeBossHp.hp / hud.activeBossHp.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          ) : topThreat && (topThreat.kind === 'lockon' || topThreat.kind === 'asteroid' || topThreat.urgency >= 0.55) ? (
            <div className="pointer-events-auto qf-surface-strong flex items-center gap-2 rounded-lg border border-rose-500/80 px-2.5 py-1 text-[11px] text-rose-100">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span className="truncate font-display font-bold uppercase tracking-wide">
                {topThreat.kind === 'lockon'
                  ? 'Red Lock Incoming!'
                  : topThreat.kind === 'asteroid'
                    ? 'Asteroid Incoming!'
                    : topThreat.label}
              </span>
              {canQuickCounter && (
                <button
                  type="button"
                  onClick={() => engine.quickCounterThreat()}
                  className="qf-btn shrink-0 rounded-md border border-emerald-300/80 bg-emerald-600/90 px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wider text-white hover:bg-emerald-500"
                >
                  {topThreat.kind === 'lockon' ? 'Shield Now' : 'Slam Now'}
                </button>
              )}
            </div>
          ) : hud.medalToast ? (
            <div
              className="qf-surface flex items-center gap-2 rounded-lg border px-3 py-1 text-xs"
              style={{ borderColor: hud.medalToast.accent }}
            >
              <Award className="h-3.5 w-3.5 shrink-0" style={{ color: hud.medalToast.accent }} />
              <span className="font-display font-bold text-white">{hud.medalToast.name}</span>
              <span className="font-mono-num text-[11px] font-bold text-amber-300">{hud.medalToast.rewardText}</span>
            </div>
          ) : hud.alertBanner ? (
            <div
              className={`qf-surface max-w-md truncate rounded-lg border px-3 py-1 font-display text-[11px] font-bold uppercase tracking-wide ${alertStyles[hud.alertBanner.tone]}`}
            >
              {hud.alertBanner.text}
            </div>
          ) : hud.activeRiftEvent ? (
            <div className="qf-surface rounded-lg border border-amber-400/45 px-3 py-0.5 text-[11px] font-semibold text-amber-200">
              {hud.activeRiftEvent.name} · <span className="font-mono-num">{Math.ceil(hud.activeRiftEvent.remaining)}s</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* BOTTOM ULTRA-COMPACT, PLAIN-ENGLISH COMMAND BAR */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col items-center gap-1">
        {/* SINGLE CONTEXTUAL ACTION / GUIDE LINE (Armed Mode OR Selected Ship OR 1-Line Hint) */}
        {hud.deployMode || hud.ordnanceMode ? (
          <div className="qf-surface-strong flex w-full items-center justify-between gap-2 rounded-lg border border-fuchsia-400/75 px-3 py-1.5 text-xs text-white">
            <span className="truncate font-semibold">
              {hud.deployMode ? (
                <>
                  <strong className="text-emerald-300">TAP BOTTOM BLUE GRID</strong> to place{' '}
                  {SIMPLE_SHIP_META[hud.deployMode].label}
                </>
              ) : hud.ordnanceMode ? (
                <>
                  <strong className="text-cyan-300">
                    {ORDNANCE_SPECS[hud.ordnanceMode].targetBoard === 'enemy'
                      ? 'TAP TOP RED GRID'
                      : ORDNANCE_SPECS[hud.ordnanceMode].targetBoard === 'player'
                        ? 'TAP BOTTOM BLUE GRID'
                        : 'TAP EITHER GRID'}
                  </strong>{' '}
                  for {SIMPLE_POWER_META[hud.ordnanceMode].label}
                </>
              ) : null}
            </span>
            <button
              type="button"
              onClick={() => engine.cancelActiveModes()}
              className="qf-btn flex shrink-0 items-center gap-1 rounded-md border border-slate-600 bg-slate-900 px-2.5 py-1 font-display text-[10px] font-bold uppercase text-slate-200 hover:border-rose-400"
            >
              <X className="h-3 w-3" />
              Cancel
            </button>
          </div>
        ) : hud.selectedShip ? (
          <div className="qf-surface-strong flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-400/50 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: SHIP_SPECS[hud.selectedShip.type].accent }}
              />
              <span className="font-display font-bold text-white">
                {SIMPLE_SHIP_META[hud.selectedShip.type].label} Lv{hud.selectedShip.tier}
              </span>
              <span className="font-mono-num text-[11px] text-emerald-300">
                HP {Math.ceil(hud.selectedShip.hp)}/{hud.selectedShip.maxHp}
              </span>
              {hud.selectedShip.type !== 'core' && (
                <span className="hidden text-[11px] text-slate-400 sm:inline">· Tap green tile to move</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {hud.selectedShip.tier < 3 && (
                <button
                  type="button"
                  onClick={() => engine.upgradeSelectedShip()}
                  disabled={hud.ae < engine.getShipUpgradeCost(hud.selectedShip)}
                  className="qf-btn flex items-center gap-1 rounded-md border border-amber-400/70 bg-amber-500/20 px-2.5 py-1 font-display text-[11px] font-bold uppercase text-amber-100 disabled:opacity-40"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  Upgrade ({engine.getShipUpgradeCost(hud.selectedShip)}⚡)
                </button>
              )}
              {hud.selectedShip.hp < hud.selectedShip.maxHp && (
                <button
                  type="button"
                  onClick={() => engine.repairSelectedShip()}
                  disabled={hud.ae < 18}
                  className="qf-btn flex items-center gap-1 rounded-md border border-emerald-400/60 bg-emerald-500/20 px-2 py-1 font-display text-[11px] font-bold uppercase text-emerald-200 disabled:opacity-40"
                >
                  <Wrench className="h-3 w-3" />
                  Heal 18⚡
                </button>
              )}
              <button
                type="button"
                onClick={() => engine.toggleFocusFire()}
                className={`qf-btn flex items-center gap-1 rounded-md border px-2 py-1 font-display text-[11px] font-bold uppercase ${
                  hud.selectedShip.isFocusFire
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                <Crosshair className="h-3 w-3" />
                Focus
              </button>
              {hud.selectedShip.type !== 'core' && (
                <button
                  type="button"
                  onClick={() => engine.salvageSelectedShip()}
                  title="Sell ship for Energy refund"
                  className="qf-btn flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-display text-[11px] font-bold uppercase text-slate-300 hover:border-rose-400"
                >
                  <Trash2 className="h-3 w-3" />+{engine.getShipSalvageRefund(hud.selectedShip)}⚡
                </button>
              )}
              <button
                type="button"
                onClick={() => engine.cancelActiveModes()}
                aria-label="Deselect Ship"
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : hud.hoveredTileInfo ? (
          <div
            className={`qf-surface pointer-events-none hidden items-center gap-2 rounded-lg border px-3 py-0.5 text-[11px] sm:flex ${alertStyles[hud.hoveredTileInfo.tone]}`}
          >
            <span className="font-mono-num font-bold uppercase text-white">{hud.hoveredTileInfo.coord}</span>
            <span className="text-slate-600">·</span>
            <span className="truncate font-medium">{hud.hoveredTileInfo.summary}</span>
          </div>
        ) : hud.tacticalTip ? (
          <div className="qf-surface pointer-events-none flex max-w-full items-center gap-1.5 rounded-lg border border-cyan-500/25 px-2.5 py-1 text-[11px] text-cyan-100">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="truncate">{hud.tacticalTip}</span>
          </div>
        ) : null}

        {/* COLLAPSED 1-TAP MOBILE THUMB RAIL OR EXPANDED SLIM DOCK */}
        {!dockOpen ? (
          <div className="qf-surface flex w-full items-center justify-between gap-1.5 rounded-xl p-1.5 sm:w-auto">
            <button
              type="button"
              onClick={() => engine.smartSlamBestPlacement()}
              title="Smart Drop: auto-aims & rotates block to the highest-value tile (line clears, asteroids, high ground)"
              className="qf-btn flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-cyan-300/75 bg-gradient-to-r from-cyan-600 to-sky-600 px-2.5 font-display text-[11px] font-extrabold uppercase tracking-wide text-white whitespace-nowrap sm:flex-none sm:px-3.5"
            >
              <ArrowDownToLine className="h-3.5 w-3.5 shrink-0" />
              <span>Smart Drop</span>
            </button>

            <button
              type="button"
              onClick={() => engine.quickDeploySmartShip()}
              disabled={!canAffordShip}
              title="Auto-Ship: deploys the best counter warship onto an optimal tile"
              className={`qf-btn flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 font-display text-[11px] font-bold uppercase whitespace-nowrap sm:flex-none sm:px-3 ${
                canAffordShip
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                  : 'border-slate-800 bg-slate-950/70 text-slate-500'
              }`}
            >
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span>Auto-Ship</span>
            </button>

            <button
              type="button"
              onClick={() => engine.executeQuickCombo('hunt')}
              disabled={!hud.quickCombo.huntReady}
              title="1-Tap Hunt Combo: Scans high-probability Top Red Grid or Strikes glowing contacts immediately"
              className={`qf-btn flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 font-display text-[11px] font-bold uppercase whitespace-nowrap sm:flex-none sm:px-3 ${
                hud.quickCombo.huntReady
                  ? hud.quickCombo.huntLabel === 'Strike!'
                    ? 'border-rose-400/85 bg-rose-500/25 text-rose-100'
                    : 'border-cyan-400/65 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-800 bg-slate-950/70 text-slate-500'
              }`}
            >
              <Target className="h-3.5 w-3.5 shrink-0" />
              <span>{hud.quickCombo.huntLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => engine.executeQuickCombo('control')}
              disabled={!hud.quickCombo.controlReady}
              title="1-Tap Freeze → Shatter Combo on the densest incoming enemy cluster"
              className={`qf-btn hidden h-10 items-center justify-center gap-1 rounded-lg border px-3 font-display text-[11px] font-bold uppercase whitespace-nowrap sm:flex ${
                hud.quickCombo.controlReady
                  ? 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-100'
                  : 'border-slate-800 bg-slate-950/70 text-slate-500'
              }`}
            >
              <Snowflake className="h-3.5 w-3.5 shrink-0" />
              <span>{hud.quickCombo.controlLabel}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDock}
              title="Expand full Blocks, Ships & Powers dock (H)"
              className="qf-btn flex h-10 shrink-0 items-center gap-1 rounded-lg border border-cyan-500/40 bg-slate-900 px-2.5 font-display text-[11px] font-bold uppercase text-cyan-200 whitespace-nowrap"
            >
              <ChevronUp className="h-4 w-4" />
              <span className="hidden sm:inline">Full Dock</span>
            </button>
          </div>
        ) : (
          <div className="qf-surface w-full rounded-xl px-2.5 py-2">
            {/* Compact Tab Row + 1-Tap Quick Upgrade + Hide Button */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                {(
                  [
                    ['sculpt', 'Blocks'],
                    ['fleet', `Ships${canAffordShip ? ' +' : ''}`],
                    ['ordnance', `Powers (${readyOrdnanceCount})`],
                  ] as Array<[ActiveDockTab, string]>
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`qf-btn rounded-lg px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wide whitespace-nowrap sm:px-3 ${
                      activeTab === tab
                        ? 'border border-cyan-400/80 bg-cyan-500/20 text-cyan-100'
                        : 'border border-transparent bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {quickUpgrade && (
                  <button
                    type="button"
                    onClick={() => engine.quickUpgradeBestShip()}
                    title={`Upgrade ${quickUpgrade.name} to Lv${quickUpgrade.nextTier}`}
                    className="qf-btn flex items-center gap-1 rounded-lg border border-amber-400/65 bg-amber-500/20 px-2 py-1.5 font-display text-[10px] font-extrabold uppercase text-amber-100 whitespace-nowrap"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Upgrade {quickUpgrade.name}</span>
                    <span className="sm:hidden">Up {quickUpgrade.cost}⚡</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleDock}
                  title="Collapse to 1-Tap Thumb Rail for maximum 3D view (H)"
                  className="qf-btn flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-300 hover:border-cyan-400 hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* TAB 1: BLOCKS (Single sleek row!) */}
            {activeTab === 'sculpt' && (
              <div className="mt-2 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2">
                  <MiniPiece piece={hud.nextPiece} label="Next" />
                  <span className="hidden text-[11px] text-slate-400 md:inline">
                    Tap bottom grid to aim · Tap again to drop
                  </span>
                </div>

                <div className="flex flex-1 items-center justify-end gap-1.5 sm:flex-none">
                  <button
                    type="button"
                    onClick={() => engine.rotateActivePiece()}
                    title="Spin block 90° (R)"
                    className="qf-btn flex h-10 items-center gap-1 rounded-lg border border-cyan-400/45 bg-slate-900 px-2.5 font-display text-xs font-bold uppercase text-cyan-200 whitespace-nowrap"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Spin
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.holdCurrentPiece()}
                    disabled={!hud.canHold}
                    title="Swap block with reserve (C)"
                    className="qf-btn flex h-10 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 font-display text-xs font-bold uppercase text-slate-200 whitespace-nowrap disabled:opacity-40"
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Swap</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.smartSlamBestPlacement()}
                    title="AI Smart Drop: automatically aims & rotates to best tactical spot"
                    className="qf-btn flex h-10 items-center gap-1 rounded-lg border border-emerald-400/65 bg-emerald-500/20 px-2.5 font-display text-xs font-bold uppercase text-emerald-100 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                    Smart
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.slamActivePiece()}
                    title="Drop block onto bottom grid (Space)"
                    className="qf-btn flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-300/80 bg-gradient-to-r from-cyan-600 to-sky-600 px-3.5 font-display text-xs font-extrabold uppercase tracking-wider text-white whitespace-nowrap sm:flex-none"
                  >
                    <ArrowDownToLine className="h-4 w-4" />
                    Drop
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: SHIPS (Single horizontal scroll row on mobile, 6-col on desktop) */}
            {activeTab === 'fleet' && (
              <div className="qf-scroll mt-2 flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-6">
                {DEPLOY_ORDER.map((type) => {
                  const spec = SHIP_SPECS[type];
                  const meta = SIMPLE_SHIP_META[type];
                  const cost = engine.getShipCost(type);
                  const active = hud.deployMode === type;
                  const canAfford = hud.ae >= cost;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => engine.setDeployMode(type)}
                      className={`qf-btn flex min-w-[96px] shrink-0 flex-col items-start rounded-lg border px-2 py-1.5 text-left sm:min-w-0 ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20'
                          : canAfford
                            ? 'border-cyan-500/30 bg-slate-900/90 hover:border-cyan-300'
                            : 'border-slate-800 bg-slate-950/70 opacity-45'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="font-display text-[11px] font-extrabold uppercase" style={{ color: spec.accent }}>
                          {meta.label}
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-cyan-200">{cost}⚡</span>
                      </div>
                      <span className="mt-0.5 truncate text-[10px] text-slate-300">{meta.role}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: POWERS (Single horizontal scroll row on mobile, 4-col on desktop) */}
            {activeTab === 'ordnance' && (
              <div className="qf-scroll mt-2 flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-4">
                {ORDNANCE_ORDER.map((type) => {
                  const spec = ORDNANCE_SPECS[type];
                  const meta = SIMPLE_POWER_META[type];
                  const cd = hud.ordnanceCooldowns[type];
                  const active = hud.ordnanceMode === type;
                  const ready = cd <= 0 && hud.ae >= spec.cost;
                  const Icon =
                    type === 'sonar'
                      ? Radar
                      : type === 'strike'
                        ? Crosshair
                        : type === 'barrage'
                          ? Zap
                          : type === 'overdrive'
                            ? Shield
                            : type === 'stasis'
                              ? Snowflake
                              : type === 'vortex'
                                ? Sparkles
                                : type === 'ion_lance'
                                  ? ArrowDownToLine
                                  : Hexagon;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => engine.setOrdnanceMode(type)}
                      className={`qf-btn flex min-w-[106px] shrink-0 flex-col items-start rounded-lg border px-2 py-1.5 text-left sm:min-w-0 ${
                        active
                          ? 'border-fuchsia-400 bg-fuchsia-500/20'
                          : ready
                            ? 'border-cyan-500/30 bg-slate-900/90 hover:border-cyan-300'
                            : 'border-slate-800 bg-slate-950/70 opacity-45'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          className="flex items-center gap-1 font-display text-[11px] font-extrabold uppercase whitespace-nowrap"
                          style={{ color: spec.accent }}
                        >
                          <Icon className="h-3 w-3 shrink-0" />
                          {meta.label}
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-cyan-200">
                          {cd > 0 ? `${cd.toFixed(0)}s` : `${spec.cost}⚡`}
                        </span>
                      </div>
                      <div className="mt-0.5 flex w-full items-center justify-between gap-1 text-[10px]">
                        <span className="truncate text-slate-300">{meta.what}</span>
                        <span
                          className={`shrink-0 font-display text-[9px] font-bold uppercase ${
                            meta.where === 'TOP'
                              ? 'text-rose-300'
                              : meta.where === 'BOTTOM'
                                ? 'text-cyan-300'
                                : 'text-amber-300'
                          }`}
                        >
                          {meta.where}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

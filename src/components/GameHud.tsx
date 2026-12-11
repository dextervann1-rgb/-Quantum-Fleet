import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  FastForward,
  HelpCircle,
  Hexagon,
  Link2,
  Maximize2,
  Pause,
  Radar,
  Repeat,
  RotateCw,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Target,
  Volume2,
  VolumeX,
  Wrench,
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
  getSkillTierConfig,
} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  engine: QuantumFleetEngine;
  muted: boolean;
  dockOpen: boolean;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleAutoEngage: () => void;
  onOpenHelp: () => void;
}

const DEPLOY_ORDER: ShipType[] = ['interceptor', 'frigate', 'cruiser', 'corsair', 'dreadnought'];
const ORDNANCE_ORDER: OrdnanceType[] = ['sonar', 'strike', 'barrage', 'overdrive', 'stasis', 'barrier'];
const CAMERA_ORDER: CameraPreset[] = ['auto', 'overview', 'trench', 'top', 'tactical', 'cinematic'];
const STANCE_ORDER: Array<{ key: TacticalStance; label: string; tone: string }> = [
  { key: 'balanced', label: 'Balanced', tone: 'text-cyan-300 border-cyan-400/60 bg-cyan-500/15' },
  { key: 'assault', label: 'Overclock', tone: 'text-rose-300 border-rose-400/60 bg-rose-500/20' },
  { key: 'fortify', label: 'Fortify', tone: 'text-emerald-300 border-emerald-400/60 bg-emerald-500/20' },
];

const MiniPiece: React.FC<{ piece: TetrominoKey | null; label: string }> = ({ piece, label }) => {
  const cells = piece ? TETROMINO_SHAPES[piece] : [];
  return (
    <div className="flex flex-col items-center">
      <span className="font-display text-[9px] uppercase tracking-widest text-slate-400">{label}</span>
      <div className="mt-1 grid h-8 w-8 grid-cols-4 grid-rows-4 gap-0.5 rounded border border-cyan-500/25 bg-[#050b18] p-1">
        {Array.from({ length: 16 }, (_, i) => {
          const x = (i % 4) - 1;
          const y = Math.floor(i / 4) - 1;
          const filled = cells.some(([cx, cy]) => cx === x && cy === y);
          return (
            <div
              key={i}
              className={filled ? 'rounded-[1px] bg-cyan-400 shadow-[0_0_5px_#22d3ee]' : 'bg-slate-800/35'}
            />
          );
        })}
      </div>
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  engine,
  muted,
  dockOpen,
  onToggleDock,
  onToggleMute,
  onToggleFullscreen,
  onToggleAutoEngage,
  onOpenHelp,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveDockTab>('sculpt');
  const [showObjectives, setShowObjectives] = useState(false);
  const [showBonusTracker, setShowBonusTracker] = useState(true);

  const sectorCfg = getSectorConfig(hud.sectorId);
  const tierCfg = getSkillTierConfig(hud.skillTier);
  const completedObjCount = hud.objectives.filter((o) => o.completed).length;
  const topThreat = hud.activeThreats.length > 0 ? hud.activeThreats[0] : null;

  const phasePct = Math.min(100, Math.max(0, (hud.phaseTime / hud.phaseDuration) * 100));
  const phaseColor =
    hud.phase === 'LOCKDOWN'
      ? 'text-rose-400'
      : hud.phase === 'RIFT_SHIFT'
        ? 'text-amber-300'
        : 'text-cyan-300';
  const phaseBarBg =
    hud.phase === 'LOCKDOWN'
      ? 'bg-rose-500'
      : hud.phase === 'RIFT_SHIFT'
        ? 'bg-amber-400'
        : 'bg-cyan-400';

  const alertStyles = {
    cyan: 'border-cyan-400/55 text-cyan-200',
    amber: 'border-amber-400/55 text-amber-200',
    rose: 'border-rose-500/65 text-rose-200',
    emerald: 'border-emerald-400/55 text-emerald-200',
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP PERIMETER BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Telemetry Strip + Compact Live HUD Bonus Directives */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <div className="qf-surface rounded-xl px-3.5 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <div>
                <div className="font-display text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  {hud.mode === 'endless' ? 'Surge Score' : 'Score'}
                </div>
                <div className="font-mono-num text-xl font-bold leading-none text-white">
                  {hud.score.toLocaleString()}
                </div>
              </div>

              <div className="h-6 w-px bg-cyan-500/20" />

              <div>
                <div className="font-display text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  Combo {hud.combo > 0 ? `(${hud.combo})` : ''}
                </div>
                <div className="font-mono-num text-lg font-bold leading-none text-amber-300">
                  {hud.multiplier.toFixed(1)}×
                </div>
              </div>

              <div className="h-6 w-px bg-cyan-500/20" />

              <div>
                <div className="font-display text-[10px] uppercase tracking-[0.18em] text-slate-400">Aether</div>
                <div className="font-mono-num text-lg font-bold leading-none text-cyan-300">{hud.ae} AE</div>
              </div>

              <div className="h-6 w-px bg-cyan-500/20" />

              <div>
                <div className="font-display text-[10px] uppercase tracking-[0.18em] text-slate-400">Core HP</div>
                <div
                  className={`font-mono-num text-lg font-bold leading-none ${
                    hud.coreHp <= 4 ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {hud.coreHp}/{hud.coreMaxHp}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-cyan-500/15 pt-1.5 text-[11px] font-medium text-slate-300">
              <span className="font-display font-bold uppercase tracking-wider" style={{ color: sectorCfg.accent }}>
                {sectorCfg.code}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-display font-bold uppercase tracking-wider" style={{ color: tierCfg.accent }}>
                {tierCfg.name}
              </span>
              <span className="text-slate-600">·</span>
              <span className={`font-display font-bold uppercase tracking-wider ${phaseColor}`}>
                C{hud.cycle} {hud.phase.replace('_', ' ')}
              </span>
              <div className="h-1.5 w-14 overflow-hidden bg-slate-800">
                <div className={`h-full ${phaseBarBg}`} style={{ width: `${phasePct}%` }} />
              </div>
              <span className="font-mono-num text-slate-400">{Math.ceil(hud.phaseTime)}s</span>
              <span className="text-slate-600">·</span>
              <span>
                Hulls <strong className="font-mono-num text-rose-300">{hud.enemySegmentsLeft}/{hud.enemySegmentsTotal}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                Lines <strong className="font-mono-num text-cyan-300">{hud.linesCleared}/{hud.linesTarget}</strong>
              </span>
              {hud.activeAsteroidsCount > 0 && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="font-semibold text-amber-300">Asteroids {hud.activeAsteroidsCount}</span>
                </>
              )}
            </div>
          </div>

          {/* Compact Live HUD Bonus Objectives Tracker */}
          {hud.objectives.length > 0 && (
            <div className="qf-surface w-64 rounded-xl px-3 py-2 text-[11px] sm:w-72">
              <button
                type="button"
                onClick={() => setShowBonusTracker((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-fuchsia-300">
                  <Target className="h-3 w-3 text-amber-300" />
                  Bonus Directives ({completedObjCount}/{hud.objectives.length})
                </span>
                <span className="flex items-center gap-1 font-mono-num text-[10px] text-amber-300">
                  {completedObjCount === hud.objectives.length ? 'ALL CLEAR +1 PT' : '+1 PT SWEEP'}
                  {showBonusTracker ? <ChevronUp className="h-3 w-3 text-slate-400" /> : <ChevronDown className="h-3 w-3 text-slate-400" />}
                </span>
              </button>

              {showBonusTracker && (
                <div className="mt-1.5 space-y-1 border-t border-cyan-500/15 pt-1.5">
                  {hud.objectives.map((o) => (
                    <div key={o.id} className="flex items-center justify-between gap-2">
                      <span
                        className={`flex items-center gap-1 truncate ${
                          o.completed ? 'text-emerald-300 line-through' : 'text-slate-200'
                        }`}
                        title={o.detail}
                      >
                        {o.completed && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />}
                        <span className="truncate">{o.label}</span>
                      </span>
                      <span
                        className={`shrink-0 font-mono-num text-[10px] font-bold ${
                          o.completed ? 'text-emerald-300' : 'text-cyan-300'
                        }`}
                      >
                        {o.progress}/{o.target}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => engine.activateSovereignNova()}
              title="Sovereign Quantum Nova Ultimate (X) — Vaporizes hazards, stuns armada & reveals 2 warship hulls at 100%"
              className={`qf-btn qf-surface relative overflow-hidden flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-display text-[11px] font-extrabold uppercase tracking-wider ${
                hud.novaCharge >= 100
                  ? 'border-amber-300 bg-gradient-to-r from-amber-500/35 to-fuchsia-600/35 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                  : 'border-cyan-500/30 text-slate-300'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500/25 to-fuchsia-500/25"
                style={{ width: `${Math.min(100, hud.novaCharge)}%` }}
              />
              <Sparkles className={`relative h-3.5 w-3.5 ${hud.novaCharge >= 100 ? 'text-amber-300' : 'text-fuchsia-300'}`} />
              <span className="relative font-mono-num">
                {hud.novaCharge >= 100 ? 'NOVA READY (X)' : `Nova ${hud.novaCharge}%`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => engine.cycleStance()}
              title="Cycle Tactical Stance (T)"
              className={`qf-btn qf-surface flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider ${
                hud.stance === 'assault'
                  ? 'border-rose-400/70 text-rose-200'
                  : hud.stance === 'fortify'
                    ? 'border-emerald-400/70 text-emerald-200'
                    : 'border-cyan-400/45 text-cyan-200'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              <span>{hud.stance === 'assault' ? 'Overclock' : hud.stance === 'fortify' ? 'Fortify' : 'Balanced'} (T)</span>
            </button>

            <button
              type="button"
              onClick={() => engine.advancePhaseEarly()}
              title="Advance Phase Early (+12 AE)"
              className="qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-400/60"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Next Phase</span>
            </button>

            <button
              type="button"
              onClick={() => setShowObjectives((v) => !v)}
              title="Armada Threats, Objectives & Perks"
              className={`qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider ${
                showObjectives ? 'border-cyan-400 text-cyan-200' : 'text-slate-200'
              }`}
            >
              <Target className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">Intel</span>
            </button>

            <button
              type="button"
              onClick={() => engine.cycleCameraPreset()}
              title="Cycle Camera Angle (Q) — Auto-Director frames live action"
              className={`qf-btn qf-surface flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-display text-[11px] font-bold uppercase tracking-wider ${
                hud.cameraPreset === 'auto' ? 'border-cyan-400/60 text-cyan-200' : 'text-slate-200'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{hud.cameraPreset === 'auto' ? 'Auto Cam' : hud.cameraPreset}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHelp}
              title="Controls & Tactical Manual (?)"
              className="qf-btn qf-surface rounded-lg p-2 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200"
            >
              <HelpCircle className="h-4 w-4 text-fuchsia-300" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title="Mute / Unmute Audio (M)"
              className="qf-btn qf-surface rounded-lg p-2 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Toggle Fullscreen"
              className="qf-btn qf-surface hidden rounded-lg p-2 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200 sm:block"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => engine.togglePause()}
              title="Pause (P / Esc)"
              className="qf-btn qf-surface rounded-lg p-2 text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Expandable Tactical Intel Drawer: Enemy Armada Perks, Objectives & Synergies */}
          {showObjectives && (
            <div className="qf-surface w-72 rounded-xl p-3 text-xs">
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-rose-300">
                Enemy Armada Threats (Sink to Disable)
              </div>
              <div className="mt-1.5 space-y-1.5">
                {hud.enemyWarships.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={w.sunk ? 'text-slate-500 line-through' : 'font-semibold text-white'}>
                      {w.name}
                    </span>
                    <span className={w.sunk ? 'text-emerald-400' : 'text-rose-300/90'}>
                      {w.sunk ? 'SUNK' : w.roleBonus}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 border-t border-cyan-500/20 pt-2">
                <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Mission Objectives
                </div>
                <div className="mt-1.5 space-y-1.5">
                  {hud.objectives.map((o) => (
                    <div key={o.id} className="flex items-center justify-between gap-2">
                      <span className={o.completed ? 'text-emerald-300 line-through' : 'text-slate-200'}>
                        {o.label}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {o.progress}/{o.target}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {hud.activePerks.length > 0 && (
                <div className="mt-3 border-t border-cyan-500/20 pt-2">
                  <div className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-fuchsia-300">
                    Active Synergies
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {hud.activePerks.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-white">{p.name}</span>
                        <span style={{ color: p.accent }}>{p.tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CENTER-TOP BOSS BAR, THREAT LOCK ALERTS & TRANSIENT CALLOUTS (non-blocking) */}
      {(hud.activeBossHp || topThreat || hud.alertBanner || hud.activeRiftEvent) && (
        <div className="pointer-events-none mx-auto flex flex-col items-center gap-1.5">
          {hud.activeBossHp && (
            <div className="qf-surface w-72 rounded-lg border border-rose-500/70 px-3.5 py-1.5 sm:w-96">
              <div className="flex items-center justify-between font-display text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-300">
                <span>Rift Dreadnought Boss</span>
                <span className="font-mono-num">
                  {hud.activeBossHp.hp} / {hud.activeBossHp.maxHp} HP
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-xs bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300"
                  style={{ width: `${Math.round((hud.activeBossHp.hp / hud.activeBossHp.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {topThreat && (
            <div
              className={`qf-surface flex items-center gap-2 rounded-lg border px-3.5 py-1 font-display text-[11px] font-bold uppercase tracking-[0.12em] ${
                topThreat.kind === 'lockon' || topThreat.kind === 'sweep' || topThreat.urgency >= 0.65
                  ? 'border-rose-500/80 text-rose-200'
                  : 'border-amber-400/70 text-amber-200'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>
                ENEMY TARGET ALERT: {topThreat.label}
                {hud.activeThreats.length > 1 ? ` (+${hud.activeThreats.length - 1})` : ''}
              </span>
              <span className="hidden text-[10px] font-medium text-slate-300 sm:inline">
                · {topThreat.kind === 'lockon' ? 'Barrier [6] to Counter-Block!' : topThreat.kind === 'asteroid' ? 'Slam [Space] to Counter!' : 'Defend glowing block!'}
              </span>
            </div>
          )}

          {hud.alertBanner && (
            <div
              className={`qf-surface rounded-lg border px-4 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] ${alertStyles[hud.alertBanner.tone]}`}
            >
              {hud.alertBanner.text}
            </div>
          )}
          {hud.activeRiftEvent && (
            <div className="qf-surface rounded-lg border border-amber-400/40 px-3.5 py-1 text-[11px] font-semibold text-amber-200">
              {hud.activeRiftEvent.name} · <span className="font-mono-num">{Math.ceil(hud.activeRiftEvent.remaining)}s</span>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM UNIFIED COLLAPSIBLE COMMAND DOCK */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col items-center">
        {/* Live Single-Line Tactical Tile Inspector */}
        {hud.hoveredTileInfo && !hud.selectedShip && (
          <div
            className={`qf-surface pointer-events-none mb-1.5 flex items-center gap-2 rounded-lg border px-3 py-1 text-[11px] ${alertStyles[hud.hoveredTileInfo.tone]}`}
          >
            <span className="font-mono-num font-bold uppercase tracking-wider text-white">
              {hud.hoveredTileInfo.coord}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-medium">{hud.hoveredTileInfo.summary}</span>
          </div>
        )}

        {/* Selected Ship Contextual Bar */}
        {hud.selectedShip && (
          <div className="qf-surface mb-2 flex flex-wrap items-center justify-center gap-3 rounded-xl px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: SHIP_SPECS[hud.selectedShip.type].accent }}
              />
              <span className="font-display font-bold uppercase tracking-wider text-white">
                {SHIP_SPECS[hud.selectedShip.type].name} Mk {hud.selectedShip.tier}
              </span>
              {hud.selectedShip.carrierLinked && (
                <span className="flex items-center gap-1 font-display text-[10px] font-bold uppercase text-cyan-300">
                  <Link2 className="h-3 w-3" />
                  Linked +15%
                </span>
              )}
              <span className="text-slate-500">·</span>
              <span className="font-mono-num text-emerald-300">
                HP {Math.ceil(hud.selectedShip.hp)}/{hud.selectedShip.maxHp}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono-num text-cyan-300">DMG {hud.selectedShip.damage}</span>
              <span className="text-slate-500">·</span>
              <span className="text-[11px] text-slate-300">{SHIP_SPECS[hud.selectedShip.type].weaponName}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {hud.selectedShip.tier < 3 && (
                <button
                  type="button"
                  onClick={() => engine.upgradeSelectedShip()}
                  disabled={hud.ae < engine.getShipUpgradeCost(hud.selectedShip)}
                  className="qf-btn flex items-center gap-1 rounded-md border border-amber-400/55 bg-amber-500/20 px-2.5 py-1 font-display text-[11px] font-bold uppercase text-amber-200 disabled:opacity-40"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  Mk {hud.selectedShip.tier + 1} ({engine.getShipUpgradeCost(hud.selectedShip)} AE) [U]
                </button>
              )}

              {hud.selectedShip.hp < hud.selectedShip.maxHp && (
                <button
                  type="button"
                  onClick={() => engine.repairSelectedShip()}
                  disabled={hud.ae < 18}
                  className="qf-btn flex items-center gap-1 rounded-md border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-1 font-display text-[11px] font-bold uppercase text-emerald-200 disabled:opacity-40"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Repair (18 AE)
                </button>
              )}

              <button
                type="button"
                onClick={() => engine.toggleFocusFire()}
                className={`qf-btn flex items-center gap-1 rounded-md border px-2.5 py-1 font-display text-[11px] font-bold uppercase ${
                  hud.selectedShip.isFocusFire
                    ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                    : 'border-slate-600 bg-slate-800/70 text-slate-200'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                Focus +22% [F]
              </button>
            </div>
          </div>
        )}

        {/* Dock Toggle Tab */}
        <button
          type="button"
          onClick={onToggleDock}
          className="qf-btn qf-surface flex items-center gap-1.5 rounded-t-lg border-b-0 px-3.5 py-1 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Hide Command Dock (H)' : 'Show Command Dock (H)'}
        </button>

        {dockOpen && (
          <div className="qf-surface w-full rounded-xl p-2.5 sm:p-3">
            {/* Mode Tabs + Stance & Auto-Fire Controls */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/15 pb-2">
              <div className="flex items-center gap-1.5">
                {(['sculpt', 'fleet', 'ordnance'] as ActiveDockTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`qf-btn rounded-lg px-3 py-1 font-display text-xs font-bold uppercase tracking-wider ${
                      activeTab === tab
                        ? 'border border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                        : 'border border-transparent bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab === 'sculpt'
                      ? '1. Sculpt & Counter'
                      : tab === 'fleet'
                        ? '2. Specialized Fleet'
                        : '3. Ordnance & Defense'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {STANCE_ORDER.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => engine.setStance(s.key)}
                    className={`qf-btn rounded-md border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${
                      hud.stance === s.key
                        ? s.tone
                        : 'border-slate-800 bg-slate-950/70 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onToggleAutoEngage}
                  className={`qf-btn rounded-md border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${
                    hud.autoEngage
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  Auto-Fire: {hud.autoEngage ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* TAB 1: TETROMINO SCULPTING & PERFECT COUNTER-SLAM */}
            {activeTab === 'sculpt' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MiniPiece piece={hud.nextPiece} label="Next" />
                  <MiniPiece piece={hud.heldPiece} label="Hold" />
                  <div className="hidden text-xs text-slate-300 md:block">
                    <div className="font-display font-bold text-cyan-200">Tectonic Sculptor &amp; Counter-Slam</div>
                    <div className="text-[11px] text-slate-400">
                      Watch crimson target blocks · Slam Asteroids (+520 PTS), Warp Mines (3×3 blast) &amp; Shield Pylons!
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => engine.rotateActivePiece()}
                    className="qf-btn flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-slate-900/90 px-3 py-2 font-display text-xs font-bold uppercase text-cyan-200 hover:border-cyan-300"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Rotate (R)
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.holdCurrentPiece()}
                    disabled={!hud.canHold}
                    className="qf-btn flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/90 px-3 py-2 font-display text-xs font-bold uppercase text-slate-200 disabled:opacity-40"
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    Hold (C)
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.slamActivePiece()}
                    className="qf-btn flex items-center gap-1.5 rounded-lg border border-cyan-300/80 bg-gradient-to-r from-cyan-600 to-sky-600 px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-white shadow-[0_0_18px_rgba(34,211,238,0.35)]"
                  >
                    <ArrowDownToLine className="h-4 w-4" />
                    Slam Terrain (Space)
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: SPECIALIZED WEAPON FLEET */}
            {activeTab === 'fleet' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {DEPLOY_ORDER.map((type) => {
                  const spec = SHIP_SPECS[type];
                  const cost = engine.getShipCost(type);
                  const active = hud.deployMode === type;
                  const canAfford = hud.ae >= cost;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => engine.setDeployMode(type)}
                      className={`qf-btn flex flex-col items-start rounded-lg border p-2 text-left ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20'
                          : canAfford
                            ? 'border-cyan-500/25 bg-slate-900/80 hover:border-cyan-400/60'
                            : 'border-slate-800 bg-slate-950/70 opacity-50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-display text-xs font-bold uppercase" style={{ color: spec.accent }}>
                          {spec.shortName}
                        </span>
                        <span className="font-mono-num text-[11px] font-bold text-cyan-300">{cost} AE</span>
                      </div>
                      <span className="mt-0.5 text-[10px] font-semibold text-slate-200">{spec.weaponName}</span>
                      <span className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-slate-400">
                        {spec.tacticRole}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: 6-SLOT ORDNANCE, DEFENSE CONSTRUCTS & CAMERA DIRECTOR */}
            {activeTab === 'ordnance' && (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {ORDNANCE_ORDER.map((type) => {
                    const spec = ORDNANCE_SPECS[type];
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
                                : Hexagon;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => engine.setOrdnanceMode(type)}
                        className={`qf-btn flex flex-col items-start rounded-lg border p-2 text-left ${
                          active
                            ? 'border-fuchsia-400 bg-fuchsia-500/20'
                            : ready
                              ? 'border-cyan-500/30 bg-slate-900/85 hover:border-cyan-300/60'
                              : 'border-slate-800 bg-slate-950/70 opacity-55'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className="flex items-center gap-1 font-display text-[11px] font-bold uppercase"
                            style={{ color: spec.accent }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            [{spec.hotkey}] {spec.shortName}
                          </span>
                          <span className="font-mono-num text-[10px] text-cyan-200">
                            {cd > 0 ? `${cd.toFixed(1)}s` : `${spec.cost} AE`}
                          </span>
                        </div>
                        <span className="mt-1 line-clamp-2 text-[10px] leading-tight text-slate-400">
                          {spec.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 pt-2">
                  <span className="font-display text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Camera Director (Q)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMERA_ORDER.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => engine.setCameraPreset(preset)}
                        className={`qf-btn rounded px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider ${
                          hud.cameraPreset === preset
                            ? 'border border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border border-slate-700 bg-slate-900/80 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {preset === 'auto' ? 'Auto Director' : preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

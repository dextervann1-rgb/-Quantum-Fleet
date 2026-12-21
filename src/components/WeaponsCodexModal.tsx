import React, { useState } from 'react';
import { Crosshair, Flame, Hexagon, Layers, Shield, Sparkles, Swords, X } from 'lucide-react';
import { MK_EVOLUTION_INFO, ORDNANCE_SPECS, OrdnanceType, SHIP_SPECS, ShipType } from '../game/types';

type CodexTab = 'fleet' | 'ordnance' | 'hazards' | 'enemies';

interface WeaponsCodexModalProps {
  onClose: () => void;
}

const SHIP_ORDER: ShipType[] = ['core', 'interceptor', 'frigate', 'cruiser', 'corsair', 'arc_weaver', 'dreadnought'];
const ORDNANCE_ORDER: OrdnanceType[] = ['sonar', 'strike', 'barrage', 'overdrive', 'stasis', 'barrier', 'vortex', 'ion_lance'];

const SHIP_VISUAL_NOTES: Record<ShipType, { visualCue: string; bestAgainst: string }> = {
  core: {
    visualCue: 'Large cyan command flagship at your backline with a glowing circular Carrier Link ring & cyan pulse bolts.',
    bestAgainst: 'Anchors your Core HP and powers up adjacent ships (+15% fire rate).',
  },
  interceptor: {
    visualCue: 'Sleek sky-blue twin-wing fighter firing rapid pairs of thin cyan-blue plasma bolts.',
    bestAgainst: 'Fast Scout Drones & Void Bombers (+40% bonus damage).',
  },
  frigate: {
    visualCue: 'Elongated indigo rail-hull firing a long, bright electric-blue piercing beam straight through multiple targets.',
    bestAgainst: 'Stacked enemy lanes and incoming Plasma Asteroids in a line.',
  },
  cruiser: {
    visualCue: 'Broad violet-magenta cruiser lobbing glowing purple mortar shells that erupt in splash rings and leave orange burn.',
    bestAgainst: 'Clustered enemy waves and detonating nearby Warp Mines.',
  },
  corsair: {
    visualCue: 'Angular gold-amber delta raider firing sharp golden twin lances that leave a glowing vulnerability mark.',
    bestAgainst: 'Bosses, Siege Walkers, Void Shield Weavers, and purple Void Shields (+65% DMG & +30% vulnerability).',
  },
  arc_weaver: {
    visualCue: 'Teal twin-coil catamaran destroyer crackling with jagged cyan-teal chain lightning arcs jumping across multiple enemies.',
    bestAgainst: 'Clustered shielded squads & Void Shield Weavers (1.5× shield shred + micro-stun across 3–5 targets).',
  },
  dreadnought: {
    visualCue: 'Heavy crimson-red capital warship firing thick dual ruby annihilation beams plus yellow auto-flak bursts.',
    bestAgainst: 'All-purpose heavy firepower + automatic anti-asteroid defense.',
  },
};

const ORDNANCE_VISUAL_NOTES: Record<OrdnanceType, { visualCue: string; targetLabel: string }> = {
  sonar: {
    visualCue: 'Expanding cyan radar ring over a 3×3 patch of the upper Enemy Grid; lights up hidden warship tiles.',
    targetLabel: 'Upper Enemy Grid (3×3)',
  },
  strike: {
    visualCue: 'Tall vertical crimson orbital beam dropping from orbit onto a single Enemy Grid tile.',
    targetLabel: 'Upper Enemy Grid (1 Tile)',
  },
  barrage: {
    visualCue: 'Nine magenta-fuchsia missiles raining across a 3×3 zone on either board with fiery shockwaves.',
    targetLabel: 'Either Grid (3×3)',
  },
  overdrive: {
    visualCue: 'Emerald shield spheres snap around every allied ship and purge purple EMP clouds instantly.',
    targetLabel: 'Instant — Whole Fleet',
  },
  stasis: {
    visualCue: 'Translucent ice-blue crystalline freeze field covering a 3×3 zone on your Allied Grid.',
    targetLabel: 'Lower Allied Grid (3×3)',
  },
  barrier: {
    visualCue: 'Glowing teal hexagonal energy dome over one tile that deflects crimson orbital locks & sweeps.',
    targetLabel: 'Lower Allied Grid (1 Tile)',
  },
  vortex: {
    visualCue: 'Swirling violet-and-cyan gravity singularity spinning on your Allied Grid that drags enemies inward and strips Void Shields.',
    targetLabel: 'Lower Allied Grid (Pull Radius)',
  },
  ion_lance: {
    visualCue: 'Massive sky-blue orbital column beam slicing straight down an entire lane on either grid.',
    targetLabel: 'Either Grid (Full Column / 3 Tiles)',
  },
};

const ShipWeaponVisual: React.FC<{ type: ShipType; accent: string }> = ({ type, accent }) => (
  <svg viewBox="0 0 180 68" className="h-16 w-full rounded-lg border border-slate-800 bg-[#050b18]" aria-hidden="true">
    <defs>
      <linearGradient id={`beam-${type}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={accent} stopOpacity="1" />
        <stop offset="100%" stopColor={accent} stopOpacity="0.15" />
      </linearGradient>
    </defs>
    {/* Subtle tactical grid reference */}
    <path d="M0 34 H180 M45 0 V68 M90 0 V68 M135 0 V68" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />

    {type === 'core' && (
      <>
        <circle cx="42" cy="34" r="24" fill="none" stroke={accent} strokeOpacity="0.35" strokeDasharray="4 3" strokeWidth="1.5" />
        <polygon points="24,34 40,20 62,34 40,48" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="2" />
        <circle cx="42" cy="34" r="5" fill="#ffffff" />
        <line x1="66" y1="34" x2="156" y2="34" stroke={`url(#beam-${type})`} strokeWidth="4" strokeLinecap="round" />
        <circle cx="156" cy="34" r="6" fill={accent} fillOpacity="0.4" />
      </>
    )}

    {type === 'interceptor' && (
      <>
        <polygon points="22,22 56,34 22,46 31,34" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <line x1="60" y1="27" x2="96" y2="27" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <line x1="60" y1="41" x2="96" y2="41" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <line x1="112" y1="27" x2="148" y2="27" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <line x1="112" y1="41" x2="148" y2="41" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      </>
    )}

    {type === 'frigate' && (
      <>
        <polygon points="18,26 58,31 58,37 18,42" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <line x1="60" y1="34" x2="168" y2="34" stroke={accent} strokeWidth="6" strokeOpacity="0.3" strokeLinecap="round" />
        <line x1="60" y1="34" x2="168" y2="34" stroke="#e0e7ff" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="104" cy="34" r="5" fill="none" stroke="#f43f5e" strokeWidth="1.5" />
        <circle cx="146" cy="34" r="5" fill="none" stroke="#f43f5e" strokeWidth="1.5" />
      </>
    )}

    {type === 'cruiser' && (
      <>
        <polygon points="20,24 46,20 58,34 46,48 20,44" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <path d="M58 34 Q102 6 144 34" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="5 3" />
        <circle cx="144" cy="34" r="15" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" />
        <circle cx="144" cy="34" r="6" fill="#fb923c" />
      </>
    )}

    {type === 'corsair' && (
      <>
        <polygon points="24,18 58,34 24,50 34,34" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <line x1="56" y1="29" x2="142" y2="34" stroke={accent} strokeWidth="2.4" />
        <line x1="56" y1="39" x2="142" y2="34" stroke={accent} strokeWidth="2.4" />
        <polygon points="146,20 160,34 146,48 132,34" fill="none" stroke={accent} strokeWidth="2" />
        <circle cx="146" cy="34" r="3.5" fill="#ffffff" />
      </>
    )}

    {type === 'arc_weaver' && (
      <>
        <polygon points="18,22 52,22 58,34 52,46 18,46 26,34" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <polyline points="58,34 78,24 94,38 118,20 136,42 158,28" fill="none" stroke={accent} strokeWidth="3.5" strokeOpacity="0.45" strokeLinejoin="round" />
        <polyline points="58,34 78,24 94,38 118,20 136,42 158,28" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="94" cy="38" r="5" fill={accent} fillOpacity="0.4" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="118" cy="20" r="5" fill={accent} fillOpacity="0.4" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="158" cy="28" r="5" fill={accent} fillOpacity="0.4" stroke="#ffffff" strokeWidth="1.2" />
      </>
    )}

    {type === 'dreadnought' && (
      <>
        <polygon points="16,18 46,18 62,34 46,50 16,50 24,34" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
        <line x1="60" y1="28" x2="162" y2="28" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="40" x2="162" y2="40" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <line x1="42" y1="22" x2="108" y2="10" stroke="#fde047" strokeWidth="1.8" strokeDasharray="3 2" />
        <circle cx="110" cy="10" r="3.5" fill="#fde047" />
      </>
    )}
  </svg>
);

const OrdnanceVisual: React.FC<{ type: OrdnanceType | 'nova'; accent: string }> = ({ type, accent }) => (
  <svg viewBox="0 0 180 60" className="h-14 w-full rounded-lg border border-slate-800 bg-[#050b18]" aria-hidden="true">
    {type === 'sonar' && (
      <>
        <circle cx="90" cy="30" r="22" fill={accent} fillOpacity="0.12" stroke={accent} strokeWidth="1.5" />
        <circle cx="90" cy="30" r="13" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="4 2" />
        <line x1="90" y1="30" x2="108" y2="18" stroke={accent} strokeWidth="2" />
        <rect x="96" y="23" width="6" height="6" fill="#22d3ee" />
      </>
    )}
    {type === 'strike' && (
      <>
        <line x1="90" y1="4" x2="90" y2="46" stroke={accent} strokeWidth="8" strokeOpacity="0.3" />
        <line x1="90" y1="4" x2="90" y2="46" stroke="#fff1f2" strokeWidth="2.5" />
        <ellipse cx="90" cy="46" rx="22" ry="7" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.5" />
      </>
    )}
    {type === 'barrage' && (
      <>
        {[58, 90, 122].map((x, idx) => (
          <g key={x}>
            <line x1={x - 10} y1="6" x2={x} y2={36 + (idx % 2) * 8} stroke={accent} strokeWidth="2.5" />
            <circle cx={x} cy={38 + (idx % 2) * 8} r="8" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.2" />
          </g>
        ))}
      </>
    )}
    {type === 'overdrive' && (
      <>
        {[52, 90, 128].map((x) => (
          <g key={x}>
            <circle cx={x} cy="30" r="14" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.8" />
            <polygon points={`${x - 6},34 ${x},22 ${x + 6},34`} fill="#ffffff" fillOpacity="0.85" />
          </g>
        ))}
      </>
    )}
    {type === 'stasis' && (
      <>
        <polygon points="90,8 120,20 120,40 90,52 60,40 60,20" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
        <path d="M90 14 V46 M74 22 L106 38 M106 22 L74 38" stroke="#e0f2fe" strokeWidth="1.5" />
      </>
    )}
    {type === 'barrier' && (
      <>
        <path d="M56 46 A34 30 0 0 1 124 46 Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" />
        <line x1="90" y1="6" x2="90" y2="17" stroke="#f43f5e" strokeWidth="2.5" />
        <path d="M80 18 L90 14 L100 18" fill="none" stroke="#ffffff" strokeWidth="1.8" />
      </>
    )}
    {type === 'vortex' && (
      <>
        <circle cx="90" cy="30" r="22" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="2" strokeDasharray="7 3" />
        <circle cx="90" cy="30" r="13" fill="none" stroke="#22d3ee" strokeWidth="1.8" strokeDasharray="4 2" />
        <circle cx="90" cy="30" r="5" fill="#090418" stroke="#ffffff" strokeWidth="1.5" />
      </>
    )}
    {type === 'ion_lance' && (
      <>
        <line x1="20" y1="30" x2="160" y2="30" stroke={accent} strokeWidth="10" strokeOpacity="0.28" strokeLinecap="round" />
        <line x1="20" y1="30" x2="160" y2="30" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        {[52, 90, 128].map((x) => (
          <circle key={x} cx={x} cy="30" r="7" fill="none" stroke={accent} strokeWidth="1.5" />
        ))}
      </>
    )}
    {type === 'nova' && (
      <>
        <circle cx="90" cy="30" r="24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 3" />
        <circle cx="90" cy="30" r="15" fill="#fbbf24" fillOpacity="0.28" stroke="#e879f9" strokeWidth="2" />
        <circle cx="90" cy="30" r="6" fill="#ffffff" />
      </>
    )}
  </svg>
);

const HAZARD_ITEMS = [
  {
    name: 'Plasma Asteroid',
    kind: 'Incoming Hazard',
    accent: '#f97316',
    visualCue: 'Glowing jagged orange-red rock streaking across your Allied Grid along a warning lane.',
    counter: 'Slam a Tetris piece [Space] onto it for a Perfect Counter (+520 PTS & AE), shoot it, or block with a Barrier Dome [6].',
  },
  {
    name: 'Enemy Orbital Target Lock',
    kind: 'Incoming Strike',
    accent: '#f43f5e',
    visualCue: 'Spinning crimson targeting reticle & pulsing red-glowing block counting down to impact.',
    counter: 'Drop an Aegis Barrier Dome [6] on that tile to trigger a Counter-Block (+350 PTS & +16 AE), or move your ship away.',
  },
  {
    name: 'Rift Laser Sweep',
    kind: 'Column Hazard',
    accent: '#e11d48',
    visualCue: 'Full-column glowing crimson warning line sweeping from the Enemy Grid toward your backline.',
    counter: 'Raise any tile in that column to Level 3+ (Fortified Bunker) or place a Barrier Dome [6] to stop the beam.',
  },
  {
    name: 'Volatile Warp Mine',
    kind: 'Triggerable Explosive',
    accent: '#fbbf24',
    visualCue: 'Floating gold-amber spiked sphere pulsing on an Allied Grid tile.',
    counter: 'Wait until raiders walk near it, then Slam [Space] or shoot it to trigger a massive 3×3 chain explosion!',
  },
  {
    name: 'EMP Ion Storm',
    kind: 'Disruption Cloud',
    accent: '#a855f7',
    visualCue: 'Drifting violet-purple electric storm cloud that cuts ship fire rate in half on affected tiles.',
    counter: 'Trigger Aegis Overdrive [4] or Sovereign Nova [X] to purge all EMP storms across the grid.',
  },
  {
    name: 'Salvage Beacon',
    kind: 'Allied Pickup',
    accent: '#34d399',
    visualCue: 'Spinning bright emerald-green crystal hovering over an Allied Grid tile.',
    counter: 'Slam a Tetris piece onto it or move any allied ship onto its tile for +36 AE & +1 Core HP.',
  },
  {
    name: 'Quantum Shield Pylon',
    kind: 'Allied Pickup',
    accent: '#22d3ee',
    visualCue: 'Floating bright cyan octagonal pylon pulsing with defensive energy.',
    counter: 'Slam or move a ship onto it to grant area Phase Shields to nearby ships plus +30 AE.',
  },
];

const ENEMY_UNITS = [
  {
    name: 'Scout Drone',
    accent: '#fb7185',
    visualCue: 'Small, fast crimson dart rushing down a lane.',
    counter: 'Pulse Interceptors (+40% bonus DMG) shred drone swarms quickly.',
  },
  {
    name: 'Rift Raider',
    accent: '#f43f5e',
    visualCue: 'Standard angular red-violet hostile warship advancing toward your Carrier.',
    counter: 'Railgun Frigates & Plasma Cruisers clear advancing lines efficiently.',
  },
  {
    name: 'Heavy Siege Walker',
    accent: '#f97316',
    visualCue: 'Bulky orange-crimson armored unit with high HP and often a purple Void Shield shell.',
    counter: 'Phase Corsairs (+65% DMG vs Siege/Shields) and Cryo Stasis [5] stop them cold.',
  },
  {
    name: 'Void Bomber',
    accent: '#e879f9',
    visualCue: 'Fast magenta-rimmed striker that flanks around Lv3+ bunkers and deals heavy Core damage.',
    counter: 'Intercept early with Interceptors or pull into a clump with EMP Singularity Vortex [7].',
  },
  {
    name: 'Void Shield Weaver',
    accent: '#c084fc',
    visualCue: 'Sleek violet support frigate with a rotating purple halo that pulses to restore Void Shields on nearby enemies.',
    counter: 'High-priority target! Shred its shield fast with Tesla Arc Destroyers, Phase Corsairs, or Orbital Ion Lance [8].',
  },
  {
    name: 'Rift Dreadnought Boss',
    accent: '#fbbf24',
    visualCue: 'Massive crimson-and-gold flagship with a top HUD health bar. Below 50% HP it enters Phase II Overdrive, restoring shields & firing dual locks.',
    counter: 'Set ships to Heavy priority [G], mark with Phase Corsairs, and use 0.5× Slow-Mo [Tab] to Barrier-block its locks.',
  },
  {
    name: 'Hidden Enemy Warships (Upper Grid)',
    accent: '#38bdf8',
    visualCue: '4 concealed warships (Void Carrier, Rift Destroyer, Eclipse Cruiser, Shadow Corvette) hidden under the upper grid.',
    counter: 'Scan with Sonar [1], then sink with Orbital Strike [2], Rift Barrage [3], or Orbital Ion Lance [8] to strip enemy fleet buffs and win!',
  },
];

const SPECIAL_TILES = [
  { name: 'Thermal Conduit', color: '#f97316', effect: 'Glowing orange deck — stationed ship gains +25% Weapon Damage.' },
  { name: 'Overcharge Node', color: '#22d3ee', effect: 'Glowing cyan deck — stationed ship gains +25% Fire Rate & extra AE on slam.' },
  { name: 'Gravity Well', color: '#a855f7', effect: 'Deep violet deck — slows enemy raiders passing over it by 44%.' },
  { name: 'Quantum Relay', color: '#38bdf8', effect: 'Bright blue deck — grants +1.6 weapon range and remote Carrier Link aura.' },
  { name: 'Nano-Repair Bay', color: '#34d399', effect: 'Emerald medical deck — continuously heals stationed ship (+0.38 HP/s) & heals Core on line clear.' },
  { name: 'Fortified Bunker (Lv 3–4)', color: '#94a3b8', effect: 'Any tile stacked 3+ levels high — blocks Rift Laser Sweeps & absorbs Enemy Orbital Locks.' },
];

export const WeaponsCodexModal: React.FC<WeaponsCodexModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<CodexTab>('fleet');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050e]/82 p-3 sm:p-5">
      <div className="qf-surface-strong flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-cyan-500/20 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-white sm:text-xl">
              Battlefield Weapons &amp; Visual Guide
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Identify every ship weapon, orbital strike, hazard, enemy unit, and special tile on the 3D battlefield
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Weapons Guide"
            className="qf-btn shrink-0 rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-cyan-500/15 bg-[#050b18]/75 px-5 py-3 sm:px-6">
          {(
            [
              { id: 'fleet', label: 'Allied Ship Weapons (7)', icon: Swords },
              { id: 'ordnance', label: 'Orbital Ordnance & Nova (9)', icon: Crosshair },
              { id: 'hazards', label: 'Hazards & Pickups (7)', icon: Flame },
              { id: 'enemies', label: 'Enemies & Special Tiles', icon: Layers },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`qf-btn flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Visual Reference Grid */}
        <div className="qf-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {tab === 'fleet' && (
            <div className="grid gap-4 md:grid-cols-2">
              {SHIP_ORDER.map((type) => {
                const spec = SHIP_SPECS[type];
                const note = SHIP_VISUAL_NOTES[type];
                return (
                  <div
                    key={type}
                    className="flex flex-col justify-between rounded-xl border border-cyan-500/20 bg-[#081022] p-4"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-extrabold text-white" style={{ color: spec.accent }}>
                          {spec.name}
                        </h3>
                        <span className="font-mono-num text-xs font-semibold text-slate-300">
                          {spec.cost === 0 ? 'HQ Flagship' : `${spec.cost} AE`}
                        </span>
                      </div>

                      <div className="mt-0.5 text-xs font-semibold text-cyan-200">
                        Weapon: {spec.weaponName}
                      </div>

                      <div className="mt-2.5">
                        <ShipWeaponVisual type={type} accent={spec.accent} />
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-300">
                        <p>
                          <strong className="text-white">Look for:</strong> {note.visualCue}
                        </p>
                        <p>
                          <strong className="text-emerald-300">Best use:</strong> {note.bestAgainst}
                        </p>
                        <p className="text-[11px] text-amber-200/90">
                          <strong>Mk II:</strong> {MK_EVOLUTION_INFO[type].mk2} · <strong>Mk III:</strong> {MK_EVOLUTION_INFO[type].mk3}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800 pt-2.5 font-mono-num text-[11px] text-slate-400">
                      <span>HP {spec.maxHp}</span>
                      <span aria-hidden="true">·</span>
                      <span>DMG {spec.damage}</span>
                      <span aria-hidden="true">·</span>
                      <span>Range {spec.range}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-slate-300">{spec.moveDesc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'ordnance' && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {ORDNANCE_ORDER.map((type) => {
                  const spec = ORDNANCE_SPECS[type];
                  const note = ORDNANCE_VISUAL_NOTES[type];
                  return (
                    <div
                      key={type}
                      className="flex flex-col justify-between rounded-xl border border-cyan-500/20 bg-[#081022] p-4"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-base font-extrabold" style={{ color: spec.accent }}>
                            [{spec.hotkey}] {spec.name}
                          </h3>
                          <span className="font-mono-num text-xs font-semibold text-cyan-200">
                            {spec.cost} AE · {spec.cooldown}s CD
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">Target: {note.targetLabel}</div>

                        <div className="mt-2.5">
                          <OrdnanceVisual type={type} accent={spec.accent} />
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-300">
                          <p>
                            <strong className="text-white">Look for:</strong> {note.visualCue}
                          </p>
                          <p>
                            <strong className="text-cyan-200">Effect:</strong> {spec.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sovereign Quantum Nova Ultimate */}
              <div className="rounded-xl border border-amber-400/45 bg-[#101222] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-amber-300">
                    <Sparkles className="h-4 w-4" />
                    [X] Sovereign Quantum Nova (Ultimate)
                  </h3>
                  <span className="font-mono-num text-xs font-semibold text-amber-200">
                    0 AE · Charges to 100% from kills &amp; counters
                  </span>
                </div>
                <div className="mt-2.5">
                  <OrdnanceVisual type="nova" accent="#fbbf24" />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-200">
                  <strong className="text-white">Look for:</strong> A massive golden-and-magenta expanding shockwave bursting from your Sovereign Carrier. Vaporizes incoming asteroids &amp; orbital locks, purges EMP storms, shields your whole fleet for 5.5s, strips enemy Void Shields, blasts every raider, and reveals 2 hidden Enemy Warship segments!
                </p>
              </div>
            </div>
          )}

          {tab === 'hazards' && (
            <div className="grid gap-3.5 md:grid-cols-2">
              {HAZARD_ITEMS.map((item) => (
                <div key={item.name} className="rounded-xl border border-cyan-500/20 bg-[#081022] p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-extrabold uppercase tracking-wide" style={{ color: item.accent }}>
                      {item.name}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-400">{item.kind}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    <strong className="text-white">Look for:</strong> {item.visualCue}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    <strong className="text-emerald-300">How to handle:</strong> {item.counter}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'enemies' && (
            <div className="space-y-6">
              <div>
                <div className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-rose-300">
                  <Shield className="h-3.5 w-3.5" />
                  Hostile Fleet Units &amp; Bosses
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {ENEMY_UNITS.map((unit) => (
                    <div key={unit.name} className="rounded-xl border border-rose-500/20 bg-[#0b0d1e] p-3.5">
                      <h3 className="font-display text-sm font-extrabold" style={{ color: unit.accent }}>
                        {unit.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        <strong className="text-white">Look for:</strong> {unit.visualCue}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        <strong className="text-cyan-300">Counter:</strong> {unit.counter}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
                  <Hexagon className="h-3.5 w-3.5" />
                  Special Allied Grid Tiles &amp; Bunkers
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {SPECIAL_TILES.map((tile) => (
                    <div key={tile.name} className="rounded-xl border border-cyan-500/20 bg-[#081022] p-3">
                      <div className="font-display text-xs font-extrabold uppercase tracking-wide" style={{ color: tile.color }}>
                        {tile.name}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{tile.effect}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 bg-[#050b18]/90 px-5 py-3 text-xs text-slate-400 sm:px-6">
          <span>Tip: Press [B] anytime during combat to open or close this Battlefield Weapons Guide.</span>
          <button
            type="button"
            onClick={onClose}
            className="qf-btn rounded-lg border border-cyan-400/60 bg-cyan-500/20 px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-cyan-100 hover:bg-cyan-500/30"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};

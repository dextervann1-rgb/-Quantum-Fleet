export const GRID_SIZE = 8;
export const MAX_LEVEL = 4;
export const TILE_SIZE = 1.25;
export const TILE_STEP = 1.32;
export const LEVEL_HEIGHT = 0.44;
export const PLAYER_BOARD_Z = 6.2;
export const ENEMY_BOARD_Z = -6.2;

export const APP_ICON_URL = '/src/assets/images/quantum_fleet_icon_1796964750821.jpg';

export type TileModifier = 'normal' | 'thermal' | 'overcharge' | 'gravity' | 'relay' | 'repair';
export type TetrominoKey = 'I' | 'L' | 'J' | 'T' | 'O' | 'S' | 'Z';
export type ShipType = 'core' | 'interceptor' | 'frigate' | 'cruiser' | 'corsair' | 'dreadnought';
export type OrdnanceType = 'sonar' | 'strike' | 'barrage' | 'overdrive' | 'stasis' | 'barrier';
export type EnemyCreepType = 'drone' | 'raider' | 'siege' | 'bomber' | 'boss';
export type GamePhase = 'BUILD' | 'LOCKDOWN' | 'RIFT_SHIFT';
export type GameScreen = 'title' | 'briefing' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'standard' | 'endless';
export type TacticalStance = 'balanced' | 'assault' | 'fortify';
export type AiMode = 'ADAPTIVE' | 'AGGRESSIVE' | 'DEFENSIVE';
export type CameraPreset = 'auto' | 'overview' | 'trench' | 'top' | 'tactical' | 'cinematic';
export type ActiveDockTab = 'sculpt' | 'fleet' | 'ordnance';

export type SectorId = 'cobalt_nebula' | 'helios_forge' | 'emerald_rift' | 'crimson_singularity' | 'sovereign_apex';
export type SkillTier = 'cadet' | 'commander' | 'admiral' | 'apex';
export type ThreatKind = 'none' | 'approach' | 'lockon' | 'asteroid' | 'sweep';

export interface SectorConfig {
  id: SectorId;
  index: number;
  name: string;
  code: string;
  subtitle: string;
  skillLevel: number; // 1..5
  recommendedRank: number;
  aiDoctrine: string;
  tacticalBrief: string;
  counterAdvice: string;
  mutatorName: string;
  mutatorDesc: string;
  scoreMult: number;
  xpMult: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  hazardRateMult: number;
  accent: string;
  theme: {
    bgHex: number;
    fogHex: number;
    fogDensity: number;
    hemiSky: number;
    hemiGround: number;
    keyHex: number;
    rimHex: number;
    glowA: number;
    glowB: number;
    gridMajor: number;
    gridMinor: number;
    nebulaPrimary: string;
    nebulaSecondary: string;
    landmarkKind: 'jumpgate' | 'solar_corona' | 'crystal_spires' | 'black_hole' | 'quantum_pulsar';
  };
}

export interface SkillTierConfig {
  id: SkillTier;
  name: string;
  subtitle: string;
  scoreMult: number;
  xpMult: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  aiAggression: number;
  accent: string;
}

export interface OpeningDoctrine {
  id: string;
  name: string;
  tag: string;
  description: string;
  accent: string;
}

export interface PlayerTile {
  x: number;
  z: number;
  level: number;
  modifier: TileModifier;
  shieldedUntil: number;
  empUntil: number;
  barrierUntil: number;
  stasisUntil: number;
  damageFlash: number;
  // Live threat telemetry for approaching enemy / target-block glow
  threatLevel: number; // 0..1 urgency glow
  threatKind: ThreatKind;
}

export interface EnemyTile {
  x: number;
  z: number;
  state: 'unknown' | 'miss' | 'hit' | 'sonar';
  sonarTimer: number;
  shipId: string | null;
  hitFlash: number;
}

export interface ActiveTetromino {
  key: TetrominoKey;
  cells: Array<[number, number]>;
  x: number;
  z: number;
  rotation: number;
}

export interface FleetShip {
  id: string;
  type: ShipType;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  flakCooldown: number;
  fireRate: number;
  damage: number;
  range: number;
  yaw: number;
  targetYaw: number;
  shieldTimer: number;
  recoil: number;
  kills: number;
  tier: number;
  isFocusFire: boolean;
  carrierLinked: boolean;
}

export interface EnemyCreep {
  id: string;
  type: EnemyCreepType;
  lane: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  damage: number;
  stunTimer: number;
  slowTimer: number;
  vulnTimer: number; // Applied by Corsair Cryo-Disruptor (+30% incoming damage)
  burnTimer: number; // Applied by Cruiser Plasma Mortar (DoT)
  hitFlash: number;
  scoreValue: number;
  aeReward: number;
  elite: boolean;
  bossStrikeTimer: number;
}

export interface EnemyWarship {
  id: string;
  name: string;
  roleBonus: string;
  length: number;
  cells: Array<{ x: number; z: number; hit: boolean }>;
  sunk: boolean;
}

export type ObstacleKind =
  | 'asteroid'
  | 'emp_storm'
  | 'salvage_beacon'
  | 'rift_sweep'
  | 'stasis_field'
  | 'barrier_dome'
  | 'warp_mine'
  | 'shield_pylon'
  | 'enemy_lock';

export interface DynamicObstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  radius: number;
  timer: number;
  maxTimer: number;
  telegraph: number;
  lane: number;
  hitFlash: number;
  triggered: boolean;
}

export interface SynergyPerk {
  id: string;
  name: string;
  tag: string;
  description: string;
  accent: string;
}

export interface RiftEventInfo {
  id: string;
  name: string;
  description: string;
  remaining: number;
  duration: number;
  accent: string;
}

export interface ObjectiveItem {
  id: string;
  label: string;
  detail: string;
  progress: number;
  target: number;
  rewardAe: number;
  rewardScore: number;
  rewardXp: number;
  completed: boolean;
  failed?: boolean;
}

export interface ThreatWarning {
  id: string;
  x: number;
  z: number;
  kind: ThreatKind;
  urgency: number; // 0..1
  label: string;
}

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  createdAt: number;
}

export type VisualEffectEvent =
  | {
      kind: 'laser';
      from: [number, number, number];
      to: [number, number, number];
      color: number;
      width: number;
      weapon?: 'pulse' | 'cryo' | 'heavy' | 'flak' | 'enemy';
      crit?: boolean;
    }
  | { kind: 'railgun'; from: [number, number, number]; to: [number, number, number]; color: number; crit?: boolean }
  | {
      kind: 'projectile';
      from: [number, number, number];
      to: [number, number, number];
      color: number;
      arc: number;
      splash: boolean;
      crit?: boolean;
    }
  | { kind: 'explosion'; pos: [number, number, number]; color: number; scale: number; count: number; debris?: boolean }
  | { kind: 'shockwave'; pos: [number, number, number]; color: number; radius: number }
  | { kind: 'shield_hit'; pos: [number, number, number]; color: number }
  | { kind: 'sonar'; pos: [number, number, number]; radius: number }
  | { kind: 'strike'; pos: [number, number, number]; hit: boolean }
  | { kind: 'barrage'; positions: Array<[number, number, number]> }
  | { kind: 'slam'; pos: [number, number, number]; intensity: number; perfect?: boolean }
  | { kind: 'rift_sweep'; laneX: number; zStart: number; zEnd: number }
  | { kind: 'shield_pulse'; pos: [number, number, number] }
  | { kind: 'beacon_collect'; pos: [number, number, number] }
  | { kind: 'stasis_cast'; pos: [number, number, number] }
  | { kind: 'barrier_cast'; pos: [number, number, number] }
  | { kind: 'mine_blast'; pos: [number, number, number] }
  | { kind: 'sovereign_nova'; pos: [number, number, number] };

export interface ShipSpec {
  type: ShipType;
  name: string;
  shortName: string;
  weaponName: string;
  tacticRole: string;
  cost: number;
  maxHp: number;
  damage: number;
  fireRate: number;
  range: number;
  moveDesc: string;
  accent: string;
  hex: number;
}

export interface OrdnanceSpec {
  type: OrdnanceType;
  name: string;
  shortName: string;
  hotkey: string;
  cost: number;
  cooldown: number;
  targetBoard: 'enemy' | 'player' | 'either' | 'instant';
  description: string;
  accent: string;
}

export interface UpgradeLevels {
  ae: number;
  hp: number;
  dmg: number;
  deploy: number;
  sonar: number;
  score: number;
  shield: number;
  crit: number;
  stasis: number;
  tactics: number;
}

export interface MatchRecord {
  id: string;
  date: string;
  mode: GameMode;
  sectorId: SectorId;
  skillTier: SkillTier;
  victory: boolean;
  reason: string;
  score: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  cycle: number;
  maxCombo: number;
  kills: number;
  asteroidsShattered: number;
  linesCleared: number;
  enemySegmentsHit: number;
  objectivesCompleted: number;
}

export interface PlayerProfile {
  xp: number;
  rank: number;
  upgradePoints: number;
  upgrades: UpgradeLevels;
  clearedSectors: SectorId[];
  highScore: number;
  endlessHighScore: number;
  bestCombo: number;
  bestCycle: number;
  totalMatches: number;
  wins: number;
  totalKills: number;
  totalAsteroids: number;
  totalLinesCleared: number;
  lastDailyBonus: string;
  tutorialSeen: boolean;
  matchHistory: MatchRecord[];
}

export interface GameSettings {
  quality: 'high' | 'medium';
  masterVolume: number;
  muted: boolean;
  ambientPulse: boolean;
  screenShake: boolean;
  cinematicTitle: boolean;
  autoEngage: boolean;
}

export interface ScoreBreakdown {
  combatScore: number;
  tectonicScore: number;
  obstacleScore: number;
  fleetScore: number;
  objectiveScore: number;
  survivalBonus: number;
  totalScore: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  isNewHighScore: boolean;
  xpEarned: number;
  rankedUp: boolean;
  bonusPtsEarned: number;
  bonusPtReasons: string[];
}

export interface BriefingPreview {
  mode: GameMode;
  sectorId: SectorId;
  skillTier: SkillTier;
  doctrineId: string;
  objectives: ObjectiveItem[];
  warshipBlueprint: Array<{ name: string; roleBonus: string; length: number }>;
}

export interface HudSnapshot {
  screen: GameScreen;
  mode: GameMode;
  sectorId: SectorId;
  skillTier: SkillTier;
  doctrineId: string;
  briefing: BriefingPreview | null;
  stance: TacticalStance;
  phase: GamePhase;
  phaseTime: number;
  phaseDuration: number;
  cycle: number;
  score: number;
  highScore: number;
  combo: number;
  maxCombo: number;
  multiplier: number;
  comboTimer: number;
  ae: number;
  coreHp: number;
  coreMaxHp: number;
  linesCleared: number;
  linesTarget: number;
  enemySegmentsLeft: number;
  enemySegmentsTotal: number;
  enemyShipsSunk: number;
  enemyShipsTotal: number;
  enemyWarships: Array<{ id: string; name: string; roleBonus: string; sunk: boolean; remaining: number; length: number }>;
  aiMode: AiMode;
  nextPiece: TetrominoKey;
  heldPiece: TetrominoKey | null;
  canHold: boolean;
  selectedShipId: string | null;
  selectedShip: FleetShip | null;
  deployMode: ShipType | null;
  ordnanceMode: OrdnanceType | null;
  ordnanceCooldowns: Record<OrdnanceType, number>;
  activePerks: SynergyPerk[];
  pendingPerkChoices: SynergyPerk[] | null;
  activeRiftEvent: RiftEventInfo | null;
  objectives: ObjectiveItem[];
  activeThreats: ThreatWarning[];
  activeObstaclesCount: number;
  activeAsteroidsCount: number;
  activeBeaconsCount: number;
  activeBossHp: { hp: number; maxHp: number } | null;
  alertBanner: { text: string; tone: 'cyan' | 'amber' | 'rose' | 'emerald' } | null;
  autoEngage: boolean;
  cameraPreset: CameraPreset;
  novaCharge: number;
  hoveredTileInfo: {
    coord: string;
    summary: string;
    tone: 'cyan' | 'amber' | 'rose' | 'emerald';
  } | null;
  matchStats: {
    kills: number;
    asteroidsShattered: number;
    beaconsCollected: number;
    ordnanceFired: number;
    shipsDeployed: number;
    perfectCounters: number;
    blocksCountered: number;
    minesDetonated: number;
  };
  gameOverData: {
    victory: boolean;
    reason: string;
    breakdown: ScoreBreakdown;
  } | null;
}

export const SECTORS: SectorConfig[] = [
  {
    id: 'cobalt_nebula',
    index: 1,
    name: 'Cobalt Nebula Relay',
    code: 'SEC-01',
    subtitle: 'Orbital frontier around a stabilized deep-space jump gate',
    skillLevel: 1,
    recommendedRank: 1,
    aiDoctrine: 'Balanced Recon Waves',
    tacticalBrief:
      'Hostile scouts are probing the perimeter jump-gate. Establish Carrier-linked firing lanes, clear Tectonic Lines for early Synergies, and use Sonar before striking the hidden armada.',
    counterAdvice: 'Use Pulse Interceptors on flanks and Counter-Slam Asteroids for rapid Aether acceleration.',
    mutatorName: 'Relay Grid Amplification',
    mutatorDesc: 'Extra Quantum Relay conduits spawn on the Allied Grid (+1.6 range & remote Carrier Link).',
    scoreMult: 1.0,
    xpMult: 1.0,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    hazardRateMult: 1.0,
    accent: '#22d3ee',
    theme: {
      bgHex: 0x040711,
      fogHex: 0x040711,
      fogDensity: 0.012,
      hemiSky: 0x7dd3fc,
      hemiGround: 0x160a24,
      keyHex: 0xfff1dc,
      rimHex: 0x38bdf8,
      glowA: 0x22d3ee,
      glowB: 0xe879f9,
      gridMajor: 0x164e63,
      gridMinor: 0x0c1930,
      nebulaPrimary: 'rgba(14, 165, 233, 0.36)',
      nebulaSecondary: 'rgba(168, 85, 247, 0.28)',
      landmarkKind: 'jumpgate',
    },
  },
  {
    id: 'helios_forge',
    index: 2,
    name: 'Helios Forge Belt',
    code: 'SEC-02',
    subtitle: 'Molten debris field orbiting a flaring binary star',
    skillLevel: 2,
    recommendedRank: 2,
    aiDoctrine: 'Asteroid Barrage & Thermal Push',
    tacticalBrief:
      'Solar storms hurl dense Plasma Asteroids across the battlefield while armored bombers exploit thermal vents. Watch glowing target lanes and Counter-Slam rocks before they smash your ships.',
    counterAdvice: 'Deploy Railgun Frigates and Valkyrie Auto-Flak; keep Hold piece ready to Counter-Slam asteroids.',
    mutatorName: 'Solar Thermal Surge',
    mutatorDesc: '+35% Asteroid activity & extra Thermal Conduits (+25% ship DMG) across midfield.',
    scoreMult: 1.18,
    xpMult: 1.18,
    enemyHpMult: 1.14,
    enemySpeedMult: 1.08,
    hazardRateMult: 1.25,
    accent: '#f59e0b',
    theme: {
      bgHex: 0x110704,
      fogHex: 0x120805,
      fogDensity: 0.0115,
      hemiSky: 0xfdba74,
      hemiGround: 0x290c06,
      keyHex: 0xffe4b5,
      rimHex: 0xf97316,
      glowA: 0xf59e0b,
      glowB: 0xf43f5e,
      gridMajor: 0x7c2d12,
      gridMinor: 0x2b1008,
      nebulaPrimary: 'rgba(245, 158, 11, 0.40)',
      nebulaSecondary: 'rgba(239, 68, 68, 0.28)',
      landmarkKind: 'solar_corona',
    },
  },
  {
    id: 'emerald_rift',
    index: 3,
    name: 'Emerald Rift Expanse',
    code: 'SEC-03',
    subtitle: 'Ionized crystal trench laced with drifting warp mines',
    skillLevel: 3,
    recommendedRank: 4,
    aiDoctrine: 'Ion Disruption & Weak-Lane Flanking',
    tacticalBrief:
      'Enemy commanders actively target your least-defended lane while ion squalls scramble ship sensors. Trigger Warp Mines when raiders cluster, and save Aegis Overdrive to purge EMP storms.',
    counterAdvice: 'Use Plasma Cruisers to detonate Warp Mines and place Aegis Barrier Domes on locked tiles.',
    mutatorName: 'Volatile Minefield & Ion Drift',
    mutatorDesc: 'Extra Warp Mines & Nano-Repair Bays appear; EMP storms drift faster.',
    scoreMult: 1.36,
    xpMult: 1.32,
    enemyHpMult: 1.28,
    enemySpeedMult: 1.15,
    hazardRateMult: 1.35,
    accent: '#10b981',
    theme: {
      bgHex: 0x03110e,
      fogHex: 0x03120f,
      fogDensity: 0.012,
      hemiSky: 0x6ee7b7,
      hemiGround: 0x081c24,
      keyHex: 0xd1fae5,
      rimHex: 0x14b8a6,
      glowA: 0x10b981,
      glowB: 0x38bdf8,
      gridMajor: 0x065f46,
      gridMinor: 0x062620,
      nebulaPrimary: 'rgba(16, 185, 129, 0.38)',
      nebulaSecondary: 'rgba(6, 182, 212, 0.28)',
      landmarkKind: 'crystal_spires',
    },
  },
  {
    id: 'crimson_singularity',
    index: 4,
    name: 'Crimson Singularity',
    code: 'SEC-04',
    subtitle: 'Event horizon fortress guarded by elite shielded juggernauts',
    skillLevel: 4,
    recommendedRank: 6,
    aiDoctrine: 'Pincer Siege & Elite Shields',
    tacticalBrief:
      'Near the accretion disk, hostile ships deploy void-shielded Siege Juggernauts and rapid Rift Laser Sweeps. Build Lv3+ bunker walls along threatened columns and shatter shields with Phase Corsairs.',
    counterAdvice: 'Mark shielded juggernauts with Phase Corsairs (+30% Vulnerability) and freeze lanes with Cryo Stasis.',
    mutatorName: 'Event Horizon Gravity',
    mutatorDesc: 'Elite Void-Shielded raiders spawn from Cycle 1; Gravity Wells and Rift Sweeps intensify.',
    scoreMult: 1.58,
    xpMult: 1.5,
    enemyHpMult: 1.44,
    enemySpeedMult: 1.2,
    hazardRateMult: 1.48,
    accent: '#f43f5e',
    theme: {
      bgHex: 0x12030b,
      fogHex: 0x13040c,
      fogDensity: 0.0115,
      hemiSky: 0xfda4af,
      hemiGround: 0x1f0724,
      keyHex: 0xffe4e6,
      rimHex: 0xe11d48,
      glowA: 0xf43f5e,
      glowB: 0xa855f7,
      gridMajor: 0x881337,
      gridMinor: 0x2b0918,
      nebulaPrimary: 'rgba(244, 63, 94, 0.42)',
      nebulaSecondary: 'rgba(147, 51, 234, 0.30)',
      landmarkKind: 'black_hole',
    },
  },
  {
    id: 'sovereign_apex',
    index: 5,
    name: 'Sovereign Apex Core',
    code: 'SEC-05',
    subtitle: 'Grandmaster crucible beneath a hyper-luminous quantum pulsar',
    skillLevel: 5,
    recommendedRank: 8,
    aiDoctrine: 'Adaptive Grandmaster Counter-AI',
    tacticalBrief:
      'The enemy fleet AI reads your formation in real time—focusing orbital locks onto upgraded capital ships while launching coordinated boss assaults. Master stance-dancing, counter-blocks, and Mk III upgrades.',
    counterAdvice: 'Shift to Fortify (T) during incoming orbital locks, drop Barrier Domes to counter-block for +350 PTS, and sink the Void Carrier first.',
    mutatorName: 'Pulsar Overdrive Crucible',
    mutatorDesc: 'Allied & Enemy tempos both accelerate; Boss spawns every 2nd Cycle for massive bounty!',
    scoreMult: 1.85,
    xpMult: 1.75,
    enemyHpMult: 1.62,
    enemySpeedMult: 1.26,
    hazardRateMult: 1.6,
    accent: '#e879f9',
    theme: {
      bgHex: 0x090518,
      fogHex: 0x090518,
      fogDensity: 0.011,
      hemiSky: 0xe9d5ff,
      hemiGround: 0x1c1205,
      keyHex: 0xfef3c7,
      rimHex: 0xc084fc,
      glowA: 0xfbbf24,
      glowB: 0xe879f9,
      gridMajor: 0x581c87,
      gridMinor: 0x1d1035,
      nebulaPrimary: 'rgba(232, 121, 249, 0.36)',
      nebulaSecondary: 'rgba(251, 191, 36, 0.32)',
      landmarkKind: 'quantum_pulsar',
    },
  },
];

export const SKILL_TIERS: SkillTierConfig[] = [
  {
    id: 'cadet',
    name: 'Standard',
    subtitle: 'Balanced tactical cadence',
    scoreMult: 1.0,
    xpMult: 1.0,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    aiAggression: 1.0,
    accent: '#22d3ee',
  },
  {
    id: 'commander',
    name: 'Veteran',
    subtitle: 'Smarter flanks · +20% Score & XP',
    scoreMult: 1.2,
    xpMult: 1.2,
    enemyHpMult: 1.18,
    enemySpeedMult: 1.1,
    aiAggression: 1.22,
    accent: '#34d399',
  },
  {
    id: 'admiral',
    name: 'Admiral',
    subtitle: 'Elite shields & locks · +45% Score & XP',
    scoreMult: 1.45,
    xpMult: 1.42,
    enemyHpMult: 1.38,
    enemySpeedMult: 1.2,
    aiAggression: 1.45,
    accent: '#f59e0b',
  },
  {
    id: 'apex',
    name: 'Apex',
    subtitle: 'Relentless competitive AI · +80% Score & XP',
    scoreMult: 1.8,
    xpMult: 1.7,
    enemyHpMult: 1.62,
    enemySpeedMult: 1.3,
    aiAggression: 1.72,
    accent: '#f43f5e',
  },
];

export const OPENING_DOCTRINES: OpeningDoctrine[] = [
  {
    id: 'vanguard',
    name: 'Vanguard Strike Package',
    tag: '+1 Phase Corsair · +10% Crit',
    description: 'Begin with a stealth Phase Corsair on flank plus heightened targeting optics for early Siege kills.',
    accent: '#fbbf24',
  },
  {
    id: 'bastion',
    name: 'Fortress Blueprints',
    tag: '+2 Core HP · Pre-Built Lv2 Bunkers',
    description: 'Reinforce the Sovereign Carrier with +2 HP and raised Lv2 defensive bastion tiles on entry.',
    accent: '#34d399',
  },
  {
    id: 'recon',
    name: 'Deep-Scan Initiative',
    tag: '+35 Start AE · Instant Recon Ping',
    description: 'Start with +35 bonus Aether and automatically reveal 2 Enemy Warship hull coordinates on Cycle 1.',
    accent: '#22d3ee',
  },
];

export function getSectorConfig(id: SectorId): SectorConfig {
  return SECTORS.find((s) => s.id === id) || SECTORS[0];
}

export function getSkillTierConfig(id: SkillTier): SkillTierConfig {
  return SKILL_TIERS.find((s) => s.id === id) || SKILL_TIERS[0];
}

export const SHIP_SPECS: Record<ShipType, ShipSpec> = {
  core: {
    type: 'core',
    name: 'Sovereign Carrier',
    shortName: 'Carrier',
    weaponName: 'Harmonic Pulse + Link Aura',
    tacticRole: 'Boosts adjacent ships +15% Fire Rate & anchors Core HP.',
    cost: 0,
    maxHp: 12,
    damage: 1.75,
    fireRate: 1.22,
    range: 4.8,
    moveDesc: 'Command Core — empowers adjacent allied ships with a quantum link.',
    accent: '#22d3ee',
    hex: 0x22d3ee,
  },
  interceptor: {
    type: 'interceptor',
    name: 'Pulse Interceptor',
    shortName: 'Interceptor',
    weaponName: 'Twin-Bolt Pulse Cannons',
    tacticRole: '+40% DMG vs fast Drones & Bombers. Rapid twin salvos.',
    cost: 22,
    maxHp: 4,
    damage: 1.38,
    fireRate: 0.56,
    range: 4.5,
    moveDesc: 'Moves 1 tile orthogonally/forward. Rapid swarm shredder.',
    accent: '#38bdf8',
    hex: 0x38bdf8,
  },
  frigate: {
    type: 'frigate',
    name: 'Railgun Frigate',
    shortName: 'Frigate',
    weaponName: 'Hyper-Velocity Piercing Railgun',
    tacticRole: 'PIERCES all raiders & asteroids in a straight line!',
    cost: 38,
    maxHp: 6,
    damage: 2.95,
    fireRate: 1.22,
    range: 7.8,
    moveDesc: 'Slides orthogonally up to 4 tiles. Line-piercing railgun.',
    accent: '#818cf8',
    hex: 0x818cf8,
  },
  cruiser: {
    type: 'cruiser',
    name: 'Plasma Cruiser',
    shortName: 'Cruiser',
    weaponName: 'Arcing Plasma Mortar',
    tacticRole: 'Explosive AoE shell + 3s Plasma Burn DoT on clusters.',
    cost: 44,
    maxHp: 6,
    damage: 2.5,
    fireRate: 1.05,
    range: 6.6,
    moveDesc: 'Slides diagonally. Arcing plasma artillery with burn AoE.',
    accent: '#e879f9',
    hex: 0xe879f9,
  },
  corsair: {
    type: 'corsair',
    name: 'Phase Corsair',
    shortName: 'Corsair',
    weaponName: 'Cryo-Disruptor Lances',
    tacticRole: '+65% vs Boss/Siege/Shields & marks target (+30% DMG taken).',
    cost: 48,
    maxHp: 5,
    damage: 3.2,
    fireRate: 0.92,
    range: 5.6,
    moveDesc: 'L-jumps over high terrain. Armor-shredding shield-breaker.',
    accent: '#fbbf24',
    hex: 0xfbbf24,
  },
  dreadnought: {
    type: 'dreadnought',
    name: 'Valkyrie Dreadnought',
    shortName: 'Dreadnought',
    weaponName: 'Quantum Annihilator + Auto-Flak',
    tacticRole: 'Twin capital cannons + autonomous anti-asteroid flak battery.',
    cost: 76,
    maxHp: 11,
    damage: 4.25,
    fireRate: 0.82,
    range: 8.2,
    moveDesc: 'Omni-directional capital ship with dual-target flak.',
    accent: '#f43f5e',
    hex: 0xf43f5e,
  },
};

export const ORDNANCE_SPECS: Record<OrdnanceType, OrdnanceSpec> = {
  sonar: {
    type: 'sonar',
    name: 'Quantum Sonar',
    shortName: 'Sonar',
    hotkey: '1',
    cost: 18,
    cooldown: 3.4,
    targetBoard: 'enemy',
    description: 'Scans 3×3 Enemy sector; revealed hulls take bonus score & refund AE on strike.',
    accent: '#22d3ee',
  },
  strike: {
    type: 'strike',
    name: 'Orbital Strike',
    shortName: 'Strike',
    hotkey: '2',
    cost: 28,
    cooldown: 2.4,
    targetBoard: 'enemy',
    description: 'Precision Enemy Grid beam. Direct hull hits refund +12 AE & halve cooldown!',
    accent: '#f43f5e',
  },
  barrage: {
    type: 'barrage',
    name: 'Rift Barrage',
    shortName: 'Barrage',
    hotkey: '3',
    cost: 52,
    cooldown: 7.0,
    targetBoard: 'either',
    description: '3×3 saturation salvo on EITHER board — obliterates hulls, raiders & asteroids.',
    accent: '#e879f9',
  },
  overdrive: {
    type: 'overdrive',
    name: 'Aegis Overdrive',
    shortName: 'Overdrive',
    hotkey: '4',
    cost: 40,
    cooldown: 11.0,
    targetBoard: 'instant',
    description: 'Instant fleet shields, EMP purge, and +45% weapon overdrive burst.',
    accent: '#34d399',
  },
  stasis: {
    type: 'stasis',
    name: 'Cryo Stasis Field',
    shortName: 'Stasis',
    hotkey: '5',
    cost: 32,
    cooldown: 7.8,
    targetBoard: 'player',
    description: 'Freezes a 3×3 Allied zone for 5.5s, slowing raiders & asteroids by 80%.',
    accent: '#60a5fa',
  },
  barrier: {
    type: 'barrier',
    name: 'Aegis Barrier Dome',
    shortName: 'Barrier',
    hotkey: '6',
    cost: 26,
    cooldown: 6.2,
    targetBoard: 'player',
    description: 'Deploys a 12s Hard-Light Dome that blocks sweeps, enemy locks & shatters asteroids.',
    accent: '#2dd4bf',
  },
};

export const ALL_PERKS: SynergyPerk[] = [
  {
    id: 'high_ground',
    name: 'Orbital Optics',
    tag: '+25% Elevation DMG',
    description: 'Ships perched on Lv2+ terrain gain +25% weapon damage and +1.5 range.',
    accent: '#38bdf8',
  },
  {
    id: 'kinetic_salvage',
    name: 'Kinetic Salvage',
    tag: '+35% AE Drops',
    description: 'Raider kills, mines, and shattered asteroids yield +35% bonus Aether energy.',
    accent: '#fbbf24',
  },
  {
    id: 'overclock_matrix',
    name: 'Overclock Matrix',
    tag: '+22% Fire Rate',
    description: 'All allied ships cycle weapons 22% faster and ordnance recharges quicker.',
    accent: '#e879f9',
  },
  {
    id: 'aegis_plating',
    name: 'Aegis Plating',
    tag: '+3 Core HP + Shields',
    description: 'Restores +3 Core HP immediately and grants 8s phase shields on line clears.',
    accent: '#34d399',
  },
  {
    id: 'singularity_rounds',
    name: 'Singularity Rounds',
    tag: 'Splash & Slow',
    description: 'All ship weapons deal splash shock damage and slow raiders by 25% for 2s.',
    accent: '#818cf8',
  },
  {
    id: 'hyper_multiplier',
    name: 'Hyper Multiplier',
    tag: '+35% Score Gain',
    description: 'Increases all arcade score gains by 35% and slows combo decay.',
    accent: '#f43f5e',
  },
];

export const TETROMINO_SHAPES: Record<TetrominoKey, Array<[number, number]>> = {
  I: [[-1, 0], [0, 0], [1, 0], [2, 0]],
  L: [[-1, 0], [0, 0], [1, 0], [1, 1]],
  J: [[-1, 0], [0, 0], [1, 0], [-1, 1]],
  T: [[-1, 0], [0, 0], [1, 0], [0, 1]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  S: [[0, 0], [1, 0], [-1, 1], [0, 1]],
  Z: [[-1, 0], [0, 0], [0, 1], [1, 1]],
};

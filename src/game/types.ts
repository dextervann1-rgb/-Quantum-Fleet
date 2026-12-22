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
export type ShipType = 'core' | 'interceptor' | 'frigate' | 'cruiser' | 'corsair' | 'arc_weaver' | 'dreadnought';
export type OrdnanceType = 'sonar' | 'strike' | 'barrage' | 'overdrive' | 'stasis' | 'barrier' | 'vortex' | 'ion_lance';
export type EnemyCreepType = 'drone' | 'raider' | 'siege' | 'bomber' | 'weaver' | 'boss';
export type GamePhase = 'BUILD' | 'LOCKDOWN' | 'RIFT_SHIFT';
export type GameScreen = 'title' | 'briefing' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'standard' | 'endless' | 'daily';
export type TacticalStance = 'balanced' | 'assault' | 'fortify';
export type AiMode = 'ADAPTIVE' | 'AGGRESSIVE' | 'DEFENSIVE';
export type CameraPreset = 'auto' | 'overview' | 'trench' | 'top' | 'tactical' | 'cinematic';
export type ActiveDockTab = 'sculpt' | 'fleet' | 'ordnance';
export type TimeScale = 0.5 | 1 | 1.5;
export type TargetPriority = 'auto' | 'heavy' | 'front';

export type SectorId = 'cobalt_nebula' | 'helios_forge' | 'emerald_rift' | 'crimson_singularity' | 'sovereign_apex';
export type SkillTier = 'cadet' | 'commander' | 'admiral' | 'apex';
export type ThreatKind = 'none' | 'approach' | 'lockon' | 'asteroid' | 'sweep';

export interface MedalDef {
  id: string;
  name: string;
  description: string;
  rewardText: string;
  rewardPt: number;
  accent: string;
}

export interface DailyChallengeInfo {
  dateKey: string;
  sectorId: SectorId;
  skillTier: SkillTier;
  codeName: string;
}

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
  targetPriority: TargetPriority;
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
  bossPhase2?: boolean;
  sidestepCooldown?: number;
  supportTimer?: number;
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
  | 'enemy_lock'
  | 'vortex_field';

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
  | { kind: 'sovereign_nova'; pos: [number, number, number] }
  | { kind: 'chain_arc'; points: Array<[number, number, number]>; color: number; crit?: boolean }
  | { kind: 'ion_column'; board: 'player' | 'enemy'; laneX: number; zStart: number; zEnd: number; color: number };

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
  ordnance: number;
  evolution: number;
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
  unlockedMedals: string[];
  highScore: number;
  endlessHighScore: number;
  dailyBestScore: number;
  dailyBestDate: string;
  dailyCompletedDate: string;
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
  autoBuild: boolean;
  tacticalTips: boolean;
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
  newMedals: MedalDef[];
}

export interface BriefingPreview {
  mode: GameMode;
  sectorId: SectorId;
  skillTier: SkillTier;
  doctrineId: string;
  objectives: ObjectiveItem[];
  warshipBlueprint: Array<{ name: string; roleBonus: string; length: number }>;
  dailyInfo?: DailyChallengeInfo;
}

export type TutorialStepId =
  | 'move_rotate'
  | 'slam'
  | 'deploy'
  | 'command_ship'
  | 'defense_combo'
  | 'sonar_strike'
  | 'tempo_stance'
  | 'nova';

export interface TutorialStepDef {
  id: TutorialStepId;
  title: string;
  controls: string;
  action: string;
  actualEffect: string;
  suggestedTab: ActiveDockTab;
  accent: string;
}

export interface TutorialState {
  active: boolean;
  quickIntro?: boolean;
  stepIndex: number;
  totalSteps: number;
  completed: boolean;
  step: TutorialStepDef;
  subProgress?: string;
}

export interface QuickComboTelemetry {
  huntLabel: string;
  huntReady: boolean;
  huntCost: number;
  controlLabel: string;
  controlReady: boolean;
  controlCost: number;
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
  aiTacticLabel: string;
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
  activeBossHp: { hp: number; maxHp: number; phase2: boolean } | null;
  alertBanner: { text: string; tone: 'cyan' | 'amber' | 'rose' | 'emerald' } | null;
  medalToast: { name: string; rewardText: string; accent: string } | null;
  tacticalTip: string | null;
  timeScale: TimeScale;
  coreDamagePulse: number;
  novaFlashPulse: number;
  autoEngage: boolean;
  autoBuild: boolean;
  cameraPreset: CameraPreset;
  novaCharge: number;
  liveRating: number;
  quickCombo: QuickComboTelemetry;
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
  tutorial: TutorialState | null;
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
  arc_weaver: {
    type: 'arc_weaver',
    name: 'Tesla Arc Destroyer',
    shortName: 'Arc Destroyer',
    weaponName: 'Chain-Lightning Tesla Coils',
    tacticRole: 'Jumps across 3–5 targets, shreds Void Shields (1.5×) & micro-stuns!',
    cost: 54,
    maxHp: 6,
    damage: 2.35,
    fireRate: 0.96,
    range: 6.0,
    moveDesc: 'Moves up to 2 tiles in any direction. Multi-target shield breaker.',
    accent: '#2dd4bf',
    hex: 0x2dd4bf,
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

export const MK_EVOLUTION_INFO: Record<ShipType, { mk2: string; mk3: string }> = {
  core: {
    mk2: 'Extended Carrier Link (2-tile aura) + Twin Harmonic Pulse Bolts',
    mk3: 'Apex Execution (+35% DMG <35% HP) + Enhanced Sovereign Aura',
  },
  interceptor: {
    mk2: 'Triple-Bolt Burst — bonus arc shot hits a nearby secondary target',
    mk3: 'Apex Execution (+12% Crit, +35% execute DMG) + Quad Burst',
  },
  frigate: {
    mk2: 'Overcharged Piercing Rail — shreds shields & marks pierced foes (+30% DMG)',
    mk3: 'Apex Hyper-Rail (+12% Crit, +35% execute DMG & wider shock cone)',
  },
  cruiser: {
    mk2: 'Cluster Plasma Mortar — wider 2.2-tile splash + heavier Plasma Burn',
    mk3: 'Apex Thermobaric Shell (+12% Crit, +35% execute DMG & shrapnel burst)',
  },
  corsair: {
    mk2: 'Cryo-Shatter Lance — applies 2.5s Cryo Slow + bonus damage vs marked targets',
    mk3: 'Apex Void-Bane (+12% Crit, +35% execute DMG & extended Vulnerability)',
  },
  arc_weaver: {
    mk2: '4-Target Tesla Cascade — +1 chain jump & spreads Vulnerability mark',
    mk3: 'Apex Storm Coil — 5-target chain lightning + +12% Crit & execution surge',
  },
  dreadnought: {
    mk2: 'Dual Auto-Flak Battery — intercepts 2 asteroids/drones per volley',
    mk3: 'Apex Capital Annihilator (+12% Crit, +35% execute DMG & rapid siege salvo)',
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
  vortex: {
    type: 'vortex',
    name: 'EMP Singularity Vortex',
    shortName: 'Vortex',
    hotkey: '7',
    cost: 42,
    cooldown: 9.5,
    targetBoard: 'player',
    description: 'Creates a 4.5s gravity well on Allied Grid that pulls raiders inward, strips Void Shields & deals implosion DMG.',
    accent: '#c084fc',
  },
  ion_lance: {
    type: 'ion_lance',
    name: 'Orbital Ion Lance',
    shortName: 'Ion Lance',
    hotkey: '8',
    cost: 46,
    cooldown: 8.5,
    targetBoard: 'either',
    description: 'Full-column orbital beam! Slices every raider/asteroid on Allied Grid OR pierces 3 tiles on Enemy Grid.',
    accent: '#38bdf8',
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
  {
    id: 'chain_overload',
    name: 'Arc Cascade',
    tag: 'Crit Chain Lightning',
    description: 'Every Critical Hit arcs lightning to 1 nearby raider for 55% bonus damage & shield shred.',
    accent: '#2dd4bf',
  },
  {
    id: 'tectonic_bastion',
    name: 'Tectonic Reactive Armor',
    tag: 'Slam Shield + Repair',
    description: 'Slamming terrain shields nearby ships within 2 tiles for 2.5s and repairs damaged hulls by +1 HP.',
    accent: '#60a5fa',
  },
  {
    id: 'vanguard_bounty',
    name: 'Overclocked Execution',
    tag: '-2.5s CD on Heavy Kill',
    description: 'Destroying an Elite, Shield Weaver, or Boss cuts all Ordnance cooldowns by 2.5s and grants +14% Nova.',
    accent: '#fb923c',
  },
];

export const COMMANDER_MEDALS: MedalDef[] = [
  {
    id: 'medal_perfect_slam',
    name: 'Kinetic Interceptor',
    description: 'Land 3 Perfect Counter-Slams against Asteroids or Warp Mines in a single match.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#22d3ee',
  },
  {
    id: 'medal_aegis_bastion',
    name: 'Aegis Bastion',
    description: 'Counter-Block 3 Enemy Orbital Locks or Rift Sweeps in one match.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#2dd4bf',
  },
  {
    id: 'medal_combo_overlord',
    name: 'Hyper-Combo Overlord',
    description: 'Reach a 16× or higher Combat Combo streak.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#fbbf24',
  },
  {
    id: 'medal_nova_architect',
    name: 'Sovereign Nova Architect',
    description: 'Charge and unleash the Sovereign Quantum Nova [X] ultimate.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#e879f9',
  },
  {
    id: 'medal_mk3_flagship',
    name: 'Apex Flagship Engineer',
    description: 'Promote any allied combat vessel all the way to Mk III veteran tier.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#38bdf8',
  },
  {
    id: 'medal_boss_slayer',
    name: 'Dreadnought Slayer',
    description: 'Defeat an enraged Phase II Rift Dreadnought Boss.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#f43f5e',
  },
  {
    id: 'medal_unscathed',
    name: 'Untouched Sovereign',
    description: 'Win a Campaign or Daily Operation with full Sovereign Carrier Core HP.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#34d399',
  },
  {
    id: 'medal_apex_victor',
    name: 'Apex Grandmaster',
    description: 'Achieve Victory on Admiral or Apex competitive skill tier.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#fb923c',
  },
  {
    id: 'medal_endless_titan',
    name: 'Endless Surge Titan',
    description: 'Survive to Cycle 5 or higher in Endless Surge mode.',
    rewardText: '+1 Upgrade PT',
    rewardPt: 1,
    accent: '#c084fc',
  },
  {
    id: 'medal_sector_master',
    name: 'Galactic Conqueror',
    description: 'Clear all 5 Cosmic Sectors in Tactical Campaign.',
    rewardText: '+2 Upgrade PT',
    rewardPt: 2,
    accent: '#fde047',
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

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'move_rotate',
    title: '1. Aim & Rotate Tetromino',
    controls: 'W A S D / Arrows / Click Tile · R Rotate',
    action: 'Move the glowing cyan tetromino blueprint on the Lower Allied Grid, then press [R] (or click Rotate) to spin it 90°.',
    actualEffect:
      'Tetrominoes sculpt 3D terrain elevation on your board. High tiles give ships +15% weapon damage per level, and filling a full 8-tile row or column triggers a Tectonic Line Clear!',
    suggestedTab: 'sculpt',
    accent: '#22d3ee',
  },
  {
    id: 'slam',
    title: '2. Slam Terrain & Build Bunkers',
    controls: 'Space · or Click "Slam Terrain"',
    action: 'Press [Space] (or click Slam Terrain in the dock below) to drop the piece onto the Lower Allied Grid.',
    actualEffect:
      'Physically raises 3D tiles, grants instant Aether (AE) & Score, stuns enemies beneath the drop, shatters incoming asteroids for Perfect Counters, and clears full rows/columns for Synergy Perks.',
    suggestedTab: 'sculpt',
    accent: '#38bdf8',
  },
  {
    id: 'deploy',
    title: '3. Deploy a Specialized Warship',
    controls: '2. Fleet Tab → Pick Ship → Click Lower Grid',
    action: 'Select any warship in the Fleet dock (e.g., Pulse Interceptor or Tesla Arc) and click an open tile on your Lower Allied Grid.',
    actualEffect:
      'Live raiders are approaching! Watch your new 3D warship automatically swivel turrets and open fire. Placing next to the Carrier or a Relay grants +15% Carrier Link fire rate.',
    suggestedTab: 'fleet',
    accent: '#34d399',
  },
  {
    id: 'command_ship',
    title: '4. Move & Evolve Warships (Mk II)',
    controls: 'Click Ship → [U] Upgrade or Click Green Hex',
    action: 'Click one of your allied ships to inspect its green chess-style move hexes, then Upgrade it to Mk II ([U] / Upgrade button) or move it to a green tile.',
    actualEffect:
      'Mk II & Mk III evolutions unlock dramatic weapon upgrades (triple-burst bolts, armor-piercing railguns, cluster mortars & chained lightning) plus +2 Max HP and a fresh energy shield.',
    suggestedTab: 'fleet',
    accent: '#fbbf24',
  },
  {
    id: 'defense_combo',
    title: '5. Counter-Block & Elemental Combos',
    controls: '[6] Barrier Dome · [5] Cryo Stasis · [7] EMP Vortex',
    action: 'Arm Barrier Dome [6] on the glowing crimson Enemy Target Lock tile — or drop Cryo Stasis [5] / EMP Vortex [7] on approaching raiders on your Lower Grid.',
    actualEffect:
      'Barrier Domes deflect orbital locks for +350 PTS Counter-Blocks! Freezing enemies in Cryo Stasis enables Cryo-Shatter (+35% DMG), while EMP Vortex pulls squads inward for Vortex Overload (+30% DMG).',
    suggestedTab: 'ordnance',
    accent: '#f43f5e',
  },
  {
    id: 'sonar_strike',
    title: '6. Hunt Hidden Enemy Warships',
    controls: '[1] Quantum Sonar → [2] Orbital Strike (Upper Grid)',
    action: 'Arm Quantum Sonar [1] and click the Upper Enemy Grid to reveal hidden hulls, then fire Orbital Strike [2] (or simply click) on a glowing cyan contact!',
    actualEffect:
      'Direct warship hull hits deal massive damage, refund +12 AE, halve Strike cooldown, and disable enemy armada buffs. Sinking all 4 hidden warships wins the mission!',
    suggestedTab: 'ordnance',
    accent: '#06b6d4',
  },
  {
    id: 'tempo_stance',
    title: '7. Stance, 0.5× Slow-Mo & Camera',
    controls: '[T] Stance · [Tab] 0.5× Slow-Mo · [Q]/[V] Camera',
    action: 'Toggle your Fleet Stance with [T] (Overclock / Fortify / Balanced) OR tap [Tab] to engage 0.5× Tactical Slow-Mo Focus.',
    actualEffect:
      'Overclock boosts fire rate +30% & Crit +15%; Fortify boosts Armor +35% & AE Regen +40%. Slow-Mo [Tab] lets you counter-block hectic boss waves with surgical precision.',
    suggestedTab: 'ordnance',
    accent: '#c084fc',
  },
  {
    id: 'nova',
    title: '8. Unleash Sovereign Quantum Nova',
    controls: '[X] · or Click "NOVA READY (X)" Top-Right',
    action: 'Your Sovereign Quantum Nova is charged to 100%! Press [X] (or click NOVA READY at top-right) to obliterate the incoming squad and asteroid.',
    actualEffect:
      'Detonates a full-arena shockwave that vaporizes asteroids & enemy locks, strips Void Shields, blasts every raider, shields your entire fleet for 5.5s, and pings 2 hidden enemy hulls!',
    suggestedTab: 'ordnance',
    accent: '#fbbf24',
  },
];

export const QUICK_INTRO_STEPS: TutorialStepDef[] = [
  {
    id: 'slam',
    title: '1. Drop a Block',
    controls: 'Tap Smart Drop or Bottom Blue Grid',
    action: 'Tap "Smart Drop" below (or tap the glowing blue block) to drop terrain onto your Bottom Blue Grid.',
    actualEffect: 'Drops earn Energy (⚡), stun enemies underneath, and raise high ground (+15% ship damage per level).',
    suggestedTab: 'sculpt',
    accent: '#22d3ee',
  },
  {
    id: 'deploy',
    title: '2. Deploy an Auto-Firing Ship',
    controls: 'Tap Auto-Ship or Ships Tab → Bottom Grid',
    action: 'Tap "Ships" below (or pick a ship & tap an open blue tile) to deploy your first combat warship.',
    actualEffect: 'Your warships swivel turrets and fire automatically at incoming waves while protecting your Carrier.',
    suggestedTab: 'fleet',
    accent: '#34d399',
  },
  {
    id: 'sonar_strike',
    title: '3. Hunt the Top Red Grid',
    controls: 'Tap 1-Tap Hunt or Scan/Strike Top Grid',
    action: 'Tap "Scan Top" then "Strike!" (or tap any Top Red tile) to uncover and blast a hidden enemy warship!',
    actualEffect: 'Destroying all hidden enemy warship parts on the Top Red Grid wins the sector. After this step, battle stays live!',
    suggestedTab: 'ordnance',
    accent: '#f43f5e',
  },
];



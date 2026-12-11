import { quantumAudio } from './audio';
import { recordMatch } from './storage';
import {
  ALL_PERKS,
  ActiveTetromino,
  AiMode,
  BriefingPreview,
  CameraPreset,
  DynamicObstacle,
  ENEMY_BOARD_Z,
  EnemyCreep,
  EnemyCreepType,
  EnemyTile,
  EnemyWarship,
  FleetShip,
  FloatingCallout,
  GRID_SIZE,
  GameMode,
  GamePhase,
  GameScreen,
  GameSettings,
  HudSnapshot,
  LEVEL_HEIGHT,
  MAX_LEVEL,
  ORDNANCE_SPECS,
  ObjectiveItem,
  OrdnanceType,
  PLAYER_BOARD_Z,
  PlayerProfile,
  PlayerTile,
  RiftEventInfo,
  SHIP_SPECS,
  ScoreBreakdown,
  SectorId,
  ShipType,
  SkillTier,
  SynergyPerk,
  TETROMINO_SHAPES,
  TILE_STEP,
  TacticalStance,
  TetrominoKey,
  ThreatWarning,
  TileModifier,
  VisualEffectEvent,
  getSectorConfig,
  getSkillTierConfig,
} from './types';

export function gridToWorld(
  board: 'player' | 'enemy',
  gx: number,
  gz: number,
  level = 0
): [number, number, number] {
  const half = (GRID_SIZE - 1) * 0.5;
  const wx = (gx - half) * TILE_STEP;
  const baseZ = board === 'player' ? PLAYER_BOARD_Z : ENEMY_BOARD_Z;
  const wz = baseZ + (gz - half) * TILE_STEP;
  const wy = Math.max(0, level) * LEVEL_HEIGHT;
  return [wx, wy, wz];
}

const TETRO_KEYS: TetrominoKey[] = ['I', 'L', 'J', 'T', 'O', 'S', 'Z'];
const LINES_TARGET = 6;
const PHASE_DURATIONS: Record<GamePhase, number> = {
  BUILD: 16,
  LOCKDOWN: 18,
  RIFT_SHIFT: 7,
};

const WARSHIP_BLUEPRINT: Array<{ name: string; roleBonus: string; length: number }> = [
  { name: 'Void Carrier', roleBonus: '+20% Raider Spawn Rate', length: 3 },
  { name: 'Rift Destroyer', roleBonus: 'Faster Rift Laser Sweeps', length: 2 },
  { name: 'Eclipse Cruiser', roleBonus: '+18% Raider Armor', length: 2 },
  { name: 'Shadow Corvette', roleBonus: 'Faster Orbital Target Locks', length: 2 },
];

export interface DirectorHint {
  focusX: number;
  focusZ: number;
  boardBias: 'balanced' | 'player' | 'enemy';
  zoomPunch: number;
}

export class QuantumFleetEngine {
  public screen: GameScreen = 'title';
  public mode: GameMode = 'standard';
  public sectorId: SectorId = 'cobalt_nebula';
  public skillTier: SkillTier = 'cadet';
  public doctrineId = 'vanguard';
  public briefing: BriefingPreview | null = null;

  public stance: TacticalStance = 'balanced';
  public phase: GamePhase = 'BUILD';
  public phaseTime = 16;
  public cycle = 1;

  public playerGrid: PlayerTile[][] = [];
  public enemyGrid: EnemyTile[][] = [];
  public enemyWarships: EnemyWarship[] = [];
  public ships: FleetShip[] = [];
  public creeps: EnemyCreep[] = [];
  public obstacles: DynamicObstacle[] = [];

  public activePiece: ActiveTetromino;
  public pieceBag: TetrominoKey[] = [];
  public nextPiece: TetrominoKey = 'T';
  public heldPiece: TetrominoKey | null = null;
  public canHold = true;

  public score = 0;
  public combatScore = 0;
  public tectonicScore = 0;
  public obstacleScore = 0;
  public fleetScore = 0;
  public objectiveScore = 0;

  public combo = 0;
  public maxCombo = 0;
  public comboTimer = 0;
  public ae = 100;
  public coreHp = 12;
  public coreMaxHp = 12;
  public linesCleared = 0;

  public aiMode: AiMode = 'ADAPTIVE';
  public selectedShipId: string | null = null;
  public deployMode: ShipType | null = null;
  public ordnanceMode: OrdnanceType | null = null;
  public ordnanceCooldowns: Record<OrdnanceType, number> = {
    sonar: 0,
    strike: 0,
    barrage: 0,
    overdrive: 0,
    stasis: 0,
    barrier: 0,
  };
  public overdriveTimer = 0;

  public activePerks: SynergyPerk[] = [];
  public pendingPerkChoices: SynergyPerk[] | null = null;
  public activeRiftEvent: RiftEventInfo | null = null;
  public objectives: ObjectiveItem[] = [];
  public activeThreats: ThreatWarning[] = [];

  public alertBanner: { text: string; tone: 'cyan' | 'amber' | 'rose' | 'emerald'; timer: number } | null = null;
  public cameraPreset: CameraPreset = 'auto';
  public directorHint: DirectorHint = { focusX: 0, focusZ: 0.8, boardBias: 'balanced', zoomPunch: 0 };

  public hoveredTile: { board: 'player' | 'enemy'; x: number; z: number } | null = null;
  public legalMoves: Array<{ x: number; z: number }> = [];

  public hitstopTimer = 0;
  public shakeImpulse = 0;
  public elapsedTime = 0;
  public novaCharge = 0;

  public visualQueue: VisualEffectEvent[] = [];
  public callouts: FloatingCallout[] = [];

  public matchStats = {
    kills: 0,
    asteroidsShattered: 0,
    beaconsCollected: 0,
    ordnanceFired: 0,
    shipsDeployed: 0,
    perfectCounters: 0,
    blocksCountered: 0,
    minesDetonated: 0,
  };

  public gameOverData: {
    victory: boolean;
    reason: string;
    breakdown: ScoreBreakdown;
  } | null = null;

  private profile: PlayerProfile;
  private settings: GameSettings;
  private onProfileUpdated: (p: PlayerProfile) => void;
  private onHudDirty: () => void;

  private uidCounter = 1;
  private calloutId = 1;
  private creepSpawnTimer = 2.8;
  private asteroidSpawnTimer = 7.0;
  private beaconSpawnTimer = 11.0;
  private empSpawnTimer = 15.0;
  private sweepSpawnTimer = 12.0;
  private aiProbeTimer = 10.0;
  private mineSpawnTimer = 12.5;
  private pylonSpawnTimer = 18.0;
  private hudSyncAcc = 0;
  private coreDamagedInCycle1 = false;
  private lastThreatAudioAt = -10;
  private shipsUpgradedCount = 0;
  private crossfireMap = new Map<string, { shipId: string; time: number }>();

  constructor(
    profile: PlayerProfile,
    settings: GameSettings,
    onProfileUpdated: (p: PlayerProfile) => void,
    onHudDirty: () => void
  ) {
    this.profile = profile;
    this.settings = settings;
    this.onProfileUpdated = onProfileUpdated;
    this.onHudDirty = onHudDirty;
    this.activePiece = { key: 'T', cells: TETROMINO_SHAPES.T, x: 3, z: 3, rotation: 0 };
    this.initDemoArena();
  }

  public syncExternalState(profile: PlayerProfile, settings: GameSettings): void {
    this.profile = profile;
    this.settings = settings;
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.uidCounter++}`;
  }

  private hasPerk(id: string): boolean {
    return this.activePerks.some((p) => p.id === id);
  }

  private isWarshipAlive(namePrefix: string): boolean {
    return this.enemyWarships.some((w) => !w.sunk && w.name.startsWith(namePrefix));
  }

  private getMaxAe(): number {
    return this.profile.upgrades.ae >= 5 ? 405 : 380;
  }

  public getMultiplier(): number {
    const base = 1 + Math.min(4.5, Math.floor(this.combo / 2) * 0.5);
    const perkMult = this.hasPerk('hyper_multiplier') ? 1.35 : 1.0;
    const upgradeMult = 1 + this.profile.upgrades.score * 0.08;
    const modeMult = this.mode === 'endless' ? 1.15 : 1.0;
    const sectorMult = getSectorConfig(this.sectorId).scoreMult;
    const skillMult = getSkillTierConfig(this.skillTier).scoreMult;
    return Number((base * perkMult * upgradeMult * modeMult * sectorMult * skillMult).toFixed(2));
  }

  public getShipCost(type: ShipType): number {
    const base = SHIP_SPECS[type].cost;
    const discount = 1 - this.profile.upgrades.deploy * 0.05;
    return Math.max(12, Math.round(base * discount));
  }

  public getOrdnanceCooldown(type: OrdnanceType): number {
    const base = ORDNANCE_SPECS[type].cooldown;
    const upg = 1 - this.profile.upgrades.sonar * 0.06;
    const perk = this.hasPerk('overclock_matrix') ? 0.84 : 1;
    const sector = this.sectorId === 'sovereign_apex' ? 0.9 : 1;
    return Math.max(1.0, Number((base * upg * perk * sector).toFixed(2)));
  }

  public getShipUpgradeCost(ship: FleetShip): number {
    const base = ship.tier === 1 ? 32 : 56;
    const discount = 1 - this.profile.upgrades.deploy * 0.05;
    return Math.max(20, Math.round(base * discount));
  }

  public setStance(next: TacticalStance): void {
    if (this.stance === next) return;
    this.stance = next;
    quantumAudio.playStanceShift();
    const label =
      next === 'assault'
        ? 'OVERCLOCK STANCE — +30% FIRE RATE & +15% CRIT'
        : next === 'fortify'
          ? 'FORTIFY STANCE — +35% ARMOR & +40% AE REGEN'
          : 'BALANCED STANCE — NOMINAL FLEET PARAMETERS';
    this.showAlert(label, next === 'assault' ? 'rose' : next === 'fortify' ? 'emerald' : 'cyan', 2.2);
    this.emitHud();
  }

  public cycleStance(): void {
    const order: TacticalStance[] = ['balanced', 'assault', 'fortify'];
    const idx = order.indexOf(this.stance);
    this.setStance(order[(idx + 1) % order.length]);
  }

  /**
   * Generates 3 dynamic, sector-aware tactical bonus objectives for pre-match briefing & HUD tracking.
   */
  public generateBriefingObjectives(sectorId: SectorId, skillTier: SkillTier): ObjectiveItem[] {
    const tierScale = skillTier === 'apex' ? 1.45 : skillTier === 'admiral' ? 1.25 : skillTier === 'commander' ? 1.12 : 1.0;
    const sector = getSectorConfig(sectorId);

    const pool: ObjectiveItem[] = [
      {
        id: 'obj_clear',
        label: 'Tectonic Resonance',
        detail: 'Clear 2 Tectonic Lines on the Allied Grid',
        progress: 0,
        target: 2,
        rewardAe: 42,
        rewardScore: Math.round(850 * tierScale),
        rewardXp: 45,
        completed: false,
      },
      {
        id: 'obj_hull',
        label: 'Armada Precision',
        detail: 'Land 4 direct hits on hidden Enemy Warships',
        progress: 0,
        target: 4,
        rewardAe: 48,
        rewardScore: Math.round(1050 * tierScale),
        rewardXp: 55,
        completed: false,
      },
      {
        id: 'obj_ast',
        label: 'Kinetic Counter-Slam',
        detail: 'Shatter 3 incoming Plasma Asteroids',
        progress: 0,
        target: 3,
        rewardAe: 38,
        rewardScore: Math.round(880 * tierScale),
        rewardXp: 50,
        completed: false,
      },
      {
        id: 'obj_combo',
        label: 'Momentum Mastery',
        detail: 'Reach an 8× Combat Combo chain',
        progress: 0,
        target: 8,
        rewardAe: 45,
        rewardScore: Math.round(980 * tierScale),
        rewardXp: 55,
        completed: false,
      },
      {
        id: 'obj_counter',
        label: 'Aegis Counter-Block',
        detail: 'Deflect 2 Enemy Locks/Sweeps with Barriers or Lv3+ Walls',
        progress: 0,
        target: 2,
        rewardAe: 50,
        rewardScore: Math.round(1150 * tierScale),
        rewardXp: 65,
        completed: false,
      },
      {
        id: 'obj_upgrade',
        label: 'Fleet Modernization',
        detail: 'Upgrade 2 allied vessels to Mk II or Mk III',
        progress: 0,
        target: 2,
        rewardAe: 44,
        rewardScore: Math.round(900 * tierScale),
        rewardXp: 50,
        completed: false,
      },
      {
        id: 'obj_mines',
        label: 'Volatile Detonator',
        detail: 'Detonate 2 Warp Mines or capture 2 Shield Pylons/Beacons',
        progress: 0,
        target: 2,
        rewardAe: 46,
        rewardScore: Math.round(950 * tierScale),
        rewardXp: 55,
        completed: false,
      },
      {
        id: 'obj_flawless',
        label: 'Iron Bastion',
        detail: 'Complete Cycle 1 with zero Sovereign Carrier Core damage',
        progress: 0,
        target: 1,
        rewardAe: 52,
        rewardScore: Math.round(1200 * tierScale),
        rewardXp: 70,
        completed: false,
      },
    ];

    // Sector-signature guaranteed primary directive + 2 varied tactical directives
    const signatureId =
      sector.id === 'helios_forge'
        ? 'obj_ast'
        : sector.id === 'emerald_rift'
          ? 'obj_mines'
          : sector.id === 'crimson_singularity'
            ? 'obj_counter'
            : sector.id === 'sovereign_apex'
              ? 'obj_flawless'
              : 'obj_clear';

    const primary = pool.find((o) => o.id === signatureId)!;
    const rest = pool.filter((o) => o.id !== signatureId);
    // Deterministic-ish shuffle with variety
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [primary, rest[0], rest[1]].map((o) => ({ ...o }));
  }

  public openBriefing(selectedMode: GameMode = this.mode): void {
    quantumAudio.unlock();
    quantumAudio.playBriefingOpen();
    this.mode = selectedMode;
    this.screen = 'briefing';
    this.briefing = {
      mode: this.mode,
      sectorId: this.sectorId,
      skillTier: this.skillTier,
      doctrineId: this.doctrineId,
      objectives: this.generateBriefingObjectives(this.sectorId, this.skillTier),
      warshipBlueprint: WARSHIP_BLUEPRINT.map((w) => ({ ...w })),
    };
    this.emitHud();
  }

  public updateBriefingSelection(patch: {
    mode?: GameMode;
    sectorId?: SectorId;
    skillTier?: SkillTier;
    doctrineId?: string;
    rerollObjectives?: boolean;
  }): void {
    quantumAudio.playUiClick();
    let regenObjectives = Boolean(patch.rerollObjectives);
    if (patch.mode && patch.mode !== this.mode) {
      this.mode = patch.mode;
    }
    if (patch.sectorId && patch.sectorId !== this.sectorId) {
      this.sectorId = patch.sectorId;
      regenObjectives = true;
    }
    if (patch.skillTier && patch.skillTier !== this.skillTier) {
      this.skillTier = patch.skillTier;
      regenObjectives = true;
    }
    if (patch.doctrineId) {
      this.doctrineId = patch.doctrineId;
    }

    const objectives =
      regenObjectives || !this.briefing
        ? this.generateBriefingObjectives(this.sectorId, this.skillTier)
        : this.briefing.objectives;

    this.briefing = {
      mode: this.mode,
      sectorId: this.sectorId,
      skillTier: this.skillTier,
      doctrineId: this.doctrineId,
      objectives,
      warshipBlueprint: WARSHIP_BLUEPRINT.map((w) => ({ ...w })),
    };
    this.emitHud();
  }

  public launchFromBriefing(): void {
    const objs = this.briefing?.objectives
      ? this.briefing.objectives.map((o) => ({ ...o }))
      : this.generateBriefingObjectives(this.sectorId, this.skillTier);
    this.startNewMatch(this.mode, this.sectorId, this.skillTier, this.doctrineId, objs);
  }

  public initDemoArena(): void {
    quantumAudio.setCombatState(false);
    this.setupFreshBoards();
    const presetHeights: Array<[number, number, number]> = [
      [2, 2, 1], [3, 2, 2], [4, 2, 2], [5, 2, 1],
      [1, 4, 1], [2, 4, 2], [5, 4, 2], [6, 4, 1],
      [3, 5, 2], [4, 5, 2], [3, 6, 1], [4, 6, 1],
    ];
    for (const [x, z, lv] of presetHeights) {
      this.playerGrid[z][x].level = lv;
    }
    this.ships = [
      this.createShip('core', 3, 6),
      this.createShip('frigate', 2, 5),
      this.createShip('cruiser', 4, 5),
      this.createShip('dreadnought', 4, 2),
      this.createShip('corsair', 1, 3),
      this.createShip('interceptor', 6, 3),
    ];
    this.refreshCarrierLinks();
    this.obstacles = [
      {
        id: this.nextId('obs'),
        kind: 'salvage_beacon',
        x: 6,
        z: 5,
        vx: 0,
        vz: 0,
        hp: 1,
        maxHp: 1,
        radius: 0.55,
        timer: 20,
        maxTimer: 20,
        telegraph: 0,
        lane: 6,
        hitFlash: 0,
        triggered: false,
      },
      {
        id: this.nextId('obs'),
        kind: 'shield_pylon',
        x: 1,
        z: 5,
        vx: 0,
        vz: 0,
        hp: 1,
        maxHp: 1,
        radius: 0.55,
        timer: 20,
        maxTimer: 20,
        telegraph: 0,
        lane: 1,
        hitFlash: 0,
        triggered: false,
      },
    ];
    this.refillBag();
    this.nextPiece = this.drawFromBag();
    this.spawnNextPiece();
    this.emitHud();
  }

  public startNewMatch(
    selectedMode: GameMode = this.mode,
    selectedSector: SectorId = this.sectorId,
    selectedSkill: SkillTier = this.skillTier,
    selectedDoctrine: string = this.doctrineId,
    presetObjectives?: ObjectiveItem[]
  ): void {
    this.mode = selectedMode;
    this.sectorId = selectedSector;
    this.skillTier = selectedSkill;
    this.doctrineId = selectedDoctrine;
    this.briefing = null;

    quantumAudio.unlock();
    quantumAudio.setCombatState(true);
    quantumAudio.playOverdrive();

    const sector = getSectorConfig(this.sectorId);

    this.screen = 'playing';
    this.stance = 'balanced';
    this.phase = 'BUILD';
    this.phaseTime = PHASE_DURATIONS.BUILD;
    this.cycle = 1;
    this.cameraPreset = 'auto';

    this.score = 0;
    this.combatScore = 0;
    this.tectonicScore = 0;
    this.obstacleScore = 0;
    this.fleetScore = 0;
    this.objectiveScore = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.linesCleared = 0;
    this.coreDamagedInCycle1 = false;
    this.shipsUpgradedCount = 0;

    const doctrineHp = this.doctrineId === 'bastion' ? 2 : 0;
    const doctrineAe = this.doctrineId === 'recon' ? 35 : 0;
    const masteryStartAe = this.profile.upgrades.ae >= 5 ? 15 : 0;

    this.coreMaxHp = SHIP_SPECS.core.maxHp + this.profile.upgrades.hp * 2 + doctrineHp;
    this.coreHp = this.coreMaxHp;
    this.ae = 105 + this.profile.upgrades.ae * 14 + masteryStartAe + doctrineAe;

    this.aiMode = 'ADAPTIVE';
    this.selectedShipId = null;
    this.deployMode = null;
    this.ordnanceMode = null;
    this.legalMoves = [];
    this.ordnanceCooldowns = { sonar: 0, strike: 0, barrage: 0, overdrive: 0, stasis: 0, barrier: 0 };
    this.overdriveTimer = 0;

    this.activePerks = [];
    this.pendingPerkChoices = null;
    this.activeRiftEvent = null;
    this.activeThreats = [];
    this.gameOverData = null;
    this.creeps = [];
    this.obstacles = [];
    this.callouts = [];
    this.visualQueue = [];
    this.hitstopTimer = 0;
    this.shakeImpulse = 0;
    this.novaCharge = 20;
    this.crossfireMap.clear();
    this.directorHint = { focusX: 0, focusZ: 0.8, boardBias: 'balanced', zoomPunch: 0.35 };

    this.creepSpawnTimer = 2.8;
    this.asteroidSpawnTimer = this.sectorId === 'helios_forge' ? 4.8 : 6.6;
    this.beaconSpawnTimer = 9.0;
    this.empSpawnTimer = this.sectorId === 'emerald_rift' ? 10.5 : 14.5;
    this.sweepSpawnTimer = 11.5;
    this.aiProbeTimer = 9.5;
    this.mineSpawnTimer = this.sectorId === 'emerald_rift' ? 7.5 : 12.0;
    this.pylonSpawnTimer = 15.0;

    this.matchStats = {
      kills: 0,
      asteroidsShattered: 0,
      beaconsCollected: 0,
      ordnanceFired: 0,
      shipsDeployed: 0,
      perfectCounters: 0,
      blocksCountered: 0,
      minesDetonated: 0,
    };

    this.setupFreshBoards();

    // Starting tactical foundation + doctrine bonuses
    const baseLv = this.doctrineId === 'bastion' ? 2 : 1;
    this.playerGrid[6][3].level = baseLv;
    this.playerGrid[6][4].level = baseLv;
    this.playerGrid[5][2].level = baseLv;
    this.playerGrid[5][4].level = baseLv;

    this.ships = [
      this.createShip('core', 3, 6),
      this.createShip('interceptor', 2, 5),
      this.createShip('frigate', 4, 5),
    ];

    if (this.doctrineId === 'vanguard') {
      const corsair = this.createShip('corsair', 5, 4);
      corsair.shieldTimer = 4.0;
      this.ships.push(corsair);
    }

    if (this.doctrineId === 'recon') {
      // Reveal 2 enemy warship coordinates immediately via deep-scan recon
      let revealed = 0;
      for (const w of this.enemyWarships) {
        if (revealed >= 2) break;
        const c = w.cells[0];
        if (c && this.enemyGrid[c.z][c.x].state === 'unknown') {
          this.enemyGrid[c.z][c.x].state = 'sonar';
          this.enemyGrid[c.z][c.x].sonarTimer = 16;
          revealed++;
        }
      }
    }

    // Spawn 1 opening Warp Mine on midfield in Emerald Rift / higher sectors for immediate tactical depth
    if (this.sectorId === 'emerald_rift' || sector.skillLevel >= 3) {
      this.spawnWarpMine();
    }

    this.refreshCarrierLinks();
    this.objectives = presetObjectives
      ? presetObjectives.map((o) => ({ ...o, progress: 0, completed: false, failed: false }))
      : this.generateBriefingObjectives(this.sectorId, this.skillTier);

    this.pieceBag = [];
    this.heldPiece = null;
    this.canHold = true;
    this.refillBag();
    this.nextPiece = this.drawFromBag();
    this.spawnNextPiece();

    this.showAlert(
      `${sector.code} ${sector.name.toUpperCase()} — ${sector.mutatorName.toUpperCase()}`,
      'cyan',
      3.8
    );
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.briefing = null;
    this.pendingPerkChoices = null;
    this.gameOverData = null;
    this.selectedShipId = null;
    this.deployMode = null;
    this.ordnanceMode = null;
    this.activeThreats = [];
    this.initDemoArena();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      quantumAudio.setCombatState(false);
      quantumAudio.playUiClick();
      this.emitHud();
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      quantumAudio.setCombatState(true);
      quantumAudio.playUiClick();
      this.emitHud();
    }
  }

  private setupFreshBoards(): void {
    const sectorModifiers: Record<SectorId, TileModifier[]> = {
      cobalt_nebula: ['relay', 'overcharge', 'relay', 'thermal', 'repair', 'gravity', 'overcharge', 'relay'],
      helios_forge: ['thermal', 'thermal', 'overcharge', 'thermal', 'repair', 'relay', 'gravity', 'thermal'],
      emerald_rift: ['repair', 'relay', 'overcharge', 'repair', 'gravity', 'thermal', 'relay', 'repair'],
      crimson_singularity: ['gravity', 'thermal', 'gravity', 'overcharge', 'relay', 'repair', 'gravity', 'thermal'],
      sovereign_apex: ['overcharge', 'relay', 'thermal', 'repair', 'gravity', 'overcharge', 'relay', 'thermal'],
    };
    const modifiers = sectorModifiers[this.sectorId] || sectorModifiers.cobalt_nebula;

    this.playerGrid = Array.from({ length: GRID_SIZE }, (_, z) =>
      Array.from({ length: GRID_SIZE }, (_, x) => ({
        x,
        z,
        level: 0,
        modifier: 'normal' as TileModifier,
        shieldedUntil: 0,
        empUntil: 0,
        barrierUntil: 0,
        stasisUntil: 0,
        damageFlash: 0,
        threatLevel: 0,
        threatKind: 'none' as const,
      }))
    );

    let placed = 0;
    let attempts = 0;
    while (placed < 10 && attempts < 120) {
      attempts++;
      const x = Math.floor(Math.random() * GRID_SIZE);
      const z = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
      if ((x === 3 && z === 6) || this.playerGrid[z][x].modifier !== 'normal') continue;
      this.playerGrid[z][x].modifier = modifiers[placed % modifiers.length];
      placed++;
    }

    this.spawnEnemyArmada();
  }

  private spawnEnemyArmada(): void {
    this.enemyGrid = Array.from({ length: GRID_SIZE }, (_, z) =>
      Array.from({ length: GRID_SIZE }, (_, x) => ({
        x,
        z,
        state: 'unknown' as const,
        sonarTimer: 0,
        shipId: null,
        hitFlash: 0,
      }))
    );

    this.enemyWarships = [];
    for (const bp of WARSHIP_BLUEPRINT) {
      this.placeEnemyWarship(bp.name, bp.roleBonus, bp.length);
    }
  }

  private placeEnemyWarship(name: string, roleBonus: string, length: number): void {
    for (let attempt = 0; attempt < 150; attempt++) {
      const horiz = Math.random() < 0.5;
      const sx = Math.floor(Math.random() * (horiz ? GRID_SIZE - length + 1 : GRID_SIZE));
      const sz = Math.floor(Math.random() * (horiz ? GRID_SIZE : GRID_SIZE - length + 1));

      let valid = true;
      const coords: Array<{ x: number; z: number }> = [];
      for (let i = 0; i < length; i++) {
        const cx = horiz ? sx + i : sx;
        const cz = horiz ? sz : sz + i;
        if (this.enemyGrid[cz][cx].shipId !== null) {
          valid = false;
          break;
        }
        coords.push({ x: cx, z: cz });
      }
      if (!valid) continue;

      const shipId = this.nextId('ewar');
      const warship: EnemyWarship = {
        id: shipId,
        name,
        roleBonus,
        length,
        cells: coords.map((c) => ({ x: c.x, z: c.z, hit: false })),
        sunk: false,
      };
      for (const c of coords) {
        this.enemyGrid[c.z][c.x].shipId = shipId;
      }
      this.enemyWarships.push(warship);
      return;
    }
  }

  private createShip(type: ShipType, x: number, z: number): FleetShip {
    const spec = SHIP_SPECS[type];
    const dmgBoost = 1 + this.profile.upgrades.dmg * 0.08;
    const hpVal = type === 'core' ? this.coreMaxHp : spec.maxHp;
    return {
      id: this.nextId('ship'),
      type,
      x,
      z,
      hp: hpVal,
      maxHp: hpVal,
      cooldown: 0.28,
      flakCooldown: 0.5,
      fireRate: spec.fireRate,
      damage: Number((spec.damage * dmgBoost).toFixed(2)),
      range: spec.range,
      yaw: Math.PI,
      targetYaw: Math.PI,
      shieldTimer: 0,
      recoil: 0,
      kills: 0,
      tier: 1,
      isFocusFire: false,
      carrierLinked: false,
    };
  }

  private refreshCarrierLinks(): void {
    const core = this.ships.find((s) => s.type === 'core');
    for (const s of this.ships) {
      if (!core || s.type === 'core') {
        s.carrierLinked = false;
      } else {
        const dx = Math.abs(s.x - core.x);
        const dz = Math.abs(s.z - core.z);
        const onRelay = this.playerGrid[s.z]?.[s.x]?.modifier === 'relay';
        s.carrierLinked = (dx <= 1 && dz <= 1) || onRelay;
      }
    }
  }

  private refillBag(): void {
    const shuffled = [...TETRO_KEYS];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    this.pieceBag.push(...shuffled);
  }

  private drawFromBag(): TetrominoKey {
    if (this.pieceBag.length === 0) this.refillBag();
    return this.pieceBag.pop()!;
  }

  private spawnNextPiece(): void {
    const key = this.nextPiece;
    this.nextPiece = this.drawFromBag();
    this.activePiece = {
      key,
      cells: TETROMINO_SHAPES[key].map(([dx, dz]) => [dx, dz]),
      x: 3,
      z: 3,
      rotation: 0,
    };
    this.clampActivePiece();
    this.canHold = true;
  }

  public holdCurrentPiece(): void {
    if (this.screen !== 'playing' || !this.canHold) return;
    quantumAudio.playRotate();
    const currentKey = this.activePiece.key;
    if (this.heldPiece === null) {
      this.heldPiece = currentKey;
      this.spawnNextPiece();
    } else {
      const swapKey = this.heldPiece;
      this.heldPiece = currentKey;
      this.activePiece = {
        key: swapKey,
        cells: TETROMINO_SHAPES[swapKey].map(([dx, dz]) => [dx, dz]),
        x: 3,
        z: 3,
        rotation: 0,
      };
      this.clampActivePiece();
    }
    this.canHold = false;
    this.emitHud();
  }

  private clampActivePiece(): void {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [dx, dz] of this.activePiece.cells) {
      minX = Math.min(minX, this.activePiece.x + dx);
      maxX = Math.max(maxX, this.activePiece.x + dx);
      minZ = Math.min(minZ, this.activePiece.z + dz);
      maxZ = Math.max(maxZ, this.activePiece.z + dz);
    }
    if (minX < 0) this.activePiece.x += -minX;
    if (maxX >= GRID_SIZE) this.activePiece.x -= maxX - (GRID_SIZE - 1);
    if (minZ < 0) this.activePiece.z += -minZ;
    if (maxZ >= GRID_SIZE) this.activePiece.z -= maxZ - (GRID_SIZE - 1);
  }

  public moveActivePiece(dx: number, dz: number): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    const nextX = this.activePiece.x + dx;
    const nextZ = this.activePiece.z + dz;
    const fits = this.activePiece.cells.every(([cx, cz]) => {
      const tx = nextX + cx;
      const tz = nextZ + cz;
      return tx >= 0 && tx < GRID_SIZE && tz >= 0 && tz < GRID_SIZE;
    });
    if (fits) {
      this.activePiece.x = nextX;
      this.activePiece.z = nextZ;
      quantumAudio.playMove();
    }
  }

  public setPieceCenter(gx: number, gz: number): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    this.activePiece.x = gx;
    this.activePiece.z = gz;
    this.clampActivePiece();
  }

  public rotateActivePiece(): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    if (this.activePiece.key === 'O') return;
    this.activePiece.cells = this.activePiece.cells.map(([dx, dz]) => [-dz, dx]);
    this.activePiece.rotation = (this.activePiece.rotation + 1) % 4;
    this.clampActivePiece();
    quantumAudio.playRotate();
  }

  public slamActivePiece(): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;

    const coords = this.activePiece.cells.map(([dx, dz]) => ({
      x: this.activePiece.x + dx,
      z: this.activePiece.z + dz,
    }));

    let raisedCount = 0;
    let bonusAe = 0;
    let maxLv = 0;
    let perfectCounter = false;

    for (const { x, z } of coords) {
      const tile = this.playerGrid[z][x];
      if (tile.level < MAX_LEVEL) {
        tile.level += 1;
        raisedCount += 1;
        maxLv = Math.max(maxLv, tile.level);
        if (tile.modifier === 'overcharge') bonusAe += 8;
        if (tile.modifier === 'thermal') bonusAe += 4;
        if (tile.modifier === 'relay') bonusAe += 5;
      }

      this.tryCollectFieldPickupAt(x, z);

      // Skillful Perfect Counter-Slam against incoming Plasma Asteroids or Warp Mines!
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        if (obs.kind === 'asteroid' && obs.telegraph <= 0) {
          if (Math.hypot(obs.x - x, obs.z - z) < 1.15) {
            perfectCounter = true;
            this.shatterAsteroid(obs, i, true);
          }
        } else if (obs.kind === 'warp_mine' && Math.hypot(obs.x - x, obs.z - z) < 1.0) {
          this.detonateWarpMine(obs, i);
          perfectCounter = true;
        }
      }

      // Shock-slam nearby raiders
      for (const creep of this.creeps) {
        if (Math.hypot(creep.x - x, creep.z - z) < 1.05) {
          this.applyDamageToCreep(creep, 2.8, false);
          creep.stunTimer = Math.max(creep.stunTimer, 1.8);
          creep.hitFlash = 0.3;
          if (creep.type === 'boss') perfectCounter = true;
        }
      }
    }

    const [cx, cy, cz] = gridToWorld('player', this.activePiece.x, this.activePiece.z, maxLv);
    this.visualQueue.push({ kind: 'slam', pos: [cx, cy, cz], intensity: 0.75 + raisedCount * 0.16, perfect: perfectCounter });
    this.addShake(perfectCounter ? 0.45 : 0.22);
    if (perfectCounter) {
      this.hitstopTimer = 0.048;
      this.directorHint.zoomPunch = 0.45;
      this.matchStats.perfectCounters += 1;
    }
    quantumAudio.playSlam(perfectCounter);

    if (raisedCount > 0) {
      const slamAe = 7 + raisedCount * 2 + bonusAe;
      this.ae = Math.min(this.getMaxAe(), this.ae + slamAe);
      this.awardScore(48 * raisedCount, 'tectonic', cx, cy + 1.1, cz, `+${slamAe} AE`, '#38bdf8', false);
    }

    this.checkLineClears();
    this.spawnNextPiece();
    this.emitHud();
  }

  private checkLineClears(): void {
    const fullRows: number[] = [];
    const fullCols: number[] = [];

    for (let z = 0; z < GRID_SIZE; z++) {
      if (this.playerGrid[z].every((t) => t.level >= 1)) fullRows.push(z);
    }
    for (let x = 0; x < GRID_SIZE; x++) {
      let full = true;
      for (let z = 0; z < GRID_SIZE; z++) {
        if (this.playerGrid[z][x].level < 1) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(x);
    }

    const totalCleared = fullRows.length + fullCols.length;
    if (totalCleared === 0) return;

    const clearedCells = new Set<string>();
    for (const z of fullRows) {
      for (let x = 0; x < GRID_SIZE; x++) clearedCells.add(`${x},${z}`);
    }
    for (const x of fullCols) {
      for (let z = 0; z < GRID_SIZE; z++) clearedCells.add(`${x},${z}`);
    }

    const shieldExtra = this.profile.upgrades.shield * 0.7;
    let repairBayHeal = 0;
    for (const key of clearedCells) {
      const [xs, zs] = key.split(',').map(Number);
      const tile = this.playerGrid[zs][xs];
      if (tile.modifier === 'repair') repairBayHeal += 1;
      tile.level = Math.max(0, tile.level - 1);
      tile.shieldedUntil = this.elapsedTime + (this.hasPerk('aegis_plating') ? 8.5 : 4.0) + shieldExtra;
    }

    if (repairBayHeal > 0) {
      this.healCore(Math.min(2, repairBayHeal));
    }

    this.linesCleared += totalCleared;
    this.incrementCombo(totalCleared * 2);

    const aeGain = 28 * totalCleared + (totalCleared > 1 ? 20 : 0);
    this.ae = Math.min(this.getMaxAe(), this.ae + aeGain);

    for (const creep of this.creeps) {
      this.applyDamageToCreep(creep, 3.2 * totalCleared, true);
      creep.stunTimer = Math.max(creep.stunTimer, 2.4);
      creep.z = Math.max(-0.5, creep.z - 1.0);
      creep.hitFlash = 0.35;
    }

    if (this.hasPerk('aegis_plating')) {
      this.healCore(1);
    }

    const [wx, wy, wz] = gridToWorld('player', 3.5, 3.5, 1.2);
    this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy, wz], color: 0x22d3ee, radius: 7.2 });
    this.hitstopTimer = 0.048;
    this.directorHint.zoomPunch = 0.55;
    this.addShake(0.48);
    quantumAudio.playLineClear(this.combo);

    this.awardScore(
      650 * totalCleared,
      'tectonic',
      wx,
      wy + 1.5,
      wz,
      totalCleared > 1 ? `MULTI-LINE CLEAR ×${totalCleared}!` : 'TECTONIC LINE CLEAR!',
      '#22d3ee',
      true
    );

    this.updateObjective('obj_clear', totalCleared);

    if (this.linesCleared >= LINES_TARGET) {
      if (this.mode === 'standard') {
        this.endMatch(true, 'Quantum Overload achieved — tectonic resonance shattered the enemy armada!');
        return;
      } else {
        this.linesCleared -= LINES_TARGET;
        this.healCore(2);
        for (const c of this.creeps) {
          this.applyDamageToCreep(c, 12, true);
          c.stunTimer = 3.0;
        }
        this.awardScore(2600, 'tectonic', wx, wy + 2.0, wz, 'QUANTUM NOVA! +2 HP', '#34d399', true);
        this.showAlert('QUANTUM NOVA UNLEASHED! +2 CORE HP · BOARD BLASTED!', 'emerald', 3.4);
      }
    }

    if (this.activePerks.length < 5 && !this.pendingPerkChoices) {
      const available = ALL_PERKS.filter((p) => !this.hasPerk(p.id));
      if (available.length > 0) {
        const shuffled = [...available].sort(() => Math.random() - 0.5);
        this.pendingPerkChoices = shuffled.slice(0, 3);
      }
    }
  }

  public chooseSynergyPerk(perkId: string): void {
    if (!this.pendingPerkChoices) return;
    const picked = this.pendingPerkChoices.find((p) => p.id === perkId);
    if (!picked) return;
    this.activePerks.push(picked);
    this.pendingPerkChoices = null;
    quantumAudio.playBeaconCollect();

    if (picked.id === 'aegis_plating') {
      this.healCore(3);
      for (const s of this.ships) {
        s.shieldTimer = Math.max(s.shieldTimer, 8 + this.profile.upgrades.shield * 1.2);
      }
    }
    this.showAlert(`SYNERGY ONLINE: ${picked.name.toUpperCase()}`, 'emerald', 3.0);
    this.emitHud();
  }

  public setDeployMode(type: ShipType | null): void {
    if (this.screen !== 'playing') return;
    this.deployMode = this.deployMode === type ? null : type;
    if (this.deployMode) {
      this.ordnanceMode = null;
      this.selectedShipId = null;
      this.legalMoves = [];
    }
    quantumAudio.playUiClick();
    this.emitHud();
  }

  public setOrdnanceMode(type: OrdnanceType | null): void {
    if (this.screen !== 'playing') return;
    if (type === 'overdrive') {
      this.triggerAegisOverdrive();
      return;
    }
    this.ordnanceMode = this.ordnanceMode === type ? null : type;
    if (this.ordnanceMode) {
      this.deployMode = null;
      this.selectedShipId = null;
      this.legalMoves = [];
    }
    quantumAudio.playUiClick();
    this.emitHud();
  }

  public triggerAegisOverdrive(): void {
    const spec = ORDNANCE_SPECS.overdrive;
    if (this.ordnanceCooldowns.overdrive > 0) {
      this.showAlert(`AEGIS OVERDRIVE RECHARGING (${this.ordnanceCooldowns.overdrive.toFixed(1)}s)`, 'amber', 1.8);
      return;
    }
    if (this.ae < spec.cost) {
      this.showAlert(`NEED ${spec.cost} AE FOR AEGIS OVERDRIVE`, 'amber', 1.8);
      return;
    }
    this.ae -= spec.cost;
    this.ordnanceCooldowns.overdrive = this.getOrdnanceCooldown('overdrive');
    const shieldDur = 6.5 + this.profile.upgrades.shield * 1.2;
    this.overdriveTimer = shieldDur;
    this.matchStats.ordnanceFired += 1;

    for (const s of this.ships) {
      s.shieldTimer = Math.max(s.shieldTimer, shieldDur);
    }
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        this.playerGrid[z][x].empUntil = 0;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.kind !== 'emp_storm');

    const core = this.ships.find((s) => s.type === 'core');
    const [wx, wy, wz] = gridToWorld('player', core ? core.x : 3.5, core ? core.z : 6, 1.2);
    this.visualQueue.push({ kind: 'shield_pulse', pos: [wx, wy, wz] });
    quantumAudio.playOverdrive();
    this.addShake(0.32);
    this.directorHint.zoomPunch = 0.35;
    this.showAlert('AEGIS OVERDRIVE — FLEET SHIELDS & +45% FIRE RATE!', 'emerald', 3.0);
    this.emitHud();
  }

  public toggleFocusFire(): void {
    if (!this.selectedShipId) return;
    const ship = this.ships.find((s) => s.id === this.selectedShipId);
    if (!ship) return;
    ship.isFocusFire = !ship.isFocusFire;
    quantumAudio.playUiClick();
    this.emitHud();
  }

  public repairSelectedShip(): void {
    if (!this.selectedShipId) return;
    const ship = this.ships.find((s) => s.id === this.selectedShipId);
    if (!ship || ship.hp >= ship.maxHp) return;
    const cost = 18;
    if (this.ae < cost) {
      this.showAlert(`NEED ${cost} AE TO REPAIR`, 'amber', 1.6);
      return;
    }
    this.ae -= cost;
    ship.hp = Math.min(ship.maxHp, ship.hp + 3);
    if (ship.type === 'core') this.coreHp = ship.hp;
    const [wx, wy, wz] = gridToWorld('player', ship.x, ship.z, this.playerGrid[ship.z][ship.x].level);
    this.visualQueue.push({ kind: 'beacon_collect', pos: [wx, wy + 0.5, wz] });
    quantumAudio.playBeaconCollect();
    this.emitHud();
  }

  public upgradeSelectedShip(): void {
    if (!this.selectedShipId || this.screen !== 'playing') return;
    const ship = this.ships.find((s) => s.id === this.selectedShipId);
    if (!ship || ship.tier >= 3) return;
    const cost = this.getShipUpgradeCost(ship);
    if (this.ae < cost) {
      this.showAlert(`NEED ${cost} AE TO UPGRADE TO MK ${ship.tier + 1}`, 'amber', 1.8);
      return;
    }
    this.ae -= cost;
    ship.tier += 1;
    ship.damage = Number((ship.damage * 1.32).toFixed(2));
    ship.fireRate = Number((ship.fireRate * 0.87).toFixed(2));
    ship.maxHp += 2;
    ship.hp = Math.min(ship.maxHp, ship.hp + 2);
    if (ship.type === 'core') {
      this.coreMaxHp = ship.maxHp;
      this.coreHp = ship.hp;
    }
    ship.shieldTimer = Math.max(ship.shieldTimer, 4.5 + this.profile.upgrades.shield * 1.2);
    this.shipsUpgradedCount += 1;
    this.updateObjective('obj_upgrade', 1);

    const [wx, wy, wz] = gridToWorld('player', ship.x, ship.z, this.playerGrid[ship.z][ship.x].level);
    this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy + 0.35, wz], color: 0xfbbf24, radius: 2.0 });
    this.visualQueue.push({ kind: 'beacon_collect', pos: [wx, wy + 0.5, wz] });
    quantumAudio.playOverdrive();
    this.awardScore(240 * ship.tier, 'fleet', wx, wy + 1.2, wz, `UPGRADED MK ${ship.tier}!`, '#fbbf24', true);
    this.showAlert(`${SHIP_SPECS[ship.type].shortName.toUpperCase()} UPGRADED TO MK ${ship.tier}!`, 'emerald', 2.4);
    this.emitHud();
  }

  public handleTileClick(board: 'player' | 'enemy', gx: number, gz: number): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return;

    if (this.ordnanceMode) {
      this.fireOrdnance(this.ordnanceMode, board, gx, gz);
      return;
    }

    if (board === 'enemy') {
      if (this.ordnanceCooldowns.strike <= 0 && this.ae >= ORDNANCE_SPECS.strike.cost) {
        this.fireOrdnance('strike', 'enemy', gx, gz);
      } else {
        this.showAlert('USE SONAR (1), STRIKE (2), OR BARRAGE (3) ON ENEMY GRID', 'cyan', 2.0);
      }
      return;
    }

    if (this.deployMode) {
      this.tryDeployShip(this.deployMode, gx, gz);
      return;
    }

    if (this.selectedShipId) {
      const isLegal = this.legalMoves.some((m) => m.x === gx && m.z === gz);
      if (isLegal) {
        this.moveSelectedShip(gx, gz);
        return;
      }
    }

    const shipOnTile = this.ships.find((s) => s.x === gx && s.z === gz);
    if (shipOnTile) {
      this.selectedShipId = this.selectedShipId === shipOnTile.id ? null : shipOnTile.id;
      this.legalMoves = this.selectedShipId ? this.computeLegalMoves(shipOnTile) : [];
      quantumAudio.playUiClick();
      this.emitHud();
      return;
    }

    this.selectedShipId = null;
    this.legalMoves = [];
    this.setPieceCenter(gx, gz);
    quantumAudio.playMove();
    this.emitHud();
  }

  private tryDeployShip(type: ShipType, gx: number, gz: number): void {
    if (type === 'core') return;
    const cost = this.getShipCost(type);
    if (this.ae < cost) {
      this.showAlert(`NEED ${cost} AE TO DEPLOY ${SHIP_SPECS[type].shortName.toUpperCase()}`, 'amber', 1.8);
      return;
    }
    if (this.ships.some((s) => s.x === gx && s.z === gz)) {
      this.showAlert('TILE OCCUPIED BY ANOTHER VESSEL', 'amber', 1.6);
      return;
    }

    this.ae -= cost;
    const ship = this.createShip(type, gx, gz);
    const masteryDeployShield = this.profile.upgrades.deploy >= 5 ? 2.5 : 0;
    ship.shieldTimer = 2.5 + this.profile.upgrades.shield * 1.2 + masteryDeployShield;
    this.ships.push(ship);
    this.refreshCarrierLinks();
    this.matchStats.shipsDeployed += 1;
    this.deployMode = null;
    this.selectedShipId = ship.id;
    this.legalMoves = this.computeLegalMoves(ship);

    const lv = this.playerGrid[gz][gx].level;
    const [wx, wy, wz] = gridToWorld('player', gx, gz, lv);
    this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy + 0.2, wz], color: SHIP_SPECS[type].hex, radius: 1.6 });
    quantumAudio.playDeploy();

    if (ship.carrierLinked) {
      const viaRelay = this.playerGrid[gz][gx].modifier === 'relay';
      this.showAlert(
        `${SHIP_SPECS[type].shortName.toUpperCase()} DEPLOYED · ${viaRelay ? 'QUANTUM RELAY LINKED!' : 'CARRIER LINK ACTIVE!'}`,
        'cyan',
        2.2
      );
    }

    this.tryCollectFieldPickupAt(gx, gz);
    this.emitHud();
  }

  private computeLegalMoves(ship: FleetShip): Array<{ x: number; z: number }> {
    if (ship.type === 'core') return [];
    const moves: Array<{ x: number; z: number }> = [];
    const occupied = new Set(this.ships.map((s) => `${s.x},${s.z}`));
    const startLv = this.playerGrid[ship.z][ship.x].level;

    const canEnter = (x: number, z: number, ignoreHeight = false): boolean => {
      if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE) return false;
      if (occupied.has(`${x},${z}`)) return false;
      if (!ignoreHeight && Math.abs(this.playerGrid[z][x].level - startLv) > 2) return false;
      return true;
    };

    if (ship.type === 'interceptor') {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, -1]];
      for (const [dx, dz] of dirs) {
        if (canEnter(ship.x + dx, ship.z + dz)) moves.push({ x: ship.x + dx, z: ship.z + dz });
      }
    } else if (ship.type === 'corsair') {
      const jumps = [
        [2, 1], [2, -1], [-2, 1], [-2, -1],
        [1, 2], [1, -2], [-1, 2], [-1, -2],
      ];
      for (const [dx, dz] of jumps) {
        if (canEnter(ship.x + dx, ship.z + dz, true)) moves.push({ x: ship.x + dx, z: ship.z + dz });
      }
    } else {
      const dirs: Array<[number, number]> =
        ship.type === 'frigate'
          ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
          : ship.type === 'cruiser'
            ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
            : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      const maxSteps = ship.type === 'dreadnought' ? 5 : 4;
      for (const [dx, dz] of dirs) {
        for (let step = 1; step <= maxSteps; step++) {
          const nx = ship.x + dx * step;
          const nz = ship.z + dz * step;
          if (!canEnter(nx, nz)) break;
          moves.push({ x: nx, z: nz });
        }
      }
    }

    return moves;
  }

  private moveSelectedShip(gx: number, gz: number): void {
    const ship = this.ships.find((s) => s.id === this.selectedShipId);
    if (!ship) return;
    ship.targetYaw = Math.atan2(gx - ship.x, gz - ship.z);
    ship.x = gx;
    ship.z = gz;
    this.refreshCarrierLinks();
    this.legalMoves = this.computeLegalMoves(ship);
    quantumAudio.playShipMove();
    this.tryCollectFieldPickupAt(gx, gz);
    this.emitHud();
  }

  private fireOrdnance(type: OrdnanceType, board: 'player' | 'enemy', gx: number, gz: number): void {
    const spec = ORDNANCE_SPECS[type];
    if (this.ordnanceCooldowns[type] > 0) {
      this.showAlert(`${spec.name.toUpperCase()} RECHARGING (${this.ordnanceCooldowns[type].toFixed(1)}s)`, 'amber', 1.7);
      return;
    }
    if (this.ae < spec.cost) {
      this.showAlert(`NEED ${spec.cost} AE FOR ${spec.name.toUpperCase()}`, 'amber', 1.7);
      return;
    }

    if (spec.targetBoard === 'enemy' && board !== 'enemy') {
      this.showAlert(`TARGET THE UPPER ENEMY GRID FOR ${spec.name.toUpperCase()}`, 'cyan', 2.0);
      return;
    }
    if (spec.targetBoard === 'player' && board !== 'player') {
      this.showAlert(`TARGET YOUR LOWER ALLIED GRID FOR ${spec.name.toUpperCase()}`, 'cyan', 2.0);
      return;
    }

    this.ae -= spec.cost;
    this.ordnanceCooldowns[type] = this.getOrdnanceCooldown(type);
    this.matchStats.ordnanceFired += 1;

    if (type === 'sonar') {
      let contacts = 0;
      const sonarDur = 9.5 + this.profile.upgrades.sonar * 1.8;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx;
          const nz = gz + dz;
          if (nx < 0 || nx >= GRID_SIZE || nz < 0 || nz >= GRID_SIZE) continue;
          const cell = this.enemyGrid[nz][nx];
          if (cell.state === 'unknown' || cell.state === 'sonar') {
            if (cell.shipId) {
              cell.state = 'sonar';
              cell.sonarTimer = sonarDur;
              contacts++;
            }
          }
        }
      }
      const [wx, wy, wz] = gridToWorld('enemy', gx, gz, 0.3);
      this.visualQueue.push({ kind: 'sonar', pos: [wx, wy, wz], radius: 2.4 });
      quantumAudio.playSonar();
      this.showAlert(
        contacts > 0 ? `SONAR LOCK: ${contacts} ENEMY HULL SIGNATURE${contacts > 1 ? 'S' : ''} REVEALED` : 'SONAR CLEAR — NO HULLS IN SECTOR',
        contacts > 0 ? 'cyan' : 'amber',
        2.4
      );
      if (contacts > 0) {
        this.awardScore(140 * contacts, 'fleet', wx, wy + 1.2, wz, `SONAR LOCK ×${contacts}`, '#22d3ee', false);
      }
    } else if (type === 'strike') {
      const wasHit = this.resolveEnemyStrike(gx, gz);
      if (wasHit) {
        const refund = this.profile.upgrades.sonar >= 5 ? 16 : 12;
        this.ae = Math.min(this.getMaxAe(), this.ae + refund);
        this.ordnanceCooldowns.strike *= 0.5;
      }
    } else if (type === 'barrage') {
      const positions: Array<[number, number, number]> = [];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx;
          const nz = gz + dz;
          if (nx < 0 || nx >= GRID_SIZE || nz < 0 || nz >= GRID_SIZE) continue;
          if (board === 'enemy') {
            const [wx, wy, wz] = gridToWorld('enemy', nx, nz, 0.25);
            positions.push([wx, wy, wz]);
            this.resolveEnemyStrike(nx, nz, true);
          } else {
            const lv = this.playerGrid[nz][nx].level;
            const [wx, wy, wz] = gridToWorld('player', nx, nz, lv);
            positions.push([wx, wy, wz]);
          }
        }
      }

      if (board === 'player') {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
          const obs = this.obstacles[i];
          if (obs.kind === 'asteroid' && Math.abs(obs.x - gx) <= 1.75 && Math.abs(obs.z - gz) <= 1.75) {
            this.shatterAsteroid(obs, i, false);
          } else if (obs.kind === 'warp_mine' && Math.abs(obs.x - gx) <= 1.75 && Math.abs(obs.z - gz) <= 1.75) {
            this.detonateWarpMine(obs, i);
          }
        }
        for (const creep of this.creeps) {
          if (Math.abs(creep.x - gx) <= 1.75 && Math.abs(creep.z - gz) <= 1.75) {
            this.applyDamageToCreep(creep, 7.2, true);
            creep.stunTimer = Math.max(creep.stunTimer, 2.0);
            creep.hitFlash = 0.35;
          }
        }
      }

      this.visualQueue.push({ kind: 'barrage', positions });
      quantumAudio.playBarrage();
      this.hitstopTimer = 0.042;
      this.directorHint.zoomPunch = 0.48;
      this.addShake(0.48);
    } else if (type === 'stasis') {
      const dur = 5.5 + this.profile.upgrades.stasis * 1.0;
      this.obstacles.push({
        id: this.nextId('stasis'),
        kind: 'stasis_field',
        x: gx,
        z: gz,
        vx: 0,
        vz: 0,
        hp: 999,
        maxHp: 999,
        radius: 1.75,
        timer: dur,
        maxTimer: dur,
        telegraph: 0,
        lane: gx,
        hitFlash: 0,
        triggered: false,
      });
      const [wx, wy, wz] = gridToWorld('player', gx, gz, this.playerGrid[gz][gx].level);
      this.visualQueue.push({ kind: 'stasis_cast', pos: [wx, wy + 0.3, wz] });
      quantumAudio.playStasis();
      this.showAlert(`CRYO STASIS FIELD ACTIVE (${dur.toFixed(1)}s) — ENEMIES FROZEN 80%`, 'cyan', 2.4);
    } else if (type === 'barrier') {
      const dur = 12 + this.profile.upgrades.shield * 1.2;
      this.obstacles.push({
        id: this.nextId('barrier'),
        kind: 'barrier_dome',
        x: gx,
        z: gz,
        vx: 0,
        vz: 0,
        hp: 999,
        maxHp: 999,
        radius: 0.95,
        timer: dur,
        maxTimer: dur,
        telegraph: 0,
        lane: gx,
        hitFlash: 0,
        triggered: false,
      });
      this.playerGrid[gz][gx].barrierUntil = this.elapsedTime + dur;
      const shipHere = this.ships.find((s) => s.x === gx && s.z === gz);
      if (shipHere) shipHere.shieldTimer = Math.max(shipHere.shieldTimer, dur);
      const [wx, wy, wz] = gridToWorld('player', gx, gz, this.playerGrid[gz][gx].level);
      this.visualQueue.push({ kind: 'barrier_cast', pos: [wx, wy + 0.3, wz] });
      quantumAudio.playBarrier();
      this.showAlert('HARD-LIGHT AEGIS BARRIER DEPLOYED — BLOCKS LOCKS, SWEEPS & ASTEROIDS', 'emerald', 2.5);
    }

    this.ordnanceMode = null;
    this.emitHud();
  }

  private resolveEnemyStrike(gx: number, gz: number, quiet = false): boolean {
    const cell = this.enemyGrid[gz][gx];
    const [wx, wy, wz] = gridToWorld('enemy', gx, gz, 0.35);

    if (cell.state === 'hit' || cell.state === 'miss') {
      if (!quiet) {
        this.visualQueue.push({ kind: 'strike', pos: [wx, wy, wz], hit: false });
        quantumAudio.playStrike(false);
      }
      return false;
    }

    if (cell.shipId) {
      const wasSonarMarked = cell.state === 'sonar';
      cell.state = 'hit';
      cell.hitFlash = 0.65;
      const ship = this.enemyWarships.find((w) => w.id === cell.shipId);
      let sunkNow = false;
      if (ship) {
        const seg = ship.cells.find((c) => c.x === gx && c.z === gz);
        if (seg) seg.hit = true;
        if (!ship.sunk && ship.cells.every((c) => c.hit)) {
          ship.sunk = true;
          sunkNow = true;
        }
      }

      this.incrementCombo(sunkNow ? 3 : 2);
      this.ae = Math.min(this.getMaxAe(), this.ae + (sunkNow ? 36 : 16));
      this.addNovaCharge(sunkNow ? 24 : 14);
      this.updateObjective('obj_hull', 1);

      if (!quiet) {
        this.visualQueue.push({ kind: 'strike', pos: [wx, wy, wz], hit: true });
        if (sunkNow) quantumAudio.playWarshipSunk();
        else quantumAudio.playStrike(true);
        this.hitstopTimer = sunkNow ? 0.055 : 0.032;
        this.directorHint.zoomPunch = sunkNow ? 0.6 : 0.3;
        this.addShake(sunkNow ? 0.52 : 0.32);
      } else {
        this.visualQueue.push({ kind: 'explosion', pos: [wx, wy, wz], color: 0xf43f5e, scale: 1.45, count: 20 });
      }

      const refundTxt = this.profile.upgrades.sonar >= 5 ? '+16 AE' : '+12 AE';
      const basePts = (sunkNow ? 1200 : 450) + (wasSonarMarked ? 220 : 0);
      this.awardScore(
        basePts,
        'fleet',
        wx,
        wy + 1.3,
        wz,
        sunkNow && ship
          ? `${ship.name.toUpperCase()} SUNK!`
          : wasSonarMarked
            ? `SONAR PRECISION HIT! ${refundTxt}`
            : `DIRECT HULL HIT! ${refundTxt}`,
        '#f43f5e',
        true
      );

      if (sunkNow && ship) {
        this.showAlert(`ENEMY ${ship.name.toUpperCase()} DESTROYED — ${ship.roleBonus.toUpperCase()} DISABLED!`, 'emerald', 3.4);
      }

      const remaining = this.getEnemySegmentsLeft();
      if (remaining === 0) {
        if (this.mode === 'standard') {
          this.endMatch(true, 'Total Fleet Annihilation — every enemy warship in the sector was destroyed!');
        } else {
          this.awardScore(3400, 'fleet', wx, wy + 1.8, wz, 'ARMADA WIPED! NEW FLEET INBOUND', '#fbbf24', true);
          this.ae = Math.min(this.getMaxAe(), this.ae + 60);
          this.healCore(2);
          this.spawnEnemyArmada();
          this.showAlert('ENEMY ARMADA ANNIHILATED! +3,400 PTS · REINFORCEMENTS DETECTED!', 'emerald', 3.5);
        }
      }
      return true;
    } else {
      cell.state = 'miss';
      if (!quiet) {
        this.visualQueue.push({ kind: 'strike', pos: [wx, wy, wz], hit: false });
        quantumAudio.playStrike(false);
        this.addShake(0.12);
      }
      return false;
    }
  }

  public advancePhaseEarly(): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    const bonusAe = 12;
    this.ae = Math.min(this.getMaxAe(), this.ae + bonusAe);
    this.phaseTime = 0.05;
    quantumAudio.playUiClick();
    this.showAlert(`PHASE ACCELERATED (+${bonusAe} AE)`, 'cyan', 1.6);
    this.emitHud();
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    quantumAudio.playUiClick();
    this.emitHud();
  }

  public cycleCameraPreset(): void {
    const order: CameraPreset[] = ['auto', 'overview', 'trench', 'top', 'tactical', 'cinematic'];
    const idx = order.indexOf(this.cameraPreset);
    this.cameraPreset = order[(idx + 1) % order.length];
    quantumAudio.playUiClick();
    this.emitHud();
  }

  private addNovaCharge(amount: number): void {
    if (this.screen !== 'playing' || amount <= 0) return;
    const prev = this.novaCharge;
    this.novaCharge = Math.min(100, this.novaCharge + amount);
    if (prev < 100 && this.novaCharge >= 100) {
      quantumAudio.playBeaconCollect();
      this.showAlert('SOVEREIGN QUANTUM NOVA 100% READY — PRESS [X] TO UNLEASH!', 'amber', 3.2);
    }
  }

  public activateSovereignNova(): void {
    if (this.screen !== 'playing' || this.pendingPerkChoices) return;
    if (this.novaCharge < 100) {
      quantumAudio.playWarning();
      this.showAlert(`QUANTUM NOVA CHARGING (${Math.floor(this.novaCharge)}%) — SCORE KILLS & COUNTERS!`, 'amber', 1.8);
      this.emitHud();
      return;
    }

    this.novaCharge = 0;
    const core = this.ships.find((s) => s.type === 'core');
    const cx = core ? core.x : 3;
    const cz = core ? core.z : 6;
    const [wx, wy, wz] = gridToWorld('player', cx, cz, this.playerGrid[cz]?.[cx]?.level ?? 1);

    this.visualQueue.push({ kind: 'sovereign_nova', pos: [wx, wy + 0.7, wz] });
    quantumAudio.playNovaActivate();
    this.hitstopTimer = 0.06;
    this.addShake(0.75);
    this.directorHint.zoomPunch = 0.72;

    // 1. Grant 5.5s fleet-wide Aegis Phase Shield & purge EMP storms
    for (const s of this.ships) {
      s.shieldTimer = Math.max(s.shieldTimer, 5.5);
    }
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        this.playerGrid[z][x].empUntil = 0;
      }
    }

    // 2. Vaporize incoming asteroids, EMP storms & enemy orbital locks
    let clearedHazards = 0;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.kind === 'asteroid') {
        this.shatterAsteroid(obs, i, true);
        clearedHazards++;
      } else if (obs.kind === 'enemy_lock') {
        this.obstacles.splice(i, 1);
        this.matchStats.blocksCountered += 1;
        this.updateObjective('obj_counter', 1);
        clearedHazards++;
      } else if (obs.kind === 'emp_storm') {
        this.obstacles.splice(i, 1);
        clearedHazards++;
      }
    }

    // 3. Strip all Void Shields and blast every active raider & boss!
    for (const c of this.creeps) {
      if (c.hp <= 0) continue;
      c.shield = 0;
      this.applyDamageToCreep(c, 9.5, true);
      c.stunTimer = Math.max(c.stunTimer, 2.5);
      c.hitFlash = 0.5;
    }

    // 4. Deep-Scan reveal up to 2 unknown Enemy Warship hull segments!
    let pinged = 0;
    for (const w of this.enemyWarships) {
      if (pinged >= 2) break;
      for (const seg of w.cells) {
        if (pinged >= 2) break;
        const cell = this.enemyGrid[seg.z][seg.x];
        if (!seg.hit && cell.state === 'unknown') {
          cell.state = 'sonar';
          cell.sonarTimer = 14;
          pinged++;
        }
      }
    }

    this.incrementCombo(3);
    this.awardScore(
      1150 + clearedHazards * 140,
      'combat',
      wx,
      wy + 1.8,
      wz,
      pinged > 0 ? `SOVEREIGN NOVA! ${pinged} HULLS PINGED` : 'SOVEREIGN QUANTUM NOVA!',
      '#fbbf24',
      true
    );
    this.showAlert('SOVEREIGN QUANTUM NOVA UNLEASHED — ARMADA SHATTERED & SHIELDS RESTORED!', 'amber', 3.4);
    this.emitHud();
  }

  public update(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.elapsedTime += dt;

    this.shakeImpulse = Math.max(0, this.shakeImpulse - dt * 1.9);
    this.directorHint.zoomPunch = Math.max(0, this.directorHint.zoomPunch - dt * 1.4);

    this.updateDirectorHint();

    const now = this.elapsedTime;
    if (this.callouts.length > 0) {
      this.callouts = this.callouts.filter((c) => now - c.createdAt < 1.15);
    }

    if (this.alertBanner) {
      this.alertBanner.timer -= dt;
      if (this.alertBanner.timer <= 0) this.alertBanner = null;
    }

    if (this.screen !== 'playing' || this.pendingPerkChoices) {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    (Object.keys(this.ordnanceCooldowns) as OrdnanceType[]).forEach((k) => {
      if (this.ordnanceCooldowns[k] > 0) {
        this.ordnanceCooldowns[k] = Math.max(0, this.ordnanceCooldowns[k] - dt);
      }
    });
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }

    if (this.combo > 0) {
      const perkDecay = this.hasPerk('hyper_multiplier') ? 0.65 : 1.0;
      const masteryDecay = this.profile.upgrades.score >= 5 ? 0.8 : 1.0;
      this.comboTimer -= dt * perkDecay * masteryDecay;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    const tacticsBoost = 1 + this.profile.upgrades.tactics * 0.05;
    const stanceAeMult =
      this.stance === 'fortify' ? 1.4 * tacticsBoost : this.stance === 'assault' ? 0.82 : 1.0;
    const apexTempo = this.sectorId === 'sovereign_apex' ? 1.15 : 1.0;
    const aeRegen =
      (3.5 + this.profile.upgrades.ae * 0.36 + (this.activeRiftEvent?.id === 'solar_flare' ? 2.4 : 0)) *
      stanceAeMult *
      apexTempo *
      dt;
    this.ae = Math.min(this.getMaxAe(), this.ae + aeRegen);

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const pt = this.playerGrid[z][x];
        if (pt.damageFlash > 0) pt.damageFlash = Math.max(0, pt.damageFlash - dt * 2.5);
        const et = this.enemyGrid[z][x];
        if (et.hitFlash > 0) et.hitFlash = Math.max(0, et.hitFlash - dt * 2.2);
        if (et.state === 'sonar') {
          et.sonarTimer -= dt;
          if (et.sonarTimer <= 0) et.state = 'unknown';
        }
      }
    }

    if (this.activeRiftEvent) {
      this.activeRiftEvent.remaining -= dt;
      if (this.activeRiftEvent.remaining <= 0) {
        this.activeRiftEvent = null;
      }
    }

    this.phaseTime -= dt;
    if (this.phaseTime <= 0) {
      this.transitionPhase();
    }

    this.updateSpawners(dt);
    this.updateShips(dt);
    this.updateCreeps(dt);
    this.updateObstacles(dt);
    this.updateTileThreats();

    const highTension = this.phase === 'LOCKDOWN' || this.creeps.some((c) => c.type === 'boss');
    quantumAudio.setIntensity(highTension);

    this.hudSyncAcc += dt;
    if (this.hudSyncAcc >= 0.1) {
      this.hudSyncAcc = 0;
      this.emitHud();
    }
  }

  /**
   * Computes real-time Enemy Approach & Target-Block Glow across the 8x8 Allied Grid.
   * Blocks directly targeted by approaching enemies, orbital target locks, asteroids, or sweeps
   * glow brighter and pulse faster as the threat closes in!
   */
  private updateTileThreats(): void {
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        this.playerGrid[z][x].threatLevel = 0;
        this.playerGrid[z][x].threatKind = 'none';
      }
    }

    const warnings: ThreatWarning[] = [];
    const markTile = (x: number, z: number, level: number, kind: ThreatWarning['kind']) => {
      if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE) return;
      const tile = this.playerGrid[z][x];
      if (level > tile.threatLevel) {
        tile.threatLevel = Math.min(1, level);
        tile.threatKind = kind;
      }
    };

    // 1. Approaching Enemy Raiders / Siege / Bosses: highlight the exact block ahead + targeted ship block!
    for (const c of this.creeps) {
      if (c.hp <= 0) continue;
      const lx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.x)));
      const nextZ = Math.max(0, Math.min(GRID_SIZE - 1, Math.ceil(c.z)));

      // Find the next allied ship or Core in this enemy's lane!
      let targetShip: FleetShip | null = null;
      let minDist = Infinity;
      for (const s of this.ships) {
        if (s.x === lx && s.z >= c.z - 0.35) {
          const d = s.z - c.z;
          if (d < minDist) {
            minDist = d;
            targetShip = s;
          }
        }
      }

      if (targetShip && minDist < 4.5) {
        const urgency = Math.max(0.28, Math.min(1.0, 1 - minDist / 4.5));
        markTile(targetShip.x, targetShip.z, urgency, 'approach');
        // Also softly illuminate the intermediate approach block right in front of the enemy
        if (nextZ < targetShip.z) {
          markTile(lx, nextZ, urgency * 0.6, 'approach');
        }
        if (urgency >= 0.55) {
          warnings.push({
            id: c.id,
            x: targetShip.x,
            z: targetShip.z,
            kind: 'approach',
            urgency,
            label: `${c.type === 'boss' ? 'BOSS' : c.type.toUpperCase()} → ${SHIP_SPECS[targetShip.type].shortName.toUpperCase()}`,
          });
        }
      } else {
        // Highlight the immediate next block the raider is about to step onto (and breach row)
        const baseUrgency = Math.max(0.25, Math.min(0.95, (c.z + 1) / GRID_SIZE));
        markTile(lx, nextZ, baseUrgency, 'approach');
        if (nextZ + 1 < GRID_SIZE) {
          markTile(lx, nextZ + 1, baseUrgency * 0.5, 'approach');
        }
        if (c.z >= GRID_SIZE - 2.6 || c.type === 'boss') {
          warnings.push({
            id: c.id,
            x: lx,
            z: Math.min(GRID_SIZE - 1, nextZ),
            kind: 'approach',
            urgency: Math.min(1, 0.5 + (c.z / GRID_SIZE) * 0.5),
            label: c.type === 'boss' ? `BOSS IN LANE ${lx + 1}` : `BREACH RISK · LANE ${lx + 1}`,
          });
        }
      }
    }

    // 2. Telegraphed Enemy Orbital Locks, Plasma Asteroids & Rift Laser Sweeps
    for (const obs of this.obstacles) {
      if (obs.kind === 'enemy_lock') {
        const gx = Math.round(obs.x);
        const gz = Math.round(obs.z);
        const urgency = Math.max(0.45, Math.min(1, 1 - obs.telegraph / Math.max(0.1, obs.maxTimer)));
        markTile(gx, gz, urgency, 'lockon');
        warnings.push({
          id: obs.id,
          x: gx,
          z: gz,
          kind: 'lockon',
          urgency,
          label: `ORBITAL LOCK (${Math.max(0.1, obs.telegraph).toFixed(1)}s) · BLOCK WITH BARRIER!`,
        });
      } else if (obs.kind === 'asteroid') {
        const gz = obs.lane;
        if (obs.telegraph > 0) {
          for (let x = 0; x < GRID_SIZE; x++) {
            markTile(x, gz, 0.45, 'asteroid');
          }
        } else {
          const dir = obs.vx >= 0 ? 1 : -1;
          for (let step = 0; step <= 2; step++) {
            const tx = Math.round(obs.x + dir * step);
            if (tx >= 0 && tx < GRID_SIZE) {
              markTile(tx, gz, 0.95 - step * 0.25, 'asteroid');
            }
          }
          const nearX = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.x + dir * 0.6)));
          warnings.push({
            id: obs.id,
            x: nearX,
            z: gz,
            kind: 'asteroid',
            urgency: 0.85,
            label: `ASTEROID ROW ${gz + 1} — COUNTER-SLAM!`,
          });
        }
      } else if (obs.kind === 'rift_sweep' && obs.telegraph > 0) {
        const col = obs.lane;
        const urgency = Math.max(0.5, 1 - obs.telegraph / 2.2);
        for (let z = 0; z < GRID_SIZE; z++) {
          markTile(col, z, urgency, 'sweep');
        }
        warnings.push({
          id: obs.id,
          x: col,
          z: 3,
          kind: 'sweep',
          urgency,
          label: `RIFT LASER SWEEP · COL ${col + 1}`,
        });
      }
    }

    warnings.sort((a, b) => b.urgency - a.urgency);
    this.activeThreats = warnings.slice(0, 4);

    if (
      this.activeThreats.length > 0 &&
      this.activeThreats[0].urgency >= 0.82 &&
      this.elapsedTime - this.lastThreatAudioAt > 3.6
    ) {
      this.lastThreatAudioAt = this.elapsedTime;
      quantumAudio.playThreatLock();
    }
  }

  private updateDirectorHint(): void {
    if (this.ordnanceMode === 'sonar' || this.ordnanceMode === 'strike') {
      this.directorHint.boardBias = 'enemy';
      this.directorHint.focusX = this.hoveredTile?.board === 'enemy' ? (this.hoveredTile.x - 3.5) * 0.65 : 0;
      this.directorHint.focusZ = -2.2;
      return;
    }

    if (this.ordnanceMode === 'stasis' || this.ordnanceMode === 'barrier' || this.deployMode) {
      this.directorHint.boardBias = 'player';
      this.directorHint.focusX = this.hoveredTile?.board === 'player' ? (this.hoveredTile.x - 3.5) * 0.65 : 0;
      this.directorHint.focusZ = 3.2;
      return;
    }

    if (this.hoveredTile?.board === 'enemy') {
      this.directorHint.boardBias = 'enemy';
      this.directorHint.focusX = (this.hoveredTile.x - 3.5) * 0.45;
      this.directorHint.focusZ = -1.4;
      return;
    }

    const boss = this.creeps.find((c) => c.type === 'boss');
    if (boss) {
      this.directorHint.boardBias = 'player';
      this.directorHint.focusX = (boss.x - 3.5) * 0.5;
      this.directorHint.focusZ = 2.4;
      return;
    }

    this.directorHint.boardBias = 'balanced';
    this.directorHint.focusX = (this.activePiece.x - 3.5) * 0.35;
    this.directorHint.focusZ = 1.1;
  }

  private transitionPhase(): void {
    if (this.phase === 'BUILD') {
      this.phase = 'LOCKDOWN';
      this.phaseTime = PHASE_DURATIONS.LOCKDOWN;
      this.showAlert(`CYCLE ${this.cycle} LOCKDOWN — COORDINATED ENEMY ASSAULT INBOUND!`, 'rose', 2.8);
      quantumAudio.playWarning();
      this.spawnWaveBurst();
    } else if (this.phase === 'LOCKDOWN') {
      this.phase = 'RIFT_SHIFT';
      this.phaseTime = PHASE_DURATIONS.RIFT_SHIFT;
      this.triggerRiftShift();
    } else {
      // Check Cycle 1 Flawless Guard Bonus Objective
      if (this.cycle === 1 && !this.coreDamagedInCycle1) {
        this.updateObjective('obj_flawless', 1);
      }

      this.phase = 'BUILD';
      this.phaseTime = PHASE_DURATIONS.BUILD;
      this.cycle += 1;

      // Lv5 Sovereign Hull Plating Mastery: Auto-regenerates +1 Core HP every 2 Cycles!
      if (this.profile.upgrades.hp >= 5 && this.cycle % 2 === 1) {
        this.healCore(1);
      }

      const cycleBonus = 280 * this.cycle;
      this.score += cycleBonus;
      this.ae = Math.min(this.getMaxAe(), this.ae + 26);
      this.updateAiMode();
      this.showAlert(`CYCLE ${this.cycle} — BUILD PHASE (+26 AE · +${cycleBonus} PTS)`, 'cyan', 2.6);
    }
    this.emitHud();
  }

  private updateAiMode(): void {
    const enemyLeft = this.getEnemySegmentsLeft();
    if (enemyLeft <= 4 || this.skillTier === 'apex') this.aiMode = 'AGGRESSIVE';
    else if (this.ships.length >= 6) this.aiMode = 'DEFENSIVE';
    else this.aiMode = 'ADAPTIVE';
  }

  private triggerRiftShift(): void {
    const events: Array<{ id: string; name: string; desc: string; accent: string }> = [
      {
        id: 'asteroid_belt',
        name: 'Plasma Asteroid Belt',
        desc: 'Dense asteroids cross the grid — Counter-Slam or shoot them for massive bonus AE!',
        accent: '#fbbf24',
      },
      {
        id: 'solar_flare',
        name: 'Quantum Solar Flare',
        desc: 'Aether regeneration surges +65% and all fleet weapons cycle faster!',
        accent: '#22d3ee',
      },
      {
        id: 'rift_surge',
        name: 'Rift Singularity Surge',
        desc: 'Raiders move 20% faster, but yield double combo momentum.',
        accent: '#f43f5e',
      },
      {
        id: 'emp_squall',
        name: 'Ion Storm Squall',
        desc: 'Drifting EMP cells disrupt tiles — trigger Aegis Overdrive to purge them.',
        accent: '#a855f7',
      },
    ];
    const picked = events[(this.cycle - 1 + Math.floor(Math.random() * 2)) % events.length];
    this.activeRiftEvent = {
      id: picked.id,
      name: picked.name,
      description: picked.desc,
      remaining: 11,
      duration: 11,
      accent: picked.accent,
    };

    const untouched = this.enemyWarships.filter((w) => !w.sunk && w.cells.every((c) => !c.hit));
    if (untouched.length > 0 && this.cycle >= 2) {
      const target = untouched[Math.floor(Math.random() * untouched.length)];
      for (const c of target.cells) {
        this.enemyGrid[c.z][c.x].shipId = null;
        if (this.enemyGrid[c.z][c.x].state === 'sonar') this.enemyGrid[c.z][c.x].state = 'unknown';
      }
      this.enemyWarships = this.enemyWarships.filter((w) => w.id !== target.id);
      this.placeEnemyWarship(target.name, target.roleBonus, target.length);
    }

    if (picked.id === 'asteroid_belt') {
      this.spawnAsteroid();
      this.spawnAsteroid();
    } else if (picked.id === 'emp_squall') {
      this.spawnEmpStorm();
    }

    // Drop a Tactical Shield Pylon during Rift Shifts!
    this.spawnShieldPylon();

    this.showAlert(`RIFT SHIFT: ${picked.name.toUpperCase()}`, 'amber', 3.2);
    quantumAudio.playWarning();
  }

  /**
   * Intelligent AI lane selection: evaluates each lane's defense score (allied ships, Mk tier, elevation)
   * and picks weak exposed lanes or flanks opposite the player's strongest cluster!
   */
  private pickSmartLane(preferWeak: boolean): number {
    const sector = getSectorConfig(this.sectorId);
    const tier = getSkillTierConfig(this.skillTier);
    const smartChance = Math.min(0.88, 0.25 + sector.skillLevel * 0.1 + (tier.aiAggression - 1) * 0.45);
    if (Math.random() > smartChance) {
      return Math.floor(Math.random() * GRID_SIZE);
    }

    const laneScores: Array<{ lane: number; defense: number }> = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      let defense = 0;
      for (let z = 0; z < GRID_SIZE; z++) {
        defense += this.playerGrid[z][x].level * 0.7;
        if (this.playerGrid[z][x].barrierUntil > this.elapsedTime) defense += 4;
      }
      for (const s of this.ships) {
        if (s.x === x) {
          defense += s.type === 'core' ? 1.5 : 3.2 * s.tier;
        }
      }
      laneScores.push({ lane: x, defense: defense + Math.random() * 1.2 });
    }

    laneScores.sort((a, b) => (preferWeak ? a.defense - b.defense : b.defense - a.defense));
    return laneScores[0].lane;
  }

  private spawnWaveBurst(): void {
    const sector = getSectorConfig(this.sectorId);
    const tier = getSkillTierConfig(this.skillTier);
    const count = Math.min(7, Math.round((2 + this.cycle * 0.75) * (0.9 + (tier.aiAggression - 1) * 0.3)));

    // Coordinated AI Squad: Heavy Siege/Bomber pushes one lane while Drones flank weak lane!
    const weakLane = this.pickSmartLane(true);
    const core = this.ships.find((s) => s.type === 'core');
    const coreLane = core ? core.x : 3;

    for (let i = 0; i < count; i++) {
      if (i === 0 && this.cycle >= 2) {
        this.spawnCreep(0, 'siege', coreLane);
      } else if (i === 1) {
        this.spawnCreep(0.35, 'drone', weakLane);
      } else if (i === 2 && this.cycle >= 2) {
        this.spawnCreep(0.55, 'bomber', (weakLane + 1) % GRID_SIZE);
      } else {
        this.spawnCreep(i * 0.42);
      }
    }

    const bossInterval = sector.id === 'sovereign_apex' ? 2 : 3;
    if (this.cycle % bossInterval === 0) {
      this.spawnCreep(0.65, 'boss', coreLane);
      quantumAudio.playBossKlaxon();
      this.directorHint.zoomPunch = 0.5;
      this.showAlert('WARNING: RIFT DREADNOUGHT BOSS ENTERING SECTOR! USE CORSAIR & STASIS!', 'rose', 3.8);
    }
  }

  private updateSpawners(dt: number): void {
    const sector = getSectorConfig(this.sectorId);
    const tier = getSkillTierConfig(this.skillTier);
    const phaseScale = this.phase === 'LOCKDOWN' ? 1.45 : this.phase === 'RIFT_SHIFT' ? 1.15 : 0.72;
    const cycleScale = 1 + (this.cycle - 1) * 0.16;
    const carrierBoost = this.isWarshipAlive('Void Carrier') ? 1.2 : 1.0;

    this.creepSpawnTimer -= dt * phaseScale * cycleScale * carrierBoost * tier.aiAggression;
    if (this.creepSpawnTimer <= 0) {
      this.spawnCreep(0);
      this.creepSpawnTimer = Math.max(1.55, 4.35 - this.cycle * 0.26);
    }

    const astBoost =
      (this.activeRiftEvent?.id === 'asteroid_belt' ? 2.1 : 1.0) *
      (this.sectorId === 'helios_forge' ? 1.35 : 1.0) *
      sector.hazardRateMult;
    this.asteroidSpawnTimer -= dt * astBoost;
    if (this.asteroidSpawnTimer <= 0) {
      this.spawnAsteroid();
      this.asteroidSpawnTimer = Math.max(5.2, 10.5 - this.cycle * 0.55);
    }

    this.beaconSpawnTimer -= dt;
    if (this.beaconSpawnTimer <= 0) {
      const existingBeacons = this.obstacles.filter((o) => o.kind === 'salvage_beacon').length;
      if (existingBeacons < 2) this.spawnSalvageBeacon();
      this.beaconSpawnTimer = 13.0;
    }

    this.mineSpawnTimer -= dt * (this.sectorId === 'emerald_rift' ? 1.4 : 1.0);
    if (this.mineSpawnTimer <= 0) {
      const existingMines = this.obstacles.filter((o) => o.kind === 'warp_mine').length;
      if (existingMines < 2) this.spawnWarpMine();
      this.mineSpawnTimer = 14.5;
    }

    this.pylonSpawnTimer -= dt;
    if (this.pylonSpawnTimer <= 0) {
      const existingPylons = this.obstacles.filter((o) => o.kind === 'shield_pylon').length;
      if (existingPylons < 1) this.spawnShieldPylon();
      this.pylonSpawnTimer = 21.0;
    }

    this.empSpawnTimer -= dt * (this.activeRiftEvent?.id === 'emp_squall' ? 1.8 : 1.0) * sector.hazardRateMult;
    if (this.empSpawnTimer <= 0) {
      const emps = this.obstacles.filter((o) => o.kind === 'emp_storm').length;
      if (emps < 2 && this.cycle >= 1) this.spawnEmpStorm();
      this.empSpawnTimer = Math.max(10.5, 17 - this.cycle * 0.8);
    }

    if (this.phase === 'LOCKDOWN' && (this.cycle >= 2 || sector.skillLevel >= 4)) {
      const destroyerMult = (this.isWarshipAlive('Rift Destroyer') ? 1.25 : 0.85) * sector.hazardRateMult;
      this.sweepSpawnTimer -= dt * destroyerMult;
      if (this.sweepSpawnTimer <= 0) {
        this.spawnRiftSweep();
        this.sweepSpawnTimer = Math.max(7.5, 13 - this.cycle * 0.7);
      }
    }

    const corvetteMult = (this.isWarshipAlive('Shadow Corvette') ? 1.25 : 0.8) * tier.aiAggression;
    this.aiProbeTimer -= dt * (this.aiMode === 'AGGRESSIVE' ? 1.3 : 0.92) * corvetteMult;
    if (this.aiProbeTimer <= 0) {
      this.spawnTelegraphedEnemyLock();
      this.aiProbeTimer = Math.max(6.8, 12.8 - this.cycle * 0.65);
    }
  }

  private spawnCreep(zOffset: number, forcedType?: EnemyCreepType, forcedLane?: number): void {
    const sector = getSectorConfig(this.sectorId);
    const tier = getSkillTierConfig(this.skillTier);
    const lane = forcedLane !== undefined ? forcedLane : this.pickSmartLane(true);
    const roll = Math.random();
    let type: EnemyCreepType = forcedType || 'drone';
    if (!forcedType) {
      if ((this.cycle >= 3 || sector.skillLevel >= 4) && roll > 0.76) type = 'siege';
      else if ((this.cycle >= 2 || sector.skillLevel >= 2) && roll > 0.54) type = 'bomber';
      else if (roll > 0.38) type = 'raider';
    }

    const eclipseArmor = this.isWarshipAlive('Eclipse Cruiser') ? 1.18 : 1.0;
    const hpMult = (1 + (this.cycle - 1) * 0.21) * eclipseArmor * sector.enemyHpMult * tier.enemyHpMult;
    const spdMult = sector.enemySpeedMult * tier.enemySpeedMult;

    const stats: Record<EnemyCreepType, { hp: number; speed: number; dmg: number; score: number; ae: number }> = {
      drone: { hp: 3.1, speed: 0.92, dmg: 1, score: 110, ae: 7 },
      raider: { hp: 5.4, speed: 0.68, dmg: 1.5, score: 165, ae: 10 },
      bomber: { hp: 6.2, speed: 0.58, dmg: 2, score: 210, ae: 12 },
      siege: { hp: 11.5, speed: 0.42, dmg: 3, score: 340, ae: 18 },
      boss: { hp: 31.0, speed: 0.34, dmg: 4, score: 1450, ae: 55 },
    };
    const st = stats[type];

    // Elite Void-Shielded Raiders appear in higher sectors/skill tiers or Cycle 2+
    const eliteChance =
      type === 'boss'
        ? 1.0
        : (sector.skillLevel >= 4 ? 0.35 : this.cycle >= 2 ? 0.16 : 0) +
          (tier.id === 'apex' ? 0.25 : tier.id === 'admiral' ? 0.12 : 0);
    const isElite = Math.random() < eliteChance;
    const maxShield = isElite ? Math.round(st.hp * hpMult * (type === 'boss' ? 0.32 : 0.42)) : 0;

    this.creeps.push({
      id: this.nextId('creep'),
      type,
      lane,
      x: lane,
      z: -0.9 - zOffset,
      hp: st.hp * hpMult,
      maxHp: st.hp * hpMult,
      shield: maxShield,
      maxShield,
      speed: st.speed * spdMult,
      damage: st.dmg,
      stunTimer: 0,
      slowTimer: 0,
      vulnTimer: 0,
      burnTimer: 0,
      hitFlash: 0,
      scoreValue: Math.round(st.score * (isElite ? 1.35 : 1.0)),
      aeReward: st.ae + (isElite ? 5 : 0),
      elite: isElite,
      bossStrikeTimer: 5.5,
    });
  }

  private spawnAsteroid(): void {
    const fromLeft = Math.random() < 0.5;
    const row = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
    const speed = 1.2 + Math.min(0.85, this.cycle * 0.12) * getSectorConfig(this.sectorId).enemySpeedMult;
    const hp = (4.2 + this.cycle * 0.9) * getSkillTierConfig(this.skillTier).enemyHpMult;

    this.obstacles.push({
      id: this.nextId('ast'),
      kind: 'asteroid',
      x: fromLeft ? -0.9 : GRID_SIZE - 0.1,
      z: row,
      vx: fromLeft ? speed : -speed,
      vz: 0,
      hp,
      maxHp: hp,
      radius: 0.55,
      timer: 14,
      maxTimer: 14,
      telegraph: 1.85,
      lane: row,
      hitFlash: 0,
      triggered: false,
    });
    quantumAudio.playWarning();
    this.showAlert(`INCOMING PLASMA ASTEROID — ROW ${row + 1}! COUNTER-SLAM OR SHOOT!`, 'amber', 2.4);
  }

  private spawnSalvageBeacon(): void {
    const pick = this.pickOpenMidfieldTile();
    if (!pick) return;
    this.obstacles.push({
      id: this.nextId('bcn'),
      kind: 'salvage_beacon',
      x: pick.x,
      z: pick.z,
      vx: 0,
      vz: 0,
      hp: 1,
      maxHp: 1,
      radius: 0.5,
      timer: 15,
      maxTimer: 15,
      telegraph: 0,
      lane: pick.x,
      hitFlash: 0,
      triggered: false,
    });
  }

  private spawnWarpMine(): void {
    const pick = this.pickOpenMidfieldTile(1, 5);
    if (!pick) return;
    this.obstacles.push({
      id: this.nextId('mine'),
      kind: 'warp_mine',
      x: pick.x,
      z: pick.z,
      vx: 0,
      vz: 0,
      hp: 2,
      maxHp: 2,
      radius: 0.55,
      timer: 22,
      maxTimer: 22,
      telegraph: 0,
      lane: pick.x,
      hitFlash: 0,
      triggered: false,
    });
  }

  private spawnShieldPylon(): void {
    const pick = this.pickOpenMidfieldTile(2, 6);
    if (!pick) return;
    this.obstacles.push({
      id: this.nextId('pylon'),
      kind: 'shield_pylon',
      x: pick.x,
      z: pick.z,
      vx: 0,
      vz: 0,
      hp: 1,
      maxHp: 1,
      radius: 0.55,
      timer: 16,
      maxTimer: 16,
      telegraph: 0,
      lane: pick.x,
      hitFlash: 0,
      triggered: false,
    });
    this.showAlert('QUANTUM SHIELD PYLON DEPLOYED — SLAM OR MOVE SHIP ONTO IT FOR AREA SHIELDS!', 'cyan', 2.4);
  }

  private pickOpenMidfieldTile(minZ = 1, maxZ = GRID_SIZE - 2): { x: number; z: number } | null {
    const candidates: Array<{ x: number; z: number }> = [];
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (this.ships.some((s) => s.x === x && s.z === z)) continue;
        if (this.obstacles.some((o) => Math.round(o.x) === x && Math.round(o.z) === z)) continue;
        candidates.push({ x, z });
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private spawnEmpStorm(): void {
    const gx = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
    const gz = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
    const speedBoost = this.sectorId === 'emerald_rift' ? 1.45 : 1.0;
    this.obstacles.push({
      id: this.nextId('emp'),
      kind: 'emp_storm',
      x: gx,
      z: gz,
      vx: (Math.random() - 0.5) * 0.38 * speedBoost,
      vz: (Math.random() - 0.5) * 0.38 * speedBoost,
      hp: 99,
      maxHp: 99,
      radius: 1.25,
      timer: 10.5,
      maxTimer: 10.5,
      telegraph: 0.9,
      lane: gx,
      hitFlash: 0,
      triggered: false,
    });
  }

  private spawnRiftSweep(): void {
    // Intelligent AI favors columns containing allied ships!
    const col = Math.random() < 0.65 ? this.pickSmartLane(false) : Math.floor(Math.random() * GRID_SIZE);
    this.obstacles.push({
      id: this.nextId('swp'),
      kind: 'rift_sweep',
      x: col,
      z: 0,
      vx: 0,
      vz: 0,
      hp: 1,
      maxHp: 1,
      radius: 0.5,
      timer: 0.7,
      maxTimer: 0.7,
      telegraph: 2.2,
      lane: col,
      hitFlash: 0,
      triggered: false,
    });
    quantumAudio.playWarning();
    this.showAlert(`RIFT LASER SWEEP LOCKED ON COLUMN ${col + 1}! BLOCK WITH LV3+ OR BARRIER!`, 'rose', 2.4);
  }

  /**
   * Telegraphed Intelligent Enemy Orbital Target Lock:
   * Highlights the exact targeted block with crimson lock-on glow for ~2.4s before firing!
   * Gives skilled players time to counter-block with a Barrier Dome / Lv3+ bunker or reposition!
   */
  private spawnTelegraphedEnemyLock(forcedX?: number, forcedZ?: number): void {
    let tx = forcedX ?? Math.floor(Math.random() * GRID_SIZE);
    let tz = forcedZ ?? Math.floor(Math.random() * (GRID_SIZE - 1));

    // On higher skill/sectors, AI intelligently locks onto upgraded or exposed allied ships!
    const tier = getSkillTierConfig(this.skillTier);
    if (forcedX === undefined && this.ships.length > 1 && Math.random() < 0.48 + (tier.aiAggression - 1) * 0.35) {
      const combatShips = this.ships.filter((s) => s.type !== 'core');
      if (combatShips.length > 0) {
        combatShips.sort((a, b) => b.tier - a.tier);
        const pick = combatShips[Math.floor(Math.random() * Math.min(2, combatShips.length))];
        tx = pick.x;
        tz = pick.z;
      }
    }

    const lockDuration = Math.max(1.7, 2.55 - (tier.aiAggression - 1) * 0.55);
    this.obstacles.push({
      id: this.nextId('lock'),
      kind: 'enemy_lock',
      x: tx,
      z: tz,
      vx: 0,
      vz: 0,
      hp: 1,
      maxHp: 1,
      radius: 0.6,
      timer: 0.3,
      maxTimer: lockDuration,
      telegraph: lockDuration,
      lane: tx,
      hitFlash: 0,
      triggered: false,
    });
    quantumAudio.playThreatLock();
    const targetShip = this.ships.find((s) => s.x === tx && s.z === tz);
    this.showAlert(
      targetShip
        ? `ENEMY ORBITAL LOCK ON ${SHIP_SPECS[targetShip.type].shortName.toUpperCase()}! MOVE OR DROP BARRIER (6)!`
        : `ENEMY ORBITAL TARGET LOCKED ON TILE (${tx + 1}, ${tz + 1})!`,
      'rose',
      2.2
    );
  }

  private resolveEnemyLockImpact(tx: number, tz: number): void {
    const tile = this.playerGrid[tz][tx];
    const [wx, wy, wz] = gridToWorld('player', tx, tz, tile.level);
    const [ex, ey, ez] = gridToWorld('enemy', tx, GRID_SIZE - 1, 0.5);

    this.visualQueue.push({
      kind: 'laser',
      from: [ex, ey + 0.6, ez],
      to: [wx, wy + 0.3, wz],
      color: 0xf43f5e,
      width: 0.18,
      weapon: 'enemy',
    });

    // Blocked cleanly by Barrier Dome, Shielded Tile, or Lv3+ Fortified Bunker!
    if (tile.barrierUntil > this.elapsedTime || tile.shieldedUntil > this.elapsedTime) {
      this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy + 0.4, wz], color: 0x2dd4bf, radius: 1.8 });
      quantumAudio.playCounterBlock();
      this.matchStats.blocksCountered += 1;
      this.updateObjective('obj_counter', 1);
      this.addNovaCharge(14);
      this.incrementCombo(2);
      this.ae = Math.min(this.getMaxAe(), this.ae + 16);
      this.awardScore(350, 'obstacle', wx, wy + 1.2, wz, 'AEGIS COUNTER-BLOCK! +16 AE', '#2dd4bf', true);
      return;
    }

    this.visualQueue.push({ kind: 'explosion', pos: [wx, wy + 0.3, wz], color: 0xf43f5e, scale: 1.15, count: 18, debris: true });
    tile.damageFlash = 1.0;

    const dmgScale = this.stance === 'fortify' ? 0.65 : 1.0;
    const ship = this.ships.find((s) => s.x === tx && s.z === tz);
    if (ship && ship.shieldTimer <= 0) {
      const dmg = Math.max(0.5, 1.5 * dmgScale * (tile.level >= 3 ? 0.65 : 1));
      ship.hp -= dmg;
      if (ship.type === 'core') {
        this.damageCore(1);
      } else if (ship.hp <= 0) {
        this.destroyPlayerShip(ship);
      }
    } else if (tile.level >= 3) {
      // Lv3+ bunker absorbs orbital strike!
      tile.level -= 1;
      this.matchStats.blocksCountered += 1;
      this.updateObjective('obj_counter', 1);
      quantumAudio.playCounterBlock();
      this.awardScore(220, 'obstacle', wx, wy + 1.0, wz, 'BUNKER ABSORBED STRIKE!', '#38bdf8', true);
    } else if (tile.level > 0 && this.stance !== 'fortify') {
      tile.level -= 1;
    }
  }

  private detonateWarpMine(obs: DynamicObstacle, idx: number): void {
    const [wx, wy, wz] = gridToWorld('player', obs.x, obs.z, this.playerGrid[Math.round(obs.z)]?.[Math.round(obs.x)]?.level ?? 0);
    this.obstacles.splice(idx, 1);

    this.visualQueue.push({ kind: 'mine_blast', pos: [wx, wy + 0.4, wz] });
    quantumAudio.playMineDetonate();
    this.addShake(0.42);
    this.hitstopTimer = 0.036;
    this.matchStats.minesDetonated += 1;
    this.addNovaCharge(12);
    this.updateObjective('obj_mines', 1);

    let hits = 0;
    for (const creep of this.creeps) {
      if (creep.hp <= 0) continue;
      if (Math.hypot(creep.x - obs.x, creep.z - obs.z) <= 2.1) {
        this.applyDamageToCreep(creep, 8.5, true);
        creep.stunTimer = Math.max(creep.stunTimer, 2.0);
        creep.hitFlash = 0.4;
        hits++;
      }
    }

    // Chain-detonate nearby warp mines or shatter asteroids!
    for (let j = this.obstacles.length - 1; j >= 0; j--) {
      const other = this.obstacles[j];
      if (other.kind === 'asteroid' && other.telegraph <= 0 && Math.hypot(other.x - obs.x, other.z - obs.z) <= 2.1) {
        this.shatterAsteroid(other, j, true);
        hits++;
      }
    }

    const aeGain = hits > 0 ? 22 : 10;
    this.ae = Math.min(this.getMaxAe(), this.ae + aeGain);
    this.incrementCombo(hits > 0 ? 2 : 1);
    this.awardScore(
      hits > 0 ? 480 + hits * 120 : 180,
      'obstacle',
      wx,
      wy + 1.1,
      wz,
      hits > 0 ? `WARP MINE BLAST ×${hits}! +${aeGain} AE` : 'MINE DETONATED',
      '#f59e0b',
      true
    );
  }

  private applyDamageToCreep(creep: EnemyCreep, rawDmg: number, shieldBreaker = false): void {
    let dmg = rawDmg;
    const masteryDmg = this.profile.upgrades.dmg >= 5 && (creep.type === 'boss' || creep.shield > 0) ? 1.12 : 1.0;
    dmg *= masteryDmg;

    if (creep.shield > 0) {
      const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(creep.x)));
      const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(creep.z)));
      const lv = creep.z >= 0 ? this.playerGrid[gz][gx].level : 0;
      const [wx, wy, wz] = gridToWorld('player', creep.x, creep.z, lv);
      this.visualQueue.push({
        kind: 'shield_hit',
        pos: [wx, wy + 0.65, wz],
        color: shieldBreaker ? 0xfbbf24 : 0xc084fc,
      });

      const shieldDmg = shieldBreaker ? dmg * 1.65 : dmg;
      if (creep.shield >= shieldDmg) {
        creep.shield -= shieldDmg;
        return;
      } else {
        const overflow = (shieldDmg - creep.shield) / (shieldBreaker ? 1.65 : 1);
        creep.shield = 0;
        creep.hp -= overflow;
        return;
      }
    }
    creep.hp -= dmg;
  }

  private updateShips(dt: number): void {
    const tacticsBoost = 1 + this.profile.upgrades.tactics * 0.05;
    const stanceRate =
      this.stance === 'assault' ? 1.3 * tacticsBoost : this.stance === 'fortify' ? 0.85 : 1.0;
    const apexTempo = this.sectorId === 'sovereign_apex' ? 1.12 : 1.0;
    const globalRateMult =
      stanceRate *
      apexTempo *
      (this.overdriveTimer > 0 ? 1.45 : 1.0) *
      (this.hasPerk('overclock_matrix') ? 1.22 : 1.0) *
      (this.activeRiftEvent?.id === 'solar_flare' ? 1.15 : 1.0);

    for (const ship of this.ships) {
      if (ship.shieldTimer > 0) ship.shieldTimer = Math.max(0, ship.shieldTimer - dt);
      if (ship.recoil > 0) ship.recoil = Math.max(0, ship.recoil - dt * 5);

      // Nano-Repair Bay tile heals stationed ships continuously!
      const tile = this.playerGrid[ship.z][ship.x];
      if (tile.modifier === 'repair' && ship.hp < ship.maxHp) {
        ship.hp = Math.min(ship.maxHp, ship.hp + 0.38 * dt);
        if (ship.type === 'core') this.coreHp = Math.ceil(ship.hp);
      }

      let diff = ship.targetYaw - ship.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.yaw += diff * Math.min(1, dt * 10);

      if (ship.type === 'dreadnought') {
        ship.flakCooldown -= dt * globalRateMult;
        if (ship.flakCooldown <= 0) {
          this.fireDreadnoughtFlak(ship);
        }
      }

      if (!this.settings.autoEngage && !ship.isFocusFire && ship.type !== 'core') continue;

      const inEmp = tile.empUntil > this.elapsedTime && ship.shieldTimer <= 0;
      const empScale = inEmp ? 0.45 : 1.0;
      const modRate = tile.modifier === 'overcharge' ? 1.24 : 1.0;
      const carrierAura = ship.carrierLinked ? 1.15 + this.profile.upgrades.tactics * 0.03 : 1.0;

      ship.cooldown -= dt * globalRateMult * empScale * modRate * carrierAura;
      if (ship.cooldown > 0) continue;

      const bonusRange =
        (this.hasPerk('high_ground') && tile.level >= 2 ? 1.5 : 0) +
        (tile.modifier === 'relay' ? 1.6 : 0);
      const effRange = ship.range + tile.level * 0.45 + bonusRange;

      let targetCreep: EnemyCreep | null = null;
      let targetAsteroid: DynamicObstacle | null = null;
      let bestScore = -Infinity;

      for (const obs of this.obstacles) {
        if (obs.kind !== 'asteroid' || obs.telegraph > 0) continue;
        const dist = Math.hypot(obs.x - ship.x, obs.z - ship.z);
        if (dist <= effRange) {
          const priority = 13 - dist + (ship.type === 'corsair' || ship.type === 'frigate' ? 6 : 0);
          if (priority > bestScore) {
            bestScore = priority;
            targetAsteroid = obs;
            targetCreep = null;
          }
        }
      }

      for (const creep of this.creeps) {
        if (creep.hp <= 0) continue;
        const dist = Math.hypot(creep.x - ship.x, creep.z - ship.z);
        if (dist <= effRange) {
          const bossBonus = creep.type === 'boss' ? 8 : creep.type === 'siege' ? 3.5 : 0;
          const shieldBonus = creep.shield > 0 && ship.type === 'corsair' ? 5 : 0;
          const vulnBonus = creep.vulnTimer > 0 ? 3 : 0;
          const priority = creep.z * 2.1 - dist * 0.35 + bossBonus + vulnBonus + shieldBonus;
          if (priority > bestScore) {
            bestScore = priority;
            targetCreep = creep;
            targetAsteroid = null;
          }
        }
      }

      if (!targetCreep && !targetAsteroid) continue;

      const tacticsMasteryDmg = ship.carrierLinked && this.profile.upgrades.tactics >= 5 ? 1.1 : 1.0;
      const highGroundDmg =
        (1 + tile.level * 0.15) *
        (this.hasPerk('high_ground') && tile.level >= 2 ? 1.25 : 1.0) *
        (tile.modifier === 'thermal' ? 1.25 : 1.0) *
        (ship.isFocusFire ? 1.22 : 1.0) *
        tacticsMasteryDmg;

      let dmg = ship.damage * highGroundDmg;
      const doctrineCrit = this.doctrineId === 'vanguard' ? 0.1 : 0;
      const stanceCrit = this.stance === 'assault' ? 0.15 : 0;
      const critChance = 0.08 + this.profile.upgrades.crit * 0.06 + stanceCrit + doctrineCrit;
      const critMult = this.profile.upgrades.crit >= 5 ? 2.1 : 1.85;
      const isCrit = Math.random() < critChance;
      if (isCrit) dmg *= critMult;

      const [fx, fy, fz] = gridToWorld('player', ship.x, ship.z, tile.level);

      if (ship.type === 'frigate') {
        const txGrid = targetAsteroid ? targetAsteroid.x : targetCreep!.x;
        const tzGrid = targetAsteroid ? targetAsteroid.z : targetCreep!.z;
        const dx = txGrid - ship.x;
        const dz = tzGrid - ship.z;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const ux = dx / len;
        const uz = dz / len;

        ship.targetYaw = Math.atan2(dx, dz);
        ship.recoil = 1;
        ship.cooldown = ship.fireRate;

        const endX = ship.x + ux * effRange;
        const endZ = ship.z + uz * effRange;
        const [ex, ey, ez] = gridToWorld('player', endX, endZ, tile.level * 0.5);
        this.visualQueue.push({
          kind: 'railgun',
          from: [fx, fy + 0.65, fz],
          to: [ex, ey + 0.55, ez],
          color: isCrit ? 0xfbbf24 : 0x818cf8,
          crit: isCrit,
        });
        quantumAudio.playWeapon('railgun');

        for (const c of this.creeps) {
          if (c.hp <= 0) continue;
          const proj = (c.x - ship.x) * ux + (c.z - ship.z) * uz;
          if (proj < 0 || proj > effRange + 0.5) continue;
          const perp = Math.abs((c.x - ship.x) * uz - (c.z - ship.z) * ux);
          if (perp <= 0.72) {
            const mult = c.vulnTimer > 0 ? 1.3 : 1.0;
            this.applyDamageToCreep(c, dmg * mult, true);
            c.hitFlash = 0.3;
            if (c.hp <= 0) ship.kills += 1;
          }
        }
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
          const obs = this.obstacles[i];
          if ((obs.kind !== 'asteroid' && obs.kind !== 'warp_mine') || obs.telegraph > 0) continue;
          const proj = (obs.x - ship.x) * ux + (obs.z - ship.z) * uz;
          if (proj < 0 || proj > effRange + 0.5) continue;
          const perp = Math.abs((obs.x - ship.x) * uz - (obs.z - ship.z) * ux);
          if (perp <= 0.8) {
            if (obs.kind === 'warp_mine') {
              this.detonateWarpMine(obs, i);
            } else {
              obs.hp -= dmg * 1.15;
              obs.hitFlash = 0.3;
              if (obs.hp <= 0) {
                this.shatterAsteroid(obs, i, false);
                ship.kills += 1;
              }
            }
          }
        }
        continue;
      }

      if (targetAsteroid) {
        if (ship.type === 'corsair') dmg *= 1.65;
        ship.targetYaw = Math.atan2(targetAsteroid.x - ship.x, targetAsteroid.z - ship.z);
        ship.recoil = 1;
        ship.cooldown = ship.fireRate;
        targetAsteroid.hp -= dmg;
        targetAsteroid.hitFlash = 0.28;

        const [tx, ty, tz] = gridToWorld('player', targetAsteroid.x, targetAsteroid.z, 1.4);
        if (ship.type === 'cruiser') {
          this.visualQueue.push({
            kind: 'projectile',
            from: [fx, fy + 0.7, fz],
            to: [tx, ty, tz],
            color: isCrit ? 0xfbbf24 : 0xe879f9,
            arc: 2.1,
            splash: true,
            crit: isCrit,
          });
          quantumAudio.playWeapon('mortar');
        } else {
          this.visualQueue.push({
            kind: 'laser',
            from: [fx, fy + 0.65, fz],
            to: [tx, ty, tz],
            color: isCrit ? 0xfbbf24 : SHIP_SPECS[ship.type].hex,
            width: ship.type === 'dreadnought' ? 0.145 : ship.type === 'corsair' ? 0.105 : 0.085,
            weapon: ship.type === 'corsair' ? 'cryo' : ship.type === 'dreadnought' ? 'heavy' : 'pulse',
            crit: isCrit,
          });
          quantumAudio.playWeapon(ship.type === 'corsair' ? 'cryo' : ship.type === 'dreadnought' ? 'heavy' : 'pulse');
        }

        if (targetAsteroid.hp <= 0) {
          const idx = this.obstacles.indexOf(targetAsteroid);
          if (idx !== -1) this.shatterAsteroid(targetAsteroid, idx, false);
          ship.kills += 1;
        }
      } else if (targetCreep) {
        if (ship.type === 'interceptor' && (targetCreep.type === 'drone' || targetCreep.type === 'bomber')) {
          dmg *= 1.4;
        }
        if (ship.type === 'corsair') {
          if (targetCreep.type === 'siege' || targetCreep.type === 'boss') dmg *= 1.65;
          targetCreep.vulnTimer = Math.max(targetCreep.vulnTimer, 4.2);
        }
        if (targetCreep.vulnTimer > 0) dmg *= 1.3;

        // Crossfire Triangulation: 2+ distinct ships focusing the same enemy within 1.2s deal +15% bonus DMG!
        const prevHit = this.crossfireMap.get(targetCreep.id);
        let isCrossfire = false;
        if (prevHit && prevHit.shipId !== ship.id && this.elapsedTime - prevHit.time <= 1.2) {
          dmg *= 1.15;
          isCrossfire = true;
        }
        this.crossfireMap.set(targetCreep.id, { shipId: ship.id, time: this.elapsedTime });

        ship.targetYaw = Math.atan2(targetCreep.x - ship.x, targetCreep.z - ship.z);
        ship.recoil = 1;
        ship.cooldown = ship.fireRate;
        this.applyDamageToCreep(targetCreep, dmg, ship.type === 'corsair');
        targetCreep.hitFlash = 0.25;
        if (isCrossfire && (targetCreep.type === 'boss' || targetCreep.type === 'siege' || targetCreep.elite)) {
          const [cxw, cyw, czw] = gridToWorld('player', targetCreep.x, targetCreep.z, 1);
          this.awardScore(35, 'combat', cxw, cyw + 1.1, czw, 'CROSSFIRE +15%', '#fbbf24', false);
        }

        const gxClamped = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(targetCreep.x)));
        const gzClamped = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(targetCreep.z)));
        const targetLv = targetCreep.z >= 0 ? this.playerGrid[gzClamped][gxClamped].level : 0;
        const [tx, ty, tz] = gridToWorld('player', targetCreep.x, targetCreep.z, targetLv);

        if (ship.type === 'cruiser') {
          targetCreep.burnTimer = Math.max(targetCreep.burnTimer, 3.2);
          this.visualQueue.push({
            kind: 'projectile',
            from: [fx, fy + 0.72, fz],
            to: [tx, ty + 0.45, tz],
            color: isCrit ? 0xfbbf24 : 0xe879f9,
            arc: 2.2,
            splash: true,
            crit: isCrit,
          });
          quantumAudio.playWeapon('mortar');

          // Plasma Mortar splash can also detonate nearby Warp Mines!
          for (let j = this.obstacles.length - 1; j >= 0; j--) {
            const obs = this.obstacles[j];
            if (obs.kind === 'warp_mine' && Math.hypot(obs.x - targetCreep.x, obs.z - targetCreep.z) < 1.55) {
              this.detonateWarpMine(obs, j);
            }
          }
        } else {
          this.visualQueue.push({
            kind: 'laser',
            from: [fx, fy + 0.65, fz],
            to: [tx, ty + 0.45, tz],
            color: isCrit ? 0xfbbf24 : SHIP_SPECS[ship.type].hex,
            width: ship.type === 'dreadnought' ? 0.145 : ship.type === 'corsair' ? 0.105 : 0.085,
            weapon: ship.type === 'corsair' ? 'cryo' : ship.type === 'dreadnought' ? 'heavy' : 'pulse',
            crit: isCrit,
          });
          quantumAudio.playWeapon(ship.type === 'corsair' ? 'cryo' : ship.type === 'dreadnought' ? 'heavy' : 'pulse');
        }

        if (ship.type === 'cruiser' || this.hasPerk('singularity_rounds')) {
          for (const other of this.creeps) {
            if (other.id === targetCreep.id || other.hp <= 0) continue;
            if (Math.hypot(other.x - targetCreep.x, other.z - targetCreep.z) < 1.55) {
              this.applyDamageToCreep(other, dmg * 0.5, false);
              if (ship.type === 'cruiser') other.burnTimer = Math.max(other.burnTimer, 2.5);
              if (this.hasPerk('singularity_rounds')) other.slowTimer = Math.max(other.slowTimer, 2.2);
              other.hitFlash = 0.18;
            }
          }
          if (this.hasPerk('singularity_rounds')) {
            targetCreep.slowTimer = Math.max(targetCreep.slowTimer, 2.2);
          }
        }

        if (targetCreep.hp <= 0) {
          ship.kills += 1;
        }
      }
    }
  }

  private fireDreadnoughtFlak(ship: FleetShip): void {
    const tile = this.playerGrid[ship.z][ship.x];
    const [fx, fy, fz] = gridToWorld('player', ship.x, ship.z, tile.level);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.kind !== 'asteroid' || obs.telegraph > 0) continue;
      if (Math.hypot(obs.x - ship.x, obs.z - ship.z) <= 5.5) {
        ship.flakCooldown = 1.05;
        obs.hp -= 2.4;
        obs.hitFlash = 0.25;
        const [tx, ty, tz] = gridToWorld('player', obs.x, obs.z, 1.4);
        this.visualQueue.push({ kind: 'laser', from: [fx, fy + 0.9, fz], to: [tx, ty, tz], color: 0xfde047, width: 0.065, weapon: 'flak' });
        if (obs.hp <= 0) {
          this.shatterAsteroid(obs, i, false);
          ship.kills += 1;
        }
        return;
      }
    }

    const drone = this.creeps.find((c) => c.hp > 0 && c.type === 'drone' && Math.hypot(c.x - ship.x, c.z - ship.z) <= 4.8);
    if (drone) {
      ship.flakCooldown = 1.1;
      this.applyDamageToCreep(drone, 1.8, false);
      drone.hitFlash = 0.2;
      const [tx, ty, tz] = gridToWorld('player', drone.x, drone.z, 0.5);
      this.visualQueue.push({ kind: 'laser', from: [fx, fy + 0.9, fz], to: [tx, ty + 0.4, tz], color: 0xfde047, width: 0.06, weapon: 'flak' });
    }
  }

  private updateCreeps(dt: number): void {
    const surgeSpeed = this.activeRiftEvent?.id === 'rift_surge' ? 1.2 : 1.0;
    const burnDps = 1.25 + this.profile.upgrades.stasis * 0.25;
    const stasisMasteryDps = this.profile.upgrades.stasis >= 5 ? 1.4 : 0;

    for (let i = this.creeps.length - 1; i >= 0; i--) {
      const c = this.creeps[i];
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt * 3);
      if (c.vulnTimer > 0) c.vulnTimer = Math.max(0, c.vulnTimer - dt);
      if (c.burnTimer > 0) {
        c.burnTimer = Math.max(0, c.burnTimer - dt);
        this.applyDamageToCreep(c, burnDps * dt, false);
      }

      // Boss periodically locks an orbital strike onto an allied ship!
      if (c.type === 'boss' && c.hp > 0 && c.z > 0.2) {
        c.bossStrikeTimer -= dt;
        if (c.bossStrikeTimer <= 0) {
          c.bossStrikeTimer = 6.2;
          this.spawnTelegraphedEnemyLock();
        }
      }

      if (c.hp <= 0) {
        const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.z)));
        const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.x)));
        const lv = c.z >= 0 ? this.playerGrid[gz][gx].level : 0;
        const [wx, wy, wz] = gridToWorld('player', c.x, c.z, lv);
        const isBig = c.type === 'boss' || c.type === 'siege';
        this.visualQueue.push({
          kind: 'explosion',
          pos: [wx, wy + 0.5, wz],
          color: c.type === 'boss' ? 0xfbbf24 : c.type === 'siege' ? 0xf97316 : 0xf43f5e,
          scale: c.type === 'boss' ? 2.2 : c.type === 'siege' ? 1.35 : 0.9,
          count: c.type === 'boss' ? 44 : c.type === 'siege' ? 24 : 14,
          debris: isBig || c.elite,
        });
        if (c.type === 'boss') {
          this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy + 0.3, wz], color: 0xfbbf24, radius: 5.5 });
          this.hitstopTimer = 0.055;
          this.directorHint.zoomPunch = 0.6;
          this.addShake(0.55);
          quantumAudio.playOverdrive();
          this.showAlert('RIFT DREADNOUGHT BOSS DESTROYED! MASSIVE BOUNTY CLAIMED!', 'emerald', 3.4);
        }

        const salvageMult = this.hasPerk('kinetic_salvage') ? 1.35 : 1.0;
        const aeGain = Math.round(c.aeReward * salvageMult);
        this.ae = Math.min(this.getMaxAe(), this.ae + aeGain);
        this.matchStats.kills += 1;
        this.addNovaCharge(c.type === 'boss' ? 26 : c.elite || c.type === 'siege' ? 12 : 7);
        this.incrementCombo(c.type === 'boss' ? 4 : this.activeRiftEvent?.id === 'rift_surge' ? 2 : 1);
        this.awardScore(
          c.scoreValue,
          'combat',
          wx,
          wy + 1.0,
          wz,
          c.type === 'boss' ? `BOSS SLAIN +${aeGain} AE` : `+${aeGain} AE`,
          c.type === 'boss' ? '#fbbf24' : '#fb7185',
          isBig
        );
        this.creeps.splice(i, 1);
        continue;
      }

      if (c.stunTimer > 0) {
        c.stunTimer = Math.max(0, c.stunTimer - dt);
        continue;
      }
      if (c.slowTimer > 0) c.slowTimer = Math.max(0, c.slowTimer - dt);

      const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.z)));
      const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.x)));
      const tile = this.playerGrid[gz][gx];

      if (stasisMasteryDps > 0 && tile.stasisUntil > this.elapsedTime) {
        this.applyDamageToCreep(c, stasisMasteryDps * dt, false);
      }

      const terrainSlow = tile.modifier === 'gravity' ? 0.56 : 1 - tile.level * 0.1;
      const empSlow = tile.empUntil > this.elapsedTime ? 0.55 : 1.0;
      const stasisSlow = tile.stasisUntil > this.elapsedTime ? 0.2 : 1.0;
      const perkSlow = c.slowTimer > 0 ? 0.72 : 1.0;

      c.z += c.speed * surgeSpeed * Math.max(0.16, terrainSlow * empSlow * stasisSlow * perkSlow) * dt;

      // Trigger Warp Mine if enemy steps onto it!
      for (let m = this.obstacles.length - 1; m >= 0; m--) {
        const obs = this.obstacles[m];
        if (obs.kind === 'warp_mine' && Math.hypot(obs.x - c.x, obs.z - c.z) < 0.65) {
          this.detonateWarpMine(obs, m);
          break;
        }
      }

      // Check Hard-Light Barrier Dome reflection!
      if (tile.barrierUntil > this.elapsedTime && Math.abs(c.z - gz) < 0.45) {
        const reflectDmg = this.profile.upgrades.shield >= 5 ? 6.3 : 4.2;
        this.applyDamageToCreep(c, reflectDmg, true);
        c.z -= 0.75;
        c.stunTimer = 1.0;
        const [wx, wy, wz] = gridToWorld('player', gx, gz, tile.level);
        this.visualQueue.push({ kind: 'shockwave', pos: [wx, wy + 0.4, wz], color: 0x2dd4bf, radius: 1.4 });
        continue;
      }

      const hitShip = this.ships.find((s) => Math.abs(s.x - c.x) < 0.48 && Math.abs(s.z - c.z) < 0.48);
      if (hitShip) {
        if (hitShip.shieldTimer > 0) {
          this.applyDamageToCreep(c, 3.5, true);
          c.z -= 0.75;
          c.stunTimer = 0.9;
        } else if (hitShip.type === 'core') {
          this.damageCore(Math.ceil(c.damage));
          this.creeps.splice(i, 1);
          continue;
        } else {
          const armorMult = (this.stance === 'fortify' ? 0.65 : 1.0) * (tile.level >= 3 ? 0.75 : 1.0);
          hitShip.hp -= c.damage * armorMult;
          const [wx, wy, wz] = gridToWorld('player', hitShip.x, hitShip.z, tile.level);
          this.visualQueue.push({ kind: 'explosion', pos: [wx, wy + 0.5, wz], color: 0xf43f5e, scale: 0.9, count: 10 });
          if (hitShip.hp <= 0) this.destroyPlayerShip(hitShip);
          this.creeps.splice(i, 1);
          continue;
        }
      }

      if (c.z >= GRID_SIZE - 0.15) {
        this.damageCore(Math.ceil(c.damage));
        this.creeps.splice(i, 1);
      }
    }
  }

  private updateObstacles(dt: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.hitFlash > 0) obs.hitFlash = Math.max(0, obs.hitFlash - dt * 3);

      if (obs.telegraph > 0) {
        obs.telegraph -= dt;
        continue;
      }

      if (obs.kind === 'enemy_lock') {
        if (!obs.triggered) {
          obs.triggered = true;
          this.resolveEnemyLockImpact(Math.round(obs.x), Math.round(obs.z));
        }
        this.obstacles.splice(i, 1);
        continue;
      }

      obs.timer -= dt;
      if (obs.timer <= 0) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (obs.kind === 'asteroid') {
        const gxCheck = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.x)));
        const gzCheck = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.z)));
        const inStasis = this.playerGrid[gzCheck][gxCheck].stasisUntil > this.elapsedTime;
        const speedScale = inStasis ? 0.22 : 1.0;

        obs.x += obs.vx * speedScale * dt;
        obs.z += obs.vz * speedScale * dt;

        if (obs.x < -1.5 || obs.x > GRID_SIZE + 0.5) {
          this.obstacles.splice(i, 1);
          continue;
        }

        const gx = Math.round(obs.x);
        const gz = Math.round(obs.z);
        if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
          const tile = this.playerGrid[gz][gx];

          if (tile.barrierUntil > this.elapsedTime && Math.hypot(obs.x - gx, obs.z - gz) < 0.6) {
            this.matchStats.blocksCountered += 1;
            this.updateObjective('obj_counter', 1);
            this.shatterAsteroid(obs, i, true);
            continue;
          }

          const ship = this.ships.find((s) => s.x === gx && s.z === gz);
          if (ship && Math.hypot(obs.x - gx, obs.z - gz) < 0.45) {
            const [wx, wy, wz] = gridToWorld('player', gx, gz, tile.level);
            this.visualQueue.push({ kind: 'explosion', pos: [wx, wy + 0.6, wz], color: 0xf97316, scale: 1.5, count: 24, debris: true });
            quantumAudio.playAsteroidShatter();
            this.addShake(0.35);

            if (ship.shieldTimer > 0) {
              this.shatterAsteroid(obs, i, false);
              continue;
            }
            if (ship.type === 'core') {
              this.damageCore(2);
            } else {
              ship.hp -= this.stance === 'fortify' ? 1.6 : 2.5;
              if (ship.hp <= 0) this.destroyPlayerShip(ship);
            }
            this.obstacles.splice(i, 1);
            continue;
          }

          if (tile.level >= 3 && Math.hypot(obs.x - gx, obs.z - gz) < 0.42) {
            tile.level -= 1;
            tile.damageFlash = 1.0;
            this.shatterAsteroid(obs, i, false);
            continue;
          }
        }
      } else if (obs.kind === 'emp_storm') {
        obs.x = Math.max(0.5, Math.min(GRID_SIZE - 1.5, obs.x + obs.vx * dt));
        obs.z = Math.max(0.5, Math.min(GRID_SIZE - 1.5, obs.z + obs.vz * dt));
        for (let z = 0; z < GRID_SIZE; z++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            if (Math.hypot(x - obs.x, z - obs.z) <= obs.radius) {
              this.playerGrid[z][x].empUntil = this.elapsedTime + 0.35;
            }
          }
        }
      } else if (obs.kind === 'stasis_field') {
        for (let z = 0; z < GRID_SIZE; z++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            if (Math.hypot(x - obs.x, z - obs.z) <= obs.radius) {
              this.playerGrid[z][x].stasisUntil = this.elapsedTime + 0.35;
            }
          }
        }
      } else if (obs.kind === 'barrier_dome') {
        const gx = Math.round(obs.x);
        const gz = Math.round(obs.z);
        if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
          this.playerGrid[gz][gx].barrierUntil = this.elapsedTime + 0.35;
        }
      } else if (obs.kind === 'rift_sweep') {
        if (!obs.triggered) {
          obs.triggered = true;
          const col = obs.lane;
          let stopZ = GRID_SIZE - 1;
          for (let z = 0; z < GRID_SIZE; z++) {
            const tile = this.playerGrid[z][col];
            if (tile.barrierUntil > this.elapsedTime) {
              stopZ = z;
              const [bx, by, bz] = gridToWorld('player', col, z, tile.level);
              this.visualQueue.push({ kind: 'shockwave', pos: [bx, by + 0.5, bz], color: 0x2dd4bf, radius: 2.2 });
              quantumAudio.playCounterBlock();
              this.matchStats.blocksCountered += 1;
              this.updateObjective('obj_counter', 1);
              this.awardScore(360, 'obstacle', bx, by + 1.2, bz, 'BARRIER BLOCKED SWEEP!', '#2dd4bf', true);
              break;
            }
            if (tile.level >= 3) {
              tile.level -= 1;
              tile.damageFlash = 1;
              stopZ = z;
              this.matchStats.blocksCountered += 1;
              this.updateObjective('obj_counter', 1);
              quantumAudio.playCounterBlock();
              break;
            }
            const ship = this.ships.find((s) => s.x === col && s.z === z);
            if (ship && ship.shieldTimer <= 0) {
              if (ship.type === 'core') this.damageCore(2);
              else {
                ship.hp -= this.stance === 'fortify' ? 1.2 : 2;
                if (ship.hp <= 0) this.destroyPlayerShip(ship);
              }
            }
            tile.damageFlash = 0.85;
          }
          const [wx, , wzStart] = gridToWorld('player', col, -0.5, 0);
          const [, , wzEnd] = gridToWorld('player', col, stopZ + 0.2, 0);
          this.visualQueue.push({ kind: 'rift_sweep', laneX: wx, zStart: wzStart, zEnd: wzEnd });
          quantumAudio.playStrike(true);
          this.addShake(0.42);
        }
      }
    }
  }

  private shatterAsteroid(obs: DynamicObstacle, idx: number, perfectCounter: boolean): void {
    const [wx, wy, wz] = gridToWorld('player', obs.x, obs.z, 1.3);
    this.visualQueue.push({
      kind: 'explosion',
      pos: [wx, wy, wz],
      color: perfectCounter ? 0x22d3ee : 0xfbbf24,
      scale: perfectCounter ? 1.9 : 1.5,
      count: perfectCounter ? 36 : 26,
      debris: true,
    });
    this.visualQueue.push({
      kind: 'shockwave',
      pos: [wx, wy - 0.5, wz],
      color: perfectCounter ? 0x22d3ee : 0xf59e0b,
      radius: perfectCounter ? 3.2 : 2.2,
    });
    quantumAudio.playAsteroidShatter();
    this.addNovaCharge(perfectCounter ? 16 : 10);
    this.hitstopTimer = perfectCounter ? 0.05 : 0.03;
    this.addShake(perfectCounter ? 0.42 : 0.28);

    const salvageMult = this.hasPerk('kinetic_salvage') ? 1.35 : 1.0;
    const aeReward = Math.round((perfectCounter ? 30 : 20) * salvageMult);
    this.ae = Math.min(this.getMaxAe(), this.ae + aeReward);
    this.matchStats.asteroidsShattered += 1;
    this.incrementCombo(perfectCounter ? 3 : 2);
    this.updateObjective('obj_ast', 1);

    this.awardScore(
      perfectCounter ? 520 : 260,
      'obstacle',
      wx,
      wy + 0.9,
      wz,
      perfectCounter ? `PERFECT COUNTER! +${aeReward} AE` : `ASTEROID SHATTER +${aeReward} AE`,
      perfectCounter ? '#22d3ee' : '#fbbf24',
      true
    );
    this.obstacles.splice(idx, 1);
  }

  private tryCollectFieldPickupAt(gx: number, gz: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.kind === 'salvage_beacon' && Math.round(obs.x) === gx && Math.round(obs.z) === gz) {
        const [wx, wy, wz] = gridToWorld('player', gx, gz, this.playerGrid[gz][gx].level);
        this.visualQueue.push({ kind: 'beacon_collect', pos: [wx, wy + 0.4, wz] });
        quantumAudio.playBeaconCollect();

        this.ae = Math.min(this.getMaxAe(), this.ae + 36);
        this.healCore(1);
        this.matchStats.beaconsCollected += 1;
        this.updateObjective('obj_mines', 1);
        this.incrementCombo(2);
        this.awardScore(440, 'obstacle', wx, wy + 1.1, wz, 'SALVAGE +36 AE · +1 HP', '#34d399', true);
        this.obstacles.splice(i, 1);
        break;
      } else if (obs.kind === 'shield_pylon' && Math.round(obs.x) === gx && Math.round(obs.z) === gz) {
        const [wx, wy, wz] = gridToWorld('player', gx, gz, this.playerGrid[gz][gx].level);
        this.visualQueue.push({ kind: 'shield_pulse', pos: [wx, wy + 0.4, wz] });
        quantumAudio.playOverdrive();

        const dur = 7.5 + this.profile.upgrades.shield * 1.2;
        for (const s of this.ships) {
          if (Math.hypot(s.x - gx, s.z - gz) <= 2.5) {
            s.shieldTimer = Math.max(s.shieldTimer, dur);
          }
        }
        this.ae = Math.min(this.getMaxAe(), this.ae + 30);
        this.matchStats.beaconsCollected += 1;
        this.updateObjective('obj_mines', 1);
        this.incrementCombo(2);
        this.awardScore(480, 'obstacle', wx, wy + 1.1, wz, 'SHIELD PYLON · AREA SHIELDS +30 AE', '#22d3ee', true);
        this.obstacles.splice(i, 1);
        break;
      }
    }
  }

  private destroyPlayerShip(ship: FleetShip): void {
    const [wx, wy, wz] = gridToWorld('player', ship.x, ship.z, this.playerGrid[ship.z][ship.x].level);
    this.visualQueue.push({ kind: 'explosion', pos: [wx, wy + 0.5, wz], color: 0x38bdf8, scale: 1.45, count: 26, debris: true });
    this.ships = this.ships.filter((s) => s.id !== ship.id);
    this.refreshCarrierLinks();
    if (this.selectedShipId === ship.id) {
      this.selectedShipId = null;
      this.legalMoves = [];
    }
    this.showAlert(`${SHIP_SPECS[ship.type].name.toUpperCase()} LOST IN ACTION`, 'rose', 2.2);
  }

  private healCore(amount: number): void {
    this.coreHp = Math.min(this.coreMaxHp, this.coreHp + amount);
    const core = this.ships.find((s) => s.type === 'core');
    if (core) core.hp = this.coreHp;
  }

  private damageCore(amount: number): void {
    const finalDmg = this.stance === 'fortify' ? Math.max(1, Math.floor(amount * 0.7)) : amount;
    this.coreHp = Math.max(0, this.coreHp - finalDmg);
    const core = this.ships.find((s) => s.type === 'core');
    if (core) core.hp = this.coreHp;
    this.combo = 0;
    this.comboTimer = 0;

    if (this.cycle === 1) {
      this.coreDamagedInCycle1 = true;
      const flawlessObj = this.objectives.find((o) => o.id === 'obj_flawless' && !o.completed);
      if (flawlessObj) flawlessObj.failed = true;
    }

    quantumAudio.playCoreDamage();
    this.addShake(0.55);
    this.hitstopTimer = 0.045;

    const [wx, wy, wz] = gridToWorld('player', core ? core.x : 3, core ? core.z : 6, 1);
    this.visualQueue.push({ kind: 'explosion', pos: [wx, wy + 0.7, wz], color: 0xf43f5e, scale: 1.8, count: 32, debris: true });
    this.showAlert(`CARRIER CORE HIT! ${this.coreHp}/${this.coreMaxHp} HP REMAINING`, 'rose', 2.4);

    if (this.coreHp <= 0) {
      this.endMatch(false, 'Sovereign Carrier Core breached — quantum grid defenses collapsed.');
    }
  }

  private incrementCombo(steps: number): void {
    this.combo += steps;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = 6.8;

    const comboObj = this.objectives.find((o) => o.id === 'obj_combo' && !o.completed);
    if (comboObj) {
      comboObj.progress = Math.max(comboObj.progress, Math.min(comboObj.target, this.combo));
      if (comboObj.progress >= comboObj.target) {
        this.completeObjective(comboObj);
      }
    }
  }

  private awardScore(
    basePoints: number,
    bucket: 'combat' | 'tectonic' | 'obstacle' | 'fleet',
    wx: number,
    wy: number,
    wz: number,
    subtext: string | undefined,
    color: string,
    alwaysCallout: boolean
  ): void {
    const pts = Math.round(basePoints * this.getMultiplier());
    this.score += pts;
    if (bucket === 'combat') this.combatScore += pts;
    else if (bucket === 'tectonic') this.tectonicScore += pts;
    else if (bucket === 'obstacle') this.obstacleScore += pts;
    else this.fleetScore += pts;

    if (alwaysCallout || this.callouts.length < 7) {
      this.callouts.push({
        id: this.calloutId++,
        text: `+${pts.toLocaleString()}`,
        subtext,
        color,
        worldX: wx,
        worldY: wy,
        worldZ: wz,
        createdAt: this.elapsedTime,
      });
    }
  }

  private updateObjective(id: string, delta: number): void {
    const obj = this.objectives.find((o) => o.id === id);
    if (!obj || obj.completed || obj.failed) return;
    obj.progress = Math.min(obj.target, obj.progress + delta);
    if (obj.progress >= obj.target) {
      this.completeObjective(obj);
    }
  }

  private completeObjective(obj: ObjectiveItem): void {
    if (obj.completed) return;
    obj.completed = true;
    obj.progress = obj.target;
    this.ae = Math.min(this.getMaxAe(), this.ae + obj.rewardAe);
    this.score += obj.rewardScore;
    this.objectiveScore += obj.rewardScore;
    quantumAudio.playBeaconCollect();
    this.showAlert(`BONUS DIRECTIVE COMPLETE: ${obj.label.toUpperCase()} (+${obj.rewardAe} AE · +${obj.rewardScore} PTS)`, 'emerald', 3.2);
  }

  private showAlert(text: string, tone: 'cyan' | 'amber' | 'rose' | 'emerald', duration: number): void {
    this.alertBanner = { text, tone, timer: duration };
  }

  private addShake(amount: number): void {
    if (!this.settings.screenShake) return;
    this.shakeImpulse = Math.min(1.0, this.shakeImpulse + amount);
  }

  public getEnemySegmentsTotal(): number {
    return this.enemyWarships.reduce((acc, w) => acc + w.length, 0);
  }

  public getEnemySegmentsLeft(): number {
    return this.enemyWarships.reduce((acc, w) => acc + w.cells.filter((c) => !c.hit).length, 0);
  }

  private endMatch(victory: boolean, reason: string): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    quantumAudio.setCombatState(false);
    this.pendingPerkChoices = null;

    const sector = getSectorConfig(this.sectorId);
    const tier = getSkillTierConfig(this.skillTier);
    const survivalBonus = victory ? this.coreHp * 240 + this.cycle * 220 : this.cycle * 110;
    const totalScore = this.score + survivalBonus;
    this.score = totalScore;

    const sPlusThreshold = Math.round(21000 * sector.scoreMult * tier.scoreMult);
    const sThreshold = Math.round(14000 * sector.scoreMult * tier.scoreMult);
    let grade: 'S+' | 'S' | 'A' | 'B' | 'C' = 'C';
    if (totalScore >= sPlusThreshold) grade = 'S+';
    else if (victory && totalScore >= sThreshold) grade = 'S';
    else if (victory || totalScore >= 9000) grade = 'A';
    else if (totalScore >= 4500) grade = 'B';

    const objectivesCompleted = this.objectives.filter((o) => o.completed).length;
    const allObjectivesCompleted = this.objectives.length > 0 && objectivesCompleted === this.objectives.length;
    const objectiveBonusXp = this.objectives.reduce((acc, o) => acc + (o.completed ? o.rewardXp : 0), 0);

    const xpMult = (1 + this.profile.upgrades.score * 0.08) * sector.xpMult * tier.xpMult;
    const xpEarned = Math.round(((victory ? 165 : 80) + totalScore / 58 + objectiveBonusXp) * xpMult);

    const record = {
      id: this.nextId('match'),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      mode: this.mode,
      sectorId: this.sectorId,
      skillTier: this.skillTier,
      victory,
      reason,
      score: totalScore,
      grade,
      cycle: this.cycle,
      maxCombo: this.maxCombo,
      kills: this.matchStats.kills,
      asteroidsShattered: this.matchStats.asteroidsShattered,
      linesCleared: this.linesCleared,
      enemySegmentsHit: this.getEnemySegmentsTotal() - this.getEnemySegmentsLeft(),
      objectivesCompleted,
    };

    const { profile: updatedProfile, rankedUp, isNewHighScore, bonusPtsEarned, bonusPtReasons } = recordMatch(
      this.profile,
      record,
      xpEarned,
      allObjectivesCompleted
    );
    this.profile = updatedProfile;
    this.onProfileUpdated(updatedProfile);

    this.gameOverData = {
      victory,
      reason,
      breakdown: {
        combatScore: this.combatScore,
        tectonicScore: this.tectonicScore,
        obstacleScore: this.obstacleScore,
        fleetScore: this.fleetScore,
        objectiveScore: this.objectiveScore,
        survivalBonus,
        totalScore,
        grade,
        isNewHighScore,
        xpEarned,
        rankedUp,
        bonusPtsEarned,
        bonusPtReasons,
      },
    };

    if (victory) quantumAudio.playVictory();
    else quantumAudio.playDefeat();
    this.emitHud();
  }

  public getSnapshot(): HudSnapshot {
    const selectedShip = this.selectedShipId ? this.ships.find((s) => s.id === this.selectedShipId) || null : null;
    const enemySegmentsTotal = this.getEnemySegmentsTotal();
    const enemySegmentsLeft = this.getEnemySegmentsLeft();
    const enemyShipsSunk = this.enemyWarships.filter((w) => w.sunk).length;
    const boss = this.creeps.find((c) => c.type === 'boss');

    return {
      screen: this.screen,
      mode: this.mode,
      sectorId: this.sectorId,
      skillTier: this.skillTier,
      doctrineId: this.doctrineId,
      briefing: this.briefing ? { ...this.briefing, objectives: this.briefing.objectives.map((o) => ({ ...o })) } : null,
      stance: this.stance,
      phase: this.phase,
      phaseTime: Math.max(0, this.phaseTime),
      phaseDuration: PHASE_DURATIONS[this.phase],
      cycle: this.cycle,
      score: this.score,
      highScore: Math.max(this.mode === 'endless' ? this.profile.endlessHighScore : this.profile.highScore, this.score),
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: this.getMultiplier(),
      comboTimer: this.comboTimer,
      ae: Math.floor(this.ae),
      coreHp: this.coreHp,
      coreMaxHp: this.coreMaxHp,
      linesCleared: this.linesCleared,
      linesTarget: LINES_TARGET,
      enemySegmentsLeft,
      enemySegmentsTotal,
      enemyShipsSunk,
      enemyShipsTotal: this.enemyWarships.length,
      enemyWarships: this.enemyWarships.map((w) => ({
        id: w.id,
        name: w.name,
        roleBonus: w.roleBonus,
        sunk: w.sunk,
        remaining: w.cells.filter((c) => !c.hit).length,
        length: w.length,
      })),
      aiMode: this.aiMode,
      nextPiece: this.nextPiece,
      heldPiece: this.heldPiece,
      canHold: this.canHold,
      selectedShipId: this.selectedShipId,
      selectedShip: selectedShip ? { ...selectedShip } : null,
      deployMode: this.deployMode,
      ordnanceMode: this.ordnanceMode,
      ordnanceCooldowns: { ...this.ordnanceCooldowns },
      activePerks: [...this.activePerks],
      pendingPerkChoices: this.pendingPerkChoices ? [...this.pendingPerkChoices] : null,
      activeRiftEvent: this.activeRiftEvent ? { ...this.activeRiftEvent } : null,
      objectives: this.objectives.map((o) => ({ ...o })),
      activeThreats: this.activeThreats.map((t) => ({ ...t })),
      activeObstaclesCount: this.obstacles.length,
      activeAsteroidsCount: this.obstacles.filter((o) => o.kind === 'asteroid').length,
      activeBeaconsCount: this.obstacles.filter((o) => o.kind === 'salvage_beacon').length,
      activeBossHp: boss ? { hp: Math.max(0, Math.ceil(boss.hp)), maxHp: Math.ceil(boss.maxHp) } : null,
      alertBanner: this.alertBanner ? { text: this.alertBanner.text, tone: this.alertBanner.tone } : null,
      autoEngage: this.settings.autoEngage,
      cameraPreset: this.cameraPreset,
      novaCharge: Math.floor(this.novaCharge),
      hoveredTileInfo: this.computeHoveredTileInfo(),
      matchStats: { ...this.matchStats },
      gameOverData: this.gameOverData,
    };
  }

  private computeHoveredTileInfo(): HudSnapshot['hoveredTileInfo'] {
    if (this.screen !== 'playing' || !this.hoveredTile) return null;
    const { board, x, z } = this.hoveredTile;
    const colLabel = String.fromCharCode(65 + x);
    const coord = `${board === 'enemy' ? 'ENEMY' : 'ALLY'} ${colLabel}${z + 1}`;

    if (board === 'enemy') {
      const et = this.enemyGrid[z]?.[x];
      if (!et) return null;
      if (et.state === 'hit') return { coord, summary: 'Destroyed Warship Hull Segment', tone: 'rose' };
      if (et.state === 'sonar') return { coord, summary: 'SONAR CONTACT — Fire Orbital Strike [2] for +AE Refund!', tone: 'cyan' };
      if (et.state === 'miss') return { coord, summary: 'Empty Space — Already Scanned', tone: 'cyan' };
      return { coord, summary: 'Uncharted Enemy Sector — Scan [1] or Strike [2]', tone: 'amber' };
    }

    const pt = this.playerGrid[z]?.[x];
    if (!pt) return null;
    const ship = this.ships.find((s) => s.x === x && s.z === z);
    const obs = this.obstacles.find((o) => Math.round(o.x) === x && Math.round(o.z) === z);

    if (pt.threatLevel >= 0.45) {
      const hint =
        pt.threatKind === 'lockon'
          ? 'ORBITAL LOCK — Drop Barrier [6] for +350 PTS Counter-Block!'
          : pt.threatKind === 'asteroid'
            ? 'ASTEROID PATH — Slam Piece [Space] for Perfect Counter!'
            : pt.threatKind === 'sweep'
              ? 'RIFT SWEEP COLUMN — Raise Lv3+ or Barrier [6]!'
              : 'ENEMY APPROACHING — Defend Block!';
      return { coord, summary: hint, tone: 'rose' };
    }
    if (obs && obs.kind === 'warp_mine') {
      return { coord, summary: 'Volatile Warp Mine — Slam or Shoot for 3×3 Chain Blast', tone: 'amber' };
    }
    if (obs && obs.kind === 'shield_pylon') {
      return { coord, summary: 'Quantum Shield Pylon — Slam or Move Ship for Area Shields +30 AE', tone: 'cyan' };
    }
    if (obs && obs.kind === 'salvage_beacon') {
      return { coord, summary: 'Salvage Beacon — Slam or Move Ship for +36 AE & +1 Core HP', tone: 'emerald' };
    }
    if (ship) {
      return {
        coord,
        summary: `${SHIP_SPECS[ship.type].name} Mk ${ship.tier} · Lv${pt.level} Deck${ship.carrierLinked ? ' · Carrier Linked' : ''}`,
        tone: 'emerald',
      };
    }

    const modLabel: Record<TileModifier, string> = {
      normal: pt.level >= 3 ? 'Fortified Bunker (Blocks Sweeps & Absorbs Locks)' : 'Standard Command Deck',
      thermal: 'Thermal Conduit (+25% Ship Weapon DMG)',
      overcharge: 'Overcharge Node (+25% Fire Rate & Bonus AE)',
      gravity: 'Gravity Well (Slows Raiders 44%)',
      relay: 'Quantum Relay (+1.6 Range & Remote Carrier Link)',
      repair: 'Nano-Repair Bay (Heals Ship +0.38 HP/s)',
    };
    return {
      coord,
      summary: `Lv${pt.level} ${modLabel[pt.modifier]}`,
      tone: pt.modifier === 'normal' ? 'cyan' : 'emerald',
    };
  }

  private emitHud(): void {
    this.onHudDirty();
  }
}

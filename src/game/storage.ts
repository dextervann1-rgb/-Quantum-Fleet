import {
  COMMANDER_MEDALS,
  DailyChallengeInfo,
  GameSettings,
  MatchRecord,
  MedalDef,
  PlayerProfile,
  SECTORS,
  SKILL_TIERS,
  SectorId,
  UpgradeLevels,
} from './types';

const PROFILE_KEY = 'quantum_fleet_profile_v1';
const SETTINGS_KEY = 'quantum_fleet_settings_v1';

export const MAX_UPGRADE_LEVEL = 5;

const DAILY_CODENAMES = [
  'OPERATION STARFALL',
  'OPERATION VORTEX',
  'OPERATION AEGIS',
  'OPERATION SUPERNOVA',
  'OPERATION ECLIPSE',
  'OPERATION HYPERION',
  'OPERATION VALKYRIE',
];

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyChallengeInfo(dateKey = getTodayDateKey()): DailyChallengeInfo {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const sector = SECTORS[hash % SECTORS.length];
  // Daily ops run on Veteran or Admiral tier for balanced competitive thrill
  const tier = SKILL_TIERS[1 + (Math.floor(hash / 7) % 2)];
  const codeName = DAILY_CODENAMES[Math.floor(hash / 13) % DAILY_CODENAMES.length];
  return {
    dateKey,
    sectorId: sector.id,
    skillTier: tier.id,
    codeName,
  };
}

export interface MetaUpgradeMeta {
  key: keyof UpgradeLevels;
  name: string;
  description: string;
  perLevel: string;
  masteryBonus: string;
  accent: string;
}

/**
 * Escalating Upgrade Point cost per level so high tiers feel truly earned:
 * Lv 1 = 1 PT, Lv 2 = 2 PT, Lv 3 = 3 PT, Lv 4 = 4 PT, Lv 5 (Mastery) = 5 PT (total 15 PT to master a track)
 */
export function upgradeCostForNextLevel(currentLevel: number): number {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  return currentLevel + 1;
}

export function cumulativeUpgradeCost(level: number): number {
  let sum = 0;
  for (let i = 0; i < level; i++) {
    sum += i + 1;
  }
  return sum;
}

export const META_UPGRADE_LIST: MetaUpgradeMeta[] = [
  {
    key: 'ae',
    name: 'Quantum Capacitors',
    description: 'Start each match with extra Aether energy and faster passive capacitor recharge.',
    perLevel: '+14 Start AE / +10% Regen',
    masteryBonus: 'Lv5 Mastery: +25 Max AE Cap & +15 Bonus Start AE',
    accent: '#38bdf8',
  },
  {
    key: 'hp',
    name: 'Sovereign Hull Plating',
    description: 'Reinforces your Command Carrier with heavy nano-titanium composite armor.',
    perLevel: '+2 Max Core HP',
    masteryBonus: 'Lv5 Mastery: Auto-regenerates +1 Core HP every 2 Cycles',
    accent: '#34d399',
  },
  {
    key: 'dmg',
    name: 'Plasma Focusing Arrays',
    description: 'Amplifies weapon output across all deployed fleet vessels.',
    perLevel: '+8% Fleet Damage',
    masteryBonus: 'Lv5 Mastery: +12% extra bonus damage vs Bosses & Shields',
    accent: '#f43f5e',
  },
  {
    key: 'deploy',
    name: 'Automated Slipways',
    description: 'Reduces Aether deployment cost for combat ships and Mk II/III upgrades.',
    perLevel: '-5% Ship & Upgrade Cost',
    masteryBonus: 'Lv5 Mastery: Newly deployed ships gain +2.5s extra Shield',
    accent: '#fbbf24',
  },
  {
    key: 'sonar',
    name: 'Deep-Scan Telemetry',
    description: 'Extends Quantum Sonar duration and speeds up all ordnance cooldowns.',
    perLevel: '-6% Ordnance CD / +1.8s Sonar',
    masteryBonus: 'Lv5 Mastery: Orbital Strike hull hits refund +16 AE total',
    accent: '#e879f9',
  },
  {
    key: 'score',
    name: 'Tactical Telemetry Core',
    description: 'Boosts competitive arcade score multipliers and Admiral XP gain.',
    perLevel: '+8% Score & XP',
    masteryBonus: 'Lv5 Mastery: Combo timer decays 20% slower',
    accent: '#818cf8',
  },
  {
    key: 'shield',
    name: 'Aegis Shield Matrix',
    description: 'Extends phase shield duration on deployed ships, Overdrive & Barrier Domes.',
    perLevel: '+1.2s Shield & Barrier',
    masteryBonus: 'Lv5 Mastery: Barrier Domes reflect +50% damage back at attackers',
    accent: '#2dd4bf',
  },
  {
    key: 'crit',
    name: 'Quantum Crit Optics',
    description: 'Enhances targeting computers for devastating 1.85× critical plasma strikes.',
    perLevel: '+6% Critical Chance',
    masteryBonus: 'Lv5 Mastery: Critical multiplier increases to 2.1×',
    accent: '#fb923c',
  },
  {
    key: 'stasis',
    name: 'Cryo Singularity Coils',
    description: 'Extends Cryo Stasis Field freeze duration and increases burn/slow potency.',
    perLevel: '+1.0s Stasis / +0.25 Burn DPS',
    masteryBonus: 'Lv5 Mastery: Stasis Fields also deal continuous cryo damage',
    accent: '#60a5fa',
  },
  {
    key: 'tactics',
    name: 'Fleet Formation Relay',
    description: 'Amplifies Carrier Link adjacency bonus and Tactical Stance power.',
    perLevel: '+5% Stance & Aura Power',
    masteryBonus: 'Lv5 Mastery: Carrier Link also grants +10% Weapon Damage',
    accent: '#c084fc',
  },
  {
    key: 'ordnance',
    name: 'Orbital Payload Bay',
    description: 'Amplifies damage and potency of Rift Barrage, Vortex, Ion Lance & Sovereign Nova.',
    perLevel: '+12% Ordnance & Nova DMG',
    masteryBonus: 'Lv5 Mastery: Barrage, Vortex & Ion Lance refund +15% AE on hits/kills',
    accent: '#f43f5e',
  },
  {
    key: 'evolution',
    name: 'Veteran Mk Retrofit',
    description: 'Slashes Mk II / Mk III mid-match upgrade cost and supercharges veteran weapon damage.',
    perLevel: '-8% Mk Cost / +8% Mk DMG',
    masteryBonus: 'Lv5 Mastery: Mk III Flagships passively regenerate +0.35 HP/sec',
    accent: '#2dd4bf',
  },
];

export function defaultProfile(): PlayerProfile {
  return {
    xp: 0,
    rank: 1,
    upgradePoints: 2,
    upgrades: {
      ae: 0,
      hp: 0,
      dmg: 0,
      deploy: 0,
      sonar: 0,
      score: 0,
      shield: 0,
      crit: 0,
      stasis: 0,
      tactics: 0,
      ordnance: 0,
      evolution: 0,
    },
    clearedSectors: [],
    unlockedMedals: [],
    highScore: 0,
    endlessHighScore: 0,
    dailyBestScore: 0,
    dailyBestDate: '',
    dailyCompletedDate: '',
    bestCombo: 0,
    bestCycle: 1,
    totalMatches: 0,
    wins: 0,
    totalKills: 0,
    totalAsteroids: 0,
    totalLinesCleared: 0,
    lastDailyBonus: '',
    tutorialSeen: false,
    matchHistory: [],
  };
}

export function defaultSettings(): GameSettings {
  return {
    quality: 'high',
    masterVolume: 0.65,
    muted: false,
    ambientPulse: true,
    screenShake: true,
    cinematicTitle: true,
    autoEngage: true,
    autoBuild: false,
    tacticalTips: true,
  };
}

export function xpForNextRank(rank: number): number {
  return Math.round(210 + (rank - 1) * 165 + Math.pow(rank - 1, 1.4) * 42);
}

export function rankTitle(rank: number): string {
  if (rank >= 18) return 'Sovereign Fleet Overlord';
  if (rank >= 15) return 'Grand Quantum Admiral';
  if (rank >= 12) return 'Starfleet Marshal';
  if (rank >= 9) return 'Fleet Rear Admiral';
  if (rank >= 6) return 'Vanguard Commodore';
  if (rank >= 4) return 'Sector Captain';
  if (rank >= 2) return 'Tactical Commander';
  return 'Ensign Tactician';
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = defaultProfile();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      clearedSectors: Array.isArray(parsed.clearedSectors) ? (parsed.clearedSectors as SectorId[]) : [],
      unlockedMedals: Array.isArray(parsed.unlockedMedals) ? (parsed.unlockedMedals as string[]) : [],
      matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory.slice(0, 14) : [],
    };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...defaultSettings(), ...parsed };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function claimDailyBonus(profile: PlayerProfile): { claimed: boolean; profile: PlayerProfile } {
  const today = new Date().toISOString().slice(0, 10);
  if (profile.lastDailyBonus === today) {
    return { claimed: false, profile };
  }
  const updated: PlayerProfile = {
    ...profile,
    lastDailyBonus: today,
    upgradePoints: profile.upgradePoints + 1,
    xp: profile.xp + 90,
  };
  const leveled = applyXpGain(updated, 0).profile;
  saveProfile(leveled);
  return { claimed: true, profile: leveled };
}

export function applyXpGain(
  profile: PlayerProfile,
  xpDelta: number
): { profile: PlayerProfile; rankedUp: boolean; rankUps: number } {
  let xp = profile.xp + xpDelta;
  let rank = profile.rank;
  let upgradePoints = profile.upgradePoints;
  let rankUps = 0;

  while (xp >= xpForNextRank(rank)) {
    xp -= xpForNextRank(rank);
    rank += 1;
    // Award 1 PT normally, and 2 PT on milestone ranks (every 5th rank) so progression feels rewarding!
    upgradePoints += rank % 5 === 0 ? 2 : 1;
    rankUps += 1;
  }

  return {
    profile: { ...profile, xp, rank, upgradePoints },
    rankedUp: rankUps > 0,
    rankUps,
  };
}

export function awardMedalToProfile(
  profile: PlayerProfile,
  medalId: string
): { profile: PlayerProfile; medal: MedalDef | null } {
  if (profile.unlockedMedals.includes(medalId)) {
    return { profile, medal: null };
  }
  const medal = COMMANDER_MEDALS.find((m) => m.id === medalId);
  if (!medal) return { profile, medal: null };
  const updated: PlayerProfile = {
    ...profile,
    unlockedMedals: [...profile.unlockedMedals, medalId],
    upgradePoints: profile.upgradePoints + medal.rewardPt,
  };
  saveProfile(updated);
  return { profile: updated, medal };
}

export function recordMatch(
  profile: PlayerProfile,
  record: MatchRecord,
  xpEarned: number,
  allObjectivesCompleted: boolean,
  extraMedalIds: string[] = []
): {
  profile: PlayerProfile;
  rankedUp: boolean;
  isNewHighScore: boolean;
  bonusPtsEarned: number;
  bonusPtReasons: string[];
  newMedals: MedalDef[];
} {
  const today = getTodayDateKey();
  const prevBest =
    record.mode === 'endless'
      ? profile.endlessHighScore
      : record.mode === 'daily'
        ? profile.dailyBestDate === today
          ? profile.dailyBestScore
          : 0
        : profile.highScore;
  const isNewHighScore = record.score > prevBest;

  let bonusPtsEarned = 0;
  const bonusPtReasons: string[] = [];
  const clearedSet = new Set<SectorId>(profile.clearedSectors);
  const medalSet = new Set<string>(profile.unlockedMedals);
  const newMedals: MedalDef[] = [];

  // First-time Sector Clear Bounty
  if (record.victory && (record.mode === 'standard' || record.mode === 'daily') && !clearedSet.has(record.sectorId)) {
    clearedSet.add(record.sectorId);
    bonusPtsEarned += 1;
    bonusPtReasons.push('First Sector Clear (+1 PT)');
  }

  // First Daily Tactical Challenge Victory Bounty (+2 PT!)
  let dailyCompletedDate = profile.dailyCompletedDate;
  if (record.victory && record.mode === 'daily' && dailyCompletedDate !== today) {
    dailyCompletedDate = today;
    bonusPtsEarned += 2;
    bonusPtReasons.push('Daily Tactical Op Clear (+2 PT)');
  }

  // All 3 Tactical Bonus Objectives Sweep Bounty
  if (allObjectivesCompleted) {
    bonusPtsEarned += 1;
    bonusPtReasons.push('All 3 Bonus Directives (+1 PT)');
  }

  // S+ Grade Mastery Bounty on Admiral/Apex
  if (record.grade === 'S+' && (record.skillTier === 'admiral' || record.skillTier === 'apex')) {
    bonusPtsEarned += 1;
    bonusPtReasons.push('High-Tier S+ Mastery (+1 PT)');
  }

  // Evaluate post-match Medals
  const candidateMedals = [...extraMedalIds];
  if (record.victory && (record.skillTier === 'admiral' || record.skillTier === 'apex')) {
    candidateMedals.push('medal_apex_victor');
  }
  if (record.mode === 'endless' && record.cycle >= 5) {
    candidateMedals.push('medal_endless_titan');
  }
  if (clearedSet.size >= SECTORS.length) {
    candidateMedals.push('medal_sector_master');
  }

  for (const mid of candidateMedals) {
    if (!medalSet.has(mid)) {
      const def = COMMANDER_MEDALS.find((m) => m.id === mid);
      if (def) {
        medalSet.add(mid);
        newMedals.push(def);
        bonusPtsEarned += def.rewardPt;
        bonusPtReasons.push(`Medal: ${def.name} (+${def.rewardPt} PT)`);
      }
    }
  }

  const dailyBestScore =
    record.mode === 'daily'
      ? profile.dailyBestDate === today
        ? Math.max(profile.dailyBestScore, record.score)
        : record.score
      : profile.dailyBestScore;
  const dailyBestDate = record.mode === 'daily' ? today : profile.dailyBestDate;

  const baseUpdated: PlayerProfile = {
    ...profile,
    upgradePoints: profile.upgradePoints + bonusPtsEarned,
    clearedSectors: Array.from(clearedSet),
    unlockedMedals: Array.from(medalSet),
    highScore: record.mode === 'standard' ? Math.max(profile.highScore, record.score) : profile.highScore,
    endlessHighScore:
      record.mode === 'endless' ? Math.max(profile.endlessHighScore, record.score) : profile.endlessHighScore,
    dailyBestScore,
    dailyBestDate,
    dailyCompletedDate,
    bestCombo: Math.max(profile.bestCombo, record.maxCombo),
    bestCycle: Math.max(profile.bestCycle, record.cycle),
    totalMatches: profile.totalMatches + 1,
    wins: profile.wins + (record.victory ? 1 : 0),
    totalKills: profile.totalKills + record.kills,
    totalAsteroids: profile.totalAsteroids + record.asteroidsShattered,
    totalLinesCleared: profile.totalLinesCleared + record.linesCleared,
    matchHistory: [record, ...profile.matchHistory].slice(0, 14),
  };

  const { profile: finalProfile, rankedUp, rankUps } = applyXpGain(baseUpdated, xpEarned);
  if (rankUps > 0) {
    bonusPtReasons.unshift(`Rank Up ×${rankUps} (+${rankUps} PT)`);
  }
  saveProfile(finalProfile);
  return { profile: finalProfile, rankedUp, isNewHighScore, bonusPtsEarned, bonusPtReasons, newMedals };
}

export function upgradeStat(profile: PlayerProfile, key: keyof UpgradeLevels): PlayerProfile {
  const current = profile.upgrades[key];
  if (current >= MAX_UPGRADE_LEVEL) return profile;
  const cost = upgradeCostForNextLevel(current);
  if (profile.upgradePoints < cost) return profile;
  const updated: PlayerProfile = {
    ...profile,
    upgradePoints: profile.upgradePoints - cost,
    upgrades: {
      ...profile.upgrades,
      [key]: current + 1,
    },
  };
  saveProfile(updated);
  return updated;
}

export function resetUpgrades(profile: PlayerProfile): PlayerProfile {
  const spent = Object.values(profile.upgrades).reduce((acc, lv) => acc + cumulativeUpgradeCost(lv), 0);
  if (spent === 0) return profile;
  const updated: PlayerProfile = {
    ...profile,
    upgradePoints: profile.upgradePoints + spent,
    upgrades: {
      ae: 0,
      hp: 0,
      dmg: 0,
      deploy: 0,
      sonar: 0,
      score: 0,
      shield: 0,
      crit: 0,
      stasis: 0,
      tactics: 0,
      ordnance: 0,
      evolution: 0,
    },
  };
  saveProfile(updated);
  return updated;
}

export function exportProfileJson(profile: PlayerProfile): string {
  return JSON.stringify(
    {
      game: "Quantum's Elite Fleet",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
    },
    null,
    2
  );
}

export function importProfileJson(
  raw: string
): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as { profile?: Partial<PlayerProfile> } & Partial<PlayerProfile>;
    const candidate = (parsed && typeof parsed === 'object' && parsed.profile && typeof parsed.profile === 'object'
      ? parsed.profile
      : parsed) as Partial<PlayerProfile>;

    if (!candidate || typeof candidate !== 'object' || typeof candidate.rank !== 'number') {
      return { ok: false, error: 'Invalid save file format.' };
    }

    const base = defaultProfile();
    const validSectorIds = new Set<SectorId>(SECTORS.map((s) => s.id));
    const validMedalIds = new Set<string>(COMMANDER_MEDALS.map((m) => m.id));
    const rawUpgrades = (candidate.upgrades || {}) as Partial<UpgradeLevels>;
    const cleanUpgrades: UpgradeLevels = { ...base.upgrades };
    (Object.keys(cleanUpgrades) as Array<keyof UpgradeLevels>).forEach((k) => {
      const val = Number(rawUpgrades[k] ?? 0);
      cleanUpgrades[k] = Number.isFinite(val) ? Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(val))) : 0;
    });

    const sanitized: PlayerProfile = {
      ...base,
      xp: Math.max(0, Math.floor(Number(candidate.xp) || 0)),
      rank: Math.max(1, Math.min(99, Math.floor(Number(candidate.rank) || 1))),
      upgradePoints: Math.max(0, Math.min(999, Math.floor(Number(candidate.upgradePoints) || 0))),
      upgrades: cleanUpgrades,
      clearedSectors: Array.isArray(candidate.clearedSectors)
        ? Array.from(new Set(candidate.clearedSectors.filter((id): id is SectorId => validSectorIds.has(id as SectorId))))
        : [],
      unlockedMedals: Array.isArray(candidate.unlockedMedals)
        ? Array.from(new Set(candidate.unlockedMedals.filter((id): id is string => validMedalIds.has(id))))
        : [],
      highScore: Math.max(0, Math.floor(Number(candidate.highScore) || 0)),
      endlessHighScore: Math.max(0, Math.floor(Number(candidate.endlessHighScore) || 0)),
      dailyBestScore: Math.max(0, Math.floor(Number(candidate.dailyBestScore) || 0)),
      dailyBestDate: typeof candidate.dailyBestDate === 'string' ? candidate.dailyBestDate.slice(0, 16) : '',
      dailyCompletedDate: typeof candidate.dailyCompletedDate === 'string' ? candidate.dailyCompletedDate.slice(0, 16) : '',
      bestCombo: Math.max(0, Math.floor(Number(candidate.bestCombo) || 0)),
      bestCycle: Math.max(1, Math.floor(Number(candidate.bestCycle) || 1)),
      totalMatches: Math.max(0, Math.floor(Number(candidate.totalMatches) || 0)),
      wins: Math.max(0, Math.floor(Number(candidate.wins) || 0)),
      totalKills: Math.max(0, Math.floor(Number(candidate.totalKills) || 0)),
      totalAsteroids: Math.max(0, Math.floor(Number(candidate.totalAsteroids) || 0)),
      totalLinesCleared: Math.max(0, Math.floor(Number(candidate.totalLinesCleared) || 0)),
      lastDailyBonus: typeof candidate.lastDailyBonus === 'string' ? candidate.lastDailyBonus.slice(0, 16) : '',
      tutorialSeen: Boolean(candidate.tutorialSeen),
      matchHistory: Array.isArray(candidate.matchHistory) ? candidate.matchHistory.slice(0, 14) : [],
    };

    saveProfile(sanitized);
    return { ok: true, profile: sanitized };
  } catch {
    return { ok: false, error: 'Could not read JSON backup file.' };
  }
}

export function resetFullProfile(): PlayerProfile {
  const fresh = defaultProfile();
  saveProfile(fresh);
  return fresh;
}

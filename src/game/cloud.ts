import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import { MAX_UPGRADE_LEVEL, cumulativeUpgradeCost, defaultProfile, getTodayDateKey } from './storage';
import {
  COMMANDER_MEDALS,
  GameMode,
  MatchRecord,
  PlayerProfile,
  SECTORS,
  SectorId,
  SkillTier,
  UpgradeLevels,
} from './types';

export interface LeaderboardEntry {
  uid: string;
  callsign: string;
  mode: GameMode;
  score: number;
  rating: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  rank: number;
  sectorId: SectorId;
  skillTier: SkillTier;
  cycle: number;
  maxCombo: number;
  dateKey: string;
  isPublic: boolean;
}

const VALID_SECTORS = new Set<SectorId>(SECTORS.map((s) => s.id));
const VALID_MEDALS = new Set<string>(COMMANDER_MEDALS.map((m) => m.id));
const VALID_GRADES = new Set(['S+', 'S', 'A', 'B', 'C']);
const VALID_TIERS = new Set<SkillTier>(['cadet', 'commander', 'admiral', 'apex']);

export function sanitizeCallsign(user: User | null): string {
  if (!user) return 'Commander';
  const raw = (user.displayName || '').trim().replace(/\s+/g, ' ');
  if (raw && !raw.includes('@')) {
    return raw.slice(0, 24);
  }
  return `Admiral-${user.uid.slice(0, 5).toUpperCase()}`;
}

export function computeMatchRating(record: MatchRecord): number {
  const gradeBase: Record<MatchRecord['grade'], number> = {
    'S+': 2800,
    S: 2350,
    A: 1900,
    B: 1450,
    C: 1050,
  };
  const tierMult: Record<SkillTier, number> = {
    cadet: 1.0,
    commander: 1.18,
    admiral: 1.38,
    apex: 1.62,
  };
  const sectorIdx = Math.max(1, SECTORS.findIndex((s) => s.id === record.sectorId) + 1);
  const raw =
    (gradeBase[record.grade] +
      Math.min(1800, Math.round(record.score / 12)) +
      record.maxCombo * 28 +
      record.objectivesCompleted * 160 +
      sectorIdx * 95 +
      (record.victory ? 420 : 0)) *
    tierMult[record.skillTier];
  return Math.max(100, Math.min(9999, Math.round(raw)));
}

export function computeCommanderRating(profile: PlayerProfile): number {
  const winRate = profile.totalMatches > 0 ? profile.wins / profile.totalMatches : 0;
  const upgradeSum = Object.values(profile.upgrades).reduce((a, b) => a + b, 0);
  const bestScoreComponent = Math.min(
    3600,
    Math.round(Math.max(profile.highScore, profile.endlessHighScore, profile.dailyBestScore) / 9)
  );
  const score =
    1000 +
    profile.rank * 85 +
    profile.clearedSectors.length * 240 +
    profile.unlockedMedals.length * 140 +
    Math.round(winRate * 650) +
    Math.min(720, profile.bestCombo * 24) +
    upgradeSum * 22 +
    bestScoreComponent;
  return Math.max(1000, Math.min(9999, Math.round(score)));
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null;
    }
    throw err;
  }
}

export async function signOutCommander(): Promise<void> {
  await signOut(auth);
}

function clampInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function cleanUpgrades(raw: Partial<UpgradeLevels> | undefined): UpgradeLevels {
  const base = defaultProfile().upgrades;
  const out: UpgradeLevels = { ...base };
  (Object.keys(base) as Array<keyof UpgradeLevels>).forEach((k) => {
    out[k] = clampInt(raw?.[k], 0, MAX_UPGRADE_LEVEL, 0);
  });
  return out;
}

function cleanMatchHistory(raw: unknown): MatchRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 14)
    .filter((item): item is MatchRecord => Boolean(item && typeof item === 'object' && typeof (item as MatchRecord).id === 'string'))
    .map((m) => ({
      id: String(m.id).slice(0, 48),
      date: String(m.date || '').slice(0, 24),
      mode: m.mode === 'endless' || m.mode === 'daily' ? m.mode : 'standard',
      sectorId: VALID_SECTORS.has(m.sectorId) ? m.sectorId : 'cobalt_nebula',
      skillTier: VALID_TIERS.has(m.skillTier) ? m.skillTier : 'cadet',
      victory: Boolean(m.victory),
      reason: String(m.reason || '').slice(0, 80),
      score: clampInt(m.score, 0, 10000000, 0),
      grade: VALID_GRADES.has(m.grade) ? m.grade : 'C',
      cycle: clampInt(m.cycle, 1, 999, 1),
      maxCombo: clampInt(m.maxCombo, 0, 999, 0),
      kills: clampInt(m.kills, 0, 100000, 0),
      asteroidsShattered: clampInt(m.asteroidsShattered, 0, 100000, 0),
      linesCleared: clampInt(m.linesCleared, 0, 10000, 0),
      enemySegmentsHit: clampInt(m.enemySegmentsHit, 0, 100, 0),
      objectivesCompleted: clampInt(m.objectivesCompleted, 0, 10, 0),
    }));
}

export function mergeProfiles(local: PlayerProfile, cloud: PlayerProfile): PlayerProfile {
  const localPower =
    local.rank * 1000 +
    local.xp +
    Object.values(local.upgrades).reduce((a, lv) => a + cumulativeUpgradeCost(lv), 0) * 150 +
    local.upgradePoints * 150;
  const cloudPower =
    cloud.rank * 1000 +
    cloud.xp +
    Object.values(cloud.upgrades).reduce((a, lv) => a + cumulativeUpgradeCost(lv), 0) * 150 +
    cloud.upgradePoints * 150;

  const primary = cloudPower >= localPower ? cloud : local;
  const today = getTodayDateKey();
  const dailyBestScore = Math.max(
    local.dailyBestDate === today ? local.dailyBestScore : 0,
    cloud.dailyBestDate === today ? cloud.dailyBestScore : 0
  );
  const dailyBestDate = dailyBestScore > 0 ? today : primary.dailyBestDate;
  const dailyCompletedDate =
    local.dailyCompletedDate === today || cloud.dailyCompletedDate === today
      ? today
      : primary.dailyCompletedDate;
  const lastDailyBonus =
    local.lastDailyBonus === today || cloud.lastDailyBonus === today ? today : primary.lastDailyBonus;

  const historyMap = new Map<string, MatchRecord>();
  for (const rec of [...cloud.matchHistory, ...local.matchHistory]) {
    if (!historyMap.has(rec.id)) historyMap.set(rec.id, rec);
  }
  const mergedHistory = Array.from(historyMap.values()).slice(0, 14);

  return {
    ...primary,
    clearedSectors: Array.from(new Set([...local.clearedSectors, ...cloud.clearedSectors])).slice(0, 8),
    unlockedMedals: Array.from(new Set([...local.unlockedMedals, ...cloud.unlockedMedals])).slice(0, 20),
    highScore: Math.max(local.highScore, cloud.highScore),
    endlessHighScore: Math.max(local.endlessHighScore, cloud.endlessHighScore),
    dailyBestScore,
    dailyBestDate,
    dailyCompletedDate,
    bestCombo: Math.max(local.bestCombo, cloud.bestCombo),
    bestCycle: Math.max(local.bestCycle, cloud.bestCycle),
    totalMatches: Math.max(local.totalMatches, cloud.totalMatches),
    wins: Math.max(local.wins, cloud.wins),
    totalKills: Math.max(local.totalKills, cloud.totalKills),
    totalAsteroids: Math.max(local.totalAsteroids, cloud.totalAsteroids),
    totalLinesCleared: Math.max(local.totalLinesCleared, cloud.totalLinesCleared),
    lastDailyBonus,
    tutorialSeen: Boolean(local.tutorialSeen || cloud.tutorialSeen),
    matchHistory: mergedHistory,
  };
}

export async function loadCloudProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const base = defaultProfile();
    return {
      ...base,
      xp: clampInt(data.xp, 0, 10000000, 0),
      rank: clampInt(data.rank, 1, 99, 1),
      upgradePoints: clampInt(data.upgradePoints, 0, 999, 0),
      upgrades: cleanUpgrades(data.upgrades as Partial<UpgradeLevels>),
      clearedSectors: Array.isArray(data.clearedSectors)
        ? Array.from(new Set(data.clearedSectors.filter((id): id is SectorId => VALID_SECTORS.has(id as SectorId)))).slice(0, 8)
        : [],
      unlockedMedals: Array.isArray(data.unlockedMedals)
        ? Array.from(new Set(data.unlockedMedals.filter((id): id is string => VALID_MEDALS.has(id)))).slice(0, 20)
        : [],
      highScore: clampInt(data.highScore, 0, 10000000, 0),
      endlessHighScore: clampInt(data.endlessHighScore, 0, 10000000, 0),
      dailyBestScore: clampInt(data.dailyBestScore, 0, 10000000, 0),
      dailyBestDate: typeof data.dailyBestDate === 'string' ? data.dailyBestDate.slice(0, 16) : '',
      dailyCompletedDate: typeof data.dailyCompletedDate === 'string' ? data.dailyCompletedDate.slice(0, 16) : '',
      bestCombo: clampInt(data.bestCombo, 0, 999, 0),
      bestCycle: clampInt(data.bestCycle, 1, 999, 1),
      totalMatches: clampInt(data.totalMatches, 0, 100000, 0),
      wins: clampInt(data.wins, 0, 100000, 0),
      totalKills: clampInt(data.totalKills, 0, 10000000, 0),
      totalAsteroids: clampInt(data.totalAsteroids, 0, 10000000, 0),
      totalLinesCleared: clampInt(data.totalLinesCleared, 0, 1000000, 0),
      lastDailyBonus: typeof data.lastDailyBonus === 'string' ? data.lastDailyBonus.slice(0, 16) : '',
      tutorialSeen: Boolean(data.tutorialSeen),
      matchHistory: cleanMatchHistory(data.matchHistory),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCloudProfile(user: User, profile: PlayerProfile): Promise<void> {
  const path = `users/${user.uid}`;
  const payload = {
    uid: user.uid,
    callsign: sanitizeCallsign(user),
    xp: clampInt(profile.xp, 0, 10000000, 0),
    rank: clampInt(profile.rank, 1, 99, 1),
    upgradePoints: clampInt(profile.upgradePoints, 0, 999, 0),
    upgrades: cleanUpgrades(profile.upgrades),
    clearedSectors: Array.from(new Set(profile.clearedSectors.filter((s) => VALID_SECTORS.has(s)))).slice(0, 8),
    unlockedMedals: Array.from(new Set(profile.unlockedMedals.filter((m) => VALID_MEDALS.has(m)))).slice(0, 20),
    highScore: clampInt(profile.highScore, 0, 10000000, 0),
    endlessHighScore: clampInt(profile.endlessHighScore, 0, 10000000, 0),
    dailyBestScore: clampInt(profile.dailyBestScore, 0, 10000000, 0),
    dailyBestDate: String(profile.dailyBestDate || '').slice(0, 16),
    dailyCompletedDate: String(profile.dailyCompletedDate || '').slice(0, 16),
    bestCombo: clampInt(profile.bestCombo, 0, 999, 0),
    bestCycle: clampInt(profile.bestCycle, 1, 999, 1),
    totalMatches: clampInt(profile.totalMatches, 0, 100000, 0),
    wins: clampInt(profile.wins, 0, 100000, 0),
    totalKills: clampInt(profile.totalKills, 0, 10000000, 0),
    totalAsteroids: clampInt(profile.totalAsteroids, 0, 10000000, 0),
    totalLinesCleared: clampInt(profile.totalLinesCleared, 0, 1000000, 0),
    lastDailyBonus: String(profile.lastDailyBonus || '').slice(0, 16),
    tutorialSeen: Boolean(profile.tutorialSeen),
    matchHistory: cleanMatchHistory(profile.matchHistory),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function leaderboardCollectionForMode(mode: GameMode): string {
  if (mode === 'endless') return 'leaderboard_endless';
  if (mode === 'daily') return 'leaderboard_daily';
  return 'leaderboard_standard';
}

export async function submitLeaderboardScore(
  user: User,
  profile: PlayerProfile,
  record: MatchRecord
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const colName = leaderboardCollectionForMode(record.mode);
  const path = `${colName}/${user.uid}`;
  const today = getTodayDateKey();

  try {
    const ref = doc(db, colName, user.uid);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const prev = existingSnap.data() as Partial<LeaderboardEntry>;
      const prevScore = Number(prev.score || 0);
      const isSameDaily = record.mode !== 'daily' || prev.dateKey === today;
      if (isSameDaily && record.score <= prevScore) {
        return false;
      }
    }

    const payload = {
      uid: user.uid,
      callsign: sanitizeCallsign(user),
      mode: record.mode,
      score: clampInt(record.score, 0, 10000000, 0),
      rating: clampInt(computeMatchRating(record), 0, 9999, 1000),
      grade: VALID_GRADES.has(record.grade) ? record.grade : 'C',
      rank: clampInt(profile.rank, 1, 99, 1),
      sectorId: VALID_SECTORS.has(record.sectorId) ? record.sectorId : 'cobalt_nebula',
      skillTier: VALID_TIERS.has(record.skillTier) ? record.skillTier : 'cadet',
      cycle: clampInt(record.cycle, 1, 999, 1),
      maxCombo: clampInt(record.maxCombo, 0, 999, 0),
      dateKey: today,
      isPublic: true,
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(mode: GameMode, maxRows = 25): Promise<LeaderboardEntry[]> {
  const colName = leaderboardCollectionForMode(mode);
  try {
    const q = query(
      collection(db, colName),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    const rows: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Partial<LeaderboardEntry>;
      if (d && typeof d.score === 'number' && d.isPublic === true) {
        rows.push({
          uid: String(d.uid || docSnap.id),
          callsign: String(d.callsign || 'Commander').slice(0, 28),
          mode,
          score: clampInt(d.score, 0, 10000000, 0),
          rating: clampInt(d.rating, 0, 9999, 1000),
          grade: VALID_GRADES.has(String(d.grade)) ? (d.grade as LeaderboardEntry['grade']) : 'C',
          rank: clampInt(d.rank, 1, 99, 1),
          sectorId: VALID_SECTORS.has(d.sectorId as SectorId) ? (d.sectorId as SectorId) : 'cobalt_nebula',
          skillTier: VALID_TIERS.has(d.skillTier as SkillTier) ? (d.skillTier as SkillTier) : 'cadet',
          cycle: clampInt(d.cycle, 1, 999, 1),
          maxCombo: clampInt(d.maxCombo, 0, 999, 0),
          dateKey: String(d.dateKey || '').slice(0, 16),
          isPublic: true,
        });
      }
    });
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

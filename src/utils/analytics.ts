import {
  ACTIVITY_CATEGORIES,
  DAILY_CONTEXT_OPTIONS,
  DEFAULT_ACTIVITY_HISTORY,
} from '../data/dailyVariables';
import {
  FACTORS_BY_ID,
  PILLARS_BY_ID,
  WELLBEING_FACTORS,
  WELLBEING_PILLARS,
} from '../data/wellbeingEvidence';
import type {
  ActiveHabit,
  ActivityCategoryId,
  ArchivedHabitInfo,
  AssessmentRecord,
  DailyActivityOption,
  DailyCheckIn,
  DailyContextTag,
  FactorId,
  NatureMinutesBucket,
  PillarId,
  SleepDurationBucket,
  SocialMediaBucket,
} from '../types/wellbeing';
import { getRecentDateKeys, parseLocalDateKey, toLocalDateKey } from './dates';
import { clampScore } from './scoring';

// --- Core robust descriptive & non-parametric statistics ---

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return quantile(sorted, 0.5);
}

export function iqr(values: number[]): { q25: number; q75: number; iqr: number } | null {
  if (values.length < 2) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const q25 = quantile(sorted, 0.25);
  const q75 = quantile(sorted, 0.75);
  return { q25, q75, iqr: q75 - q25 };
}

export function stdDev(values: number[]): number | null {
  if (values.length < 2) return null;
  const avg = mean(values)!;
  const variance =
    values.reduce((sum, v) => sum + (v - avg) * (v - avg), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function assignAverageRanks(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

export function spearmanRho(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < 4) return null;
  const rx = assignAverageRanks(xs);
  const ry = assignAverageRanks(ys);
  const mx = mean(rx)!;
  const my = mean(ry)!;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < rx.length; i++) {
    const dx = rx[i] - mx;
    const dy = ry[i] - my;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return null;
  return num / Math.sqrt(denX * denY);
}

export function theilSenSlope(points: { x: number; y: number }[]): number | null {
  if (points.length < 2) return null;
  const slopes: number[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[j].x - points[i].x;
      if (dx !== 0) {
        slopes.push((points[j].y - points[i].y) / dx);
      }
    }
  }
  if (slopes.length === 0) return null;
  return median(slopes);
}

// --- Helpers ---

interface NormalizedEntry {
  date: string;
  dayOfWeek: number;
  monthKey: string;
  mood: number;
  energy: number;
  stress?: number;
  meaning?: number;
  sleepDuration?: SleepDurationBucket;
  sleepQuality?: number;
  companyLevel?: number;
  feltLonely?: boolean;
  activityIds: string[];
  natureMinutes?: NatureMinutesBucket;
  socialMediaUsage?: SocialMediaBucket;
  contextTags: DailyContextTag[];
  wellbeing: number;
  completedHabitIds: string[];
  hasNote: boolean;
  note: string;
}

function getSortedEntries(checkIns: Record<string, DailyCheckIn>): NormalizedEntry[] {
  return Object.values(checkIns)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const mood = clampScore(entry.mood);
      const energy = clampScore(entry.energy);
      const d = parseLocalDateKey(entry.date);
      return {
        date: entry.date,
        dayOfWeek: d.getDay(),
        monthKey: entry.date.slice(0, 7),
        mood,
        energy,
        stress: entry.stress !== undefined ? clampScore(entry.stress) : undefined,
        meaning: entry.meaning !== undefined ? clampScore(entry.meaning) : undefined,
        sleepDuration: entry.sleepDuration,
        sleepQuality:
          entry.sleepQuality !== undefined ? clampScore(entry.sleepQuality) : undefined,
        companyLevel:
          entry.companyLevel !== undefined ? clampScore(entry.companyLevel) : undefined,
        feltLonely: entry.feltLonely,
        activityIds: entry.activityIds ?? [],
        natureMinutes: entry.natureMinutes,
        socialMediaUsage: entry.socialMediaUsage,
        contextTags: entry.contextTags ?? [],
        wellbeing: (mood + energy) / 2,
        completedHabitIds: entry.completedHabitIds,
        hasNote: entry.note.trim().length > 0,
        note: entry.note.trim(),
      };
    });
}

function resolveActivityMeta(
  activityId: string,
  activityCatalog?: DailyActivityOption[],
  activityHistory?: Record<string, DailyActivityOption>
): DailyActivityOption | null {
  const fromCatalog = activityCatalog?.find((a) => a.id === activityId);
  if (fromCatalog) return fromCatalog;
  return activityHistory?.[activityId] ?? DEFAULT_ACTIVITY_HISTORY[activityId] ?? null;
}

function nextCalendarDateKey(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + 1);
  return toLocalDateKey(d);
}

function resolveHabitMeta(
  habitId: string,
  activeHabits: ActiveHabit[],
  habitHistory?: Record<string, ArchivedHabitInfo>
): ArchivedHabitInfo | null {
  const active = activeHabits.find((h) => h.id === habitId);
  if (active) return { title: active.title, factorId: active.factorId };
  return habitHistory?.[habitId] ?? null;
}

// --- Horizon 1: First Weeks (n >= 4 to ~25) ---

export interface MetricBaseline {
  mean: number;
  median: number;
  min: number;
  max: number;
  sd: number | null;
}

export interface HabitAdherenceItem {
  habitId: string;
  title: string;
  factorId: FactorId;
  completedCount: number;
  totalLoggedDays: number;
  ratePct: number;
}

export interface WeeklyNatureSummary {
  totalMinutes: number;
  targetMinutes: number;
  daysLogged: number;
  reachedTarget: boolean;
}

export interface Horizon1Insights {
  totalLoggedDays: number;
  unlocked: boolean;
  moodBaseline: MetricBaseline | null;
  energyBaseline: MetricBaseline | null;
  stressBaseline: MetricBaseline | null;
  meaningBaseline: MetricBaseline | null;
  weeklyNatureSummary: WeeklyNatureSummary | null;
  habitAdherence: HabitAdherenceItem[];
  noteComparison: {
    withNoteAvg: number;
    withoutNoteAvg: number;
    withNoteCount: number;
    withoutNoteCount: number;
  } | null;
  weekdayVsWeekend: {
    weekdayMood: number;
    weekdayEnergy: number;
    weekendMood: number;
    weekendEnergy: number;
    weekdayCount: number;
    weekendCount: number;
  } | null;
}

export function computeHorizon1Insights(
  checkIns: Record<string, DailyCheckIn>,
  activeHabits: ActiveHabit[],
  referenceDate: Date = new Date()
): Horizon1Insights {
  const entries = getSortedEntries(checkIns);
  const n = entries.length;
  const unlocked = n >= 4;

  const makeBaseline = (vals: number[]): MetricBaseline | null => {
    if (vals.length < 4) return null;
    const sdVal = stdDev(vals);
    return {
      mean: round1(mean(vals)!),
      median: round1(median(vals)!),
      min: Math.min(...vals),
      max: Math.max(...vals),
      sd: sdVal !== null ? round2(sdVal) : null,
    };
  };

  const moodBaseline = makeBaseline(entries.map((e) => e.mood));
  const energyBaseline = makeBaseline(entries.map((e) => e.energy));
  const stressBaseline = makeBaseline(
    entries.map((e) => e.stress).filter((v): v is number => v !== undefined)
  );
  const meaningBaseline = makeBaseline(
    entries.map((e) => e.meaning).filter((v): v is number => v !== undefined)
  );

  // Weekly nature minutes (last 7 calendar days) vs. 120 min/week reference
  const recent7Keys = new Set(getRecentDateKeys(7, referenceDate));
  const recentNatureEntries = entries.filter(
    (e) => recent7Keys.has(e.date) && e.natureMinutes !== undefined
  );
  const weeklyNatureSummary: WeeklyNatureSummary | null =
    recentNatureEntries.length > 0
      ? (() => {
          const totalMinutes = recentNatureEntries.reduce(
            (sum, e) => sum + (e.natureMinutes ?? 0),
            0
          );
          return {
            totalMinutes,
            targetMinutes: 120,
            daysLogged: recentNatureEntries.length,
            reachedTarget: totalMinutes >= 120,
          };
        })()
      : null;

  const habitAdherence: HabitAdherenceItem[] =
    n >= 5
      ? activeHabits.map((h) => {
          const completedCount = entries.filter((e) =>
            e.completedHabitIds.includes(h.id)
          ).length;
          return {
            habitId: h.id,
            title: h.title,
            factorId: h.factorId,
            completedCount,
            totalLoggedDays: n,
            ratePct: Math.round((completedCount / n) * 100),
          };
        })
      : [];

  const withNote = entries.filter((e) => e.hasNote);
  const withoutNote = entries.filter((e) => !e.hasNote);
  const noteComparison =
    withNote.length >= 2 && withoutNote.length >= 2
      ? {
          withNoteAvg: round1(mean(withNote.map((e) => e.wellbeing))!),
          withoutNoteAvg: round1(mean(withoutNote.map((e) => e.wellbeing))!),
          withNoteCount: withNote.length,
          withoutNoteCount: withoutNote.length,
        }
      : null;

  const weekdays = entries.filter((e) => e.dayOfWeek >= 1 && e.dayOfWeek <= 5);
  const weekends = entries.filter((e) => e.dayOfWeek === 0 || e.dayOfWeek === 6);
  const weekdayVsWeekend =
    n >= 10 && weekdays.length >= 4 && weekends.length >= 2
      ? {
          weekdayMood: round1(mean(weekdays.map((e) => e.mood))!),
          weekdayEnergy: round1(mean(weekdays.map((e) => e.energy))!),
          weekendMood: round1(mean(weekends.map((e) => e.mood))!),
          weekendEnergy: round1(mean(weekends.map((e) => e.energy))!),
          weekdayCount: weekdays.length,
          weekendCount: weekends.length,
        }
      : null;

  return {
    totalLoggedDays: n,
    unlocked,
    moodBaseline,
    energyBaseline,
    stressBaseline,
    meaningBaseline,
    weeklyNatureSummary,
    habitAdherence,
    noteComparison,
    weekdayVsWeekend,
  };
}

// --- Horizon 2: First Months (1-3 months · n >= 14 to ~80) ---

export interface RollingTrendPoint {
  date: string;
  moodAvg7: number | null;
  energyAvg7: number | null;
}

export interface HabitAssociationItem {
  habitId: string;
  title: string;
  factorId: FactorId;
  pillarId: PillarId;
  doneCount: number;
  notDoneCount: number;
  wellbeingDiff: number;
  moodDiff: number;
  energyDiff: number;
  spearmanRho: number | null;
}

export interface LaggedHabitAssociationItem {
  habitId: string;
  title: string;
  factorId: FactorId;
  pairsCount: number;
  donePairs: number;
  notDonePairs: number;
  nextDayEnergyDiff: number;
  nextDayMoodDiff: number;
  nextDayEnergyRho: number | null;
}

export interface WeekdayProfileItem {
  dayOfWeek: number;
  shortLabel: string;
  count: number;
  moodAvg: number | null;
  energyAvg: number | null;
}

export interface AssessmentDeltaSummary {
  first: AssessmentRecord;
  latest: AssessmentRecord;
  totalCount: number;
  biggestGains: { factorId: FactorId; name: string; delta: number }[];
  biggestDrops: { factorId: FactorId; name: string; delta: number }[];
}

export interface SleepInsights {
  sampleSize: number;
  optimalSleepEnergyAvg: number | null;
  shortSleepEnergyAvg: number | null;
  optimalSleepDays: number;
  shortSleepDays: number;
  qualityEnergyRho: number | null;
  qualityMoodRho: number | null;
}

export interface CompanyInsights {
  companySampleSize: number;
  companyMoodRho: number | null;
  lonelyWellbeingAvg: number | null;
  notLonelyWellbeingAvg: number | null;
  lonelyDaysCount: number;
  notLonelyDaysCount: number;
}

export interface SocialMediaInsights {
  lowUsageWellbeingAvg: number;
  higherUsageWellbeingAvg: number;
  lowCount: number;
  higherCount: number;
}

export interface ActivityAssociationItem {
  activityId: string;
  label: string;
  category: ActivityCategoryId;
  doneCount: number;
  notDoneCount: number;
  wellbeingDiff: number;
  moodDiff: number;
  energyDiff: number;
  spearmanRho: number | null;
}

export interface Horizon2Insights {
  rollingTrend: RollingTrendPoint[];
  stability: {
    moodSd: number;
    energySd: number;
    moodIqr: number;
    energyIqr: number;
    sampleSize: number;
  } | null;
  habitAssociations: HabitAssociationItem[];
  laggedAssociations: LaggedHabitAssociationItem[];
  sleepInsights: SleepInsights | null;
  companyInsights: CompanyInsights | null;
  socialMediaInsights: SocialMediaInsights | null;
  activityAssociations: ActivityAssociationItem[];
  weekdayProfile: WeekdayProfileItem[] | null;
  assessmentComparison: AssessmentDeltaSummary | null;
  unlockedCount: number;
}

const WEEKDAY_ORDER_CA: { day: number; short: string }[] = [
  { day: 1, short: 'Dl' },
  { day: 2, short: 'Dt' },
  { day: 3, short: 'Dc' },
  { day: 4, short: 'Dj' },
  { day: 5, short: 'Dv' },
  { day: 6, short: 'Ds' },
  { day: 0, short: 'Dg' },
];

export function computeHorizon2Insights(
  checkIns: Record<string, DailyCheckIn>,
  activeHabits: ActiveHabit[],
  habitHistory?: Record<string, ArchivedHabitInfo>,
  assessmentHistory?: AssessmentRecord[],
  activityCatalog?: DailyActivityOption[],
  activityHistory?: Record<string, DailyActivityOption>
): Horizon2Insights {
  const entries = getSortedEntries(checkIns);
  const entriesByDate = new Map(entries.map((e) => [e.date, e]));

  // 1. 7-day rolling average (only unlocked at n >= 14)
  const rollingTrend: RollingTrendPoint[] = [];
  if (entries.length >= 14) {
    const recentSlice = entries.slice(-90);
    for (const current of recentSlice) {
      const currentDate = parseLocalDateKey(current.date);
      const windowEntries: NormalizedEntry[] = [];
      for (let offset = 6; offset >= 0; offset--) {
        const d = new Date(currentDate);
        d.setDate(currentDate.getDate() - offset);
        const found = entriesByDate.get(toLocalDateKey(d));
        if (found) windowEntries.push(found);
      }
      if (windowEntries.length >= 3) {
        rollingTrend.push({
          date: current.date,
          moodAvg7: round2(mean(windowEntries.map((e) => e.mood))!),
          energyAvg7: round2(mean(windowEntries.map((e) => e.energy))!),
        });
      }
    }
  }

  // 2. Emotional stability (SD & IQR, n >= 20)
  let stability: Horizon2Insights['stability'] = null;
  if (entries.length >= 20) {
    const recent = entries.slice(-60);
    const moods = recent.map((e) => e.mood);
    const energies = recent.map((e) => e.energy);
    const mSd = stdDev(moods);
    const eSd = stdDev(energies);
    const mIqr = iqr(moods);
    const eIqr = iqr(energies);
    if (mSd !== null && eSd !== null && mIqr && eIqr) {
      stability = {
        moodSd: round2(mSd),
        energySd: round2(eSd),
        moodIqr: round1(mIqr.iqr),
        energyIqr: round1(eIqr.iqr),
        sampleSize: recent.length,
      };
    }
  }

  // Collect all known habit IDs (active + archived that appeared in checkIns)
  const allHabitIds = new Set<string>(activeHabits.map((h) => h.id));
  for (const e of entries) {
    for (const id of e.completedHabitIds) allHabitIds.add(id);
  }

  // 3. Same-day habit associations (n >= 12, >= 3 done and >= 3 not done)
  const habitAssociations: HabitAssociationItem[] = [];
  if (entries.length >= 12) {
    for (const habitId of allHabitIds) {
      const meta = resolveHabitMeta(habitId, activeHabits, habitHistory);
      if (!meta) continue;
      const done = entries.filter((e) => e.completedHabitIds.includes(habitId));
      const notDone = entries.filter((e) => !e.completedHabitIds.includes(habitId));
      if (done.length < 3 || notDone.length < 3) continue;

      const x = entries.map((e) => (e.completedHabitIds.includes(habitId) ? 1 : 0));
      const y = entries.map((e) => e.wellbeing);
      const rho = spearmanRho(x, y);

      habitAssociations.push({
        habitId,
        title: meta.title,
        factorId: meta.factorId,
        pillarId: FACTORS_BY_ID[meta.factorId].pillarId,
        doneCount: done.length,
        notDoneCount: notDone.length,
        wellbeingDiff: round2(
          mean(done.map((e) => e.wellbeing))! - mean(notDone.map((e) => e.wellbeing))!
        ),
        moodDiff: round2(mean(done.map((e) => e.mood))! - mean(notDone.map((e) => e.mood))!),
        energyDiff: round2(
          mean(done.map((e) => e.energy))! - mean(notDone.map((e) => e.energy))!
        ),
        spearmanRho: rho !== null ? round2(rho) : null,
      });
    }
    habitAssociations.sort((a, b) => b.wellbeingDiff - a.wellbeingDiff);
  }

  // 4. Next-day lagged associations (t -> t+1 strictly consecutive logged calendar days)
  const consecutivePairs: { today: NormalizedEntry; tomorrow: NormalizedEntry }[] = [];
  for (const entry of entries) {
    const nextEntry = entriesByDate.get(nextCalendarDateKey(entry.date));
    if (nextEntry) {
      consecutivePairs.push({ today: entry, tomorrow: nextEntry });
    }
  }

  const laggedAssociations: LaggedHabitAssociationItem[] = [];
  if (consecutivePairs.length >= 10) {
    for (const habitId of allHabitIds) {
      const meta = resolveHabitMeta(habitId, activeHabits, habitHistory);
      if (!meta) continue;
      const donePairs = consecutivePairs.filter((p) =>
        p.today.completedHabitIds.includes(habitId)
      );
      const notDonePairs = consecutivePairs.filter(
        (p) => !p.today.completedHabitIds.includes(habitId)
      );
      if (donePairs.length < 3 || notDonePairs.length < 3) continue;

      const x = consecutivePairs.map((p) =>
        p.today.completedHabitIds.includes(habitId) ? 1 : 0
      );
      const yEnergy = consecutivePairs.map((p) => p.tomorrow.energy);
      const rho = spearmanRho(x, yEnergy);

      laggedAssociations.push({
        habitId,
        title: meta.title,
        factorId: meta.factorId,
        pairsCount: consecutivePairs.length,
        donePairs: donePairs.length,
        notDonePairs: notDonePairs.length,
        nextDayEnergyDiff: round2(
          mean(donePairs.map((p) => p.tomorrow.energy))! -
            mean(notDonePairs.map((p) => p.tomorrow.energy))!
        ),
        nextDayMoodDiff: round2(
          mean(donePairs.map((p) => p.tomorrow.mood))! -
            mean(notDonePairs.map((p) => p.tomorrow.mood))!
        ),
        nextDayEnergyRho: rho !== null ? round2(rho) : null,
      });
    }
    laggedAssociations.sort((a, b) => b.nextDayEnergyDiff - a.nextDayEnergyDiff);
  }

  // 5. Full Mon-Sun weekday profile (n >= 28)
  let weekdayProfile: WeekdayProfileItem[] | null = null;
  if (entries.length >= 28) {
    const buckets = WEEKDAY_ORDER_CA.map(({ day, short }) => {
      const list = entries.filter((e) => e.dayOfWeek === day);
      return {
        dayOfWeek: day,
        shortLabel: short,
        count: list.length,
        moodAvg: list.length >= 2 ? round1(mean(list.map((e) => e.mood))!) : null,
        energyAvg: list.length >= 2 ? round1(mean(list.map((e) => e.energy))!) : null,
      };
    });
    if (buckets.filter((b) => b.moodAvg !== null).length >= 5) {
      weekdayProfile = buckets;
    }
  }

  // 6. Periodic assessment comparison (first vs latest when >= 2 assessments)
  let assessmentComparison: AssessmentDeltaSummary | null = null;
  if (assessmentHistory && assessmentHistory.length >= 2) {
    const sorted = [...assessmentHistory].sort((a, b) =>
      a.completedAt.localeCompare(b.completedAt)
    );
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    const deltas = WELLBEING_FACTORS.map((f) => ({
      factorId: f.id,
      name: f.shortName,
      delta: clampScore(latest.scores[f.id] ?? 3) - clampScore(first.scores[f.id] ?? 3),
    }));
    const biggestGains = deltas
      .filter((d) => d.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 3);
    const biggestDrops = deltas
      .filter((d) => d.delta < 0)
      .sort((a, b) => a.delta - b.delta)
      .slice(0, 2);

    assessmentComparison = {
      first,
      latest,
      totalCount: sorted.length,
      biggestGains,
      biggestDrops,
    };
  }

  // 7. Sleep duration & quality vs. energy/mood (n >= 8)
  const sleepDurationEntries = entries.filter((e) => e.sleepDuration !== undefined);
  const sleepQualityEntries = entries.filter((e) => e.sleepQuality !== undefined);
  let sleepInsights: SleepInsights | null = null;
  if (sleepDurationEntries.length >= 8 || sleepQualityEntries.length >= 8) {
    const optimal = sleepDurationEntries.filter((e) => e.sleepDuration === '7_8');
    const short = sleepDurationEntries.filter(
      (e) => e.sleepDuration === 'lt6' || e.sleepDuration === '6_7'
    );
    const hasDurationContrast = optimal.length >= 2 && short.length >= 2;
    const qEnergyRho =
      sleepQualityEntries.length >= 8
        ? spearmanRho(
            sleepQualityEntries.map((e) => e.sleepQuality!),
            sleepQualityEntries.map((e) => e.energy)
          )
        : null;
    const qMoodRho =
      sleepQualityEntries.length >= 8
        ? spearmanRho(
            sleepQualityEntries.map((e) => e.sleepQuality!),
            sleepQualityEntries.map((e) => e.mood)
          )
        : null;

    if (hasDurationContrast || qEnergyRho !== null || qMoodRho !== null) {
      sleepInsights = {
        sampleSize: Math.max(sleepDurationEntries.length, sleepQualityEntries.length),
        optimalSleepEnergyAvg: hasDurationContrast
          ? round1(mean(optimal.map((e) => e.energy))!)
          : null,
        shortSleepEnergyAvg: hasDurationContrast
          ? round1(mean(short.map((e) => e.energy))!)
          : null,
        optimalSleepDays: optimal.length,
        shortSleepDays: short.length,
        qualityEnergyRho: qEnergyRho !== null ? round2(qEnergyRho) : null,
        qualityMoodRho: qMoodRho !== null ? round2(qMoodRho) : null,
      };
    }
  }

  // 8. Company level & subjective loneliness (n >= 8 or >= 2 lonely & >= 2 not lonely)
  const companyEntries = entries.filter((e) => e.companyLevel !== undefined);
  const lonelyEntries = entries.filter((e) => e.feltLonely === true);
  const notLonelyEntries = entries.filter((e) => e.feltLonely === false);
  const companyMoodRho =
    companyEntries.length >= 8
      ? spearmanRho(
          companyEntries.map((e) => e.companyLevel!),
          companyEntries.map((e) => e.mood)
        )
      : null;
  const hasLonelyContrast = lonelyEntries.length >= 2 && notLonelyEntries.length >= 2;
  const companyInsights: CompanyInsights | null =
    companyMoodRho !== null || hasLonelyContrast
      ? {
          companySampleSize: companyEntries.length,
          companyMoodRho: companyMoodRho !== null ? round2(companyMoodRho) : null,
          lonelyWellbeingAvg: hasLonelyContrast
            ? round1(mean(lonelyEntries.map((e) => e.wellbeing))!)
            : null,
          notLonelyWellbeingAvg: hasLonelyContrast
            ? round1(mean(notLonelyEntries.map((e) => e.wellbeing))!)
            : null,
          lonelyDaysCount: lonelyEntries.length,
          notLonelyDaysCount: notLonelyEntries.length,
        }
      : null;

  // 9. Social media passive usage (< 1h vs >= 1h, n >= 8)
  const smEntries = entries.filter((e) => e.socialMediaUsage !== undefined);
  const smLow = smEntries.filter((e) => e.socialMediaUsage === 'lt1h');
  const smHigher = smEntries.filter(
    (e) => e.socialMediaUsage === '1_2h' || e.socialMediaUsage === 'gt2h'
  );
  const socialMediaInsights: SocialMediaInsights | null =
    smEntries.length >= 8 && smLow.length >= 2 && smHigher.length >= 2
      ? {
          lowUsageWellbeingAvg: round1(mean(smLow.map((e) => e.wellbeing))!),
          higherUsageWellbeingAvg: round1(mean(smHigher.map((e) => e.wellbeing))!),
          lowCount: smLow.length,
          higherCount: smHigher.length,
        }
      : null;

  // 10. Daily activity associations (n >= 10, >= 3 done & >= 3 not done)
  const activityAssociations: ActivityAssociationItem[] = [];
  if (entries.length >= 10) {
    const seenActIds = new Set<string>();
    for (const e of entries) {
      for (const id of e.activityIds) seenActIds.add(id);
    }
    for (const actId of seenActIds) {
      const meta = resolveActivityMeta(actId, activityCatalog, activityHistory);
      if (!meta) continue;
      const done = entries.filter((e) => e.activityIds.includes(actId));
      const notDone = entries.filter((e) => !e.activityIds.includes(actId));
      if (done.length < 3 || notDone.length < 3) continue;
      const x = entries.map((e) => (e.activityIds.includes(actId) ? 1 : 0));
      const y = entries.map((e) => e.wellbeing);
      const rho = spearmanRho(x, y);
      activityAssociations.push({
        activityId: actId,
        label: meta.label,
        category: meta.category,
        doneCount: done.length,
        notDoneCount: notDone.length,
        wellbeingDiff: round2(
          mean(done.map((e) => e.wellbeing))! - mean(notDone.map((e) => e.wellbeing))!
        ),
        moodDiff: round2(mean(done.map((e) => e.mood))! - mean(notDone.map((e) => e.mood))!),
        energyDiff: round2(
          mean(done.map((e) => e.energy))! - mean(notDone.map((e) => e.energy))!
        ),
        spearmanRho: rho !== null ? round2(rho) : null,
      });
    }
    activityAssociations.sort((a, b) => b.wellbeingDiff - a.wellbeingDiff);
  }

  const unlockedCount = [
    rollingTrend.length > 0,
    stability !== null,
    habitAssociations.length > 0,
    laggedAssociations.length > 0,
    sleepInsights !== null,
    companyInsights !== null,
    socialMediaInsights !== null,
    activityAssociations.length > 0,
    weekdayProfile !== null,
    assessmentComparison !== null,
  ].filter(Boolean).length;

  return {
    rollingTrend,
    stability,
    habitAssociations,
    laggedAssociations,
    sleepInsights,
    companyInsights,
    socialMediaInsights,
    activityAssociations: activityAssociations.slice(0, 6),
    weekdayProfile,
    assessmentComparison,
    unlockedCount,
  };
}

// --- Horizon 3: Several Months+ (3-12+ months) ---

export interface MonthlySummaryPoint {
  monthKey: string;
  label: string;
  count: number;
  wellbeingMean: number;
  wellbeingQ25: number;
  wellbeingQ75: number;
  moodMean: number;
  energyMean: number;
}

export interface DoseResponseBucket {
  habitCount: number;
  daysCount: number;
  wellbeingMean: number;
  wellbeingMedian: number;
}

export interface PillarImpactItem {
  pillarId: PillarId;
  pillarName: string;
  doneDays: number;
  wellbeingWithPillar: number;
  wellbeingWithoutPillar: number;
  diff: number;
}

export interface LexicalKeywordItem {
  word: string;
  count: number;
}

export interface ActivityCategoryImpactItem {
  category: ActivityCategoryId;
  label: string;
  doneDays: number;
  diff: number;
}

export interface ContextTagImpactItem {
  tag: DailyContextTag;
  label: string;
  daysCount: number;
  wellbeingDiff: number;
}

export interface Horizon3Insights {
  monthlySeries: MonthlySummaryPoint[];
  longTermSlopePerMonth: number | null;
  resilience: {
    episodesCount: number;
    medianRecoveryDays: number;
  } | null;
  moodEnergyCoupling: {
    spearmanRho: number;
    sampleSize: number;
  } | null;
  doseResponse: DoseResponseBucket[] | null;
  pillarImpacts: PillarImpactItem[];
  activityCategoryImpacts: ActivityCategoryImpactItem[];
  contextTagImpacts: ContextTagImpactItem[];
  lexicalThemes: {
    totalNotesCount: number;
    highDaysKeywords: LexicalKeywordItem[];
    lowDaysKeywords: LexicalKeywordItem[];
  } | null;
  unlockedCount: number;
}

const MONTHS_SHORT_CA = [
  'gen.',
  'febr.',
  'març',
  'abr.',
  'maig',
  'juny',
  'jul.',
  'ag.',
  'set.',
  'oct.',
  'nov.',
  'des.',
];

function formatMonthKeyCa(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return `${MONTHS_SHORT_CA[(month || 1) - 1]} ${String(year).slice(2)}`;
}

const CATALAN_STOPWORDS = new Set([
  'el', 'la', 'els', 'les', 'un', 'una', 'uns', 'unes', 'de', 'del', 'dels', 'a', 'al', 'als',
  'en', 'per', 'pel', 'pels', 'amb', 'sense', 'que', 'qui', 'com', 'mes', 'més', 'molt', 'molta',
  'molts', 'moltes', 'poc', 'poca', 'pocs', 'poques', 'tot', 'tota', 'tots', 'totes', 'avui',
  'ahir', 'dema', 'demà', 'dia', 'dies', 'estat', 'fet', 'feta', 'fer', 'he', 'ha', 'hem', 'han',
  'va', 'vam', 'van', 'ser', 'estar', 'soc', 'sóc', 'estic', 'esta', 'està', 'era', 'eren', 'pero',
  'però', 'perque', 'perquè', 'tambe', 'també', 'ja', 'no', 'si', 'sí', 'hi', 'ho', 'em', 'et',
  'es', 'ens', 'us', 'li', 'els', 'meu', 'meva', 'teu', 'teva', 'seu', 'seva', 'aquest', 'aquesta',
  'aquests', 'aquestes', 'aixo', 'això', 'allo', 'allò', 'quan', 'on', 'fins', 'despres', 'després',
  'abans', 'mica', 'bastant', 'forca', 'força', 'cosa', 'coses', 'ara', 'sempre', 'mai', 'nomes',
  'només', 'sobre', 'entre', 'cap', 'una', 'molt', 'bo', 'bona', 'bon', 'bé', 'be', 'mal', 'dolent',
  'poc', 'una', 'amb', 'dins', 'fora', 'cap', 'com', 'mes', 'tinc', 'tingut', 'poder', 'pogut',
  'voler', 'haver', 'fer-ho', 'estat', 'una', 'que', 'per', 'los', 'las', 'con', 'por', 'para',
  'muy', 'pero', 'como', 'todo', 'toda', 'hoy', 'dia', 'the', 'and', 'for', 'with', 'that', 'this',
]);

export function extractCatalanKeywords(notes: string[], limit = 6): LexicalKeywordItem[] {
  const counts = new Map<string, number>();

  for (const note of notes) {
    const cleaned = note
      .toLowerCase()
      .replace(/[.,;:!?()[\]«»"'“”/\\—–-]/g, ' ')
      .split(/\s+/);

    const uniqueInNote = new Set<string>();
    for (let rawToken of cleaned) {
      // Strip Catalan elisions like l', d', s', n', m', t'
      rawToken = rawToken.replace(/^[ldsnmt]['’]/, '');
      if (rawToken.length < 3) continue;
      if (/^\d+$/.test(rawToken)) continue;
      if (CATALAN_STOPWORDS.has(rawToken)) continue;
      uniqueInNote.add(rawToken);
    }

    for (const token of uniqueInNote) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

export function computeHorizon3Insights(
  checkIns: Record<string, DailyCheckIn>,
  activeHabits: ActiveHabit[],
  habitHistory?: Record<string, ArchivedHabitInfo>,
  activityCatalog?: DailyActivityOption[],
  activityHistory?: Record<string, DailyActivityOption>
): Horizon3Insights {
  const entries = getSortedEntries(checkIns);

  // 1. Monthly series & Theil-Sen slope (>= 3 months with >= 5 days each)
  const monthGroups = new Map<string, NormalizedEntry[]>();
  for (const e of entries) {
    const list = monthGroups.get(e.monthKey) ?? [];
    list.push(e);
    monthGroups.set(e.monthKey, list);
  }

  const validMonths = Array.from(monthGroups.entries())
    .filter(([, list]) => list.length >= 5)
    .sort(([m1], [m2]) => m1.localeCompare(m2));

  const monthlySeries: MonthlySummaryPoint[] =
    validMonths.length >= 3
      ? validMonths.map(([monthKey, list]) => {
          const wb = list.map((e) => e.wellbeing);
          const q = iqr(wb);
          const m = mean(wb)!;
          return {
            monthKey,
            label: formatMonthKeyCa(monthKey),
            count: list.length,
            wellbeingMean: round2(m),
            wellbeingQ25: round2(q ? q.q25 : m),
            wellbeingQ75: round2(q ? q.q75 : m),
            moodMean: round2(mean(list.map((e) => e.mood))!),
            energyMean: round2(mean(list.map((e) => e.energy))!),
          };
        })
      : [];

  const slopeRaw =
    monthlySeries.length >= 3
      ? theilSenSlope(monthlySeries.map((pt, idx) => ({ x: idx, y: pt.wellbeingMean })))
      : null;
  const longTermSlopePerMonth = slopeRaw !== null ? round2(slopeRaw) : null;

  // 2. Resilience: median calendar days to recover to >= 3.5 after a low day (<= 2)
  const recoveryDurations: number[] = [];
  let idx = 0;
  while (idx < entries.length) {
    if (entries[idx].wellbeing <= 2) {
      const startDate = parseLocalDateKey(entries[idx].date);
      let recoveredAt = -1;
      for (let j = idx + 1; j < entries.length; j++) {
        const diffDays = Math.round(
          (parseLocalDateKey(entries[j].date).getTime() - startDate.getTime()) /
            (24 * 60 * 60 * 1000)
        );
        if (diffDays > 14) break; // Ignore stale gaps > 2 weeks
        if (entries[j].wellbeing >= 3.5) {
          recoveryDurations.push(Math.max(1, diffDays));
          recoveredAt = j;
          break;
        }
      }
      idx = recoveredAt !== -1 ? recoveredAt + 1 : idx + 1;
    } else {
      idx++;
    }
  }

  const resilience =
    recoveryDurations.length >= 4
      ? {
          episodesCount: recoveryDurations.length,
          medianRecoveryDays: round1(median(recoveryDurations)!),
        }
      : null;

  // 3. Mood <-> Energy coupling (n >= 45)
  let moodEnergyCoupling: Horizon3Insights['moodEnergyCoupling'] = null;
  if (entries.length >= 45) {
    const rho = spearmanRho(
      entries.map((e) => e.mood),
      entries.map((e) => e.energy)
    );
    if (rho !== null) {
      moodEnergyCoupling = {
        spearmanRho: round2(rho),
        sampleSize: entries.length,
      };
    }
  }

  // 4. Dose-response (0, 1, 2, 3 habits completed, n >= 60)
  let doseResponse: DoseResponseBucket[] | null = null;
  if (entries.length >= 60) {
    const buckets: DoseResponseBucket[] = [];
    for (let count = 0; count <= 3; count++) {
      const matching = entries.filter((e) =>
        count === 3 ? e.completedHabitIds.length >= 3 : e.completedHabitIds.length === count
      );
      if (matching.length >= 5) {
        const wb = matching.map((e) => e.wellbeing);
        buckets.push({
          habitCount: count,
          daysCount: matching.length,
          wellbeingMean: round2(mean(wb)!),
          wellbeingMedian: round1(median(wb)!),
        });
      }
    }
    if (buckets.length >= 2) {
      doseResponse = buckets;
    }
  }

  // 5. Pillar-level impact (n >= 60)
  const pillarImpacts: PillarImpactItem[] = [];
  if (entries.length >= 60) {
    for (const pillar of WELLBEING_PILLARS) {
      const withPillar: NormalizedEntry[] = [];
      const withoutPillar: NormalizedEntry[] = [];
      for (const e of entries) {
        const hasPillarHabit = e.completedHabitIds.some((id) => {
          const meta = resolveHabitMeta(id, activeHabits, habitHistory);
          return meta ? FACTORS_BY_ID[meta.factorId].pillarId === pillar.id : false;
        });
        if (hasPillarHabit) withPillar.push(e);
        else withoutPillar.push(e);
      }
      if (withPillar.length >= 8 && withoutPillar.length >= 8) {
        const avgWith = mean(withPillar.map((e) => e.wellbeing))!;
        const avgWithout = mean(withoutPillar.map((e) => e.wellbeing))!;
        pillarImpacts.push({
          pillarId: pillar.id,
          pillarName: PILLARS_BY_ID[pillar.id].name,
          doneDays: withPillar.length,
          wellbeingWithPillar: round2(avgWith),
          wellbeingWithoutPillar: round2(avgWithout),
          diff: round2(avgWith - avgWithout),
        });
      }
    }
    pillarImpacts.sort((a, b) => b.diff - a.diff);
  }

  // 6. Local Catalan lexical themes on reflection/gratitude notes (>= 15 notes total)
  const notedEntries = entries.filter((e) => e.hasNote);
  let lexicalThemes: Horizon3Insights['lexicalThemes'] = null;
  if (notedEntries.length >= 15) {
    const highNotes = notedEntries.filter((e) => e.wellbeing >= 4).map((e) => e.note);
    const lowNotes = notedEntries.filter((e) => e.wellbeing <= 2.5).map((e) => e.note);
    const highDaysKeywords = extractCatalanKeywords(highNotes, 6);
    const lowDaysKeywords = extractCatalanKeywords(lowNotes, 6);
    if (highDaysKeywords.length > 0 || lowDaysKeywords.length > 0) {
      lexicalThemes = {
        totalNotesCount: notedEntries.length,
        highDaysKeywords,
        lowDaysKeywords,
      };
    }
  }

  // 7. Activity category impacts (A casa, Ciutat, Activitat) when >= 20 days have activities
  const entriesWithActs = entries.filter((e) => e.activityIds.length > 0);
  const activityCategoryImpacts: ActivityCategoryImpactItem[] = [];
  if (entriesWithActs.length >= 20) {
    for (const cat of ACTIVITY_CATEGORIES) {
      const withCat = entries.filter((e) =>
        e.activityIds.some(
          (id) => resolveActivityMeta(id, activityCatalog, activityHistory)?.category === cat.id
        )
      );
      const withoutCat = entries.filter(
        (e) =>
          !e.activityIds.some(
            (id) => resolveActivityMeta(id, activityCatalog, activityHistory)?.category === cat.id
          )
      );
      if (withCat.length >= 4 && withoutCat.length >= 4) {
        activityCategoryImpacts.push({
          category: cat.id,
          label: cat.label,
          doneDays: withCat.length,
          diff: round2(
            mean(withCat.map((e) => e.wellbeing))! - mean(withoutCat.map((e) => e.wellbeing))!
          ),
        });
      }
    }
    activityCategoryImpacts.sort((a, b) => b.diff - a.diff);
  }

  // 8. External context tag impacts (when >= 3 days with tag and >= 5 without)
  const contextTagImpacts: ContextTagImpactItem[] = [];
  for (const opt of DAILY_CONTEXT_OPTIONS) {
    const withTag = entries.filter((e) => e.contextTags.includes(opt.id));
    const withoutTag = entries.filter((e) => !e.contextTags.includes(opt.id));
    if (withTag.length >= 3 && withoutTag.length >= 5) {
      contextTagImpacts.push({
        tag: opt.id,
        label: opt.label,
        daysCount: withTag.length,
        wellbeingDiff: round2(
          mean(withTag.map((e) => e.wellbeing))! - mean(withoutTag.map((e) => e.wellbeing))!
        ),
      });
    }
  }

  const unlockedCount = [
    monthlySeries.length >= 3,
    resilience !== null,
    moodEnergyCoupling !== null,
    doseResponse !== null,
    pillarImpacts.length > 0,
    activityCategoryImpacts.length > 0,
    contextTagImpacts.length > 0,
    lexicalThemes !== null,
  ].filter(Boolean).length;

  return {
    monthlySeries,
    longTermSlopePerMonth,
    resilience,
    moodEnergyCoupling,
    doseResponse,
    pillarImpacts,
    activityCategoryImpacts,
    contextTagImpacts,
    lexicalThemes,
    unlockedCount,
  };
}

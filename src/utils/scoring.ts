import { WELLBEING_FACTORS, WELLBEING_PILLARS } from '../data/wellbeingEvidence';
import type {
  DailyCheckIn,
  FactorId,
  PillarId,
  WellbeingFactor,
} from '../types/wellbeing';
import { getRecentDateKeys } from './dates';

export interface PillarScoreSummary {
  pillarId: PillarId;
  average: number;
  factorCount: number;
}

export interface AssessmentAnalysis {
  overallAverage: number;
  pillarSummaries: PillarScoreSummary[];
  /** Top 2 areas with most room for improvement (lowest scores; ties broken by evidence weight) */
  priorityAreas: WellbeingFactor[];
  /** Strongest areas (highest scores, at least >= 3.5 or top 2) */
  strengths: WellbeingFactor[];
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 3;
  return Math.min(5, Math.max(1, Math.round(value)));
}

export function analyzeAssessment(scores: Record<FactorId, number>): AssessmentAnalysis {
  const factorEntries = WELLBEING_FACTORS.map((factor) => ({
    factor,
    score: clampScore(scores[factor.id] ?? 3),
  }));

  const overallAverage =
    Math.round(
      (factorEntries.reduce((sum, item) => sum + item.score, 0) / factorEntries.length) * 10
    ) / 10;

  const pillarSummaries: PillarScoreSummary[] = WELLBEING_PILLARS.map((pillar) => {
    const pillarFactors = factorEntries.filter((e) => e.factor.pillarId === pillar.id);
    const avg =
      pillarFactors.reduce((sum, item) => sum + item.score, 0) / Math.max(1, pillarFactors.length);
    return {
      pillarId: pillar.id,
      average: Math.round(avg * 10) / 10,
      factorCount: pillarFactors.length,
    };
  });

  // Priority areas: lowest score first; ties broken by higher evidencePriorityRank from the report
  const sortedForPriority = [...factorEntries].sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    return b.factor.evidencePriorityRank - a.factor.evidencePriorityRank;
  });

  const priorityAreas = sortedForPriority.slice(0, 2).map((e) => e.factor);
  const priorityIds = new Set(priorityAreas.map((f) => f.id));

  // Strengths: highest score first, excluding priority areas unless all scores are identical
  const sortedForStrengths = [...factorEntries]
    .filter((e) => !priorityIds.has(e.factor.id))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.factor.evidencePriorityRank - a.factor.evidencePriorityRank;
    });

  const strengths = sortedForStrengths.slice(0, 2).map((e) => e.factor);

  return {
    overallAverage,
    pillarSummaries,
    priorityAreas,
    strengths,
  };
}

export interface ProgressDayPoint {
  date: string;
  hasCheckIn: boolean;
  mood: number | null;
  energy: number | null;
  wellbeingIndex: number | null;
  completedHabitsCount: number;
  note: string;
}

export interface ProgressSummary {
  days: ProgressDayPoint[];
  loggedDaysCount: number;
  daysWithHabitsCount: number;
  averageWellbeing: number | null;
  averageMood: number | null;
  averageEnergy: number | null;
  /** Descriptive comparison only shown when enough data exists (at least 2 days in each bucket) */
  wellbeingWithHabitsAvg: number | null;
  wellbeingWithoutHabitsAvg: number | null;
}

export function buildProgressSummary(
  checkIns: Record<string, DailyCheckIn>,
  rangeDays: 7 | 30,
  referenceDate: Date = new Date()
): ProgressSummary {
  const dateKeys = getRecentDateKeys(rangeDays, referenceDate);

  const days: ProgressDayPoint[] = dateKeys.map((date) => {
    const entry = checkIns[date];
    if (!entry) {
      return {
        date,
        hasCheckIn: false,
        mood: null,
        energy: null,
        wellbeingIndex: null,
        completedHabitsCount: 0,
        note: '',
      };
    }

    const mood = clampScore(entry.mood);
    const energy = clampScore(entry.energy);
    const wellbeingIndex = Math.round(((mood + energy) / 2) * 10) / 10;

    return {
      date,
      hasCheckIn: true,
      mood,
      energy,
      wellbeingIndex,
      completedHabitsCount: entry.completedHabitIds.length,
      note: entry.note || '',
    };
  });

  const logged = days.filter((d) => d.hasCheckIn);
  const loggedDaysCount = logged.length;
  const daysWithHabitsCount = logged.filter((d) => d.completedHabitsCount > 0).length;

  const avg = (values: number[]): number | null => {
    if (values.length === 0) return null;
    return Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10;
  };

  const averageWellbeing = avg(logged.map((d) => d.wellbeingIndex ?? 0));
  const averageMood = avg(logged.map((d) => d.mood ?? 0));
  const averageEnergy = avg(logged.map((d) => d.energy ?? 0));

  const withHabits = logged.filter((d) => d.completedHabitsCount > 0);
  const withoutHabits = logged.filter((d) => d.completedHabitsCount === 0);

  const wellbeingWithHabitsAvg =
    withHabits.length >= 2 && withoutHabits.length >= 2
      ? avg(withHabits.map((d) => d.wellbeingIndex ?? 0))
      : null;

  const wellbeingWithoutHabitsAvg =
    withHabits.length >= 2 && withoutHabits.length >= 2
      ? avg(withoutHabits.map((d) => d.wellbeingIndex ?? 0))
      : null;

  return {
    days,
    loggedDaysCount,
    daysWithHabitsCount,
    averageWellbeing,
    averageMood,
    averageEnergy,
    wellbeingWithHabitsAvg,
    wellbeingWithoutHabitsAvg,
  };
}

import { describe, expect, it } from 'vitest';
import type { ActiveHabit, DailyCheckIn } from '../../types/wellbeing';
import {
  computeHorizon1Insights,
  computeHorizon2Insights,
  computeHorizon3Insights,
  extractCatalanKeywords,
  iqr,
  median,
  spearmanRho,
  theilSenSlope,
} from '../analytics';

function makeDateKey(startYear: number, startMonthZeroIdx: number, startDay: number, offset: number): string {
  const d = new Date(startYear, startMonthZeroIdx, startDay + offset, 12, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('core non-parametric statistics', () => {
  it('computes median, IQR, Spearman rho, and Theil-Sen slope accurately', () => {
    expect(median([1, 2, 3, 4, 5])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(iqr([1, 2, 3, 4, 5])?.iqr).toBe(2);

    expect(spearmanRho([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])).toBeCloseTo(1, 5);
    expect(spearmanRho([1, 2, 3, 4, 5], [10, 8, 6, 4, 2])).toBeCloseTo(-1, 5);
    // Zero variance returns null instead of NaN
    expect(spearmanRho([3, 3, 3, 3], [1, 2, 3, 4])).toBeNull();

    expect(
      theilSenSlope([
        { x: 0, y: 2 },
        { x: 1, y: 2.5 },
        { x: 2, y: 3 },
      ])
    ).toBeCloseTo(0.5, 5);
  });
});

describe('3-horizon progressive analytics', () => {
  const habits: ActiveHabit[] = [
    {
      id: 'h-sleep',
      factorId: 'son_reparador',
      title: 'Dormir 7–8 hores',
      cue: '',
      createdAt: '2026-09-01T09:00:00Z',
    },
    {
      id: 'h-walk',
      factorId: 'activitat_fisica',
      title: 'Caminar 15 minuts',
      cue: '',
      createdAt: '2026-09-01T09:00:00Z',
    },
  ];

  it('respects minimum thresholds and stays locked with too few days', () => {
    const checkIns: Record<string, DailyCheckIn> = {
      '2026-12-20': {
        date: '2026-12-20',
        mood: 4,
        energy: 3,
        completedHabitIds: ['h-sleep'],
        note: 'Passeig pel parc',
        updatedAt: '2026-12-20T20:00:00Z',
      },
      '2026-12-21': {
        date: '2026-12-21',
        mood: 3,
        energy: 4,
        completedHabitIds: [],
        note: '',
        updatedAt: '2026-12-21T20:00:00Z',
      },
    };

    const h1 = computeHorizon1Insights(checkIns, habits);
    const h2 = computeHorizon2Insights(checkIns, habits);
    const h3 = computeHorizon3Insights(checkIns, habits);

    expect(h1.unlocked).toBe(false);
    expect(h1.moodBaseline).toBeNull();
    expect(h2.unlockedCount).toBe(0);
    expect(h3.unlockedCount).toBe(0);
  });

  it('detects next-day (t -> t+1) sleep-to-energy lag strictly on consecutive days', () => {
    const checkIns: Record<string, DailyCheckIn> = {};
    // 16 consecutive days: whenever h-sleep is done on day t (even days), day t+1 has energy 5; otherwise 2
    for (let i = 0; i < 16; i++) {
      const date = makeDateKey(2026, 10, 1, i);
      const prevSleptWell = i > 0 && (i - 1) % 2 === 0;
      const sleepTonight = i % 2 === 0;
      checkIns[date] = {
        date,
        mood: 3,
        energy: prevSleptWell ? 5 : 2,
        completedHabitIds: sleepTonight ? ['h-sleep'] : [],
        note: '',
        updatedAt: `${date}T20:00:00Z`,
      };
    }

    const h2 = computeHorizon2Insights(checkIns, habits);
    const sleepLag = h2.laggedAssociations.find((item) => item.habitId === 'h-sleep');

    expect(sleepLag).toBeDefined();
    expect(sleepLag!.nextDayEnergyDiff).toBeGreaterThan(2.5);
    expect(sleepLag!.nextDayEnergyRho).toBeCloseTo(1, 2);
  });

  it('unlocks Horizon 3 monthly series, resilience, coupling, dose-response, and Catalan keywords across 95 days', () => {
    const checkIns: Record<string, DailyCheckIn> = {};
    for (let i = 0; i < 95; i++) {
      const date = makeDateKey(2026, 8, 1, i); // Sep, Oct, Nov, Dec 2026
      const isLow = i % 15 === 3;
      const doneHabits = isLow ? [] : i % 3 === 0 ? ['h-sleep', 'h-walk'] : ['h-sleep'];
      const mood = isLow ? 2 : i % 3 === 0 ? 5 : 4;
      const energy = isLow ? 2 : i % 3 === 0 ? 5 : 4;
      const note = isLow
        ? 'Molta feina i cansament acumulat'
        : i % 2 === 0
          ? "He anat a caminar pel parc amb la família i m'ha anat molt bé"
          : '';
      checkIns[date] = {
        date,
        mood,
        energy,
        completedHabitIds: doneHabits,
        note,
        updatedAt: `${date}T20:00:00Z`,
      };
    }

    const h3 = computeHorizon3Insights(checkIns, habits);

    expect(h3.monthlySeries.length).toBeGreaterThanOrEqual(3);
    expect(h3.resilience).not.toBeNull();
    expect(h3.resilience!.medianRecoveryDays).toBe(1);
    expect(h3.moodEnergyCoupling).not.toBeNull();
    expect(h3.moodEnergyCoupling!.spearmanRho).toBeCloseTo(1, 2);
    expect(h3.doseResponse).not.toBeNull();
    expect(h3.lexicalThemes).not.toBeNull();
    expect(h3.lexicalThemes!.highDaysKeywords.map((k) => k.word)).toContain('parc');
    expect(h3.lexicalThemes!.highDaysKeywords.map((k) => k.word)).toContain('família');
    expect(h3.lexicalThemes!.lowDaysKeywords.map((k) => k.word)).toContain('feina');
  });

  it('filters Catalan stopwords and elisions cleanly in local keyword extractor', () => {
    const keywords = extractCatalanKeywords([
      "Avui he sortit a caminar per l'avinguda i el parc",
      "M'ha agradat molt caminar pel parc amb amics",
      'Un cafè tranquil amb amics després de caminar',
    ]);
    const words = keywords.map((k) => k.word);
    expect(words).toContain('caminar');
    expect(words).toContain('parc');
    expect(words).toContain('amics');
    expect(words).not.toContain('avui');
    expect(words).not.toContain('amb');
    expect(words).not.toContain('molt');
  });

  it('computes weekly 120-min nature sum, sleep, company/loneliness, social media, and daily activities analytics', () => {
    const checkIns: Record<string, DailyCheckIn> = {};
    const refDate = new Date(2026, 11, 21, 12, 0, 0); // 2026-12-21
    for (let i = 0; i < 24; i++) {
      const date = makeDateKey(2026, 10, 28, i); // Nov 28 -> Dec 21 (24 days)
      const goodDay = i % 2 === 0;
      checkIns[date] = {
        date,
        mood: goodDay ? 5 : 2,
        energy: goodDay ? 5 : 2,
        stress: goodDay ? 1 : 4,
        meaning: goodDay ? 5 : 2,
        sleepDuration: goodDay ? '7_8' : 'lt6',
        sleepQuality: goodDay ? 5 : 2,
        companyLevel: goodDay ? 4 : 1,
        feltLonely: !goodDay,
        activityIds: goodDay ? ['act-passejar', 'ciutat-quedades-amics'] : ['casa-ordinador'],
        natureMinutes: i >= 17 ? 30 : 15, // last 7 days: 7 * 30 = 210 >= 120
        socialMediaUsage: goodDay ? 'lt1h' : 'gt2h',
        contextTags: goodDay ? ['descans_festiu'] : ['feina_intensa'],
        completedHabitIds: [],
        note: '',
        updatedAt: `${date}T20:00:00Z`,
      };
    }

    const h1 = computeHorizon1Insights(checkIns, habits, refDate);
    expect(h1.stressBaseline?.mean).toBe(2.5);
    expect(h1.meaningBaseline?.mean).toBe(3.5);
    expect(h1.weeklyNatureSummary?.totalMinutes).toBe(210);
    expect(h1.weeklyNatureSummary?.reachedTarget).toBe(true);

    const h2 = computeHorizon2Insights(checkIns, habits);
    expect(h2.sleepInsights?.optimalSleepEnergyAvg).toBe(5);
    expect(h2.sleepInsights?.shortSleepEnergyAvg).toBe(2);
    expect(h2.sleepInsights?.qualityEnergyRho).toBeCloseTo(1, 2);
    expect(h2.companyInsights?.companyMoodRho).toBeCloseTo(1, 2);
    expect(h2.companyInsights?.notLonelyWellbeingAvg).toBe(5);
    expect(h2.companyInsights?.lonelyWellbeingAvg).toBe(2);
    expect(h2.socialMediaInsights?.lowUsageWellbeingAvg).toBe(5);
    expect(h2.socialMediaInsights?.higherUsageWellbeingAvg).toBe(2);
    expect(h2.activityAssociations[0].activityId).toBe('act-passejar');
    expect(h2.activityAssociations[0].wellbeingDiff).toBe(3);

    const h3 = computeHorizon3Insights(checkIns, habits);
    expect(h3.activityCategoryImpacts.find((c) => c.category === 'activitat')?.diff).toBe(3);
    expect(h3.contextTagImpacts.find((c) => c.tag === 'feina_intensa')?.wellbeingDiff).toBe(-3);
  });
});

import { describe, expect, it } from 'vitest';
import type { DailyCheckIn, FactorId } from '../../types/wellbeing';
import { analyzeAssessment, buildProgressSummary, clampScore } from '../scoring';

function makeScores(overrides: Partial<Record<FactorId, number>> = {}): Record<FactorId, number> {
  return {
    vincles_suport: 4,
    interaccions_apats: 4,
    son_reparador: 4,
    activitat_fisica: 4,
    alimentacio_mediterrania: 4,
    gratitud_psicologia: 4,
    sentit_aprenentatge: 4,
    natura_espais_verds: 4,
    us_conscient_xarxes: 4,
    ...overrides,
  };
}

describe('scoring logic', () => {
  it('clamps out-of-range scores between 1 and 5', () => {
    expect(clampScore(0)).toBe(1);
    expect(clampScore(7)).toBe(5);
    expect(clampScore(3.6)).toBe(4);
    expect(clampScore(Number.NaN)).toBe(3);
  });

  it('identifies the 2 lowest scoring factors as priority areas and highest as strengths', () => {
    const scores = makeScores({
      son_reparador: 1,
      natura_espais_verds: 2,
      vincles_suport: 5,
      activitat_fisica: 5,
    });

    const result = analyzeAssessment(scores);

    expect(result.priorityAreas.map((f) => f.id)).toEqual([
      'son_reparador',
      'natura_espais_verds',
    ]);
    expect(result.strengths.map((f) => f.id)).toEqual([
      'vincles_suport',
      'activitat_fisica',
    ]);
    expect(result.pillarSummaries).toHaveLength(4);
  });

  it('breaks ties in priority areas using the evidence hierarchy from the report', () => {
    const scores = makeScores({
      vincles_suport: 2,
      us_conscient_xarxes: 2,
      son_reparador: 2,
    });

    const result = analyzeAssessment(scores);

    // Relationships (rank 9) and sleep (rank 7) rank ahead of social media (rank 1) on tie
    expect(result.priorityAreas.map((f) => f.id)).toEqual([
      'vincles_suport',
      'son_reparador',
    ]);
  });

  it('builds 7-day progress summary without penalizing skipped days and computes descriptive comparison', () => {
    const refDate = new Date(2026, 11, 21, 12, 0, 0); // 2026-12-21
    const checkIns: Record<string, DailyCheckIn> = {
      '2026-12-16': {
        date: '2026-12-16',
        mood: 2,
        energy: 2,
        completedHabitIds: [],
        note: 'Dia cansat',
        updatedAt: '2026-12-16T20:00:00Z',
      },
      '2026-12-17': {
        date: '2026-12-17',
        mood: 3,
        energy: 3,
        completedHabitIds: [],
        note: '',
        updatedAt: '2026-12-17T20:00:00Z',
      },
      '2026-12-19': {
        date: '2026-12-19',
        mood: 4,
        energy: 4,
        completedHabitIds: ['h1'],
        note: 'Passeig agradable',
        updatedAt: '2026-12-19T20:00:00Z',
      },
      '2026-12-21': {
        date: '2026-12-21',
        mood: 5,
        energy: 4,
        completedHabitIds: ['h1', 'h2'],
        note: 'Dinar compartit',
        updatedAt: '2026-12-21T20:00:00Z',
      },
    };

    const summary = buildProgressSummary(checkIns, 7, refDate);

    expect(summary.days).toHaveLength(7);
    expect(summary.loggedDaysCount).toBe(4);
    expect(summary.daysWithHabitsCount).toBe(2);
    expect(summary.averageWellbeing).toBe(3.4);
    expect(summary.wellbeingWithHabitsAvg).toBe(4.3);
    expect(summary.wellbeingWithoutHabitsAvg).toBe(2.5);
  });

  it('returns null descriptive comparison when there are fewer than 2 days per group', () => {
    const refDate = new Date(2026, 11, 21, 12, 0, 0);
    const checkIns: Record<string, DailyCheckIn> = {
      '2026-12-21': {
        date: '2026-12-21',
        mood: 4,
        energy: 4,
        completedHabitIds: ['h1'],
        note: '',
        updatedAt: '2026-12-21T20:00:00Z',
      },
    };

    const summary = buildProgressSummary(checkIns, 7, refDate);
    expect(summary.wellbeingWithHabitsAvg).toBeNull();
    expect(summary.wellbeingWithoutHabitsAvg).toBeNull();
  });
});

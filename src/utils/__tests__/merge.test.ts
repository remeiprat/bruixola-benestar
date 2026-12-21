import { describe, expect, it } from 'vitest';
import type { WellbeingAppState } from '../../types/wellbeing';
import { mergeAppStates, statesAreEqual } from '../merge';
import { createInitialState } from '../storage';

function makeScores(score: number) {
  return {
    vincles_suport: score,
    interaccions_apats: score,
    son_reparador: score,
    activitat_fisica: score,
    alimentacio_mediterrania: score,
    gratitud_psicologia: score,
    sentit_aprenentatge: score,
    natura_espais_verds: score,
    us_conscient_xarxes: score,
  };
}

describe('mergeAppStates', () => {
  it('restores remote profile cleanly onto a fresh device', () => {
    const freshLocal = createInitialState();
    const remote: WellbeingAppState = {
      schemaVersion: 1,
      onboardingCompleted: true,
      assessment: {
        completedAt: '2026-12-20T10:00:00.000Z',
        scores: makeScores(3),
      },
      activeHabits: [
        {
          id: 'h1',
          factorId: 'son_reparador',
          title: 'Dormir 7-8 hores',
          cue: 'Alarma',
          createdAt: '2026-12-20T10:05:00.000Z',
        },
      ],
      habitsUpdatedAt: '2026-12-20T10:05:00.000Z',
      checkIns: {
        '2026-12-20': {
          date: '2026-12-20',
          mood: 4,
          energy: 4,
          completedHabitIds: ['h1'],
          note: 'Bona nit',
          updatedAt: '2026-12-20T21:00:00.000Z',
        },
      },
    };

    const merged = mergeAppStates(freshLocal, remote);
    expect(statesAreEqual(merged, remote)).toBe(true);
  });

  it('merges check-ins from different days across mobile and desktop without losing either', () => {
    const mobile: WellbeingAppState = {
      schemaVersion: 1,
      onboardingCompleted: true,
      assessment: { completedAt: '2026-12-19T10:00:00.000Z', scores: makeScores(3) },
      activeHabits: [],
      checkIns: {
        '2026-12-21': {
          date: '2026-12-21',
          mood: 5,
          energy: 4,
          completedHabitIds: ['h1'],
          note: 'Des del mòbil',
          updatedAt: '2026-12-21T09:00:00.000Z',
        },
      },
    };

    const desktop: WellbeingAppState = {
      schemaVersion: 1,
      onboardingCompleted: true,
      assessment: { completedAt: '2026-12-19T10:00:00.000Z', scores: makeScores(3) },
      activeHabits: [],
      checkIns: {
        '2026-12-20': {
          date: '2026-12-20',
          mood: 3,
          energy: 3,
          completedHabitIds: [],
          note: 'Des de l’ordinador',
          updatedAt: '2026-12-20T20:00:00.000Z',
        },
      },
    };

    const merged = mergeAppStates(mobile, desktop);
    expect(Object.keys(merged.checkIns).sort()).toEqual(['2026-12-20', '2026-12-21']);
    expect(merged.checkIns['2026-12-20'].note).toBe('Des de l’ordinador');
    expect(merged.checkIns['2026-12-21'].note).toBe('Des del mòbil');
  });

  it('resolves same-day check-in conflict, assessment, and habits by newest timestamp', () => {
    const local: WellbeingAppState = {
      schemaVersion: 1,
      onboardingCompleted: true,
      assessment: { completedAt: '2026-12-21T12:00:00.000Z', scores: makeScores(4) },
      activeHabits: [
        {
          id: 'h-old',
          factorId: 'son_reparador',
          title: 'Antic',
          cue: '',
          createdAt: '2026-12-20T08:00:00.000Z',
        },
      ],
      habitsUpdatedAt: '2026-12-20T08:00:00.000Z',
      checkIns: {
        '2026-12-21': {
          date: '2026-12-21',
          mood: 3,
          energy: 3,
          completedHabitIds: [],
          note: 'Versió del matí',
          updatedAt: '2026-12-21T09:00:00.000Z',
        },
      },
    };

    const remote: WellbeingAppState = {
      schemaVersion: 1,
      onboardingCompleted: true,
      assessment: { completedAt: '2026-12-19T12:00:00.000Z', scores: makeScores(2) },
      activeHabits: [
        {
          id: 'h-new',
          factorId: 'vincles_suport',
          title: 'Nou',
          cue: '',
          createdAt: '2026-12-21T11:00:00.000Z',
        },
      ],
      habitsUpdatedAt: '2026-12-21T11:00:00.000Z',
      checkIns: {
        '2026-12-21': {
          date: '2026-12-21',
          mood: 5,
          energy: 4,
          completedHabitIds: ['h-new'],
          note: 'Versió del vespre',
          updatedAt: '2026-12-21T21:00:00.000Z',
        },
      },
    };

    const merged = mergeAppStates(local, remote);
    // Assessment from local is newer
    expect(merged.assessment?.scores.son_reparador).toBe(4);
    // Habits from remote are newer
    expect(merged.activeHabits.map((h) => h.id)).toEqual(['h-new']);
    // Same-day check-in from remote is newer
    expect(merged.checkIns['2026-12-21'].note).toBe('Versió del vespre');
    expect(merged.checkIns['2026-12-21'].mood).toBe(5);
  });
});

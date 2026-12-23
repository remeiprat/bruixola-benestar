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

  it('merges reminder settings by newest updatedAt timestamp', () => {
    const local: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      reminders: {
        daily: {
          enabled: true,
          daysOfWeek: [1, 2, 3, 4, 5],
          time: '20:00',
          message: 'Local antic',
        },
        weekly: { enabled: false, dayOfWeek: 0, time: '19:00', message: 'Setmanal' },
        browserNotificationsEnabled: false,
        updatedAt: '2026-12-20T10:00:00.000Z',
      },
    };

    const remote: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      reminders: {
        daily: {
          enabled: true,
          daysOfWeek: [1, 3, 5],
          time: '21:15',
          message: 'Remot més recent',
        },
        weekly: { enabled: true, dayOfWeek: 0, time: '18:30', message: 'Revisió diumenge' },
        browserNotificationsEnabled: true,
        updatedAt: '2026-12-21T16:00:00.000Z',
      },
    };

    const merged = mergeAppStates(local, remote);
    expect(merged.reminders?.daily.time).toBe('21:15');
    expect(merged.reminders?.daily.message).toBe('Remot més recent');
    expect(merged.reminders?.weekly.enabled).toBe(true);
  });

  it('merges assessmentHistory chronologically and unions habitHistory archives', () => {
    const local: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      assessment: { completedAt: '2026-10-01T10:00:00.000Z', scores: makeScores(3) },
      assessmentHistory: [{ completedAt: '2026-10-01T10:00:00.000Z', scores: makeScores(3) }],
      habitHistory: {
        h1: { title: 'Caminar 15 min', factorId: 'activitat_fisica' },
      },
    };

    const remote: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      assessment: { completedAt: '2026-12-01T10:00:00.000Z', scores: makeScores(4) },
      assessmentHistory: [{ completedAt: '2026-12-01T10:00:00.000Z', scores: makeScores(4) }],
      habitHistory: {
        h2: { title: 'Dormir 7-8 h', factorId: 'son_reparador' },
      },
    };

    const merged = mergeAppStates(local, remote);
    expect(merged.assessmentHistory).toHaveLength(2);
    expect(merged.assessmentHistory?.[0].completedAt).toBe('2026-10-01T10:00:00.000Z');
    expect(merged.assessmentHistory?.[1].completedAt).toBe('2026-12-01T10:00:00.000Z');
    expect(merged.habitHistory?.h1?.title).toBe('Caminar 15 min');
    expect(merged.habitHistory?.h2?.title).toBe('Dormir 7-8 h');
  });

  it('merges custom activityCatalog by newest timestamp and preserves removed activities in activityHistory', () => {
    const local: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      activityCatalog: [{ id: 'a1', label: 'llegir', category: 'a_casa' }],
      activitiesUpdatedAt: '2026-12-20T10:00:00.000Z',
    };
    const remote: WellbeingAppState = {
      ...createInitialState(),
      onboardingCompleted: true,
      activityCatalog: [{ id: 'a2', label: 'tocar saxo', category: 'a_casa' }],
      activitiesUpdatedAt: '2026-12-22T10:00:00.000Z',
    };

    const merged = mergeAppStates(local, remote);
    expect(merged.activityCatalog?.map((a) => a.id)).toEqual(['a2']);
    expect(merged.activityHistory?.a1?.label).toBe('llegir');
    expect(merged.activityHistory?.a2?.label).toBe('tocar saxo');
  });
});

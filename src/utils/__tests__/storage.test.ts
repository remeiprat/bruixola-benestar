import { describe, expect, it } from 'vitest';
import type { WellbeingAppState } from '../../types/wellbeing';
import {
  clearDriveMetadata,
  clearState,
  createInitialDriveMetadata,
  createInitialState,
  loadDriveMetadata,
  loadState,
  parseAndValidateBackupJson,
  saveDriveMetadata,
  saveState,
  serializeBackupJson,
  type StorageAdapter,
} from '../storage';

function createMemoryStorage(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeSampleState(): WellbeingAppState {
  const assessment = {
    completedAt: '2026-12-21T10:00:00.000Z',
    scores: {
      vincles_suport: 3,
      interaccions_apats: 2,
      son_reparador: 2,
      activitat_fisica: 4,
      alimentacio_mediterrania: 4,
      gratitud_psicologia: 3,
      sentit_aprenentatge: 4,
      natura_espais_verds: 3,
      us_conscient_xarxes: 3,
    },
  };
  return {
    schemaVersion: 1,
    onboardingCompleted: true,
    assessment,
    assessmentHistory: [assessment],
    activeHabits: [
      {
        id: 'habit-1',
        templateId: 'son-pantalles',
        factorId: 'son_reparador',
        title: 'Deixar pantalles 20 minuts abans de dormir',
        cue: 'Carregar mòbil fora del llit',
        createdAt: '2026-12-21T10:05:00.000Z',
      },
    ],
    habitHistory: {
      'habit-1': {
        factorId: 'son_reparador',
        title: 'Deixar pantalles 20 minuts abans de dormir',
      },
    },
    habitsUpdatedAt: '2026-12-21T10:05:00.000Z',
    checkIns: {
      '2026-12-21': {
        date: '2026-12-21',
        mood: 4,
        energy: 3,
        stress: 2,
        meaning: 4,
        sleepDuration: '7_8',
        sleepQuality: 4,
        companyLevel: 4,
        feltLonely: false,
        activityIds: ['casa-llegir', 'act-passejar'],
        natureMinutes: 30,
        socialMediaUsage: 'lt1h',
        contextTags: ['descans_festiu'],
        completedHabitIds: ['habit-1'],
        note: 'Bona conversa al migdia',
        updatedAt: '2026-12-21T20:00:00.000Z',
      },
    },
  };
}

describe('local storage and JSON backup import/export', () => {
  it('saves, loads, and clears state cleanly', () => {
    const storage = createMemoryStorage();
    const state = makeSampleState();

    expect(saveState(state, storage)).toBe(true);
    const loaded = loadState(storage);
    expect(loaded).toEqual(state);

    clearState(storage);
    expect(loadState(storage)).toEqual(createInitialState());
  });

  it('round-trips backup JSON through export and import validation', () => {
    const state = makeSampleState();
    const json = serializeBackupJson(state);
    const parsed = parseAndValidateBackupJson(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state).toEqual(state);
    }
  });

  it('enforces the maximum of 3 active habits during import', () => {
    const state = makeSampleState();
    const raw = {
      ...state,
      activeHabits: [
        { id: 'h1', factorId: 'son_reparador', title: 'Hàbit 1', cue: '', createdAt: '2026-12-21' },
        { id: 'h2', factorId: 'activitat_fisica', title: 'Hàbit 2', cue: '', createdAt: '2026-12-21' },
        { id: 'h3', factorId: 'vincles_suport', title: 'Hàbit 3', cue: '', createdAt: '2026-12-21' },
        { id: 'h4', factorId: 'natura_espais_verds', title: 'Hàbit 4', cue: '', createdAt: '2026-12-21' },
      ],
    };

    const result = parseAndValidateBackupJson(JSON.stringify(raw));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.activeHabits).toHaveLength(3);
    }
  });

  it('rejects malformed JSON or incompatible schema versions', () => {
    expect(parseAndValidateBackupJson('').ok).toBe(false);
    expect(parseAndValidateBackupJson('{ invalid json').ok).toBe(false);
    expect(parseAndValidateBackupJson(JSON.stringify({ schemaVersion: 99 })).ok).toBe(false);
    expect(
      parseAndValidateBackupJson(
        JSON.stringify({
          schemaVersion: 1,
          assessment: { scores: { vincles_suport: 4 } },
        })
      ).ok
    ).toBe(false);
  });

  it('saves, loads, and clears Google Drive sync metadata cleanly', () => {
    const storage = createMemoryStorage();
    expect(loadDriveMetadata(storage)).toEqual(createInitialDriveMetadata());

    const meta = {
      enabled: true,
      fileId: 'drive-file-123',
      webViewLink: 'https://drive.google.com/file/d/drive-file-123/view',
      lastSyncedAt: '2026-12-21T15:00:00.000Z',
    };
    saveDriveMetadata(meta, storage);
    expect(loadDriveMetadata(storage)).toEqual(meta);

    clearDriveMetadata(storage);
    expect(loadDriveMetadata(storage)).toEqual(createInitialDriveMetadata());
  });
});

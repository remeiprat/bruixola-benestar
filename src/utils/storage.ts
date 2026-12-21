import { FACTORS_BY_ID, MAX_ACTIVE_HABITS, WELLBEING_FACTORS } from '../data/wellbeingEvidence';
import type {
  ActiveHabit,
  AnalyticsDisplayMode,
  ArchivedHabitInfo,
  AssessmentRecord,
  DailyCheckIn,
  DriveSyncMetadata,
  FactorId,
  WellbeingAppState,
} from '../types/wellbeing';
import { sanitizeReminderSettings } from './reminders';
import { clampScore } from './scoring';

export const STORAGE_KEY = 'bruixola_benestar_state_v1';
export const DRIVE_META_STORAGE_KEY = 'bruixola_benestar_drive_meta_v1';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createInitialState(): WellbeingAppState {
  return {
    schemaVersion: 1,
    assessment: null,
    activeHabits: [],
    checkIns: {},
    onboardingCompleted: false,
  };
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidFactorId(value: unknown): value is FactorId {
  return typeof value === 'string' && value in FACTORS_BY_ID;
}

function sanitizeAssessment(raw: unknown): AssessmentRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!obj.scores || typeof obj.scores !== 'object') return null;

  const rawScores = obj.scores as Record<string, unknown>;
  const scores = {} as Record<FactorId, number>;

  for (const factor of WELLBEING_FACTORS) {
    const val = rawScores[factor.id];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return null;
    }
    scores[factor.id] = clampScore(val);
  }

  return {
    completedAt:
      typeof obj.completedAt === 'string' ? obj.completedAt : new Date().toISOString(),
    scores,
  };
}

function sanitizeActiveHabits(raw: unknown): ActiveHabit[] {
  if (!Array.isArray(raw)) return [];
  const valid: ActiveHabit[] = [];
  const seenIds = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.id !== 'string' ||
      !obj.id.trim() ||
      seenIds.has(obj.id) ||
      !isValidFactorId(obj.factorId) ||
      typeof obj.title !== 'string' ||
      !obj.title.trim()
    ) {
      continue;
    }

    seenIds.add(obj.id);
    valid.push({
      id: obj.id.trim(),
      templateId: typeof obj.templateId === 'string' ? obj.templateId : undefined,
      factorId: obj.factorId,
      title: obj.title.trim().slice(0, 140),
      cue: typeof obj.cue === 'string' ? obj.cue.trim().slice(0, 100) : '',
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    });

    if (valid.length >= MAX_ACTIVE_HABITS) break;
  }

  return valid;
}

function sanitizeCheckIns(raw: unknown): Record<string, DailyCheckIn> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, DailyCheckIn> = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidDateKey(key) || !value || typeof value !== 'object') continue;
    const obj = value as Record<string, unknown>;
    if (typeof obj.mood !== 'number' || typeof obj.energy !== 'number') continue;

    const completedHabitIds = Array.isArray(obj.completedHabitIds)
      ? Array.from(
          new Set(
            obj.completedHabitIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          )
        )
      : [];

    result[key] = {
      date: key,
      mood: clampScore(obj.mood),
      energy: clampScore(obj.energy),
      completedHabitIds,
      note: typeof obj.note === 'string' ? obj.note.trim().slice(0, 280) : '',
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    };
  }

  return result;
}

function sanitizeAssessmentHistory(
  raw: unknown,
  currentAssessment: AssessmentRecord | null
): AssessmentRecord[] | undefined {
  const list: AssessmentRecord[] = [];
  const seen = new Set<string>();

  if (Array.isArray(raw)) {
    for (const item of raw) {
      const clean = sanitizeAssessment(item);
      if (clean && !seen.has(clean.completedAt)) {
        seen.add(clean.completedAt);
        list.push(clean);
      }
    }
  }

  if (currentAssessment && !seen.has(currentAssessment.completedAt)) {
    list.push(currentAssessment);
  }

  if (list.length === 0) return undefined;
  return list.sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}

function sanitizeHabitHistory(
  raw: unknown,
  activeHabits: ActiveHabit[]
): Record<string, ArchivedHabitInfo> | undefined {
  const map: Record<string, ArchivedHabitInfo> = {};

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [id, val] of Object.entries(raw as Record<string, unknown>)) {
      if (!id.trim() || !val || typeof val !== 'object') continue;
      const obj = val as Record<string, unknown>;
      if (typeof obj.title === 'string' && obj.title.trim() && isValidFactorId(obj.factorId)) {
        map[id.trim()] = {
          title: obj.title.trim().slice(0, 140),
          factorId: obj.factorId,
        };
      }
    }
  }

  for (const h of activeHabits) {
    map[h.id] = { title: h.title, factorId: h.factorId };
  }

  return Object.keys(map).length > 0 ? map : undefined;
}

function sanitizeAnalyticsMode(raw: unknown): AnalyticsDisplayMode | undefined {
  if (raw === 'visual' || raw === 'standard' || raw === 'detailed') {
    return raw;
  }
  return undefined;
}

export type ImportValidationResult =
  | { ok: true; state: WellbeingAppState }
  | { ok: false; error: string };

export function parseAndValidateBackupJson(jsonText: string): ImportValidationResult {
  if (!jsonText || !jsonText.trim()) {
    return { ok: false, error: 'El fitxer està buit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'El fitxer no té un format JSON vàlid.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'L’estructura de la còpia de seguretat no és reconeguda.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return {
      ok: false,
      error: 'Aquest fitxer no correspon a una còpia compatible (versió d’esquema 1).',
    };
  }

  if (obj.assessment !== null && obj.assessment !== undefined) {
    const cleanAssessment = sanitizeAssessment(obj.assessment);
    if (!cleanAssessment) {
      return {
        ok: false,
        error: 'Les puntuacions de l’avaluació inicial del fitxer són incompletes o invàlides.',
      };
    }
  }

  const assessment = sanitizeAssessment(obj.assessment);
  const assessmentHistory = sanitizeAssessmentHistory(obj.assessmentHistory, assessment);
  const activeHabits = sanitizeActiveHabits(obj.activeHabits);
  const habitHistory = sanitizeHabitHistory(obj.habitHistory, activeHabits);
  const habitsUpdatedAt =
    typeof obj.habitsUpdatedAt === 'string' && obj.habitsUpdatedAt.trim()
      ? obj.habitsUpdatedAt
      : undefined;
  const checkIns = sanitizeCheckIns(obj.checkIns);
  const reminders = sanitizeReminderSettings(obj.reminders);
  const analyticsDisplayMode = sanitizeAnalyticsMode(obj.analyticsDisplayMode);
  const onboardingCompleted =
    typeof obj.onboardingCompleted === 'boolean'
      ? obj.onboardingCompleted
      : assessment !== null;

  return {
    ok: true,
    state: {
      schemaVersion: 1,
      assessment,
      ...(assessmentHistory ? { assessmentHistory } : {}),
      activeHabits,
      ...(habitHistory ? { habitHistory } : {}),
      ...(habitsUpdatedAt ? { habitsUpdatedAt } : {}),
      checkIns,
      ...(reminders ? { reminders } : {}),
      ...(analyticsDisplayMode ? { analyticsDisplayMode } : {}),
      onboardingCompleted,
    },
  };
}

export function serializeBackupJson(state: WellbeingAppState): string {
  const payload = {
    schemaVersion: 1 as const,
    exportedAt: new Date().toISOString(),
    assessment: state.assessment,
    ...(state.assessmentHistory ? { assessmentHistory: state.assessmentHistory } : {}),
    activeHabits: state.activeHabits,
    ...(state.habitHistory ? { habitHistory: state.habitHistory } : {}),
    ...(state.habitsUpdatedAt ? { habitsUpdatedAt: state.habitsUpdatedAt } : {}),
    checkIns: state.checkIns,
    ...(state.reminders ? { reminders: state.reminders } : {}),
    ...(state.analyticsDisplayMode ? { analyticsDisplayMode: state.analyticsDisplayMode } : {}),
    onboardingCompleted: state.onboardingCompleted,
  };
  return JSON.stringify(payload, null, 2);
}

export function createInitialDriveMetadata(): DriveSyncMetadata {
  return {
    enabled: false,
    fileId: null,
    webViewLink: null,
    lastSyncedAt: null,
  };
}

export function loadDriveMetadata(
  adapter: StorageAdapter | null = getDefaultStorage()
): DriveSyncMetadata {
  if (!adapter) return createInitialDriveMetadata();
  try {
    const raw = adapter.getItem(DRIVE_META_STORAGE_KEY);
    if (!raw) return createInitialDriveMetadata();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      enabled: Boolean(parsed.enabled),
      fileId: typeof parsed.fileId === 'string' ? parsed.fileId : null,
      webViewLink: typeof parsed.webViewLink === 'string' ? parsed.webViewLink : null,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return createInitialDriveMetadata();
  }
}

export function saveDriveMetadata(
  meta: DriveSyncMetadata,
  adapter: StorageAdapter | null = getDefaultStorage()
): void {
  if (!adapter) return;
  try {
    adapter.setItem(DRIVE_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

export function clearDriveMetadata(adapter: StorageAdapter | null = getDefaultStorage()): void {
  if (!adapter) return;
  try {
    adapter.removeItem(DRIVE_META_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadState(adapter: StorageAdapter | null = getDefaultStorage()): WellbeingAppState {
  if (!adapter) return createInitialState();
  try {
    const raw = adapter.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const validation = parseAndValidateBackupJson(raw);
    return validation.ok ? validation.state : createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(
  state: WellbeingAppState,
  adapter: StorageAdapter | null = getDefaultStorage()
): boolean {
  if (!adapter) return false;
  try {
    adapter.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(adapter: StorageAdapter | null = getDefaultStorage()): void {
  if (!adapter) return;
  try {
    adapter.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

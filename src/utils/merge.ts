import type {
  ActiveHabit,
  ArchivedHabitInfo,
  AssessmentRecord,
  DailyCheckIn,
  WellbeingAppState,
} from '../types/wellbeing';

function toTimestamp(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function inferHabitsTimestamp(habits: ActiveHabit[], explicit?: string): number {
  if (explicit) return toTimestamp(explicit);
  return habits.reduce((max, h) => Math.max(max, toTimestamp(h.createdAt)), 0);
}

/**
 * Merges local and remote wellbeing states deterministically without losing daily records
 * edited independently on mobile and desktop:
 * - Check-ins are merged day-by-day (latest `updatedAt` wins per YYYY-MM-DD key).
 * - Assessment keeps the latest `completedAt`.
 * - Active habits keep the list with the latest `habitsUpdatedAt` (or newest habit timestamp).
 */
export function mergeAppStates(
  local: WellbeingAppState,
  remote: WellbeingAppState
): WellbeingAppState {
  // 1. Merge check-ins day by day
  const mergedCheckIns: Record<string, DailyCheckIn> = {};
  const allDateKeys = new Set([
    ...Object.keys(local.checkIns),
    ...Object.keys(remote.checkIns),
  ]);

  for (const dateKey of allDateKeys) {
    const localEntry = local.checkIns[dateKey];
    const remoteEntry = remote.checkIns[dateKey];
    if (localEntry && !remoteEntry) {
      mergedCheckIns[dateKey] = localEntry;
    } else if (!localEntry && remoteEntry) {
      mergedCheckIns[dateKey] = remoteEntry;
    } else if (localEntry && remoteEntry) {
      mergedCheckIns[dateKey] =
        toTimestamp(remoteEntry.updatedAt) > toTimestamp(localEntry.updatedAt)
          ? remoteEntry
          : localEntry;
    }
  }

  // 2. Pick newest assessment
  let assessment = local.assessment;
  if (!local.assessment && remote.assessment) {
    assessment = remote.assessment;
  } else if (local.assessment && remote.assessment) {
    assessment =
      toTimestamp(remote.assessment.completedAt) > toTimestamp(local.assessment.completedAt)
        ? remote.assessment
        : local.assessment;
  }

  // 2b. Merge assessmentHistory chronologically (deduplicated by completedAt)
  const historyMap = new Map<string, AssessmentRecord>();
  for (const item of local.assessmentHistory ?? []) {
    historyMap.set(item.completedAt, item);
  }
  for (const item of remote.assessmentHistory ?? []) {
    historyMap.set(item.completedAt, item);
  }
  if (local.assessment) historyMap.set(local.assessment.completedAt, local.assessment);
  if (remote.assessment) historyMap.set(remote.assessment.completedAt, remote.assessment);
  const assessmentHistory =
    historyMap.size > 0
      ? Array.from(historyMap.values()).sort((a, b) => a.completedAt.localeCompare(b.completedAt))
      : undefined;

  // 3. Pick newest active habits list
  const localHabitsTs = inferHabitsTimestamp(local.activeHabits, local.habitsUpdatedAt);
  const remoteHabitsTs = inferHabitsTimestamp(remote.activeHabits, remote.habitsUpdatedAt);

  let activeHabits = local.activeHabits;
  let habitsUpdatedAt = local.habitsUpdatedAt;

  if (remoteHabitsTs > localHabitsTs) {
    activeHabits = remote.activeHabits;
    habitsUpdatedAt = remote.habitsUpdatedAt;
  } else if (
    localHabitsTs === remoteHabitsTs &&
    local.activeHabits.length === 0 &&
    remote.activeHabits.length > 0
  ) {
    activeHabits = remote.activeHabits;
    habitsUpdatedAt = remote.habitsUpdatedAt;
  }

  // 3b. Merge habitHistory archive (union of all known habits)
  const habitHistoryMap: Record<string, ArchivedHabitInfo> = {
    ...(remote.habitHistory ?? {}),
    ...(local.habitHistory ?? {}),
  };
  for (const h of [...remote.activeHabits, ...local.activeHabits]) {
    habitHistoryMap[h.id] = { title: h.title, factorId: h.factorId };
  }
  const habitHistory =
    Object.keys(habitHistoryMap).length > 0 ? habitHistoryMap : undefined;

  // 4. Pick newest reminder settings
  let reminders = local.reminders;
  if (!local.reminders && remote.reminders) {
    reminders = remote.reminders;
  } else if (local.reminders && remote.reminders) {
    reminders =
      toTimestamp(remote.reminders.updatedAt) > toTimestamp(local.reminders.updatedAt)
        ? remote.reminders
        : local.reminders;
  }

  const analyticsDisplayMode = local.analyticsDisplayMode ?? remote.analyticsDisplayMode;

  return {
    schemaVersion: 1,
    assessment,
    ...(assessmentHistory ? { assessmentHistory } : {}),
    activeHabits,
    ...(habitHistory ? { habitHistory } : {}),
    ...(habitsUpdatedAt ? { habitsUpdatedAt } : {}),
    checkIns: mergedCheckIns,
    ...(reminders ? { reminders } : {}),
    ...(analyticsDisplayMode ? { analyticsDisplayMode } : {}),
    onboardingCompleted: local.onboardingCompleted || remote.onboardingCompleted,
  };
}

function canonicalizeState(state: WellbeingAppState): string {
  const sortedCheckIns: Record<string, DailyCheckIn> = {};
  for (const key of Object.keys(state.checkIns).sort()) {
    const entry = state.checkIns[key];
    sortedCheckIns[key] = {
      date: entry.date,
      mood: entry.mood,
      energy: entry.energy,
      completedHabitIds: [...entry.completedHabitIds],
      note: entry.note,
      updatedAt: entry.updatedAt,
    };
  }

  const mergedHabitHistoryForCanon: Record<string, { title: string; factorId: string }> = {};
  for (const [k, v] of Object.entries(state.habitHistory ?? {})) {
    mergedHabitHistoryForCanon[k] = { title: v.title, factorId: v.factorId };
  }
  for (const h of state.activeHabits) {
    mergedHabitHistoryForCanon[h.id] = { title: h.title, factorId: h.factorId };
  }
  const sortedHabitHistory =
    Object.keys(mergedHabitHistoryForCanon).length > 0
      ? Object.fromEntries(
          Object.entries(mergedHabitHistoryForCanon).sort(([k1], [k2]) => k1.localeCompare(k2))
        )
      : null;

  const mergedAssessmentsForCanon = new Map<string, AssessmentRecord>();
  for (const item of state.assessmentHistory ?? []) {
    mergedAssessmentsForCanon.set(item.completedAt, item);
  }
  if (state.assessment) {
    mergedAssessmentsForCanon.set(state.assessment.completedAt, state.assessment);
  }

  return JSON.stringify({
    schemaVersion: state.schemaVersion,
    onboardingCompleted: state.onboardingCompleted,
    assessment: state.assessment
      ? {
          completedAt: state.assessment.completedAt,
          scores: Object.fromEntries(
            Object.entries(state.assessment.scores).sort(([k1], [k2]) => k1.localeCompare(k2))
          ),
        }
      : null,
    assessmentHistory: Array.from(mergedAssessmentsForCanon.values())
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
      .map((item) => ({
        completedAt: item.completedAt,
        scores: Object.fromEntries(
          Object.entries(item.scores).sort(([k1], [k2]) => k1.localeCompare(k2))
        ),
      })),
    activeHabits: state.activeHabits.map((h) => ({
      id: h.id,
      templateId: h.templateId ?? null,
      factorId: h.factorId,
      title: h.title,
      cue: h.cue,
      createdAt: h.createdAt,
    })),
    habitHistory: sortedHabitHistory,
    habitsUpdatedAt: state.habitsUpdatedAt ?? null,
    checkIns: sortedCheckIns,
    reminders: state.reminders
      ? {
          daily: {
            enabled: state.reminders.daily.enabled,
            daysOfWeek: [...state.reminders.daily.daysOfWeek].sort((x, y) => x - y),
            time: state.reminders.daily.time,
            message: state.reminders.daily.message,
          },
          weekly: {
            enabled: state.reminders.weekly.enabled,
            dayOfWeek: state.reminders.weekly.dayOfWeek,
            time: state.reminders.weekly.time,
            message: state.reminders.weekly.message,
          },
          browserNotificationsEnabled: state.reminders.browserNotificationsEnabled,
          updatedAt: state.reminders.updatedAt,
        }
      : null,
    analyticsDisplayMode: state.analyticsDisplayMode ?? null,
  });
}

export function statesAreEqual(a: WellbeingAppState, b: WellbeingAppState): boolean {
  return canonicalizeState(a) === canonicalizeState(b);
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { EvidenceView } from './components/views/EvidenceView';
import { HelpModal } from './components/views/HelpModal';
import { PlanView } from './components/views/PlanView';
import { ProgressView } from './components/views/ProgressView';
import { RemindersModal } from './components/views/RemindersModal';
import { SettingsModal } from './components/views/SettingsModal';
import { TodayView } from './components/views/TodayView';
import { DEFAULT_ACTIVITY_CATALOG } from './data/dailyVariables';
import { MAX_ACTIVE_HABITS } from './data/wellbeingEvidence';
import { useGoogleDriveSync } from './hooks/useGoogleDriveSync';
import { useReminders } from './hooks/useReminders';
import type {
  ActiveHabit,
  ActivityCategoryId,
  AnalyticsDisplayMode,
  AppTab,
  AssessmentRecord,
  DailyActivityOption,
  DailyCheckIn,
  FactorId,
  ReminderSettings,
  WellbeingAppState,
} from './types/wellbeing';
import { createDefaultReminderSettings } from './utils/reminders';
import { clearState, createInitialState, loadState, saveState } from './utils/storage';

export function App() {
  const [state, setState] = useState<WellbeingAppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('avui');
  const [isRetakingAssessment, setIsRetakingAssessment] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [highlightedFactorId, setHighlightedFactorId] = useState<FactorId | null>(null);

  const effectiveReminders = useMemo(
    () => state.reminders ?? createDefaultReminderSettings(),
    [state.reminders]
  );

  const effectiveActivityCatalog = useMemo(
    () => state.activityCatalog ?? DEFAULT_ACTIVITY_CATALOG,
    [state.activityCatalog]
  );

  const remindersController = useReminders(effectiveReminders, state.checkIns);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleApplyRemoteState = useCallback((merged: WellbeingAppState) => {
    setState(merged);
    if (merged.onboardingCompleted) {
      setIsRetakingAssessment(false);
    }
  }, []);

  const driveSync = useGoogleDriveSync({
    state,
    onApplyRemoteState: handleApplyRemoteState,
  });

  const handleCompleteOnboarding = (
    assessment: AssessmentRecord,
    selectedHabits: ActiveHabit[]
  ) => {
    const now = new Date().toISOString();
    const trimmedHabits = selectedHabits.slice(0, MAX_ACTIVE_HABITS);
    setState((prev) => {
      const nextHistory = [...(prev.assessmentHistory ?? [])];
      if (prev.assessment && !nextHistory.some((a) => a.completedAt === prev.assessment!.completedAt)) {
        nextHistory.push(prev.assessment);
      }
      if (!nextHistory.some((a) => a.completedAt === assessment.completedAt)) {
        nextHistory.push(assessment);
      }

      const nextHabitHistory = { ...(prev.habitHistory ?? {}) };
      for (const h of [...prev.activeHabits, ...trimmedHabits]) {
        nextHabitHistory[h.id] = { title: h.title, factorId: h.factorId };
      }

      return {
        ...prev,
        assessment,
        assessmentHistory: nextHistory,
        activeHabits: trimmedHabits,
        habitHistory: nextHabitHistory,
        habitsUpdatedAt: now,
        onboardingCompleted: true,
      };
    });
    setIsRetakingAssessment(false);
    setActiveTab(selectedHabits.length > 0 ? 'avui' : 'pla');
  };

  const handleSaveCheckIn = (entry: DailyCheckIn) => {
    setState((prev) => ({
      ...prev,
      checkIns: {
        ...prev.checkIns,
        [entry.date]: entry,
      },
    }));
  };

  const handleAddHabit = (habit: ActiveHabit) => {
    setState((prev) => {
      if (prev.activeHabits.length >= MAX_ACTIVE_HABITS) return prev;
      return {
        ...prev,
        activeHabits: [...prev.activeHabits, habit],
        habitHistory: {
          ...(prev.habitHistory ?? {}),
          [habit.id]: { title: habit.title, factorId: habit.factorId },
        },
        habitsUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleUpdateHabit = (updated: ActiveHabit) => {
    setState((prev) => ({
      ...prev,
      activeHabits: prev.activeHabits.map((h) => (h.id === updated.id ? updated : h)),
      habitHistory: {
        ...(prev.habitHistory ?? {}),
        [updated.id]: { title: updated.title, factorId: updated.factorId },
      },
      habitsUpdatedAt: new Date().toISOString(),
    }));
  };

  const handleRemoveHabit = (habitId: string) => {
    setState((prev) => {
      const removed = prev.activeHabits.find((h) => h.id === habitId);
      const nextHabitHistory = { ...(prev.habitHistory ?? {}) };
      if (removed) {
        nextHabitHistory[removed.id] = { title: removed.title, factorId: removed.factorId };
      }
      return {
        ...prev,
        activeHabits: prev.activeHabits.filter((h) => h.id !== habitId),
        habitHistory: nextHabitHistory,
        habitsUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleUpdateReminders = (nextReminders: ReminderSettings) => {
    setState((prev) => ({
      ...prev,
      reminders: nextReminders,
    }));
  };

  const handleChangeAnalyticsMode = (mode: AnalyticsDisplayMode) => {
    setState((prev) => ({
      ...prev,
      analyticsDisplayMode: mode,
    }));
  };

  const handleAddActivity = (label: string, category: ActivityCategoryId) => {
    const clean = label.trim();
    if (!clean) return;
    setState((prev) => {
      const current = prev.activityCatalog ?? DEFAULT_ACTIVITY_CATALOG;
      if (current.some((a) => a.label.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      const nextOption: DailyActivityOption = {
        id: `act-custom-${Date.now()}`,
        label: clean.slice(0, 60),
        category,
      };
      const nextHistory: Record<string, DailyActivityOption> = {
        ...(prev.activityHistory ?? {}),
      };
      for (const item of current) nextHistory[item.id] = item;
      nextHistory[nextOption.id] = nextOption;
      return {
        ...prev,
        activityCatalog: [...current, nextOption],
        activityHistory: nextHistory,
        activitiesUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleRemoveActivity = (activityId: string) => {
    setState((prev) => {
      const current = prev.activityCatalog ?? DEFAULT_ACTIVITY_CATALOG;
      const nextHistory: Record<string, DailyActivityOption> = {
        ...(prev.activityHistory ?? {}),
      };
      for (const item of current) nextHistory[item.id] = item;
      return {
        ...prev,
        activityCatalog: current.filter((a) => a.id !== activityId),
        activityHistory: nextHistory,
        activitiesUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleRestoreDefaultActivities = () => {
    setState((prev) => {
      const nextHistory: Record<string, DailyActivityOption> = {
        ...(prev.activityHistory ?? {}),
      };
      for (const item of DEFAULT_ACTIVITY_CATALOG) nextHistory[item.id] = item;
      return {
        ...prev,
        activityCatalog: DEFAULT_ACTIVITY_CATALOG,
        activityHistory: nextHistory,
        activitiesUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleImportState = (nextState: WellbeingAppState) => {
    setState(nextState);
    setIsRetakingAssessment(false);
  };

  const handleResetAllData = () => {
    driveSync.disconnect();
    clearState();
    setState(createInitialState());
    setActiveTab('avui');
    setIsRetakingAssessment(false);
  };

  const openEvidenceForFactor = (factorId: FactorId) => {
    setHighlightedFactorId(factorId);
    setActiveTab('evidencia');
  };

  if (!state.onboardingCompleted || isRetakingAssessment) {
    return (
      <>
        <OnboardingFlow
          initialScores={state.assessment?.scores}
          existingHabits={state.activeHabits}
          isRetake={isRetakingAssessment}
          driveSync={driveSync}
          onOpenHelp={() => setIsHelpOpen(true)}
          onCancelRetake={() => setIsRetakingAssessment(false)}
          onComplete={handleCompleteOnboarding}
        />
        <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'evidencia') setHighlightedFactorId(null);
          setActiveTab(tab);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        activeHabitsCount={state.activeHabits.length}
        driveStatus={driveSync.status}
      >
        {activeTab === 'avui' && (
          <TodayView
            activeHabits={state.activeHabits}
            activityCatalog={effectiveActivityCatalog}
            checkIns={state.checkIns}
            reminders={effectiveReminders}
            showDailyInAppReminder={remindersController.showDailyInAppReminder}
            onSaveCheckIn={handleSaveCheckIn}
            onAddActivity={handleAddActivity}
            onRemoveActivity={handleRemoveActivity}
            onRestoreDefaultActivities={handleRestoreDefaultActivities}
            onGoToPlan={() => setActiveTab('pla')}
            onOpenEvidenceForFactor={openEvidenceForFactor}
            onOpenReminders={() => setIsRemindersOpen(true)}
          />
        )}

        {activeTab === 'pla' && (
          <PlanView
            assessment={state.assessment}
            activeHabits={state.activeHabits}
            onAddHabit={handleAddHabit}
            onUpdateHabit={handleUpdateHabit}
            onRemoveHabit={handleRemoveHabit}
            onRetakeAssessment={() => setIsRetakingAssessment(true)}
            onOpenEvidenceForFactor={openEvidenceForFactor}
          />
        )}

        {activeTab === 'progres' && (
          <ProgressView
            checkIns={state.checkIns}
            activeHabits={state.activeHabits}
            habitHistory={state.habitHistory}
            activityCatalog={effectiveActivityCatalog}
            activityHistory={state.activityHistory}
            assessmentHistory={state.assessmentHistory}
            displayMode={state.analyticsDisplayMode ?? 'standard'}
            onChangeDisplayMode={handleChangeAnalyticsMode}
            onGoToToday={() => setActiveTab('avui')}
          />
        )}

        {activeTab === 'evidencia' && (
          <EvidenceView
            highlightedFactorId={highlightedFactorId}
            activeHabits={state.activeHabits}
            onAddHabit={handleAddHabit}
            onClearHighlight={() => setHighlightedFactorId(null)}
          />
        )}
      </AppShell>

      <SettingsModal
        isOpen={isSettingsOpen}
        state={state}
        reminders={effectiveReminders}
        driveSync={driveSync}
        onClose={() => setIsSettingsOpen(false)}
        onOpenReminders={() => setIsRemindersOpen(true)}
        onImportState={handleImportState}
        onRetakeAssessment={() => setIsRetakingAssessment(true)}
        onResetAllData={handleResetAllData}
      />

      <RemindersModal
        isOpen={isRemindersOpen}
        settings={effectiveReminders}
        controller={remindersController}
        onChange={handleUpdateReminders}
        onClose={() => setIsRemindersOpen(false)}
      />

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
}

export default App;

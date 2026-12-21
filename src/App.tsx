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
import { MAX_ACTIVE_HABITS } from './data/wellbeingEvidence';
import { useGoogleDriveSync } from './hooks/useGoogleDriveSync';
import { useReminders } from './hooks/useReminders';
import type {
  ActiveHabit,
  AppTab,
  AssessmentRecord,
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
    setState((prev) => ({
      ...prev,
      assessment,
      activeHabits: selectedHabits.slice(0, MAX_ACTIVE_HABITS),
      habitsUpdatedAt: now,
      onboardingCompleted: true,
    }));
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
        habitsUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleUpdateHabit = (updated: ActiveHabit) => {
    setState((prev) => ({
      ...prev,
      activeHabits: prev.activeHabits.map((h) => (h.id === updated.id ? updated : h)),
      habitsUpdatedAt: new Date().toISOString(),
    }));
  };

  const handleRemoveHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      activeHabits: prev.activeHabits.filter((h) => h.id !== habitId),
      habitsUpdatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateReminders = (nextReminders: ReminderSettings) => {
    setState((prev) => ({
      ...prev,
      reminders: nextReminders,
    }));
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
            checkIns={state.checkIns}
            reminders={effectiveReminders}
            showDailyInAppReminder={remindersController.showDailyInAppReminder}
            onSaveCheckIn={handleSaveCheckIn}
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

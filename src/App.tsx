import { useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { EvidenceView } from './components/views/EvidenceView';
import { PlanView } from './components/views/PlanView';
import { ProgressView } from './components/views/ProgressView';
import { SettingsModal } from './components/views/SettingsModal';
import { TodayView } from './components/views/TodayView';
import { MAX_ACTIVE_HABITS } from './data/wellbeingEvidence';
import type {
  ActiveHabit,
  AppTab,
  AssessmentRecord,
  DailyCheckIn,
  FactorId,
  WellbeingAppState,
} from './types/wellbeing';
import { clearState, createInitialState, loadState, saveState } from './utils/storage';

export function App() {
  const [state, setState] = useState<WellbeingAppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('avui');
  const [isRetakingAssessment, setIsRetakingAssessment] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [highlightedFactorId, setHighlightedFactorId] = useState<FactorId | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleCompleteOnboarding = (
    assessment: AssessmentRecord,
    selectedHabits: ActiveHabit[]
  ) => {
    setState((prev) => ({
      ...prev,
      assessment,
      activeHabits: selectedHabits.slice(0, MAX_ACTIVE_HABITS),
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
      };
    });
  };

  const handleUpdateHabit = (updated: ActiveHabit) => {
    setState((prev) => ({
      ...prev,
      activeHabits: prev.activeHabits.map((h) => (h.id === updated.id ? updated : h)),
    }));
  };

  const handleRemoveHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      activeHabits: prev.activeHabits.filter((h) => h.id !== habitId),
    }));
  };

  const handleImportState = (nextState: WellbeingAppState) => {
    setState(nextState);
    setIsRetakingAssessment(false);
  };

  const handleResetAllData = () => {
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
      <OnboardingFlow
        initialScores={state.assessment?.scores}
        existingHabits={state.activeHabits}
        isRetake={isRetakingAssessment}
        onCancelRetake={() => setIsRetakingAssessment(false)}
        onComplete={handleCompleteOnboarding}
      />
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
        activeHabitsCount={state.activeHabits.length}
      >
        {activeTab === 'avui' && (
          <TodayView
            activeHabits={state.activeHabits}
            checkIns={state.checkIns}
            onSaveCheckIn={handleSaveCheckIn}
            onGoToPlan={() => setActiveTab('pla')}
            onOpenEvidenceForFactor={openEvidenceForFactor}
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
        onClose={() => setIsSettingsOpen(false)}
        onImportState={handleImportState}
        onRetakeAssessment={() => setIsRetakingAssessment(true)}
        onResetAllData={handleResetAllData}
      />
    </>
  );
}

export default App;

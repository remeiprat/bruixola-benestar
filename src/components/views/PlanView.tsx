import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Edit3,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  FACTORS_BY_ID,
  MAX_ACTIVE_HABITS,
  PILLARS_BY_ID,
  WELLBEING_FACTORS,
  WELLBEING_PILLARS,
} from '../../data/wellbeingEvidence';
import type {
  ActiveHabit,
  AssessmentRecord,
  FactorId,
  MicroHabitTemplate,
  PillarId,
} from '../../types/wellbeing';
import { analyzeAssessment } from '../../utils/scoring';

interface PlanViewProps {
  assessment: AssessmentRecord | null;
  activeHabits: ActiveHabit[];
  onAddHabit: (habit: ActiveHabit) => void;
  onUpdateHabit: (habit: ActiveHabit) => void;
  onRemoveHabit: (habitId: string) => void;
  onRetakeAssessment: () => void;
  onOpenEvidenceForFactor: (factorId: FactorId) => void;
}

export function PlanView({
  assessment,
  activeHabits,
  onAddHabit,
  onUpdateHabit,
  onRemoveHabit,
  onRetakeAssessment,
  onOpenEvidenceForFactor,
}: PlanViewProps) {
  const [selectedPillar, setSelectedPillar] = useState<'tots' | PillarId>('tots');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCue, setEditCue] = useState('');

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customFactorId, setCustomFactorId] = useState<FactorId>('vincles_suport');
  const [customTitle, setCustomTitle] = useState('');
  const [customCue, setCustomCue] = useState('');

  const analysis = useMemo(
    () => (assessment ? analyzeAssessment(assessment.scores) : null),
    [assessment]
  );

  const priorityIds = useMemo(
    () => new Set(analysis?.priorityAreas.map((f) => f.id) ?? []),
    [analysis]
  );

  const orderedFactors = useMemo(() => {
    const filtered =
      selectedPillar === 'tots'
        ? WELLBEING_FACTORS
        : WELLBEING_FACTORS.filter((f) => f.pillarId === selectedPillar);

    return [...filtered].sort((a, b) => {
      const aPrio = priorityIds.has(a.id) ? 1 : 0;
      const bPrio = priorityIds.has(b.id) ? 1 : 0;
      if (aPrio !== bPrio) return bPrio - aPrio;
      return b.evidencePriorityRank - a.evidencePriorityRank;
    });
  }, [selectedPillar, priorityIds]);

  const isAtLimit = activeHabits.length >= MAX_ACTIVE_HABITS;

  const startEditing = (habit: ActiveHabit) => {
    setEditingHabitId(habit.id);
    setEditTitle(habit.title);
    setEditCue(habit.cue);
  };

  const saveEdit = (habit: ActiveHabit) => {
    if (!editTitle.trim()) return;
    onUpdateHabit({
      ...habit,
      title: editTitle.trim(),
      cue: editCue.trim(),
    });
    setEditingHabitId(null);
  };

  const handleAddTemplate = (tpl: MicroHabitTemplate) => {
    if (isAtLimit) return;
    onAddHabit({
      id: `habit-${tpl.id}-${Date.now()}`,
      templateId: tpl.id,
      factorId: tpl.factorId,
      title: tpl.title,
      cue: tpl.cue,
      createdAt: new Date().toISOString(),
    });
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAtLimit || !customTitle.trim()) return;
    onAddHabit({
      id: `custom-${Date.now()}`,
      factorId: customFactorId,
      title: customTitle.trim(),
      cue: customCue.trim(),
      createdAt: new Date().toISOString(),
    });
    setCustomTitle('');
    setCustomCue('');
    setShowCustomForm(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
            Pla enfocat · màxim {MAX_ACTIVE_HABITS} hàbits actius
          </p>
          <h1 className="font-editorial text-2xl font-semibold text-[#1E2623] sm:text-3xl">
            Els teus micro-hàbits
          </h1>
          <p className="text-sm text-[#4B5953]">
            Triar-ne pocs alhora redueix la fricció i evita la sobrecàrrega. Els pots adaptar o
            canviar sempre que ho necessitis.
          </p>
        </div>

        <button
          type="button"
          onClick={onRetakeAssessment}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
          Revisar avaluació
        </button>
      </header>

      {/* Active habits card */}
      <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1E2623]">
            Actius ara ({activeHabits.length} / {MAX_ACTIVE_HABITS})
          </h2>
          {!isAtLimit && (
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5DDD5] bg-[#E8F1EE] px-3 py-1.5 text-xs font-semibold text-[#1E463B] hover:bg-[#D8E9E3]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Crear hàbit propi
            </button>
          )}
        </div>

        {isAtLimit && (
          <p className="rounded-xl border border-[#E6D5B3] bg-[#F7F0E2] px-3.5 py-2.5 text-xs leading-relaxed text-[#694512]">
            Ja tens {MAX_ACTIVE_HABITS} micro-hàbits actius. Per cuidar l’energia i no dispersar-te,
            elimina’n o substitueix-ne un abans d’afegir-ne de nous.
          </p>
        )}

        {showCustomForm && !isAtLimit && (
          <form
            onSubmit={handleCreateCustom}
            className="space-y-3 rounded-2xl border border-[#D8E4DF] bg-[#FAF8F4] p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#1E2623]">Nou micro-hàbit personalitzat</p>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                aria-label="Tancar formulari"
                className="text-[#5B6963] hover:text-[#1E2623]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom-habit-factor"
                  className="mb-1 block text-xs font-medium text-[#4B5953]"
                >
                  Factor científic vinculat
                </label>
                <select
                  id="custom-habit-factor"
                  value={customFactorId}
                  onChange={(e) => setCustomFactorId(e.target.value as FactorId)}
                  className="w-full rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-sm text-[#1E2623]"
                >
                  {WELLBEING_FACTORS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom-habit-title"
                  className="mb-1 block text-xs font-medium text-[#4B5953]"
                >
                  Acció concreta i realista
                </label>
                <input
                  id="custom-habit-title"
                  type="text"
                  required
                  maxLength={140}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Ex. Caminar 15 minuts pel parc després de dinar"
                  className="w-full rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-sm text-[#1E2623]"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom-habit-cue"
                  className="mb-1 block text-xs font-medium text-[#4B5953]"
                >
                  Quan o com ho faràs (opcional)
                </label>
                <input
                  id="custom-habit-cue"
                  type="text"
                  maxLength={100}
                  value={customCue}
                  onChange={(e) => setCustomCue(e.target.value)}
                  placeholder="Ex. De dilluns a dijous, sense el mòbil a la mà"
                  className="w-full rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-sm text-[#1E2623]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#2A5C4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
            >
              Afegir al meu pla
            </button>
          </form>
        )}

        {activeHabits.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#D6CEC0] bg-[#FAF8F4] p-4 text-sm text-[#4B5953]">
            No tens cap hàbit actiu. Tria’n entre 1 i 3 de les propostes d’aquí sota per començar.
          </p>
        ) : (
          <div className="space-y-3">
            {activeHabits.map((habit) => {
              const factor = FACTORS_BY_ID[habit.factorId];
              const pillar = PILLARS_BY_ID[factor.pillarId];
              const isEditing = editingHabitId === habit.id;

              return (
                <div
                  key={habit.id}
                  className="rounded-2xl border border-[#E6E0D5] bg-[#FAF8F4]/80 p-4"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={editTitle}
                        maxLength={140}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Editar títol de l'hàbit"
                        className="w-full rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-sm text-[#1E2623]"
                      />
                      <input
                        type="text"
                        value={editCue}
                        maxLength={100}
                        onChange={(e) => setEditCue(e.target.value)}
                        placeholder="Moment o pista (opcional)"
                        aria-label="Editar moment de l'hàbit"
                        className="w-full rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-xs text-[#1E2623]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(habit)}
                          className="rounded-lg bg-[#2A5C4F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#214A3F]"
                        >
                          Desar canvis
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingHabitId(null)}
                          className="rounded-lg border border-[#DCD5C7] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5953]"
                        >
                          Cancel·lar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pillar.badgeClass}`}
                        >
                          {factor.name}
                        </span>
                        <p className="text-sm font-semibold text-[#1E2623]">{habit.title}</p>
                        {habit.cue && <p className="text-xs text-[#4B5953]">{habit.cue}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(habit)}
                          aria-label={`Personalitzar hàbit: ${habit.title}`}
                          className="rounded-lg p-2 text-[#4B5953] hover:bg-[#EAE4D9] hover:text-[#1E2623]"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveHabit(habit.id)}
                          aria-label={`Treure hàbit del pla: ${habit.title}`}
                          className="rounded-lg p-2 text-[#8B3F25] hover:bg-[#F9ECE7]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Catalog of evidence-based micro-habits */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-xl font-semibold text-[#1E2623]">
            Catàleg de micro-hàbits suggerits
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPillar('tots')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedPillar === 'tots'
                  ? 'bg-[#2A5C4F] text-white'
                  : 'border border-[#DDD6C8] bg-white text-[#4B5953] hover:bg-[#F5F1E8]'
              }`}
            >
              Tots
            </button>
            {WELLBEING_PILLARS.map((pillar) => (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setSelectedPillar(pillar.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedPillar === pillar.id
                    ? 'bg-[#2A5C4F] text-white'
                    : 'border border-[#DDD6C8] bg-white text-[#4B5953] hover:bg-[#F5F1E8]'
                }`}
              >
                {pillar.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {orderedFactors.map((factor) => {
            const isPriority = priorityIds.has(factor.id);
            const pillar = PILLARS_BY_ID[factor.pillarId];
            const score = assessment?.scores[factor.id];

            return (
              <article
                key={factor.id}
                className={`space-y-3 rounded-3xl border bg-white p-5 ${
                  isPriority ? 'border-[#DDA996]' : 'border-[#E5DFD3]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isPriority && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E8C9BD] bg-[#F9ECE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#7D3A22]">
                          <Target className="h-3 w-3" aria-hidden="true" />
                          Àrea prioritària
                        </span>
                      )}
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pillar.badgeClass}`}
                      >
                        {pillar.shortName}
                      </span>
                      {typeof score === 'number' && (
                        <span className="text-xs font-medium text-[#5B6963]">
                          Avaluació: {score}/5
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#1E2623]">{factor.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenEvidenceForFactor(factor.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2A5C4F] hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Veure evidència
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {factor.microHabits.map((tpl) => {
                    const alreadyAdded = activeHabits.some((h) => h.templateId === tpl.id);
                    return (
                      <div
                        key={tpl.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3.5"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium leading-snug text-[#1E2623]">
                            {tpl.title}
                          </p>
                          <p className="text-xs text-[#5B6963]">{tpl.cue}</p>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyAdded || isAtLimit}
                          onClick={() => handleAddTemplate(tpl)}
                          className={`shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            alreadyAdded
                              ? 'bg-[#E8F1EE] text-[#1E463B]'
                              : isAtLimit
                                ? 'cursor-not-allowed bg-[#EFEAE0] text-[#7D8A84]'
                                : 'bg-[#2A5C4F] text-white hover:bg-[#214A3F]'
                          }`}
                        >
                          {alreadyAdded ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Actiu
                            </span>
                          ) : (
                            'Afegir'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

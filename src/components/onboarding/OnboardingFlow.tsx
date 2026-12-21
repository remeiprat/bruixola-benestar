import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Compass,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  MAX_ACTIVE_HABITS,
  PILLARS_BY_ID,
  WELLBEING_FACTORS,
  WELLBEING_PILLARS,
} from '../../data/wellbeingEvidence';
import type { GoogleDriveSyncController } from '../../hooks/useGoogleDriveSync';
import type {
  ActiveHabit,
  AssessmentRecord,
  FactorId,
  MicroHabitTemplate,
} from '../../types/wellbeing';
import { analyzeAssessment } from '../../utils/scoring';
import { RadarChart } from '../charts/RadarChart';
import { DisclaimerBanner } from '../layout/DisclaimerBanner';

interface OnboardingFlowProps {
  initialScores?: Record<FactorId, number>;
  existingHabits?: ActiveHabit[];
  isRetake?: boolean;
  driveSync: GoogleDriveSyncController;
  onOpenHelp: () => void;
  onCancelRetake?: () => void;
  onComplete: (assessment: AssessmentRecord, selectedHabits: ActiveHabit[]) => void;
}

const SCORE_LABELS = [
  { value: 1, short: '1', label: 'Molt baix' },
  { value: 2, short: '2', label: 'Baix' },
  { value: 3, short: '3', label: 'Regular' },
  { value: 4, short: '4', label: 'Bo' },
  { value: 5, short: '5', label: 'Molt bo' },
];

function createDefaultScores(): Record<FactorId, number> {
  return WELLBEING_FACTORS.reduce((acc, f) => {
    acc[f.id] = 3;
    return acc;
  }, {} as Record<FactorId, number>);
}

export function OnboardingFlow({
  initialScores,
  existingHabits = [],
  isRetake = false,
  driveSync,
  onOpenHelp,
  onCancelRetake,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<'welcome' | 'questions' | 'results'>(
    isRetake ? 'questions' : 'welcome'
  );
  const [scores, setScores] = useState<Record<FactorId, number>>(
    () => initialScores ?? createDefaultScores()
  );
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>(() =>
    existingHabits
      .map((h) => h.templateId)
      .filter((id): id is string => Boolean(id))
      .slice(0, MAX_ACTIVE_HABITS)
  );

  const analysis = useMemo(() => analyzeAssessment(scores), [scores]);

  const suggestedTemplates = useMemo(() => {
    const priorityFactors = analysis.priorityAreas;
    return priorityFactors.flatMap((factor) => factor.microHabits);
  }, [analysis.priorityAreas]);

  const toggleTemplate = (template: MicroHabitTemplate) => {
    setSelectedTemplateIds((prev) => {
      if (prev.includes(template.id)) {
        return prev.filter((id) => id !== template.id);
      }
      if (prev.length >= MAX_ACTIVE_HABITS) return prev;
      return [...prev, template.id];
    });
  };

  const handleFinish = () => {
    const now = new Date().toISOString();
    const assessment: AssessmentRecord = {
      completedAt: now,
      scores,
    };

    // Preserve existing habits if retaking and user didn't pick new templates
    if (isRetake && selectedTemplateIds.length === 0 && existingHabits.length > 0) {
      onComplete(assessment, existingHabits);
      return;
    }

    const allTemplates = WELLBEING_FACTORS.flatMap((f) => f.microHabits);
    const chosen: ActiveHabit[] = selectedTemplateIds
      .map((tplId) => allTemplates.find((t) => t.id === tplId))
      .filter((t): t is MicroHabitTemplate => Boolean(t))
      .slice(0, MAX_ACTIVE_HABITS)
      .map((tpl, index) => ({
        id: `habit-${tpl.id}-${Date.now()}-${index}`,
        templateId: tpl.id,
        factorId: tpl.factorId,
        title: tpl.title,
        cue: tpl.cue,
        createdAt: now,
      }));

    onComplete(assessment, chosen);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top brand bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A5C4F] text-[#FAF8F4]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-editorial text-lg font-semibold leading-tight text-[#1E2623]">
                Brúixola de Benestar
              </p>
              <p className="text-xs text-[#4B5953]">Hàbits quotidians amb base científica</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5953] hover:bg-[#F5F1E8]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
              Guia d’ús
            </button>

            {isRetake && onCancelRetake && (
              <button
                type="button"
                onClick={onCancelRetake}
                className="rounded-xl border border-[#DDD6C8] bg-white px-3 py-1.5 text-sm font-medium text-[#4B5953] hover:bg-[#F5F1E8]"
              >
                Cancel·lar
              </button>
            )}
          </div>
        </div>

        {/* STEP 1: WELCOME */}
        {step === 'welcome' && (
          <section className="space-y-6 rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs sm:p-9">
            <div className="space-y-3">
              <span className="inline-flex items-center rounded-full border border-[#C5DDD5] bg-[#E8F1EE] px-3 py-1 text-xs font-medium text-[#1E463B]">
                Menys de 2 minuts · 100% privat i local
              </span>
              <h1 className="font-editorial text-2xl font-semibold leading-snug text-[#1E2623] sm:text-3xl">
                Cuidar el benestar amb passos petits, realistes i fonamentats en evidència
              </h1>
              <p className="text-base leading-relaxed text-[#4B5953]">
                La ciència del benestar no ofereix fórmules màgiques, però sí una jerarquia clara:
                les relacions socials, el descans, el moviment, l’alimentació, les pràctiques
                psicològiques i l’entorn sumen canvis modestos però reals.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4">
                <p className="text-sm font-semibold text-[#1E2623]">1. Mapa inicial</p>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5953]">
                  Puntua 9 factors de l’1 al 5 per veure punts forts i on hi ha més marge.
                </p>
              </div>
              <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4">
                <p className="text-sm font-semibold text-[#1E2623]">2. Només 1–3 hàbits</p>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5953]">
                  Sense sobrecàrrega: esculls micro-accions possibles avui mateix.
                </p>
              </div>
              <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4">
                <p className="text-sm font-semibold text-[#1E2623]">3. Progrés sense culpa</p>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5953]">
                  Cap ratxa punitiva. Les teves dades no surten mai del navegador.
                </p>
              </div>
            </div>

            <DisclaimerBanner variant="compact" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep('questions')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2A5C4F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#214A3F]"
              >
                Començar l’avaluació ràpida
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-xs text-[#5B6963]">
                9 preguntes curtes · sense registre obligatori
              </p>
            </div>

            {/* Optional Google Drive restore / sync card on welcome screen */}
            <div className="rounded-2xl border border-[#DCE6E1] bg-[#F4F8F6] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#1E2623]">
                      Ja tens dades a Google Drive o vols sincronitzar mòbil i ordinador?
                    </p>
                    <p className="text-xs leading-relaxed text-[#4B5953]">
                      {driveSync.isConfigured
                        ? 'Connecta el teu Google Drive de forma opcional per recuperar el teu progrés o guardar una còpia automàtica a «El meu Drive».'
                        : 'La sincronització opcional amb Google Drive s’activarà quan es configuri el Client ID de Google Cloud. Mentrestant pots fer servir l’app 100% en local.'}
                    </p>
                  </div>
                </div>

                {driveSync.isConfigured && (
                  <button
                    type="button"
                    disabled={driveSync.status === 'connecting' || driveSync.status === 'syncing'}
                    onClick={() => {
                      void driveSync.connect();
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#2A5C4F] bg-white px-4 py-2 text-xs font-semibold text-[#1E463B] transition-colors hover:bg-[#E8F1EE] disabled:opacity-60"
                  >
                    {driveSync.status === 'connecting' || driveSync.status === 'syncing' ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Connectant...
                      </>
                    ) : (
                      <>
                        <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                        Connectar Google Drive
                      </>
                    )}
                  </button>
                )}
              </div>

              {driveSync.errorMessage && (
                <p
                  role="alert"
                  className="mt-2.5 rounded-xl bg-[#F9ECE7] px-3 py-2 text-xs font-medium text-[#7D3A22]"
                >
                  {driveSync.errorMessage}
                </p>
              )}
            </div>
          </section>
        )}

        {/* STEP 2: 9-FACTOR QUESTIONNAIRE */}
        {step === 'questions' && (
          <section className="space-y-6 rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs sm:p-8">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#4B5953]">
                <span>Pas 1 de 2 · Avaluació actual</span>
                <span>9 factors modificables</span>
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#1E2623]">
                Com et sents ara mateix en cada àrea?
              </h1>
              <p className="text-sm leading-relaxed text-[#4B5953]">
                No hi ha respostes bones ni dolentes: respon pensant en les darreres setmanes per
                detectar on un petit canvi pot aportar més retorn.
              </p>
            </div>

            <div className="space-y-6">
              {WELLBEING_PILLARS.map((pillar) => {
                const factors = WELLBEING_FACTORS.filter((f) => f.pillarId === pillar.id);
                return (
                  <div key={pillar.id} className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-[#EFEAE0] pb-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: pillar.accentHex }}
                        aria-hidden="true"
                      />
                      <h2 className="text-sm font-semibold uppercase tracking-wide text-[#3A4742]">
                        {pillar.name}
                      </h2>
                    </div>

                    <div className="space-y-3">
                      {factors.map((factor) => {
                        const value = scores[factor.id];
                        return (
                          <fieldset
                            key={factor.id}
                            className="rounded-2xl border border-[#EBE5DA] bg-[#FAF8F4]/70 p-4"
                          >
                            <legend className="text-sm font-semibold text-[#1E2623]">
                              {factor.name}
                            </legend>
                            <p className="mt-1 text-sm leading-relaxed text-[#4B5953]">
                              {factor.questionPrompt}
                            </p>

                            <div className="mt-3 grid grid-cols-5 gap-2">
                              {SCORE_LABELS.map((option) => {
                                const selected = value === option.value;
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    onClick={() =>
                                      setScores((prev) => ({
                                        ...prev,
                                        [factor.id]: option.value,
                                      }))
                                    }
                                    aria-pressed={selected}
                                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                                      selected
                                        ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                                        : 'border-[#DDD6C8] bg-white text-[#1E2623] hover:bg-[#F3EFE6]'
                                    }`}
                                  >
                                    <span className="text-sm font-bold">{option.short}</span>
                                    <span
                                      className={`hidden text-[11px] sm:inline ${
                                        selected ? 'text-[#E8F1EE]' : 'text-[#5B6963]'
                                      }`}
                                    >
                                      {option.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#5B6963]">
                              <span>1: {factor.lowAnchor}</span>
                              <span className="text-right">5: {factor.highAnchor}</span>
                            </div>
                          </fieldset>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4">
              {!isRetake ? (
                <button
                  type="button"
                  onClick={() => setStep('welcome')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-4 py-2.5 text-sm font-medium text-[#4B5953] hover:bg-[#F5F1E8]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Enrere
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => setStep('results')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2A5C4F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#214A3F]"
              >
                Veure el meu mapa
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: VISUAL RESULTS & PICK 1-3 HABITS */}
        {step === 'results' && (
          <section className="space-y-6 rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs sm:p-8">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#4B5953]">
                <span>Pas 2 de 2 · El teu punt de partida</span>
                <span>Mitjana global: {analysis.overallAverage} / 5</span>
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#1E2623]">
                Punts forts i àrees amb més marge de millora
              </h1>
              <p className="text-sm leading-relaxed text-[#4B5953]">
                Aquest mapa és una fotografia orientativa, no un examen. En vermell terracota
                marquem les 2 àrees prioritàries on començar a sumar petits hàbits té més sentit
                ara.
              </p>
            </div>

            {/* Chart + Pillar bars */}
            <div className="grid items-center gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3">
                <RadarChart
                  scores={scores}
                  priorityFactorIds={analysis.priorityAreas.map((f) => f.id)}
                />
              </div>

              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-[#1E2623]">Resum per pilars</h2>
                <div className="space-y-3">
                  {analysis.pillarSummaries.map((summary) => {
                    const pillar = PILLARS_BY_ID[summary.pillarId];
                    const widthPct = `${Math.round((summary.average / 5) * 100)}%`;
                    return (
                      <div key={pillar.id} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-[#1E2623]">{pillar.name}</span>
                          <span className="font-semibold text-[#2A5C4F]">
                            {summary.average}/5
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: widthPct, backgroundColor: pillar.accentHex }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Strengths & Priorities callouts */}
                <div className="grid gap-3 pt-2">
                  <div className="rounded-2xl border border-[#E8C9BD] bg-[#F9ECE7] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7D3A22]">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      2 àrees amb més marge de millora
                    </div>
                    <ul className="mt-1.5 space-y-1 text-sm font-medium text-[#1E2623]">
                      {analysis.priorityAreas.map((factor) => (
                        <li key={factor.id} className="flex items-center justify-between gap-2">
                          <span>{factor.name}</span>
                          <span className="text-xs font-semibold text-[#8B3F25]">
                            {scores[factor.id]}/5
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#1E463B]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Punts forts actuals
                    </div>
                    <ul className="mt-1.5 space-y-1 text-sm font-medium text-[#1E2623]">
                      {analysis.strengths.map((factor) => (
                        <li key={factor.id} className="flex items-center justify-between gap-2">
                          <span>{factor.name}</span>
                          <span className="text-xs font-semibold text-[#1E463B]">
                            {scores[factor.id]}/5
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Pick 1-3 focused micro-habits */}
            <div className="space-y-3 border-t border-[#EFEAE0] pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-[#1E2623]">
                    Tria d’1 a 3 micro-hàbits per començar
                  </h2>
                  <p className="text-sm text-[#4B5953]">
                    Et proposem opcions de baixa fricció vinculades a les teves 2 àrees prioritàries.
                    Més endavant podràs personalitzar-los o canviar-los quan vulguis.
                  </p>
                </div>
                <span className="rounded-full border border-[#C5DDD5] bg-[#E8F1EE] px-3 py-1 text-xs font-semibold text-[#1E463B]">
                  {selectedTemplateIds.length} / {MAX_ACTIVE_HABITS} triats
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {suggestedTemplates.map((tpl) => {
                  const isSelected = selectedTemplateIds.includes(tpl.id);
                  const isLimitReached =
                    !isSelected && selectedTemplateIds.length >= MAX_ACTIVE_HABITS;
                  const factor = analysis.priorityAreas.find((f) => f.id === tpl.factorId);

                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={isLimitReached}
                      onClick={() => toggleTemplate(tpl)}
                      aria-pressed={isSelected}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[#2A5C4F] bg-[#E8F1EE]/80'
                          : isLimitReached
                            ? 'cursor-not-allowed border-[#EFEAE0] bg-[#FAF8F4] opacity-55'
                            : 'border-[#E5DFD3] bg-white hover:border-[#2A5C4F]/50 hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isSelected
                            ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                            : 'border-[#C5BEB0] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-snug text-[#1E2623]">
                          {tpl.title}
                        </p>
                        <p className="text-xs text-[#4B5953]">
                          {factor?.shortName} · {tpl.cue}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4">
              <button
                type="button"
                onClick={() => setStep('questions')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-4 py-2.5 text-sm font-medium text-[#4B5953] hover:bg-[#F5F1E8]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Revisar respostes
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2A5C4F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#214A3F]"
              >
                {selectedTemplateIds.length > 0
                  ? 'Guardar i anar a Avui'
                  : 'Continuar i triar hàbits al Pla'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

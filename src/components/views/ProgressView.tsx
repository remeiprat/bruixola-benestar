import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  HeartHandshake,
  Info,
  Layers,
  Lock,
  MessageSquareQuote,
  Moon,
  Smartphone,
  Sparkles,
  Trees,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../../data/dailyVariables';
import { MAX_ACTIVE_HABITS } from '../../data/wellbeingEvidence';
import type {
  ActiveHabit,
  AnalyticsDisplayMode,
  ArchivedHabitInfo,
  AssessmentRecord,
  DailyActivityOption,
  DailyCheckIn,
} from '../../types/wellbeing';
import {
  computeHorizon1Insights,
  computeHorizon2Insights,
  computeHorizon3Insights,
} from '../../utils/analytics';
import { formatShortDateCa } from '../../utils/dates';
import { buildProgressSummary } from '../../utils/scoring';
import { ComparisonRadarChart } from '../charts/ComparisonRadarChart';
import { ProgressChart } from '../charts/ProgressChart';
import { MonthlyBandChart, RollingTrendChart } from '../charts/RollingTrendChart';
import { WeekdayChart } from '../charts/WeekdayChart';

interface ProgressViewProps {
  checkIns: Record<string, DailyCheckIn>;
  activeHabits: ActiveHabit[];
  habitHistory?: Record<string, ArchivedHabitInfo>;
  activityCatalog?: DailyActivityOption[];
  activityHistory?: Record<string, DailyActivityOption>;
  assessmentHistory?: AssessmentRecord[];
  displayMode: AnalyticsDisplayMode;
  onChangeDisplayMode: (mode: AnalyticsDisplayMode) => void;
  onGoToToday: () => void;
}

const MODE_OPTIONS: { id: AnalyticsDisplayMode; label: string }[] = [
  { id: 'visual', label: 'Visual' },
  { id: 'standard', label: 'Estàndard' },
  { id: 'detailed', label: 'Detall estadístic' },
];

function formatSigned(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

function formatDateIsoShort(iso: string): string {
  return formatShortDateCa(iso.slice(0, 10));
}

function describeDiffQualitatively(diff: number): string {
  if (diff >= 0.45) return 'Associació clarament positiva';
  if (diff >= 0.15) return 'Lleugera associació positiva';
  if (diff <= -0.25) return 'Lleugerament més baix en aquests dies';
  return 'Sense diferència notable';
}

export function ProgressView({
  checkIns,
  activeHabits,
  habitHistory,
  activityCatalog,
  activityHistory,
  assessmentHistory,
  displayMode,
  onChangeDisplayMode,
  onGoToToday,
}: ProgressViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);

  const summary = useMemo(
    () => buildProgressSummary(checkIns, rangeDays),
    [checkIns, rangeDays]
  );

  const h1 = useMemo(
    () => computeHorizon1Insights(checkIns, activeHabits),
    [checkIns, activeHabits]
  );

  const h2 = useMemo(
    () =>
      computeHorizon2Insights(
        checkIns,
        activeHabits,
        habitHistory,
        assessmentHistory,
        activityCatalog,
        activityHistory
      ),
    [checkIns, activeHabits, habitHistory, assessmentHistory, activityCatalog, activityHistory]
  );

  const h3 = useMemo(
    () =>
      computeHorizon3Insights(
        checkIns,
        activeHabits,
        habitHistory,
        activityCatalog,
        activityHistory
      ),
    [checkIns, activeHabits, habitHistory, activityCatalog, activityHistory]
  );

  const recentNotes = useMemo(
    () =>
      summary.days
        .filter((d) => d.hasCheckIn && d.note.trim().length > 0)
        .reverse(),
    [summary.days]
  );

  const habitScale = Math.max(activeHabits.length, MAX_ACTIVE_HABITS);
  const showNumbers = displayMode !== 'visual';
  const showTechnical = displayMode === 'detailed';

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
              Observació sense culpa ni ratxes punitives
            </p>
            <h1 className="font-editorial text-2xl font-semibold text-[#1E2623] sm:text-3xl">
              La teva evolució
            </h1>
            <p className="text-sm text-[#4B5953]">
              A mesura que acumules setmanes i mesos, es desbloquegen anàlisis més profundes sense
              soroll ni penalitzacions.
            </p>
          </div>

          <div
            role="group"
            aria-label="Període de visualització del gràfic principal"
            className="inline-flex rounded-xl border border-[#DDD6C8] bg-white p-1"
          >
            <button
              type="button"
              onClick={() => setRangeDays(7)}
              aria-pressed={rangeDays === 7}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                rangeDays === 7
                  ? 'bg-[#2A5C4F] text-white'
                  : 'text-[#4B5953] hover:text-[#1E2623]'
              }`}
            >
              Setmana (7 dies)
            </button>
            <button
              type="button"
              onClick={() => setRangeDays(30)}
              aria-pressed={rangeDays === 30}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                rangeDays === 30
                  ? 'bg-[#2A5C4F] text-white'
                  : 'text-[#4B5953] hover:text-[#1E2623]'
              }`}
            >
              Mes (30 dies)
            </button>
          </div>
        </div>

        {/* 3-mode reading selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2.5">
          <span className="text-xs font-medium text-[#4B5953]">Nivell de lectura:</span>
          <div
            role="group"
            aria-label="Nivell de detall de les anàlisis"
            className="inline-flex flex-wrap gap-1"
          >
            {MODE_OPTIONS.map((opt) => {
              const active = displayMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDisplayMode(opt.id)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#E8F1EE] text-[#1E463B]'
                      : 'text-[#5B6963] hover:bg-[#F5F1E8] hover:text-[#1E2623]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Guilt-free summary cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-4">
          <p className="text-xs font-medium text-[#4B5953]">Dies amb registre</p>
          <p className="mt-1 font-editorial text-2xl font-semibold text-[#1E2623]">
            {summary.loggedDaysCount}{' '}
            <span className="font-sans text-sm font-normal text-[#5B6963]">
              de {rangeDays}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#5B6963]">
            Total acumulat: {h1.totalLoggedDays} dies registrats.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-4">
          <p className="text-xs font-medium text-[#4B5953]">Benestar percebut</p>
          <p className="mt-1 font-editorial text-2xl font-semibold text-[#2A5C4F]">
            {summary.averageWellbeing !== null
              ? showNumbers
                ? `${summary.averageWellbeing} / 5`
                : summary.averageWellbeing >= 3.8
                  ? 'Tendència alta'
                  : summary.averageWellbeing >= 2.8
                    ? 'Equilibrat'
                    : 'Etapa exigent'
              : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5B6963]">
            {summary.averageMood !== null && summary.averageEnergy !== null
              ? showNumbers
                ? `Ànim ${summary.averageMood} · Energia ${summary.averageEnergy}`
                : 'Mitjana combinada d’ànim i energia del període.'
              : 'Encara no hi ha registres en aquest període.'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-4">
          <p className="text-xs font-medium text-[#4B5953]">Dies amb algun micro-hàbit</p>
          <p className="mt-1 font-editorial text-2xl font-semibold text-[#1E2623]">
            {summary.daysWithHabitsCount}
          </p>
          <p className="mt-1 text-xs text-[#5B6963]">
            Compta cada petit pas fet, no les ratxes perfectes.
          </p>
        </div>
      </div>

      {/* Main visual correlation chart */}
      <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1E2623]">
            Benestar percebut i hàbits completats
          </h2>
          {summary.loggedDaysCount === 0 && (
            <button
              type="button"
              onClick={onGoToToday}
              className="rounded-xl bg-[#2A5C4F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#214A3F]"
            >
              Fer el registre d’avui
            </button>
          )}
        </div>

        <ProgressChart days={summary.days} maxHabits={habitScale} />
      </section>

      {/* Descriptive comparison card */}
      {summary.wellbeingWithHabitsAvg !== null &&
        summary.wellbeingWithoutHabitsAvg !== null && (
          <section className="flex items-start gap-3 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE] p-4 text-sm text-[#1E3F35]">
            <HeartHandshake
              className="mt-0.5 h-5 w-5 shrink-0 text-[#2A5C4F]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">Patró observat en els darrers {rangeDays} dies</p>
              <p className="leading-relaxed">
                {showNumbers ? (
                  <>
                    Els dies en què has completat almenys un micro-hàbit, el teu benestar mitjà ha
                    estat de <strong>{summary.wellbeingWithHabitsAvg}/5</strong>, davant de{' '}
                    <strong>{summary.wellbeingWithoutHabitsAvg}/5</strong> en els dies sense hàbits
                    marcats.
                  </>
                ) : (
                  describeDiffQualitatively(
                    summary.wellbeingWithHabitsAvg - summary.wellbeingWithoutHabitsAvg
                  ) + ' en els dies en què has completat algun micro-hàbit.'
                )}
              </p>
              <p className="text-xs text-[#2D5549]">
                Observar una associació personal ajuda a reflexionar, però no prova per si sola
                relació causal (també hi influeixen el context i l’energia prèvia).
              </p>
            </div>
          </section>
        )}

      {/* ================================================================ */}
      {/* HORITZÓ 1 · PRIMERES SETMANES                                     */}
      {/* ================================================================ */}
      <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
            <h2 className="font-editorial text-lg font-semibold text-[#1E2623]">
              Horitzó 1 · Primeres setmanes
            </h2>
          </div>
          <span className="rounded-full border border-[#DFD8CA] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5953]">
            Línia base i adherència
          </span>
        </div>

        {!h1.unlocked && !h1.weeklyNatureSummary ? (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#4B5953]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#76847E]" aria-hidden="true" />
            <p>
              Es desbloqueja a partir de <strong>4 dies registrats</strong> (ara en tens{' '}
              {h1.totalLoggedDays}). Mostrarà la teva línia base separada d’ànim, energia, estrès i
              sentit, els minuts de natura setmanals i la facilitat real de cada hàbit.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Weekly nature progress toward 120 min/week */}
            {h1.weeklyNatureSummary && (
              <div className="space-y-2 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE]/65 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E463B]">
                    <Trees className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                    Contacte amb la natura (darrers 7 dies)
                  </span>
                  <span className="font-semibold text-[#1E463B]">
                    {showNumbers
                      ? `${h1.weeklyNatureSummary.totalMinutes} / ${h1.weeklyNatureSummary.targetMinutes} min`
                      : h1.weeklyNatureSummary.reachedTarget
                        ? 'Llindar de referència assolit'
                        : 'Sumant estones al verd'}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className="h-full rounded-full bg-[#2A5C4F] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (h1.weeklyNatureSummary.totalMinutes /
                            h1.weeklyNatureSummary.targetMinutes) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-[#2D5549]">
                  Referència observacional de l’informe: a partir de 120 min/setmana s’observa més
                  probabilitat de bona salut i benestar alt
                  {showTechnical && ` (${h1.weeklyNatureSummary.daysLogged} dies anotats)`}.
                </p>
              </div>
            )}

            {/* Separate Mood, Energy, Stress & Meaning baselines */}
            {h1.moodBaseline && h1.energyBaseline && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4">
                  <p className="text-xs font-semibold text-[#2A5C4F]">Línia base d’Ànim</p>
                  {showNumbers ? (
                    <p className="mt-1 text-lg font-semibold text-[#1E2623]">
                      Mitjana {h1.moodBaseline.mean}/5{' '}
                      <span className="text-xs font-normal text-[#5B6963]">
                        (mediana {h1.moodBaseline.median})
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-[#1E2623]">
                      {h1.moodBaseline.mean >= 3.8
                        ? 'Estat d’ànim habitualment alt'
                        : h1.moodBaseline.mean >= 2.8
                          ? 'Estat d’ànim moderat i variable'
                          : 'Etapa emocional exigent'}
                    </p>
                  )}
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#5B6963]">
                      n = {h1.totalLoggedDays} · Rang {h1.moodBaseline.min}–{h1.moodBaseline.max} ·
                      SD = {h1.moodBaseline.sd ?? '—'}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4">
                  <p className="text-xs font-semibold text-[#A65336]">Línia base d’Energia</p>
                  {showNumbers ? (
                    <p className="mt-1 text-lg font-semibold text-[#1E2623]">
                      Mitjana {h1.energyBaseline.mean}/5{' '}
                      <span className="text-xs font-normal text-[#5B6963]">
                        (mediana {h1.energyBaseline.median})
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-[#1E2623]">
                      {h1.energyBaseline.mean >= 3.8
                        ? 'Nivell d’energia sòlid'
                        : h1.energyBaseline.mean >= 2.8
                          ? 'Energia intermèdia segons els dies'
                          : 'Fatiga o energia baixa freqüent'}
                    </p>
                  )}
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#5B6963]">
                      n = {h1.totalLoggedDays} · Rang {h1.energyBaseline.min}–
                      {h1.energyBaseline.max} · SD = {h1.energyBaseline.sd ?? '—'}
                    </p>
                  )}
                </div>

                {h1.stressBaseline && (
                  <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4">
                    <p className="text-xs font-semibold text-[#8B3F25]">
                      Línia base d’Estrès / càrrega
                    </p>
                    {showNumbers ? (
                      <p className="mt-1 text-lg font-semibold text-[#1E2623]">
                        Mitjana {h1.stressBaseline.mean}/5{' '}
                        <span className="text-xs font-normal text-[#5B6963]">
                          (mediana {h1.stressBaseline.median})
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-[#1E2623]">
                        {h1.stressBaseline.mean <= 2.3
                          ? 'Càrrega d’estrès habitualment baixa'
                          : h1.stressBaseline.mean <= 3.4
                            ? 'Estrès moderat segons la jornada'
                            : 'Nivell de càrrega o estrès elevat'}
                      </p>
                    )}
                    {showTechnical && (
                      <p className="mt-1 text-[11px] text-[#5B6963]">
                        Rang {h1.stressBaseline.min}–{h1.stressBaseline.max} · SD ={' '}
                        {h1.stressBaseline.sd ?? '—'}
                      </p>
                    )}
                  </div>
                )}

                {h1.meaningBaseline && (
                  <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4">
                    <p className="text-xs font-semibold text-[#8A5E1E]">
                      Sentit del dia (eudaimònic)
                    </p>
                    {showNumbers ? (
                      <p className="mt-1 text-lg font-semibold text-[#1E2623]">
                        Mitjana {h1.meaningBaseline.mean}/5{' '}
                        <span className="text-xs font-normal text-[#5B6963]">
                          (mediana {h1.meaningBaseline.median})
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-[#1E2623]">
                        {h1.meaningBaseline.mean >= 3.8
                          ? 'Sensació freqüent que els dies valen la pena'
                          : 'Sentit quotidià moderat'}
                      </p>
                    )}
                    {showTechnical && (
                      <p className="mt-1 text-[11px] text-[#5B6963]">
                        Rang {h1.meaningBaseline.min}–{h1.meaningBaseline.max} · SD ={' '}
                        {h1.meaningBaseline.sd ?? '—'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Habit adherence / friction check */}
            {h1.habitAdherence.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#4B5953]">
                  Facilitat real dels micro-hàbits actius
                </p>
                <div className="space-y-2">
                  {h1.habitAdherence.map((item) => (
                    <div
                      key={item.habitId}
                      className="space-y-1 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/60 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#1E2623]">{item.title}</span>
                        <span className="font-semibold text-[#2A5C4F]">
                          {showNumbers
                            ? `${item.ratePct}% (${item.completedCount}/${item.totalLoggedDays} dies)`
                            : item.ratePct >= 60
                              ? 'Molt integrat'
                              : item.ratePct >= 25
                                ? 'En procés'
                                : 'Potser massa exigent'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE4D9]">
                        <div
                          className="h-full rounded-full bg-[#2A5C4F]"
                          style={{ width: `${item.ratePct}%` }}
                        />
                      </div>
                      {item.ratePct < 25 && (
                        <p className="text-[11px] text-[#7D3A22]">
                          Pista pràctica: si surt poc sovint, prova de fer-lo encara més curt al Pla.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gratitude note & Weekday vs Weekend signals */}
            <div className="grid gap-3 sm:grid-cols-2">
              {h1.noteComparison && (
                <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3.5 text-xs">
                  <p className="font-semibold text-[#1E2623]">Dies amb nota de reflexió</p>
                  <p className="mt-1 leading-relaxed text-[#4B5953]">
                    {showNumbers ? (
                      <>
                        Benestar mitjà amb nota:{' '}
                        <strong className="text-[#2A5C4F]">
                          {h1.noteComparison.withNoteAvg}/5
                        </strong>{' '}
                        vs. sense nota: <strong>{h1.noteComparison.withoutNoteAvg}/5</strong>.
                      </>
                    ) : (
                      describeDiffQualitatively(
                        h1.noteComparison.withNoteAvg - h1.noteComparison.withoutNoteAvg
                      )
                    )}
                  </p>
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#5B6963]">
                      n amb nota = {h1.noteComparison.withNoteCount} · sense nota ={' '}
                      {h1.noteComparison.withoutNoteCount}
                    </p>
                  )}
                </div>
              )}

              {h1.weekdayVsWeekend && (
                <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3.5 text-xs">
                  <p className="font-semibold text-[#1E2623]">Entre setmana vs. cap de setmana</p>
                  <p className="mt-1 leading-relaxed text-[#4B5953]">
                    {showNumbers ? (
                      <>
                        Dl–Dv: ànim <strong>{h1.weekdayVsWeekend.weekdayMood}</strong> / energia{' '}
                        <strong>{h1.weekdayVsWeekend.weekdayEnergy}</strong> · Ds–Dg: ànim{' '}
                        <strong>{h1.weekdayVsWeekend.weekendMood}</strong> / energia{' '}
                        <strong>{h1.weekdayVsWeekend.weekendEnergy}</strong>.
                      </>
                    ) : h1.weekdayVsWeekend.weekendEnergy - h1.weekdayVsWeekend.weekdayEnergy >=
                      0.4 ? (
                      'L’energia sol recuperar-se notablement el cap de setmana.'
                    ) : (
                      'Ritme força estable entre dies laborables i cap de setmana.'
                    )}
                  </p>
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#5B6963]">
                      n laborables = {h1.weekdayVsWeekend.weekdayCount} · cap de setmana ={' '}
                      {h1.weekdayVsWeekend.weekendCount}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* HORITZÓ 2 · PRIMERS MESOS (1–3 MESOS)                             */}
      {/* ================================================================ */}
      <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
            <h2 className="font-editorial text-lg font-semibold text-[#1E2623]">
              Horitzó 2 · Primers mesos
            </h2>
          </div>
          <span className="rounded-full border border-[#DFD8CA] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5953]">
            Tendència 7 d · Dia següent · Hàbits
          </span>
        </div>

        {h2.unlockedCount === 0 ? (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#4B5953]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#76847E]" aria-hidden="true" />
            <p>
              Les anàlisis d’Horitzó 2 s’activen progressivament a partir de{' '}
              <strong>12–14 dies registrats</strong> (o en fer una 2a avaluació dels 9 factors):
              mitjana mòbil de 7 dies, efecte al dia següent (<code>t → t+1</code>), associació
              per hàbit, perfil <code>Dl–Dg</code> i radar comparatiu.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {h2.rollingTrend.length >= 2 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Tendència suavitzada (mitjana mòbil 7 dies)
                </h3>
                <RollingTrendChart points={h2.rollingTrend} />
              </div>
            )}

            {h2.stability && (
              <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4 text-xs">
                <p className="font-semibold text-[#1E2623]">Estabilitat emocional recent</p>
                <p className="mt-1 leading-relaxed text-[#4B5953]">
                  {showNumbers ? (
                    <>
                      Variabilitat (SD): ànim <strong>{h2.stability.moodSd}</strong> · energia{' '}
                      <strong>{h2.stability.energySd}</strong>{' '}
                      {showTechnical &&
                        `(IQR ànim = ${h2.stability.moodIqr}, IQR energia = ${h2.stability.energyIqr}, n = ${h2.stability.sampleSize})`}
                    </>
                  ) : h2.stability.moodSd <= 0.75 ? (
                    'Les teves puntuacions recents es mouen dins una franja força estable.'
                  ) : (
                    'Hi ha oscil·lacions notables entre dies bons i dies més pesats.'
                  )}
                </p>
              </div>
            )}

            {h2.habitAssociations.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Associació per hàbit (mateix dia)
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {h2.habitAssociations.map((item) => (
                    <div
                      key={item.habitId}
                      className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3.5 text-xs"
                    >
                      <p className="font-semibold text-[#1E2623]">{item.title}</p>
                      <p className="mt-1 text-[#4B5953]">
                        {showNumbers ? (
                          <>
                            Diferència en benestar:{' '}
                            <strong
                              className={
                                item.wellbeingDiff >= 0 ? 'text-[#1E463B]' : 'text-[#8B3F25]'
                              }
                            >
                              {formatSigned(item.wellbeingDiff)}
                            </strong>{' '}
                            (ànim {formatSigned(item.moodDiff)} · energia{' '}
                            {formatSigned(item.energyDiff)})
                          </>
                        ) : (
                          describeDiffQualitatively(item.wellbeingDiff)
                        )}
                      </p>
                      {showTechnical && (
                        <p className="mt-1 text-[11px] text-[#5B6963]">
                          Spearman ρ = {item.spearmanRho ?? '—'} · fet {item.doneCount} d / no fet{' '}
                          {item.notDoneCount} d
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {h2.laggedAssociations.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Efecte al dia següent (<code>t → t+1</code>)
                </h3>
                <p className="text-xs text-[#4B5953]">
                  Compara l’energia i l’ànim de l’endemà segons si vas fer l’hàbit el dia anterior
                  (només parelles consecutives reals).
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {h2.laggedAssociations.map((item) => (
                    <div
                      key={`lag-${item.habitId}`}
                      className="rounded-2xl border border-[#DCE6E1] bg-[#F4F8F6] p-3.5 text-xs"
                    >
                      <p className="font-semibold text-[#1E2623]">{item.title}</p>
                      <p className="mt-1 text-[#2D4D42]">
                        {showNumbers ? (
                          <>
                            Energia l’endemà:{' '}
                            <strong>{formatSigned(item.nextDayEnergyDiff)}</strong> · Ànim l’endemà:{' '}
                            <strong>{formatSigned(item.nextDayMoodDiff)}</strong>
                          </>
                        ) : (
                          describeDiffQualitatively(item.nextDayEnergyDiff) + ' en energia l’endemà.'
                        )}
                      </p>
                      {showTechnical && (
                        <p className="mt-1 text-[11px] text-[#4B5953]">
                          ρ energia(t+1) = {item.nextDayEnergyRho ?? '—'} · {item.pairsCount}{' '}
                          parelles consecutives ({item.donePairs} amb hàbit)
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sleep, Company/Loneliness & Social Media insights */}
            {(h2.sleepInsights || h2.companyInsights || h2.socialMediaInsights) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {h2.sleepInsights && (
                  <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1E2623]">
                      <Moon className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                      Son vs. Energia i Ànim
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#4B5953]">
                      {h2.sleepInsights.optimalSleepEnergyAvg !== null &&
                      h2.sleepInsights.shortSleepEnergyAvg !== null ? (
                        showNumbers ? (
                          <>
                            Dormint 7–8 h: energia mitjana{' '}
                            <strong className="text-[#1E463B]">
                              {h2.sleepInsights.optimalSleepEnergyAvg}/5
                            </strong>{' '}
                            vs. menys de 7 h:{' '}
                            <strong>{h2.sleepInsights.shortSleepEnergyAvg}/5</strong>.
                          </>
                        ) : (
                          describeDiffQualitatively(
                            h2.sleepInsights.optimalSleepEnergyAvg -
                              h2.sleepInsights.shortSleepEnergyAvg
                          ) + ' en energia quan descanses 7–8 hores.'
                        )
                      ) : (
                        'La qualitat del descans es correlaciona amb el teu nivell d’energia diari.'
                      )}
                    </p>
                    {showTechnical && (
                      <p className="mt-1 text-[11px] text-[#5B6963]">
                        n = {h2.sleepInsights.sampleSize} · ρ qualitat–energia ={' '}
                        {h2.sleepInsights.qualityEnergyRho ?? '—'} · ρ qualitat–ànim ={' '}
                        {h2.sleepInsights.qualityMoodRho ?? '—'}
                      </p>
                    )}
                  </div>
                )}

                {h2.companyInsights && (
                  <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1E2623]">
                      <Users className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                      Companyia i soledat percebuda
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#4B5953]">
                      {h2.companyInsights.lonelyWellbeingAvg !== null &&
                      h2.companyInsights.notLonelyWellbeingAvg !== null ? (
                        showNumbers ? (
                          <>
                            Dies sense soledat:{' '}
                            <strong className="text-[#1E463B]">
                              {h2.companyInsights.notLonelyWellbeingAvg}/5
                            </strong>{' '}
                            vs. dies amb sensació de soledat:{' '}
                            <strong className="text-[#8B3F25]">
                              {h2.companyInsights.lonelyWellbeingAvg}/5
                            </strong>
                            .
                          </>
                        ) : (
                          'La sensació subjectiva de soledat marca una diferència visible en el benestar del dia.'
                        )
                      ) : h2.companyInsights.companyMoodRho !== null &&
                        h2.companyInsights.companyMoodRho >= 0.25 ? (
                        'Més companyia durant el dia s’associa amb un estat d’ànim més alt.'
                      ) : (
                        'El grau de companyia mostra una relació suau o variable amb l’ànim.'
                      )}
                    </p>
                    {showTechnical && (
                      <p className="mt-1 text-[11px] text-[#5B6963]">
                        ρ companyia–ànim = {h2.companyInsights.companyMoodRho ?? '—'} (n=
                        {h2.companyInsights.companySampleSize}) · dies soledat ={' '}
                        {h2.companyInsights.lonelyDaysCount}
                      </p>
                    )}
                  </div>
                )}

                {h2.socialMediaInsights && (
                  <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4 text-xs sm:col-span-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1E2623]">
                      <Smartphone className="h-3.5 w-3.5 text-[#A65336]" aria-hidden="true" />
                      Ús passiu de xarxes socials (&lt; 1 h vs. ≥ 1 h)
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#4B5953]">
                      {showNumbers ? (
                        <>
                          Dies amb menys d’1 h de xarxes:{' '}
                          <strong className="text-[#1E463B]">
                            {h2.socialMediaInsights.lowUsageWellbeingAvg}/5
                          </strong>{' '}
                          vs. dies amb 1 h o més:{' '}
                          <strong>{h2.socialMediaInsights.higherUsageWellbeingAvg}/5</strong>.
                        </>
                      ) : (
                        describeDiffQualitatively(
                          h2.socialMediaInsights.lowUsageWellbeingAvg -
                            h2.socialMediaInsights.higherUsageWellbeingAvg
                        ) + ' en dies amb menys d’1 hora de consum passiu de xarxes.'
                      )}
                    </p>
                    {showTechnical && (
                      <p className="mt-1 text-[11px] text-[#5B6963]">
                        n (&lt; 1 h) = {h2.socialMediaInsights.lowCount} · n (≥ 1 h) ={' '}
                        {h2.socialMediaInsights.higherCount}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Top daily activities associated with higher wellbeing */}
            {h2.activityAssociations.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Activitats del dia amb més retorn observat
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {h2.activityAssociations.map((item) => {
                    const catLabel =
                      ACTIVITY_CATEGORIES.find((c) => c.id === item.category)?.label ?? '';
                    return (
                      <div
                        key={item.activityId}
                        className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#1E2623]">{item.label}</p>
                          <span className="rounded-full bg-[#EFEAE0] px-2 py-0.5 text-[10px] font-medium text-[#4B5953]">
                            {catLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[#4B5953]">
                          {showNumbers ? (
                            <>
                              Benestar:{' '}
                              <strong
                                className={
                                  item.wellbeingDiff >= 0 ? 'text-[#1E463B]' : 'text-[#8B3F25]'
                                }
                              >
                                {formatSigned(item.wellbeingDiff)}
                              </strong>{' '}
                              (ànim {formatSigned(item.moodDiff)} · energia{' '}
                              {formatSigned(item.energyDiff)})
                            </>
                          ) : (
                            describeDiffQualitatively(item.wellbeingDiff)
                          )}
                        </p>
                        {showTechnical && (
                          <p className="mt-1 text-[11px] text-[#5B6963]">
                            Spearman ρ = {item.spearmanRho ?? '—'} · fet {item.doneCount} d / no fet{' '}
                            {item.notDoneCount} d
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {h2.weekdayProfile && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Perfil per dia de la setmana
                </h3>
                <WeekdayChart items={h2.weekdayProfile} showValues={showNumbers} />
              </div>
            )}

            {h2.assessmentComparison && (
              <div className="space-y-3 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1E2623]">
                    Evolució dels 9 factors ({h2.assessmentComparison.totalCount} avaluacions)
                  </h3>
                </div>
                <ComparisonRadarChart
                  firstScores={h2.assessmentComparison.first.scores}
                  latestScores={h2.assessmentComparison.latest.scores}
                  firstLabel={formatDateIsoShort(h2.assessmentComparison.first.completedAt)}
                  latestLabel={formatDateIsoShort(h2.assessmentComparison.latest.completedAt)}
                />
                {h2.assessmentComparison.biggestGains.length > 0 && (
                  <p className="text-xs text-[#1E463B]">
                    Més millora:{' '}
                    {h2.assessmentComparison.biggestGains
                      .map((g) => `${g.name} (${showNumbers ? `+${g.delta}` : 'en alça'})`)
                      .join(', ')}
                    .
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* HORITZÓ 3 · DIVERSOS MESOS (3–12+ MESOS)                          */}
      {/* ================================================================ */}
      <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
            <h2 className="font-editorial text-lg font-semibold text-[#1E2623]">
              Horitzó 3 · Diversos mesos
            </h2>
          </div>
          <span className="rounded-full border border-[#DFD8CA] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5953]">
            Llarga durada · Resiliència · Notes
          </span>
        </div>

        {h3.unlockedCount === 0 ? (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#4B5953]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#76847E]" aria-hidden="true" />
            <p>
              Quan acumulis diversos mesos (o ≥ 15 notes de reflexió), es desbloquejaran: evolució
              mensual amb banda central, temps de recuperació després de dies baixos, acoblament
              ànim–energia, efecte dosi (0–3 hàbits), impacte per pilars i temes recurrents locals
              de les teves notes.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {h3.monthlySeries.length >= 3 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1E2623]">
                    Evolució mensual i estacionalitat
                  </h3>
                  {h3.longTermSlopePerMonth !== null && (
                    <span className="text-xs font-medium text-[#2A5C4F]">
                      {showTechnical
                        ? `Pendent Theil-Sen: ${formatSigned(h3.longTermSlopePerMonth)} / mes`
                        : h3.longTermSlopePerMonth > 0.05
                          ? 'Tendència sostinguda a l’alça'
                          : h3.longTermSlopePerMonth < -0.05
                            ? 'Tendència lleugerament a la baixa'
                            : 'Trajectòria estable'}
                    </span>
                  )}
                </div>
                <MonthlyBandChart months={h3.monthlySeries} />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {h3.resilience && (
                <div className="rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE]/70 p-4 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#1E463B]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Resiliència i recuperació
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#24473D]">
                    {showNumbers ? (
                      <>
                        Després d’un dia baix (≤ 2), sols recuperar un nivell confortable (≥ 3,5) en
                        una mediana de <strong>{h3.resilience.medianRecoveryDays} dies</strong>.
                      </>
                    ) : (
                      'Les davallades solen ser transitòries i recuperes el to en pocs dies.'
                    )}
                  </p>
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#356254]">
                      Calculat sobre {h3.resilience.episodesCount} episodis baixos amb seguiment.
                    </p>
                  )}
                </div>
              )}

              {h3.moodEnergyCoupling && (
                <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#1E2623]">
                    <BarChart3 className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                    Relació Ànim ↔ Energia
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#4B5953]">
                    {h3.moodEnergyCoupling.spearmanRho >= 0.55
                      ? 'El teu ànim i la teva energia caminen molt lligats: cuidar el descans físic sol protegir l’estat d’ànim.'
                      : h3.moodEnergyCoupling.spearmanRho >= 0.25
                        ? 'Hi ha una relació moderada entre ànim i energia, però sovint es mouen per separat.'
                        : 'Ànim i energia es comporten de manera força independent en el teu dia a dia.'}
                  </p>
                  {showTechnical && (
                    <p className="mt-1 text-[11px] text-[#5B6963]">
                      Spearman ρ = {h3.moodEnergyCoupling.spearmanRho} · n ={' '}
                      {h3.moodEnergyCoupling.sampleSize}
                    </p>
                  )}
                </div>
              )}
            </div>

            {h3.doseResponse && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Efecte dosi (segons nombre de micro-hàbits completats)
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {h3.doseResponse.map((b) => (
                    <div
                      key={b.habitCount}
                      className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-3 text-center"
                    >
                      <p className="text-xs font-medium text-[#5B6963]">
                        {b.habitCount === 3 ? '3 hàbits' : `${b.habitCount} hàbits`}
                      </p>
                      <p className="mt-1 font-editorial text-lg font-semibold text-[#2A5C4F]">
                        {showNumbers ? `${b.wellbeingMean}/5` : b.wellbeingMean >= 3.8 ? 'Alt' : 'Mitjà'}
                      </p>
                      {showTechnical && (
                        <p className="text-[10px] text-[#5B6963]">
                          med {b.wellbeingMedian} · n={b.daysCount}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {h3.pillarImpacts.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Pilars amb més associació sostinguda
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {h3.pillarImpacts.map((p) => (
                    <div
                      key={p.pillarId}
                      className="flex items-center justify-between rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-[#1E2623]">{p.pillarName}</span>
                      <span
                        className={`font-semibold ${
                          p.diff >= 0 ? 'text-[#1E463B]' : 'text-[#8B3F25]'
                        }`}
                      >
                        {showNumbers
                          ? `${formatSigned(p.diff)} (${p.doneDays} d)`
                          : describeDiffQualitatively(p.diff)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {h3.activityCategoryImpacts.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Activitats per àmbit (A casa, Ciutat, Activitat)
                </h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  {h3.activityCategoryImpacts.map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-[#1E2623]">{c.label}</span>
                      <span
                        className={`font-semibold ${
                          c.diff >= 0 ? 'text-[#1E463B]' : 'text-[#8B3F25]'
                        }`}
                      >
                        {showNumbers
                          ? `${formatSigned(c.diff)} (${c.doneDays} d)`
                          : describeDiffQualitatively(c.diff)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {h3.contextTagImpacts.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Pes del context extern (per no culpabilitzar els hàbits)
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {h3.contextTagImpacts.map((ctx) => (
                    <div
                      key={ctx.tag}
                      className="flex items-center justify-between rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-[#1E2623]">{ctx.label}</span>
                      <span
                        className={`font-semibold ${
                          ctx.wellbeingDiff >= 0 ? 'text-[#1E463B]' : 'text-[#8B3F25]'
                        }`}
                      >
                        {showNumbers
                          ? `${formatSigned(ctx.wellbeingDiff)} (${ctx.daysCount} d)`
                          : describeDiffQualitatively(ctx.wellbeingDiff)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Local Catalan lexical theme extractor */}
            {h3.lexicalThemes && (
              <div className="space-y-3 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1E2623]">
                    Temes recurrents a les teves notes (100% local)
                  </h3>
                  {showTechnical && (
                    <span className="text-[11px] text-[#5B6963]">
                      {h3.lexicalThemes.totalNotesCount} notes analitzades al navegador
                    </span>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-[#1E463B]">
                      Més freqüents en dies alts (≥ 4)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {h3.lexicalThemes.highDaysKeywords.length > 0 ? (
                        h3.lexicalThemes.highDaysKeywords.map((kw) => (
                          <span
                            key={`hi-${kw.word}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#C5DDD5] bg-[#E8F1EE] px-2.5 py-1 text-xs font-medium text-[#1E463B]"
                          >
                            {kw.word}
                            {showNumbers && (
                              <span className="text-[10px] opacity-75">×{kw.count}</span>
                            )}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#5B6963]">Encara sense mots repetits.</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#7D3A22]">
                      Més freqüents en dies exigents (≤ 2,5)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {h3.lexicalThemes.lowDaysKeywords.length > 0 ? (
                        h3.lexicalThemes.lowDaysKeywords.map((kw) => (
                          <span
                            key={`lo-${kw.word}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E8C9BD] bg-[#F9ECE7] px-2.5 py-1 text-xs font-medium text-[#7D3A22]"
                          >
                            {kw.word}
                            {showNumbers && (
                              <span className="text-[10px] opacity-75">×{kw.count}</span>
                            )}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#5B6963]">Encara sense mots repetits.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Methodological honesty note */}
      <aside className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F5F1E8] p-4 text-xs leading-relaxed text-[#4B5953]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
        <p>
          Les anàlisis es calculen al 100% dins del teu navegador sobre dades autoinformades. Els
          patrons personals serveixen per detectar tendències i adaptar hàbits, però mai no proven
          causalitat única ni substitueixen una valoració professional.
        </p>
      </aside>

      {/* Recent reflection/gratitude notes */}
      <section className="space-y-3 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <MessageSquareQuote className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#1E2623]">
            Notes de reflexió i gratitud recents
          </h2>
        </div>

        {recentNotes.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl bg-[#FAF8F4] p-4 text-xs text-[#5B6963]">
            <Calendar className="h-4 w-4 shrink-0 text-[#76847E]" aria-hidden="true" />
            <span>
              Les línies breus que escriguis al registre d’Avui apareixeran aquí per revisar-les
              quan et vingui de gust.
            </span>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {recentNotes.map((item) => (
              <li
                key={item.date}
                className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4]/70 px-4 py-3"
              >
                <div className="flex items-center justify-between text-xs text-[#5B6963]">
                  <span className="font-semibold text-[#2A5C4F]">
                    {formatShortDateCa(item.date)}
                  </span>
                  <span>
                    Ànim {item.mood}/5 · Energia {item.energy}/5
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#1E2623]">{item.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

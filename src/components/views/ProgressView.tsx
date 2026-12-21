import { useMemo, useState } from 'react';
import { Calendar, HeartHandshake, Info, MessageSquareQuote } from 'lucide-react';
import { MAX_ACTIVE_HABITS } from '../../data/wellbeingEvidence';
import type { ActiveHabit, DailyCheckIn } from '../../types/wellbeing';
import { formatShortDateCa } from '../../utils/dates';
import { buildProgressSummary } from '../../utils/scoring';
import { ProgressChart } from '../charts/ProgressChart';

interface ProgressViewProps {
  checkIns: Record<string, DailyCheckIn>;
  activeHabits: ActiveHabit[];
  onGoToToday: () => void;
}

export function ProgressView({ checkIns, activeHabits, onGoToToday }: ProgressViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);

  const summary = useMemo(
    () => buildProgressSummary(checkIns, rangeDays),
    [checkIns, rangeDays]
  );

  const recentNotes = useMemo(
    () =>
      summary.days
        .filter((d) => d.hasCheckIn && d.note.trim().length > 0)
        .reverse(),
    [summary.days]
  );

  const habitScale = Math.max(activeHabits.length, MAX_ACTIVE_HABITS);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
            Observació sense culpa ni ratxes punitives
          </p>
          <h1 className="font-editorial text-2xl font-semibold text-[#1E2623] sm:text-3xl">
            La teva evolució
          </h1>
          <p className="text-sm text-[#4B5953]">
            Observa com es mouen el teu estat d’ànim, l’energia i els petits hàbits al llarg del
            temps. Saltar-se un dia forma part de la vida normal.
          </p>
        </div>

        <div
          role="group"
          aria-label="Període de visualització"
          className="inline-flex rounded-xl border border-[#DDD6C8] bg-white p-1"
        >
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            aria-pressed={rangeDays === 7}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              rangeDays === 30
                ? 'bg-[#2A5C4F] text-white'
                : 'text-[#4B5953] hover:text-[#1E2623]'
            }`}
          >
            Mes (30 dies)
          </button>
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
            Cada registre aporta perspectiva, sense obligació diària.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-4">
          <p className="text-xs font-medium text-[#4B5953]">Benestar mitjà percebut</p>
          <p className="mt-1 font-editorial text-2xl font-semibold text-[#2A5C4F]">
            {summary.averageWellbeing !== null ? `${summary.averageWellbeing} / 5` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5B6963]">
            {summary.averageMood !== null && summary.averageEnergy !== null
              ? `Ànim ${summary.averageMood} · Energia ${summary.averageEnergy}`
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

      {/* Descriptive comparison card (only when statistically sensible) */}
      {summary.wellbeingWithHabitsAvg !== null &&
      summary.wellbeingWithoutHabitsAvg !== null ? (
        <section className="flex items-start gap-3 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE] p-4 text-sm text-[#1E3F35]">
          <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Patró observat en els darrers {rangeDays} dies</p>
            <p className="leading-relaxed">
              Els dies en què has completat almenys un micro-hàbit, el teu benestar mitjà ha estat
              de <strong>{summary.wellbeingWithHabitsAvg}/5</strong>, davant de{' '}
              <strong>{summary.wellbeingWithoutHabitsAvg}/5</strong> en els dies sense hàbits
              marcats.
            </p>
            <p className="text-xs text-[#2D5549]">
              Recorda el criteri científic: observar una associació personal ajuda a reflexionar,
              però no prova per si sola relació causal (hi influeixen el descans, l’entorn i els
              esdeveniments del dia).
            </p>
          </div>
        </section>
      ) : (
        <aside className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F5F1E8] p-4 text-xs leading-relaxed text-[#4B5953]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
          <p>
            Quan tinguis diversos dies registrats (tant dies amb algun hàbit fet com dies de
            descans), aquí veuràs una comparativa descriptiva suau del teu benestar mitjà.
          </p>
        </aside>
      )}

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

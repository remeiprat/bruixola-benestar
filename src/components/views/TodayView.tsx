import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Smile,
} from 'lucide-react';
import { FACTORS_BY_ID, PILLARS_BY_ID } from '../../data/wellbeingEvidence';
import type {
  ActiveHabit,
  DailyCheckIn,
  FactorId,
  ReminderSettings,
} from '../../types/wellbeing';
import {
  formatFullDateCa,
  formatShortDateCa,
  formatWeekdayShortCa,
  getRecentDateKeys,
  toLocalDateKey,
} from '../../utils/dates';
import { DEFAULT_DAILY_REMINDER_MESSAGE } from '../../utils/reminders';

interface TodayViewProps {
  activeHabits: ActiveHabit[];
  checkIns: Record<string, DailyCheckIn>;
  reminders: ReminderSettings;
  showDailyInAppReminder: boolean;
  onSaveCheckIn: (entry: DailyCheckIn) => void;
  onGoToPlan: () => void;
  onOpenEvidenceForFactor: (factorId: FactorId) => void;
  onOpenReminders: () => void;
}

const MOOD_SCALE = [
  { value: 1, label: 'Molt baix' },
  { value: 2, label: 'Baix' },
  { value: 3, label: 'Neutre' },
  { value: 4, label: 'Bo' },
  { value: 5, label: 'Molt bo' },
];

const ENERGY_SCALE = [
  { value: 1, label: 'Esgotat/da' },
  { value: 2, label: 'Just/a' },
  { value: 3, label: 'Suficient' },
  { value: 4, label: 'Actiu/va' },
  { value: 5, label: 'Plenitud' },
];

export function TodayView({
  activeHabits,
  checkIns,
  reminders,
  showDailyInAppReminder,
  onSaveCheckIn,
  onGoToPlan,
  onOpenEvidenceForFactor,
  onOpenReminders,
}: TodayViewProps) {
  const todayKey = toLocalDateKey();
  const recentDates = getRecentDateKeys(7);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const existingEntry = checkIns[selectedDate];

  const [mood, setMood] = useState<number>(existingEntry?.mood ?? 3);
  const [energy, setEnergy] = useState<number>(existingEntry?.energy ?? 3);
  const [completedHabitIds, setCompletedHabitIds] = useState<string[]>(
    existingEntry?.completedHabitIds ?? []
  );
  const [note, setNote] = useState<string>(existingEntry?.note ?? '');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    const entry = checkIns[selectedDate];
    setMood(entry?.mood ?? 3);
    setEnergy(entry?.energy ?? 3);
    setCompletedHabitIds(entry?.completedHabitIds ?? []);
    setNote(entry?.note ?? '');
  }, [selectedDate, checkIns]);

  useEffect(() => {
    setJustSaved(false);
  }, [selectedDate]);

  const toggleHabit = (habitId: string) => {
    setCompletedHabitIds((prev) =>
      prev.includes(habitId) ? prev.filter((id) => id !== habitId) : [...prev, habitId]
    );
    setJustSaved(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCheckIn({
      date: selectedDate,
      mood,
      energy,
      completedHabitIds,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
    });
    setJustSaved(true);
  };

  const isToday = selectedDate === todayKey;
  const hasAnyReminderActive = reminders.daily.enabled || reminders.weekly.enabled;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
            Registre breu · menys d’1 minut
          </p>
          <h1 className="font-editorial text-2xl font-semibold capitalize text-[#1E2623] sm:text-3xl">
            {isToday ? 'Com va el dia avui?' : formatFullDateCa(selectedDate)}
          </h1>
          <p className="text-sm text-[#4B5953]">
            {isToday
              ? `${formatFullDateCa(selectedDate)}. Anota com et sents i els petits passos fets, sense pressió.`
              : 'Pots completar o revisar qualsevol dia recent al teu ritme.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenReminders}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            hasAnyReminderActive
              ? 'border-[#C5DDD5] bg-[#E8F1EE] text-[#1E463B] hover:bg-[#D8E9E3]'
              : 'border-[#DDD6C8] bg-white text-[#4B5953] hover:bg-[#F5F1E8] hover:text-[#1E2623]'
          }`}
        >
          <Bell className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
          <span>
            {reminders.daily.enabled
              ? `Avís ${reminders.daily.time}`
              : reminders.weekly.enabled
                ? `Avís setmanal`
                : 'Avisos'}
          </span>
        </button>
      </header>

      {isToday && showDailyInAppReminder && (
        <aside
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE]/80 px-4 py-3 text-sm text-[#1E463B]"
        >
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
            <span>{reminders.daily.message.trim() || DEFAULT_DAILY_REMINDER_MESSAGE}</span>
          </div>
          <button
            type="button"
            onClick={onOpenReminders}
            className="text-xs font-semibold text-[#2A5C4F] underline-offset-2 hover:underline"
          >
            Ajustar horari
          </button>
        </aside>
      )}

      {/* Subtle 7-day selector */}
      <div
        aria-label="Seleccionar dia dels darrers 7 dies"
        className="grid grid-cols-7 gap-1.5 rounded-2xl border border-[#E5DFD3] bg-white p-2"
      >
        {recentDates.map((dateKey) => {
          const isSelected = dateKey === selectedDate;
          const hasEntry = Boolean(checkIns[dateKey]);
          const dayNum = dateKey.slice(8, 10).replace(/^0/, '');
          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => setSelectedDate(dateKey)}
              aria-pressed={isSelected}
              className={`flex flex-col items-center justify-center rounded-xl py-2 text-center transition-colors ${
                isSelected
                  ? 'bg-[#2A5C4F] text-white'
                  : 'text-[#4B5953] hover:bg-[#F4F0E8] hover:text-[#1E2623]'
              }`}
            >
              <span className="text-[11px] font-medium">{formatWeekdayShortCa(dateKey)}</span>
              <span className="mt-0.5 text-sm font-semibold">{dayNum}</span>
              <span
                aria-hidden="true"
                className={`mt-1 h-1.5 w-1.5 rounded-full ${
                  hasEntry
                    ? isSelected
                      ? 'bg-[#D7ECE4]'
                      : 'bg-[#2A5C4F]'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Mood & Energy card */}
        <section className="space-y-5 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <fieldset className="space-y-2.5">
            <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <Smile className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              Estat d’ànim
            </legend>
            <div className="grid grid-cols-5 gap-2">
              {MOOD_SCALE.map((item) => {
                const selected = mood === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setMood(item.value);
                      setJustSaved(false);
                    }}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2.5 text-center transition-colors ${
                      selected
                        ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                        : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                    }`}
                  >
                    <span className="text-base font-bold">{item.value}</span>
                    <span
                      className={`mt-0.5 text-[11px] leading-tight ${
                        selected ? 'text-[#E8F1EE]' : 'text-[#52605A]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2.5 border-t border-[#F0EBE1] pt-5">
            <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <BatteryCharging className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              Energia del dia
            </legend>
            <div className="grid grid-cols-5 gap-2">
              {ENERGY_SCALE.map((item) => {
                const selected = energy === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setEnergy(item.value);
                      setJustSaved(false);
                    }}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2.5 text-center transition-colors ${
                      selected
                        ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                        : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                    }`}
                  >
                    <span className="text-base font-bold">{item.value}</span>
                    <span
                      className={`mt-0.5 text-[11px] leading-tight ${
                        selected ? 'text-[#E8F1EE]' : 'text-[#52605A]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </section>

        {/* Active micro-habits checklist */}
        <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#1E2623]">
                Els teus micro-hàbits actius
              </h2>
              <p className="text-xs text-[#4B5953]">
                Marca el que has pogut fer. Un dia sense marcar-ne cap no esborra res.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToPlan}
              className="text-xs font-semibold text-[#2A5C4F] underline-offset-2 hover:underline"
            >
              Ajustar pla
            </button>
          </div>

          {activeHabits.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D6CEC0] bg-[#FAF8F4] p-5 text-center">
              <Compass className="mx-auto h-6 w-6 text-[#2A5C4F]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#1E2623]">
                Encara no tens cap micro-hàbit actiu al teu pla.
              </p>
              <p className="mt-1 text-xs text-[#4B5953]">
                Triar-ne entre 1 i 3 t’ajudarà a enfocar-te sense sobrecàrrega.
              </p>
              <button
                type="button"
                onClick={onGoToPlan}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#2A5C4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
              >
                Triar micro-hàbits al Pla
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeHabits.map((habit) => {
                const isDone = completedHabitIds.includes(habit.id);
                const factor = FACTORS_BY_ID[habit.factorId];
                const pillar = PILLARS_BY_ID[factor.pillarId];
                return (
                  <div
                    key={habit.id}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                      isDone
                        ? 'border-[#2A5C4F] bg-[#E8F1EE]/75'
                        : 'border-[#E7E1D6] bg-[#FAF8F4]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabit(habit.id)}
                      aria-pressed={isDone}
                      aria-label={`${isDone ? 'Desmarcar' : 'Marcar'} hàbit: ${habit.title}`}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isDone
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#BFB7A8] bg-white hover:border-[#2A5C4F]'
                      }`}
                    >
                      {isDone && <Check className="h-4 w-4" aria-hidden="true" />}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleHabit(habit.id)}
                        className={`block text-left text-sm font-medium leading-snug ${
                          isDone ? 'text-[#1E463B]' : 'text-[#1E2623]'
                        }`}
                      >
                        {habit.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5953]">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${pillar.badgeClass}`}
                        >
                          {factor.shortName}
                        </span>
                        {habit.cue && <span>{habit.cue}</span>}
                        <button
                          type="button"
                          onClick={() => onOpenEvidenceForFactor(habit.factorId)}
                          className="inline-flex items-center gap-1 font-medium text-[#2A5C4F] hover:underline"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          Per què?
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Optional 1-line reflection / gratitude */}
        <section className="space-y-2.5 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <label htmlFor="daily-note" className="block text-sm font-semibold text-[#1E2623]">
            Una línia de reflexió o gratitud{' '}
            <span className="font-normal text-[#5B6963]">(opcional)</span>
          </label>
          <p className="text-xs text-[#4B5953]">
            Anotar una cosa concreta del dia té un efecte modest però documentat (g = 0,19 en 145
            estudis).
          </p>
          <input
            id="daily-note"
            type="text"
            maxLength={240}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setJustSaved(false);
            }}
            placeholder="Ex. Un cafè tranquil amb una amiga, o una passejada curta..."
            className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1E2623] placeholder:text-[#76847E] focus:border-[#2A5C4F] focus:bg-white focus:outline-none"
          />
        </section>

        {/* Save bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2A5C4F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#214A3F]"
          >
            {existingEntry ? 'Actualitzar registre' : `Guardar registre (${formatShortDateCa(selectedDate)})`}
          </button>

          {justSaved && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E463B]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              Registre desat al dispositiu.
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

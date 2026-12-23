import { useEffect, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  Heart,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  COMPANY_LEVEL_SCALE,
  DAILY_CONTEXT_OPTIONS,
  MEANING_SCALE,
  NATURE_MINUTES_OPTIONS,
  SLEEP_DURATION_OPTIONS,
  SLEEP_QUALITY_SCALE,
  SOCIAL_MEDIA_OPTIONS,
  STRESS_SCALE,
} from '../../data/dailyVariables';
import { FACTORS_BY_ID, PILLARS_BY_ID } from '../../data/wellbeingEvidence';
import type {
  ActiveHabit,
  ActivityCategoryId,
  DailyActivityOption,
  DailyCheckIn,
  DailyContextTag,
  FactorId,
  NatureMinutesBucket,
  ReminderSettings,
  SleepDurationBucket,
  SocialMediaBucket,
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
  activityCatalog: DailyActivityOption[];
  checkIns: Record<string, DailyCheckIn>;
  reminders: ReminderSettings;
  showDailyInAppReminder: boolean;
  onSaveCheckIn: (entry: DailyCheckIn) => void;
  onAddActivity: (label: string, category: ActivityCategoryId) => void;
  onRemoveActivity: (activityId: string) => void;
  onRestoreDefaultActivities: () => void;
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
  activityCatalog,
  checkIns,
  reminders,
  showDailyInAppReminder,
  onSaveCheckIn,
  onAddActivity,
  onRemoveActivity,
  onRestoreDefaultActivities,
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
  const [stress, setStress] = useState<number | undefined>(existingEntry?.stress);
  const [meaning, setMeaning] = useState<number | undefined>(existingEntry?.meaning);
  const [sleepDuration, setSleepDuration] = useState<SleepDurationBucket | undefined>(
    existingEntry?.sleepDuration
  );
  const [sleepQuality, setSleepQuality] = useState<number | undefined>(
    existingEntry?.sleepQuality
  );
  const [companyLevel, setCompanyLevel] = useState<number | undefined>(
    existingEntry?.companyLevel
  );
  const [feltLonely, setFeltLonely] = useState<boolean>(existingEntry?.feltLonely ?? false);
  const [activityIds, setActivityIds] = useState<string[]>(existingEntry?.activityIds ?? []);
  const [natureMinutes, setNatureMinutes] = useState<NatureMinutesBucket | undefined>(
    existingEntry?.natureMinutes
  );
  const [socialMediaUsage, setSocialMediaUsage] = useState<SocialMediaBucket | undefined>(
    existingEntry?.socialMediaUsage
  );
  const [contextTags, setContextTags] = useState<DailyContextTag[]>(
    existingEntry?.contextTags ?? []
  );
  const [completedHabitIds, setCompletedHabitIds] = useState<string[]>(
    existingEntry?.completedHabitIds ?? []
  );
  const [note, setNote] = useState<string>(existingEntry?.note ?? '');
  const [justSaved, setJustSaved] = useState(false);

  // Activity catalog inline manager
  const [isEditingActivities, setIsEditingActivities] = useState(false);
  const [newActivityLabel, setNewActivityLabel] = useState('');
  const [newActivityCategory, setNewActivityCategory] =
    useState<ActivityCategoryId>('activitat');

  useEffect(() => {
    const entry = checkIns[selectedDate];
    setMood(entry?.mood ?? 3);
    setEnergy(entry?.energy ?? 3);
    setStress(entry?.stress);
    setMeaning(entry?.meaning);
    setSleepDuration(entry?.sleepDuration);
    setSleepQuality(entry?.sleepQuality);
    setCompanyLevel(entry?.companyLevel);
    setFeltLonely(entry?.feltLonely ?? false);
    setActivityIds(entry?.activityIds ?? []);
    setNatureMinutes(entry?.natureMinutes);
    setSocialMediaUsage(entry?.socialMediaUsage);
    setContextTags(entry?.contextTags ?? []);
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

  const toggleActivity = (actId: string) => {
    setActivityIds((prev) =>
      prev.includes(actId) ? prev.filter((id) => id !== actId) : [...prev, actId]
    );
    setJustSaved(false);
  };

  const toggleContextTag = (tag: DailyContextTag) => {
    setContextTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setJustSaved(false);
  };

  const handleAddNewActivity = () => {
    const clean = newActivityLabel.trim();
    if (!clean) return;
    onAddActivity(clean, newActivityCategory);
    setNewActivityLabel('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: DailyCheckIn = {
      date: selectedDate,
      mood,
      energy,
      completedHabitIds,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
    };
    if (stress !== undefined) payload.stress = stress;
    if (meaning !== undefined) payload.meaning = meaning;
    if (sleepDuration !== undefined) payload.sleepDuration = sleepDuration;
    if (sleepQuality !== undefined) payload.sleepQuality = sleepQuality;
    if (companyLevel !== undefined) payload.companyLevel = companyLevel;
    if (feltLonely || companyLevel !== undefined) payload.feltLonely = feltLonely;
    if (activityIds.length > 0) payload.activityIds = activityIds;
    if (natureMinutes !== undefined) payload.natureMinutes = natureMinutes;
    if (socialMediaUsage !== undefined) payload.socialMediaUsage = socialMediaUsage;
    if (contextTags.length > 0) payload.contextTags = contextTags;

    onSaveCheckIn(payload);
    setJustSaved(true);
  };

  const isToday = selectedDate === todayKey;
  const hasAnyReminderActive = reminders.daily.enabled || reminders.weekly.enabled;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
            Registre diari · d’un sol toc
          </p>
          <h1 className="font-editorial text-2xl font-semibold capitalize text-[#1E2623] sm:text-3xl">
            {isToday ? 'Com va el dia avui?' : formatFullDateCa(selectedDate)}
          </h1>
          <p className="text-sm text-[#4B5953]">
            {isToday
              ? `${formatFullDateCa(selectedDate)}. Tots els camps addicionals són opcionals: marca només el que et sigui útil avui.`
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
                ? 'Avís setmanal'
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
        {/* CARD 1: Mood, Energy, Stress & Meaning */}
        <section className="space-y-5 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <fieldset className="space-y-2">
            <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <Smile className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              Estat d’ànim
            </legend>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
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
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                      selected
                        ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                        : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                    }`}
                  >
                    <span className="text-sm font-bold sm:text-base">{item.value}</span>
                    <span
                      className={`mt-0.5 text-[10px] leading-tight sm:text-[11px] ${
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

          <fieldset className="space-y-2 border-t border-[#F0EBE1] pt-4">
            <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <BatteryCharging className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              Energia del dia
            </legend>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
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
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                      selected
                        ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                        : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                    }`}
                  >
                    <span className="text-sm font-bold sm:text-base">{item.value}</span>
                    <span
                      className={`mt-0.5 text-[10px] leading-tight sm:text-[11px] ${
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

          <div className="grid gap-4 border-t border-[#F0EBE1] pt-4 sm:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Flame className="h-4 w-4 text-[#A65336]" aria-hidden="true" />
                Estrès / càrrega{' '}
                <span className="text-xs font-normal text-[#5B6963]">(opcional)</span>
              </legend>
              <div className="grid grid-cols-5 gap-1.5">
                {STRESS_SCALE.map((item) => {
                  const selected = stress === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setStress(selected ? undefined : item.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                        selected
                          ? 'border-[#A65336] bg-[#A65336] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span className="text-sm font-bold">{item.value}</span>
                      <span
                        className={`mt-0.5 text-[10px] leading-tight ${
                          selected ? 'text-[#FCEFE9]' : 'text-[#52605A]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Sparkles className="h-4 w-4 text-[#8A5E1E]" aria-hidden="true" />
                Sentit del dia{' '}
                <span className="text-xs font-normal text-[#5B6963]">(ha valgut la pena?)</span>
              </legend>
              <div className="grid grid-cols-5 gap-1.5">
                {MEANING_SCALE.map((item) => {
                  const selected = meaning === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setMeaning(selected ? undefined : item.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span className="text-sm font-bold">{item.value}</span>
                      <span
                        className={`mt-0.5 text-[10px] leading-tight ${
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
          </div>
        </section>

        {/* CARD 2: Sleep (duration + quality) & Company (+ subjective loneliness) */}
        <section className="space-y-5 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Moon className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                Quantitat de son la nit passada{' '}
                <span className="text-xs font-normal text-[#5B6963]">(opcional)</span>
              </legend>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {SLEEP_DURATION_OPTIONS.map((opt) => {
                  const selected = sleepDuration === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSleepDuration(selected ? undefined : opt.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span className="text-xs font-semibold sm:text-sm">{opt.label}</span>
                      {opt.hint && (
                        <span
                          className={`text-[10px] ${
                            selected ? 'text-[#D7ECE4]' : 'text-[#2A5C4F]'
                          }`}
                        >
                          {opt.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#4B5953]">
                Qualitat del son (1–5)
              </legend>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {SLEEP_QUALITY_SCALE.map((item) => {
                  const selected = sleepQuality === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setSleepQuality(selected ? undefined : item.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span className="text-sm font-bold">{item.value}</span>
                      <span
                        className={`hidden text-[10px] leading-tight sm:inline ${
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
          </div>

          <div className="space-y-3 border-t border-[#F0EBE1] pt-4">
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Users className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                Grau de companyia durant el dia{' '}
                <span className="text-xs font-normal text-[#5B6963]">(opcional)</span>
              </legend>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {COMPANY_LEVEL_SCALE.map((item) => {
                  const selected = companyLevel === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setCompanyLevel(selected ? undefined : item.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span className="text-sm font-bold">{item.value}</span>
                      <span
                        className={`mt-0.5 text-[10px] leading-tight sm:text-[11px] ${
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

            <button
              type="button"
              onClick={() => {
                setFeltLonely((prev) => !prev);
                setJustSaved(false);
              }}
              aria-pressed={feltLonely}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                feltLonely
                  ? 'border-[#A65336] bg-[#F9ECE7] text-[#7D3A22]'
                  : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#4B5953] hover:bg-[#F1ECE2]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${feltLonely ? 'text-[#A65336]' : 'text-[#76847E]'}`}
                aria-hidden="true"
              />
              <span>Avui m’he sentit sol/a</span>
              {feltLonely && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </section>

        {/* CARD 3: Active micro-habits checklist */}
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

        {/* CARD 4: Daily activities (grouped + customizable) */}
        <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#1E2623]">
                <Activity className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                Activitats realitzades avui
              </h2>
              <p className="text-xs text-[#4B5953]">
                Toca les activitats que hagis fet ({activityIds.length} marcades).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingActivities((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isEditingActivities
                  ? 'border-[#2A5C4F] bg-[#E8F1EE] text-[#1E463B]'
                  : 'border-[#DDD6C8] bg-[#FAF8F4] text-[#4B5953] hover:bg-[#F0EAE0]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {isEditingActivities ? 'Acabar edició' : 'Personalitzar llista'}
            </button>
          </div>

          <div className="space-y-4">
            {ACTIVITY_CATEGORIES.map((cat) => {
              const items = activityCatalog.filter((a) => a.category === cat.id);
              if (items.length === 0 && !isEditingActivities) return null;
              return (
                <div key={cat.id} className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6963]">
                    {cat.label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {items.map((act) => {
                      const isSelected = activityIds.includes(act.id);
                      if (isEditingActivities) {
                        return (
                          <span
                            key={act.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD5C7] bg-[#FAF8F4] py-1 pl-3 pr-1.5 text-xs font-medium text-[#1E2623]"
                          >
                            <span>{act.label}</span>
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveActivity(act.id);
                                setActivityIds((prev) => prev.filter((id) => id !== act.id));
                              }}
                              aria-label={`Treure activitat: ${act.label}`}
                              className="flex h-5 w-5 items-center justify-center rounded-full text-[#8B3F25] hover:bg-[#F9ECE7]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </span>
                        );
                      }

                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => toggleActivity(act.id)}
                          aria-pressed={isSelected}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                              : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#2D3833] hover:border-[#2A5C4F]/50 hover:bg-[#F1ECE2]'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                          <span>{act.label}</span>
                        </button>
                      );
                    })}
                    {items.length === 0 && isEditingActivities && (
                      <span className="text-xs text-[#6B7A74]">Cap activitat en aquest grup.</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {isEditingActivities && (
            <div className="space-y-3 rounded-2xl border border-[#DCE6E1] bg-[#F4F8F6] p-3.5">
              <p className="text-xs font-semibold text-[#1E463B]">
                Afegir una activitat nova a la teva llista
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  aria-label="Categoria de la nova activitat"
                  value={newActivityCategory}
                  onChange={(e) => setNewActivityCategory(e.target.value as ActivityCategoryId)}
                  className="rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-xs font-medium text-[#1E2623]"
                >
                  {ACTIVITY_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={60}
                  value={newActivityLabel}
                  onChange={(e) => setNewActivityLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNewActivity();
                    }
                  }}
                  placeholder="Ex. ioga, cuinar, horta..."
                  aria-label="Nom de la nova activitat"
                  className="flex-1 rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-xs text-[#1E2623]"
                />
                <button
                  type="button"
                  onClick={handleAddNewActivity}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#2A5C4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Afegir
                </button>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onRestoreDefaultActivities}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4B5953] hover:text-[#1E2623] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Restaurar llista inicial
                </button>
              </div>
            </div>
          )}
        </section>

        {/* CARD 5: Nature, Social Media & External Context */}
        <section className="space-y-4 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Trees className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                Contacte amb la natura
              </legend>
              <p className="text-[11px] text-[#5B6963]">
                Referència observacional: ~120 min/setmana.
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {NATURE_MINUTES_OPTIONS.map((opt) => {
                  const selected = natureMinutes === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setNatureMinutes(selected ? undefined : opt.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`rounded-xl border px-1.5 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
                <Smartphone className="h-4 w-4 text-[#A65336]" aria-hidden="true" />
                Ús passiu de xarxes socials
              </legend>
              <p className="text-[11px] text-[#5B6963]">
                Scroll algorítmic (ref. WHR 2026: &lt; 1 h/dia).
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {SOCIAL_MEDIA_OPTIONS.map((opt) => {
                  const selected = socialMediaUsage === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSocialMediaUsage(selected ? undefined : opt.value);
                        setJustSaved(false);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                          : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#1E2623] hover:bg-[#F1ECE2]'
                      }`}
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <fieldset className="space-y-2 border-t border-[#F0EBE1] pt-4">
            <legend className="text-sm font-semibold text-[#1E2623]">
              Context extern del dia{' '}
              <span className="text-xs font-normal text-[#5B6963]">(opcional)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {DAILY_CONTEXT_OPTIONS.map((opt) => {
                const selected = contextTags.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleContextTag(opt.id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#8A5E1E] bg-[#F7F0E2] text-[#694512]'
                        : 'border-[#E0D9CB] bg-[#FAF8F4] text-[#4B5953] hover:bg-[#F1ECE2]'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </section>

        {/* CARD 6: Optional 1-line reflection / gratitude */}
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
            {existingEntry
              ? 'Actualitzar registre'
              : `Guardar registre (${formatShortDateCa(selectedDate)})`}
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

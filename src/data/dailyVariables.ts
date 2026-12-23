import type {
  ActivityCategoryId,
  DailyActivityOption,
  DailyContextTag,
  NatureMinutesBucket,
  SleepDurationBucket,
  SocialMediaBucket,
} from '../types/wellbeing';

export const ACTIVITY_CATEGORIES: { id: ActivityCategoryId; label: string }[] = [
  { id: 'a_casa', label: 'A casa' },
  { id: 'ciutat', label: 'Ciutat' },
  { id: 'activitat', label: 'Activitat' },
];

export const DEFAULT_ACTIVITY_CATALOG: DailyActivityOption[] = [
  // A casa
  { id: 'casa-ordinador', label: 'ordinador', category: 'a_casa' },
  { id: 'casa-escriure', label: 'escriure', category: 'a_casa' },
  { id: 'casa-llegir', label: 'llegir', category: 'a_casa' },
  { id: 'casa-saxo', label: 'tocar saxo', category: 'a_casa' },

  // Ciutat
  { id: 'ciutat-riso', label: 'taller de riso', category: 'ciutat' },
  { id: 'ciutat-quedades-xdf', label: 'quedades XdF', category: 'ciutat' },
  { id: 'ciutat-reunions-xdf', label: 'Reunions XdF', category: 'ciutat' },
  { id: 'ciutat-reunions-varies', label: 'Reunions vàries', category: 'ciutat' },
  { id: 'ciutat-encarrecs-terrassa', label: 'Encàrregs per Terrassa', category: 'ciutat' },
  { id: 'ciutat-curs-xerrada', label: 'curs/conferència/xerrada', category: 'ciutat' },
  { id: 'ciutat-classes-musica', label: 'classes de música', category: 'ciutat' },
  {
    id: 'ciutat-cultura',
    label: 'cinema/teatre/concert/exposició',
    category: 'ciutat',
  },
  { id: 'ciutat-quedades-amics', label: 'quedades amics', category: 'ciutat' },
  { id: 'ciutat-supermercat', label: 'supermercat', category: 'ciutat' },

  // Activitat
  { id: 'act-passejar', label: 'passejar/excursió', category: 'activitat' },
  { id: 'act-bicicleta', label: 'bicicleta', category: 'activitat' },
  { id: 'act-tennis', label: 'tennis', category: 'activitat' },
  { id: 'act-piscina-esports', label: 'piscina o altres esports', category: 'activitat' },
  { id: 'act-platja', label: 'platja', category: 'activitat' },
  { id: 'act-rehabilitacio', label: 'exercicis rehabilitació', category: 'activitat' },
];

export const STRESS_SCALE = [
  { value: 1, label: 'Calma' },
  { value: 2, label: 'Baix' },
  { value: 3, label: 'Moderat' },
  { value: 4, label: 'Alt' },
  { value: 5, label: 'Molt alt' },
];

export const MEANING_SCALE = [
  { value: 1, label: 'Gens' },
  { value: 2, label: 'Poc' },
  { value: 3, label: 'Regular' },
  { value: 4, label: 'Força' },
  { value: 5, label: 'Molt' },
];

export const SLEEP_DURATION_OPTIONS: {
  value: SleepDurationBucket;
  label: string;
  hint?: string;
}[] = [
  { value: 'lt6', label: '< 6 h' },
  { value: '6_7', label: '6–7 h' },
  { value: '7_8', label: '7–8 h', hint: 'ref.' },
  { value: '8_9', label: '8–9 h' },
  { value: 'gt9', label: '> 9 h' },
];

export const SLEEP_QUALITY_SCALE = [
  { value: 1, label: 'Molt dolenta' },
  { value: 2, label: 'Dolenta' },
  { value: 3, label: 'Regular' },
  { value: 4, label: 'Bona' },
  { value: 5, label: 'Reparadora' },
];

export const COMPANY_LEVEL_SCALE = [
  { value: 1, label: 'Sol/a' },
  { value: 2, label: 'Poca' },
  { value: 3, label: 'Moderat' },
  { value: 4, label: 'Força' },
  { value: 5, label: 'Molt/a' },
];

export const NATURE_MINUTES_OPTIONS: { value: NatureMinutesBucket; label: string }[] = [
  { value: 0, label: '0 min' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '60+ min' },
];

export const SOCIAL_MEDIA_OPTIONS: {
  value: SocialMediaBucket;
  label: string;
  hint?: string;
}[] = [
  { value: 'lt1h', label: '< 1 h', hint: 'ref.' },
  { value: '1_2h', label: '1–2 h' },
  { value: 'gt2h', label: '> 2 h' },
];

export const DAILY_CONTEXT_OPTIONS: { id: DailyContextTag; label: string }[] = [
  { id: 'feina_intensa', label: 'Feina / càrrega intensa' },
  { id: 'malaltia_dolor', label: 'Malaltia o dolor' },
  { id: 'imprevist', label: 'Imprevist o contratemps' },
  { id: 'descans_festiu', label: 'Dia de descans / festiu' },
];

export const DEFAULT_ACTIVITY_HISTORY: Record<string, DailyActivityOption> =
  DEFAULT_ACTIVITY_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<string, DailyActivityOption>
  );

import type {
  DailyReminderConfig,
  ReminderSettings,
  WeeklyReminderConfig,
} from '../types/wellbeing';
import { toLocalDateKey } from './dates';

export const DEFAULT_DAILY_REMINDER_TIME = '20:30';
export const DEFAULT_WEEKLY_REMINDER_TIME = '19:00';
export const DEFAULT_DAILY_REMINDER_MESSAGE = 'Un minut per a tu: com ha anat el dia?';
export const DEFAULT_WEEKLY_REMINDER_MESSAGE =
  'Pausa setmanal: revisa el teu progrés i els teus hàbits amb calma.';

export const WEEKDAY_OPTIONS_CA: { day: number; short: string; label: string }[] = [
  { day: 1, short: 'Dl', label: 'Dilluns' },
  { day: 2, short: 'Dt', label: 'Dimarts' },
  { day: 3, short: 'Dc', label: 'Dimecres' },
  { day: 4, short: 'Dj', label: 'Dijous' },
  { day: 5, short: 'Dv', label: 'Divendres' },
  { day: 6, short: 'Ds', label: 'Dissabte' },
  { day: 0, short: 'Dg', label: 'Diumenge' },
];

const ICS_DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

export function createDefaultReminderSettings(): ReminderSettings {
  return {
    daily: {
      enabled: false,
      daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
      time: DEFAULT_DAILY_REMINDER_TIME,
      message: DEFAULT_DAILY_REMINDER_MESSAGE,
    },
    weekly: {
      enabled: false,
      dayOfWeek: 0,
      time: DEFAULT_WEEKLY_REMINDER_TIME,
      message: DEFAULT_WEEKLY_REMINDER_MESSAGE,
    },
    browserNotificationsEnabled: false,
    updatedAt: '',
  };
}

export function isValidTimeString(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseTimeHHMM(
  time: string,
  fallback: string = DEFAULT_DAILY_REMINDER_TIME
): { hour: number; minute: number } {
  const safe = isValidTimeString(time) ? time : fallback;
  const [hour, minute] = safe.split(':').map(Number);
  return { hour, minute };
}

export function sanitizeReminderSettings(raw: unknown): ReminderSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const defaults = createDefaultReminderSettings();

  const rawDaily =
    obj.daily && typeof obj.daily === 'object'
      ? (obj.daily as Record<string, unknown>)
      : {};
  const rawWeekly =
    obj.weekly && typeof obj.weekly === 'object'
      ? (obj.weekly as Record<string, unknown>)
      : {};

  const parsedDays = Array.isArray(rawDaily.daysOfWeek)
    ? Array.from(
        new Set(
          rawDaily.daysOfWeek.filter(
            (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
          )
        )
      )
    : defaults.daily.daysOfWeek;

  const daily: DailyReminderConfig = {
    enabled: Boolean(rawDaily.enabled),
    daysOfWeek: parsedDays.length > 0 ? parsedDays : defaults.daily.daysOfWeek,
    time: isValidTimeString(rawDaily.time) ? rawDaily.time : defaults.daily.time,
    message:
      typeof rawDaily.message === 'string' && rawDaily.message.trim()
        ? rawDaily.message.trim().slice(0, 140)
        : defaults.daily.message,
  };

  const weeklyDay =
    typeof rawWeekly.dayOfWeek === 'number' &&
    Number.isInteger(rawWeekly.dayOfWeek) &&
    rawWeekly.dayOfWeek >= 0 &&
    rawWeekly.dayOfWeek <= 6
      ? rawWeekly.dayOfWeek
      : defaults.weekly.dayOfWeek;

  const weekly: WeeklyReminderConfig = {
    enabled: Boolean(rawWeekly.enabled),
    dayOfWeek: weeklyDay,
    time: isValidTimeString(rawWeekly.time) ? rawWeekly.time : defaults.weekly.time,
    message:
      typeof rawWeekly.message === 'string' && rawWeekly.message.trim()
        ? rawWeekly.message.trim().slice(0, 140)
        : defaults.weekly.message,
  };

  return {
    daily,
    weekly,
    browserNotificationsEnabled: Boolean(obj.browserNotificationsEnabled),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : '',
  };
}

export function getNextOccurrence(
  daysOfWeek: number[],
  time: string,
  referenceDate: Date = new Date()
): Date {
  const safeDays = daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
  const { hour, minute } = parseTimeHHMM(time);

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + offset,
      hour,
      minute,
      0,
      0
    );
    if (safeDays.includes(candidate.getDay()) && candidate.getTime() > referenceDate.getTime()) {
      return candidate;
    }
  }

  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 1,
    hour,
    minute,
    0,
    0
  );
}

function formatFloatingIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}00`
  );
}

function buildRrule(kind: 'daily' | 'weekly', settings: ReminderSettings): string {
  if (kind === 'weekly') {
    const code = ICS_DAY_CODES[settings.weekly.dayOfWeek] ?? 'SU';
    return `RRULE:FREQ=WEEKLY;BYDAY=${code}`;
  }
  const uniqueDays = Array.from(new Set(settings.daily.daysOfWeek));
  if (uniqueDays.length === 7 || uniqueDays.length === 0) {
    return 'RRULE:FREQ=DAILY';
  }
  // Order Mon..Sun for readable RRULE
  const ordered = [1, 2, 3, 4, 5, 6, 0]
    .filter((d) => uniqueDays.includes(d))
    .map((d) => ICS_DAY_CODES[d]);
  return `RRULE:FREQ=WEEKLY;BYDAY=${ordered.join(',')}`;
}

export function buildGoogleCalendarUrl(
  kind: 'daily' | 'weekly',
  settings: ReminderSettings,
  appUrl: string,
  referenceDate: Date = new Date()
): string {
  const isDaily = kind === 'daily';
  const days = isDaily ? settings.daily.daysOfWeek : [settings.weekly.dayOfWeek];
  const time = isDaily ? settings.daily.time : settings.weekly.time;
  const message = isDaily
    ? settings.daily.message.trim() || DEFAULT_DAILY_REMINDER_MESSAGE
    : settings.weekly.message.trim() || DEFAULT_WEEKLY_REMINDER_MESSAGE;

  const start = getNextOccurrence(days, time, referenceDate);
  const end = new Date(start.getTime() + 10 * 60 * 1000);

  const title = isDaily
    ? 'Brúixola de Benestar — Registre diari'
    : 'Brúixola de Benestar — Revisió setmanal';
  const details = `${message}\n\nObre l'aplicació aquí: ${appUrl}`;
  const rrule = buildRrule(kind, settings);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatFloatingIcsDate(start)}/${formatFloatingIcsDate(end)}`,
    details,
    recur: rrule,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildIcsContent(
  kind: 'daily' | 'weekly',
  settings: ReminderSettings,
  appUrl: string,
  referenceDate: Date = new Date()
): string {
  const isDaily = kind === 'daily';
  const days = isDaily ? settings.daily.daysOfWeek : [settings.weekly.dayOfWeek];
  const time = isDaily ? settings.daily.time : settings.weekly.time;
  const message = isDaily
    ? settings.daily.message.trim() || DEFAULT_DAILY_REMINDER_MESSAGE
    : settings.weekly.message.trim() || DEFAULT_WEEKLY_REMINDER_MESSAGE;

  const start = getNextOccurrence(days, time, referenceDate);
  const end = new Date(start.getTime() + 10 * 60 * 1000);
  const dtStamp = formatFloatingIcsDate(referenceDate) + 'Z';
  const rrule = buildRrule(kind, settings);

  const title = isDaily
    ? 'Brúixola de Benestar — Registre diari'
    : 'Brúixola de Benestar — Revisió setmanal';
  const description = `${message}\nObre l'app: ${appUrl}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bruixola de Benestar//Recordatoris//CA',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:bruixola-benestar-${kind}@xarxadefavors.cat`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatFloatingIcsDate(start)}`,
    `DTEND:${formatFloatingIcsDate(end)}`,
    rrule,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(message)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}

export function shouldTriggerReminderNow(
  kind: 'daily' | 'weekly',
  settings: ReminderSettings,
  now: Date,
  hasLoggedToday: boolean,
  lastFiredDateKey: string | null
): boolean {
  const todayKey = toLocalDateKey(now);
  if (lastFiredDateKey === todayKey) return false;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (kind === 'daily') {
    if (!settings.daily.enabled) return false;
    if (hasLoggedToday) return false;
    if (!settings.daily.daysOfWeek.includes(now.getDay())) return false;
    const { hour, minute } = parseTimeHHMM(settings.daily.time, DEFAULT_DAILY_REMINDER_TIME);
    return nowMinutes >= hour * 60 + minute;
  }

  if (!settings.weekly.enabled) return false;
  if (settings.weekly.dayOfWeek !== now.getDay()) return false;
  const { hour, minute } = parseTimeHHMM(settings.weekly.time, DEFAULT_WEEKLY_REMINDER_TIME);
  return nowMinutes >= hour * 60 + minute;
}

export function isPastDailyReminderWithoutLog(
  settings: ReminderSettings,
  now: Date,
  hasLoggedToday: boolean
): boolean {
  if (!settings.daily.enabled || hasLoggedToday) return false;
  if (!settings.daily.daysOfWeek.includes(now.getDay())) return false;
  const { hour, minute } = parseTimeHHMM(settings.daily.time, DEFAULT_DAILY_REMINDER_TIME);
  return now.getHours() * 60 + now.getMinutes() >= hour * 60 + minute;
}

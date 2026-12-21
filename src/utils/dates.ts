export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0);
}

export function getRecentDateKeys(days: number, referenceDate: Date = new Date()): string[] {
  const keys: string[] = [];
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0
  );
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    keys.push(toLocalDateKey(d));
  }
  return keys;
}

const WEEKDAYS_SHORT_CA = ['Dg', 'Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds'];
const MONTHS_SHORT_CA = [
  'gen.',
  'febr.',
  'març',
  'abr.',
  'maig',
  'juny',
  'jul.',
  'ag.',
  'set.',
  'oct.',
  'nov.',
  'des.',
];

export function formatShortDateCa(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return `${d.getDate()} ${MONTHS_SHORT_CA[d.getMonth()]}`;
}

export function formatWeekdayShortCa(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return WEEKDAYS_SHORT_CA[d.getDay()];
}

export function formatFullDateCa(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  try {
    return new Intl.DateTimeFormat('ca-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(d);
  } catch {
    return `${WEEKDAYS_SHORT_CA[d.getDay()]}, ${formatShortDateCa(dateKey)}`;
  }
}

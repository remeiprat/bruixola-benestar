import { describe, expect, it } from 'vitest';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  createDefaultReminderSettings,
  isPastDailyReminderWithoutLog,
  sanitizeReminderSettings,
  shouldTriggerReminderNow,
} from '../reminders';

describe('reminders utilities', () => {
  it('generates valid Google Calendar URLs for daily and weekly reminders', () => {
    const settings = createDefaultReminderSettings();
    settings.daily.enabled = true;
    settings.daily.daysOfWeek = [1, 3, 5]; // Mon, Wed, Fri
    settings.daily.time = '20:30';
    settings.weekly.enabled = true;
    settings.weekly.dayOfWeek = 0; // Sun
    settings.weekly.time = '19:00';

    const ref = new Date(2026, 11, 21, 10, 0, 0); // Monday 2026-12-21 10:00
    const dailyUrl = buildGoogleCalendarUrl(
      'daily',
      settings,
      'https://xarxadefavors.cat/bruixola-benestar/',
      ref
    );
    expect(dailyUrl).toContain('https://calendar.google.com/calendar/render?');
    expect(dailyUrl).toContain('RRULE%3AFREQ%3DWEEKLY%3BBYDAY%3DMO%2CWE%2CFR');
    expect(dailyUrl).toContain('20261221T203000');

    const weeklyUrl = buildGoogleCalendarUrl(
      'weekly',
      settings,
      'https://xarxadefavors.cat/bruixola-benestar/',
      ref
    );
    expect(weeklyUrl).toContain('RRULE%3AFREQ%3DWEEKLY%3BBYDAY%3DSU');
    expect(weeklyUrl).toContain('20261227T190000');
  });

  it('generates RFC 5545 .ics content with RRULE and VALARM', () => {
    const settings = createDefaultReminderSettings();
    settings.daily.enabled = true;
    const ref = new Date(2026, 11, 21, 10, 0, 0);

    const ics = buildIcsContent(
      'daily',
      settings,
      'https://xarxadefavors.cat/bruixola-benestar/',
      ref
    );
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:PT0M');
    expect(ics).toContain('URL:https://xarxadefavors.cat/bruixola-benestar/');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('skips daily browser reminder when today is already logged or already fired', () => {
    const settings = createDefaultReminderSettings();
    settings.daily.enabled = true;
    settings.daily.time = '20:30';

    const beforeTime = new Date(2026, 11, 21, 19, 0, 0); // Mon 19:00
    const afterTime = new Date(2026, 11, 21, 20, 45, 0); // Mon 20:45

    expect(shouldTriggerReminderNow('daily', settings, beforeTime, false, null)).toBe(false);
    expect(shouldTriggerReminderNow('daily', settings, afterTime, false, null)).toBe(true);
    expect(shouldTriggerReminderNow('daily', settings, afterTime, true, null)).toBe(false);
    expect(shouldTriggerReminderNow('daily', settings, afterTime, false, '2026-12-21')).toBe(
      false
    );
    expect(isPastDailyReminderWithoutLog(settings, afterTime, false)).toBe(true);
    expect(isPastDailyReminderWithoutLog(settings, afterTime, true)).toBe(false);
  });

  it('triggers weekly review reminder only on the chosen weekday at or after chosen time', () => {
    const settings = createDefaultReminderSettings();
    settings.weekly.enabled = true;
    settings.weekly.dayOfWeek = 0; // Sunday
    settings.weekly.time = '19:00';

    const monday = new Date(2026, 11, 21, 20, 0, 0);
    const sundayBefore = new Date(2026, 11, 27, 18, 30, 0);
    const sundayAfter = new Date(2026, 11, 27, 19, 5, 0);

    expect(shouldTriggerReminderNow('weekly', settings, monday, false, null)).toBe(false);
    expect(shouldTriggerReminderNow('weekly', settings, sundayBefore, false, null)).toBe(false);
    expect(shouldTriggerReminderNow('weekly', settings, sundayAfter, true, null)).toBe(true);
  });

  it('sanitizes invalid times and weekdays gracefully', () => {
    const clean = sanitizeReminderSettings({
      daily: { enabled: true, daysOfWeek: [1, 99, -2], time: '99:99', message: '  ' },
      weekly: { enabled: true, dayOfWeek: 42, time: '18:15', message: 'Revisió' },
      browserNotificationsEnabled: true,
      updatedAt: '2026-12-21T16:00:00.000Z',
    });

    expect(clean?.daily.daysOfWeek).toEqual([1]);
    expect(clean?.daily.time).toBe('20:30');
    expect(clean?.weekly.dayOfWeek).toBe(0);
    expect(clean?.weekly.time).toBe('18:15');
    expect(clean?.weekly.message).toBe('Revisió');
  });
});

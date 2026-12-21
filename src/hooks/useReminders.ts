import { useCallback, useEffect, useState } from 'react';
import type { DailyCheckIn, ReminderSettings } from '../types/wellbeing';
import { toLocalDateKey } from '../utils/dates';
import {
  DEFAULT_DAILY_REMINDER_MESSAGE,
  DEFAULT_WEEKLY_REMINDER_MESSAGE,
  isPastDailyReminderWithoutLog,
  shouldTriggerReminderNow,
} from '../utils/reminders';

const FIRED_STORAGE_KEY = 'bruixola_benestar_reminder_fire_v1';

interface FiredRecord {
  dailyDate: string | null;
  weeklyDate: string | null;
}

export type BrowserNotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

function readNotificationPermission(): BrowserNotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function loadFiredRecord(): FiredRecord {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { dailyDate: null, weeklyDate: null };
  }
  try {
    const raw = window.localStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return { dailyDate: null, weeklyDate: null };
    const parsed = JSON.parse(raw) as Partial<FiredRecord>;
    return {
      dailyDate: typeof parsed.dailyDate === 'string' ? parsed.dailyDate : null,
      weeklyDate: typeof parsed.weeklyDate === 'string' ? parsed.weeklyDate : null,
    };
  } catch {
    return { dailyDate: null, weeklyDate: null };
  }
}

function saveFiredRecord(record: FiredRecord): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

async function showBrowserNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.svg',
          badge: './icons/icon-192.svg',
          tag: 'bruixola-benestar-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: './icons/icon-192.svg',
    });
    return true;
  } catch {
    return false;
  }
}

export interface RemindersController {
  permission: BrowserNotificationPermissionState;
  showDailyInAppReminder: boolean;
  requestPermission: () => Promise<BrowserNotificationPermissionState>;
  sendTestNotification: () => Promise<boolean>;
}

export function useReminders(
  settings: ReminderSettings,
  checkIns: Record<string, DailyCheckIn>
): RemindersController {
  const [permission, setPermission] = useState<BrowserNotificationPermissionState>(() =>
    readNotificationPermission()
  );
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const todayKey = toLocalDateKey(nowTick);
  const hasLoggedToday = Boolean(checkIns[todayKey]);

  const checkAndTrigger = useCallback(() => {
    const now = new Date();
    setNowTick(now);
    const currentPermission = readNotificationPermission();
    setPermission(currentPermission);

    if (!settings.browserNotificationsEnabled || currentPermission !== 'granted') {
      return;
    }

    const currentTodayKey = toLocalDateKey(now);
    const loggedToday = Boolean(checkIns[currentTodayKey]);
    const fired = loadFiredRecord();

    if (
      shouldTriggerReminderNow('daily', settings, now, loggedToday, fired.dailyDate)
    ) {
      const msg = settings.daily.message.trim() || DEFAULT_DAILY_REMINDER_MESSAGE;
      void showBrowserNotification('Brúixola de Benestar', msg).then((ok) => {
        if (ok) {
          saveFiredRecord({ ...fired, dailyDate: currentTodayKey });
        }
      });
      return;
    }

    if (
      shouldTriggerReminderNow('weekly', settings, now, loggedToday, fired.weeklyDate)
    ) {
      const msg = settings.weekly.message.trim() || DEFAULT_WEEKLY_REMINDER_MESSAGE;
      void showBrowserNotification('Brúixola de Benestar — Revisió setmanal', msg).then(
        (ok) => {
          if (ok) {
            saveFiredRecord({ ...fired, weeklyDate: currentTodayKey });
          }
        }
      );
    }
  }, [settings, checkIns]);

  useEffect(() => {
    checkAndTrigger();
    const intervalId = window.setInterval(checkAndTrigger, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAndTrigger();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [checkAndTrigger]);

  const requestPermission = useCallback(async (): Promise<BrowserNotificationPermissionState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      const current = readNotificationPermission();
      setPermission(current);
      return current;
    }
  }, []);

  const sendTestNotification = useCallback(async (): Promise<boolean> => {
    const msg = settings.daily.message.trim() || DEFAULT_DAILY_REMINDER_MESSAGE;
    return showBrowserNotification('Brúixola de Benestar (avís de prova)', msg);
  }, [settings.daily.message]);

  const showDailyInAppReminder = isPastDailyReminderWithoutLog(
    settings,
    nowTick,
    hasLoggedToday
  );

  return {
    permission,
    showDailyInAppReminder,
    requestPermission,
    sendTestNotification,
  };
}

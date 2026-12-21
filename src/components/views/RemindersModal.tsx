import { useState } from 'react';
import {
  Bell,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Download,
  Info,
  X,
} from 'lucide-react';
import type { RemindersController } from '../../hooks/useReminders';
import type { ReminderSettings } from '../../types/wellbeing';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  DEFAULT_DAILY_REMINDER_MESSAGE,
  DEFAULT_WEEKLY_REMINDER_MESSAGE,
  WEEKDAY_OPTIONS_CA,
} from '../../utils/reminders';

interface RemindersModalProps {
  isOpen: boolean;
  settings: ReminderSettings;
  controller: RemindersController;
  onChange: (next: ReminderSettings) => void;
  onClose: () => void;
}

function getAppPublicUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return 'https://xarxadefavors.cat/bruixola-benestar/';
}

export function RemindersModal({
  isOpen,
  settings,
  controller,
  onChange,
  onClose,
}: RemindersModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const appUrl = getAppPublicUrl();

  const updateSettings = (updater: (prev: ReminderSettings) => ReminderSettings) => {
    const updated = updater(settings);
    onChange({
      ...updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleDailyDay = (day: number) => {
    updateSettings((prev) => {
      const exists = prev.daily.daysOfWeek.includes(day);
      if (exists && prev.daily.daysOfWeek.length === 1) {
        return prev; // Keep at least 1 day selected
      }
      const nextDays = exists
        ? prev.daily.daysOfWeek.filter((d) => d !== day)
        : [...prev.daily.daysOfWeek, day];
      return {
        ...prev,
        daily: { ...prev.daily, daysOfWeek: nextDays },
      };
    });
  };

  const handleDownloadIcs = (kind: 'daily' | 'weekly') => {
    const content = buildIcsContent(kind, settings, appUrl);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      kind === 'daily'
        ? 'bruixola-benestar-registre-diari.ics'
        : 'bruixola-benestar-revisio-setmanal.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setFeedback(
      'Fitxer .ics descarregat. Obre’l al mòbil o ordinador per afegir el recordatori al teu calendari.'
    );
  };

  const handleToggleBrowserNotifications = async () => {
    if (settings.browserNotificationsEnabled) {
      updateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: false,
      }));
      setFeedback(null);
      return;
    }

    const perm =
      controller.permission === 'granted'
        ? 'granted'
        : await controller.requestPermission();

    if (perm === 'granted') {
      updateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: true,
      }));
      setFeedback('Notificacions suaus del navegador activades.');
    } else if (perm === 'denied') {
      setFeedback(
        'El navegador té bloquejades les notificacions per a aquest lloc. Pots utilitzar els recordatoris al calendari.'
      );
    } else {
      setFeedback('No s’ha concedit el permís de notificacions.');
    }
  };

  const handleSendTest = async () => {
    const ok = await controller.sendTestNotification();
    setFeedback(
      ok
        ? 'Avís de prova enviat al navegador.'
        : 'No s’ha pogut mostrar l’avís de prova. Comprova els permisos del navegador.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminders-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2623]/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E5DFD3] bg-[#FAF8F4] p-5 shadow-xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F1EE] text-[#2A5C4F]">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reminders-modal-title"
                className="font-editorial text-xl font-semibold text-[#1E2623]"
              >
                Avisos i recordatoris
              </h2>
              <p className="text-xs text-[#4B5953]">
                Recordatoris suaus i sense culpa al teu ritme
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar avisos i recordatoris"
            className="rounded-xl p-2 text-[#4B5953] hover:bg-[#ECE7DC] hover:text-[#1E2623]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* 1. Daily check-in reminder */}
          <section className="space-y-3.5 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  1. Recordatori pel registre habitual
                </h3>
                <p className="text-xs text-[#4B5953]">
                  Per fer el registre d’1 minut a «Avui» els dies que triïs.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.daily.enabled}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    daily: { ...prev.daily, enabled: !prev.daily.enabled },
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  settings.daily.enabled ? 'bg-[#2A5C4F]' : 'bg-[#D6CFC2]'
                }`}
              >
                <span className="sr-only">Activar recordatori de registre habitual</span>
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.daily.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-3 border-t border-[#F0EBE1] pt-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#4B5953]">Dies de la setmana</span>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAY_OPTIONS_CA.map((opt) => {
                    const active = settings.daily.daysOfWeek.includes(opt.day);
                    return (
                      <button
                        key={opt.day}
                        type="button"
                        onClick={() => toggleDailyDay(opt.day)}
                        aria-pressed={active}
                        aria-label={opt.label}
                        className={`rounded-xl border py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#2A5C4F] bg-[#2A5C4F] text-white'
                            : 'border-[#DDD6C8] bg-[#FAF8F4] text-[#4B5953] hover:bg-[#F0EAE0]'
                        }`}
                      >
                        {opt.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="daily-reminder-time"
                    className="mb-1 block text-xs font-medium text-[#4B5953]"
                  >
                    Hora
                  </label>
                  <input
                    id="daily-reminder-time"
                    type="time"
                    value={settings.daily.time}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        daily: { ...prev.daily, time: e.target.value || '20:30' },
                      }))
                    }
                    className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1E2623]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="daily-reminder-msg"
                    className="mb-1 block text-xs font-medium text-[#4B5953]"
                  >
                    Missatge del recordatori (opcional)
                  </label>
                  <input
                    id="daily-reminder-msg"
                    type="text"
                    maxLength={140}
                    value={settings.daily.message}
                    placeholder={DEFAULT_DAILY_REMINDER_MESSAGE}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        daily: { ...prev.daily, message: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1E2623]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildGoogleCalendarUrl('daily', settings, appUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A5C4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Afegir a Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => handleDownloadIcs('daily')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                  Descarregar .ics (iPhone / Android)
                </button>
              </div>
            </div>
          </section>

          {/* 2. Weekly review reminder */}
          <section className="space-y-3.5 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  2. Revisió setmanal del progrés
                </h3>
                <p className="text-xs text-[#4B5953]">
                  Una pausa tranquil·la un cop per setmana per revisar «Progrés» i «Pla».
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.weekly.enabled}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    weekly: { ...prev.weekly, enabled: !prev.weekly.enabled },
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  settings.weekly.enabled ? 'bg-[#2A5C4F]' : 'bg-[#D6CFC2]'
                }`}
              >
                <span className="sr-only">Activar recordatori setmanal</span>
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.weekly.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-3 border-t border-[#F0EBE1] pt-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="weekly-reminder-day"
                    className="mb-1 block text-xs font-medium text-[#4B5953]"
                  >
                    Dia de la setmana
                  </label>
                  <select
                    id="weekly-reminder-day"
                    value={settings.weekly.dayOfWeek}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        weekly: { ...prev.weekly, dayOfWeek: Number(e.target.value) },
                      }))
                    }
                    className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1E2623]"
                  >
                    {WEEKDAY_OPTIONS_CA.map((opt) => (
                      <option key={opt.day} value={opt.day}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="weekly-reminder-time"
                    className="mb-1 block text-xs font-medium text-[#4B5953]"
                  >
                    Hora
                  </label>
                  <input
                    id="weekly-reminder-time"
                    type="time"
                    value={settings.weekly.time}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        weekly: { ...prev.weekly, time: e.target.value || '19:00' },
                      }))
                    }
                    className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1E2623]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="weekly-reminder-msg"
                  className="mb-1 block text-xs font-medium text-[#4B5953]"
                >
                  Missatge de la revisió setmanal (opcional)
                </label>
                <input
                  id="weekly-reminder-msg"
                  type="text"
                  maxLength={140}
                  value={settings.weekly.message}
                  placeholder={DEFAULT_WEEKLY_REMINDER_MESSAGE}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      weekly: { ...prev.weekly, message: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1E2623]"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildGoogleCalendarUrl('weekly', settings, appUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A5C4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Afegir a Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => handleDownloadIcs('weekly')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                  Descarregar .ics (iPhone / Android)
                </button>
              </div>
            </div>
          </section>

          {/* 3. Browser notifications (optional) */}
          <section className="space-y-3 rounded-2xl border border-[#DCE6E1] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#1E2623]">
                    Notificacions suaus del navegador
                  </h3>
                  <p className="text-xs text-[#4B5953]">
                    S’omet automàticament l’avís diari si ja has fet el registre avui.
                  </p>
                </div>
              </div>

              {controller.permission !== 'unsupported' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={
                    settings.browserNotificationsEnabled && controller.permission === 'granted'
                  }
                  onClick={() => {
                    void handleToggleBrowserNotifications();
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    settings.browserNotificationsEnabled && controller.permission === 'granted'
                      ? 'bg-[#2A5C4F]'
                      : 'bg-[#D6CFC2]'
                  }`}
                >
                  <span className="sr-only">Activar notificacions del navegador</span>
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.browserNotificationsEnabled && controller.permission === 'granted'
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              )}
            </div>

            {controller.permission === 'unsupported' && (
              <p className="text-xs text-[#5B6963]">
                Aquest navegador no admet notificacions web. Utilitza els botons de calendari per
                rebre avisos puntuals al mòbil o ordinador.
              </p>
            )}

            {controller.permission === 'granted' && settings.browserNotificationsEnabled && (
              <button
                type="button"
                onClick={() => {
                  void handleSendTest();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5DDD5] bg-[#E8F1EE] px-3 py-1.5 text-xs font-semibold text-[#1E463B] hover:bg-[#D8E9E3]"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Enviar avís de prova
              </button>
            )}

            <div className="flex items-start gap-2 rounded-xl bg-[#FAF8F4] p-3 text-xs leading-relaxed text-[#4B5953]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
              <p>
                Com que aquesta app no té servidor propi, les notificacions del navegador només
                arriben mentre la pestanya o app és oberta. Per rebre avisos segurs amb el mòbil
                bloquejat, afegeix el recordatori al teu calendari (Google Calendar o <code>.ics</code>).
              </p>
            </div>
          </section>

          {feedback && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[#C5DDD5] bg-[#E8F1EE] px-3.5 py-2.5 text-xs font-medium text-[#1E463B]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
              {feedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

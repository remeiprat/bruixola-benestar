import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { GoogleDriveSyncController } from '../../hooks/useGoogleDriveSync';
import { DRIVE_FILE_NAME, DRIVE_FOLDER_NAME } from '../../services/googleDrive';
import type {
  DriveSyncStatus,
  ReminderSettings,
  WellbeingAppState,
} from '../../types/wellbeing';
import { toLocalDateKey } from '../../utils/dates';
import { WEEKDAY_OPTIONS_CA } from '../../utils/reminders';
import { parseAndValidateBackupJson, serializeBackupJson } from '../../utils/storage';
import { DisclaimerBanner } from '../layout/DisclaimerBanner';

interface SettingsModalProps {
  isOpen: boolean;
  state: WellbeingAppState;
  reminders: ReminderSettings;
  driveSync: GoogleDriveSyncController;
  onClose: () => void;
  onOpenReminders: () => void;
  onImportState: (nextState: WellbeingAppState) => void;
  onRetakeAssessment: () => void;
  onResetAllData: () => void;
}

function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ca-ES', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getStatusBadge(status: DriveSyncStatus): { label: string; className: string } {
  switch (status) {
    case 'synced':
      return {
        label: 'Sincronitzat',
        className: 'border-[#C5DDD5] bg-[#E8F1EE] text-[#1E463B]',
      };
    case 'connecting':
    case 'syncing':
      return {
        label: 'Sincronitzant...',
        className: 'border-[#C5DDD5] bg-[#E8F1EE] text-[#1E463B]',
      };
    case 'needs-reconnect':
      return {
        label: 'Sessió caducada',
        className: 'border-[#E6D5B3] bg-[#F7F0E2] text-[#694512]',
      };
    case 'offline':
      return {
        label: 'Sense connexió',
        className: 'border-[#DCD5C7] bg-[#F2EEE6] text-[#4B5953]',
      };
    case 'error':
      return {
        label: 'Error de sincronització',
        className: 'border-[#E8C9BD] bg-[#F9ECE7] text-[#7D3A22]',
      };
    case 'unconfigured':
      return {
        label: 'Pendent de configurar',
        className: 'border-[#E6D5B3] bg-[#F7F0E2] text-[#694512]',
      };
    default:
      return {
        label: 'No connectat',
        className: 'border-[#DCD5C7] bg-[#F2EEE6] text-[#4B5953]',
      };
  }
}

export function SettingsModal({
  isOpen,
  state,
  reminders,
  driveSync,
  onClose,
  onOpenReminders,
  onImportState,
  onRetakeAssessment,
  onResetAllData,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    const json = serializeBackupJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bruixola-benestar-copia-${toLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: 'Còpia de seguretat JSON descarregada correctament.',
    });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validation = parseAndValidateBackupJson(text);
      if (!validation.ok) {
        setStatusMessage({ type: 'error', text: validation.error });
        return;
      }
      onImportState(validation.state);
      setStatusMessage({
        type: 'success',
        text: 'Còpia de seguretat importada i restaurada correctament.',
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'No s’ha pogut llegir el fitxer seleccionat.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const totalCheckIns = Object.keys(state.checkIns).length;
  const badge = getStatusBadge(driveSync.status);
  const isBusy = driveSync.status === 'connecting' || driveSync.status === 'syncing';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2623]/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E5DFD3] bg-[#FAF8F4] p-5 shadow-xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4">
          <div>
            <h2
              id="settings-modal-title"
              className="font-editorial text-xl font-semibold text-[#1E2623]"
            >
              Privacitat, dades i sincronització
            </h2>
            <p className="text-xs text-[#4B5953]">
              {state.activeHabits.length} hàbits actius · {totalCheckIns} registres diaris
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar configuració"
            className="rounded-xl p-2 text-[#4B5953] hover:bg-[#ECE7DC] hover:text-[#1E2623]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Google Drive optional sync card */}
          <div className="space-y-3 rounded-2xl border border-[#DCE6E1] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Sincronització amb Google Drive
                </h3>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[#4B5953]">
              Guarda i combina automàticament els teus registres entre mòbil i ordinador (fusió
              intel·ligent per dia) al fitxer visible{' '}
              <strong className="text-[#1E2623]">
                El meu Drive → {DRIVE_FOLDER_NAME}/{DRIVE_FILE_NAME}
              </strong>
              . L’app només té permís sobre aquest fitxer propi.
            </p>

            {driveSync.metadata.lastSyncedAt && (
              <p className="text-xs text-[#2A5C4F]">
                Última sincronització: {formatSyncTimestamp(driveSync.metadata.lastSyncedAt)}
              </p>
            )}

            {!driveSync.isConfigured ? (
              <p className="rounded-xl border border-[#E6D5B3] bg-[#F7F0E2] px-3 py-2 text-xs leading-relaxed text-[#694512]">
                Per activar Google Drive en aquest desplegament, cal definir la variable{' '}
                <code>VITE_GOOGLE_CLIENT_ID</code> (vegeu <code>CONFIGURACIO_GOOGLE_DRIVE.md</code>
                ). Mentrestant, l’app funciona al 100% en local amb còpia JSON.
              </p>
            ) : !driveSync.metadata.enabled ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  void driveSync.connect();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2A5C4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#214A3F] disabled:opacity-60"
              >
                {isBusy ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isBusy ? 'Connectant...' : 'Connectar amb Google Drive'}
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    void driveSync.syncNow();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A5C4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#214A3F] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {driveSync.status === 'needs-reconnect'
                    ? 'Reconnectar i sincronitzar'
                    : 'Sincronitza ara'}
                </button>

                {driveSync.metadata.webViewLink && (
                  <a
                    href={driveSync.metadata.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
                  >
                    Obrir a Drive
                    <ExternalLink className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={driveSync.disconnect}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8C9BD] bg-[#F9ECE7] px-3.5 py-2 text-xs font-semibold text-[#7D3A22] hover:bg-[#F3DDD5]"
                >
                  <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Desconnectar
                </button>
              </div>
            )}

            {driveSync.errorMessage && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-[#F9ECE7] px-3 py-2 text-xs font-medium text-[#7D3A22]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {driveSync.errorMessage}
              </p>
            )}
          </div>

          {/* Reminders summary card */}
          <div className="space-y-3 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1E2623]">
                  Avisos i recordatoris
                </h3>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  reminders.daily.enabled || reminders.weekly.enabled
                    ? 'border-[#C5DDD5] bg-[#E8F1EE] text-[#1E463B]'
                    : 'border-[#DCD5C7] bg-[#F2EEE6] text-[#4B5953]'
                }`}
              >
                {reminders.daily.enabled || reminders.weekly.enabled ? 'Configurats' : 'Desactivats'}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[#4B5953]">
              {reminders.daily.enabled || reminders.weekly.enabled ? (
                <>
                  {reminders.daily.enabled && (
                    <span>
                      Registre habitual a les <strong>{reminders.daily.time}</strong>.{' '}
                    </span>
                  )}
                  {reminders.weekly.enabled && (
                    <span>
                      Revisió setmanal:{' '}
                      <strong>
                        {WEEKDAY_OPTIONS_CA.find((w) => w.day === reminders.weekly.dayOfWeek)
                          ?.label ?? 'Diumenge'}{' '}
                        {reminders.weekly.time}
                      </strong>
                      .
                    </span>
                  )}
                </>
              ) : (
                'Defineix avisos suaus pel registre diari i la revisió setmanal (calendari recurrent i notificacions del navegador).'
              )}
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReminders();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#C5DDD5] bg-[#E8F1EE] px-4 py-2 text-xs font-semibold text-[#1E463B] hover:bg-[#D8E9E3]"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Configurar avisos i calendari
            </button>
          </div>

          {/* Local privacy explanation */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE] p-4 text-sm text-[#1E3F35]">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
            <p className="leading-relaxed">
              Les dades es guarden sempre primer al teu navegador (<code>localStorage</code>). No
              hi ha servidors propis ni analítiques externes.
            </p>
          </div>

          {/* Export / Import JSON */}
          <div className="space-y-3 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#1E2623]">
              Còpia de seguretat manual (JSON)
            </h3>
            <p className="text-xs leading-relaxed text-[#4B5953]">
              Exporta un fitxer JSON per guardar els teus registres fora del navegador o importar
              una còpia existent.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2A5C4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#214A3F]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Exportar JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
              >
                <Upload className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </div>

            {statusMessage && (
              <p
                role="status"
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                  statusMessage.type === 'success'
                    ? 'bg-[#E8F1EE] text-[#1E463B]'
                    : 'bg-[#F9ECE7] text-[#7D3A22]'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {statusMessage.text}
              </p>
            )}
          </div>

          {/* Retake assessment & Reset */}
          <div className="space-y-3 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#1E2623]">Accions locals</h3>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRetakeAssessment();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2623] hover:bg-[#F5F1E8]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
                Repetir avaluació inicial
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8C9BD] bg-[#F9ECE7] px-3.5 py-2 text-xs font-semibold text-[#7D3A22] hover:bg-[#F3DDD5]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Esborrar dades locals
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E8C9BD] bg-[#F9ECE7] p-2.5 text-xs">
                  <span className="font-medium text-[#7D3A22]">
                    Segur? S’esborraran registres i hàbits locals d’aquest dispositiu.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="rounded-lg bg-[#8B3F25] px-3 py-1 font-semibold text-white"
                  >
                    Sí, esborrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[#DDD6C8] bg-white px-2.5 py-1 font-medium text-[#4B5953]"
                  >
                    Cancel·lar
                  </button>
                </div>
              )}
            </div>
          </div>

          <DisclaimerBanner variant="detailed" />
        </div>
      </div>
    </div>
  );
}

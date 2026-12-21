import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { WellbeingAppState } from '../../types/wellbeing';
import { toLocalDateKey } from '../../utils/dates';
import { parseAndValidateBackupJson, serializeBackupJson } from '../../utils/storage';
import { DisclaimerBanner } from '../layout/DisclaimerBanner';

interface SettingsModalProps {
  isOpen: boolean;
  state: WellbeingAppState;
  onClose: () => void;
  onImportState: (nextState: WellbeingAppState) => void;
  onRetakeAssessment: () => void;
  onResetAllData: () => void;
}

export function SettingsModal({
  isOpen,
  state,
  onClose,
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
              Privacitat, dades i avisos
            </h2>
            <p className="text-xs text-[#4B5953]">
              {state.activeHabits.length} hàbits actius · {totalCheckIns} registres diaris locals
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
          {/* Privacy explanation */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE] p-4 text-sm text-[#1E3F35]">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
            <p className="leading-relaxed">
              Totes les dades es guarden exclusivament al teu navegador (<code>localStorage</code>).
              No hi ha comptes, ni servidors externs, ni analítiques.
            </p>
          </div>

          {/* Export / Import JSON */}
          <div className="space-y-3 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#1E2623]">Còpia de seguretat (JSON)</h3>
            <p className="text-xs leading-relaxed text-[#4B5953]">
              Exporta un fitxer JSON per guardar els teus registres o traslladar-los a un altre
              dispositiu.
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
            <h3 className="text-sm font-semibold text-[#1E2623]">Accions del compte local</h3>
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
                    Segur? S’esborraran registres i hàbits locals.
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

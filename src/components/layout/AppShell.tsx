import type { ReactNode } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Cloud,
  CloudOff,
  Compass,
  HelpCircle,
  LineChart,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type { AppTab, DriveSyncStatus } from '../../types/wellbeing';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  activeHabitsCount: number;
  driveStatus: DriveSyncStatus;
  children: ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof CalendarCheck }[] = [
  { id: 'avui', label: 'Avui', icon: CalendarCheck },
  { id: 'pla', label: 'Pla', icon: Compass },
  { id: 'progres', label: 'Progrés', icon: LineChart },
  { id: 'evidencia', label: 'Evidència', icon: BookOpen },
];

function getDriveIndicator(status: DriveSyncStatus): {
  label: string;
  dotClass: string;
  icon: 'synced' | 'syncing' | 'offline' | 'local';
} {
  switch (status) {
    case 'synced':
      return { label: 'Drive sincronitzat', dotClass: 'bg-[#2A5C4F]', icon: 'synced' };
    case 'connecting':
    case 'syncing':
      return { label: 'Sincronitzant...', dotClass: 'bg-[#2A5C4F] animate-pulse', icon: 'syncing' };
    case 'needs-reconnect':
      return { label: 'Reconnectar Drive', dotClass: 'bg-[#C4822B]', icon: 'offline' };
    case 'offline':
      return { label: 'Sense connexió (local)', dotClass: 'bg-[#8A7E6E]', icon: 'offline' };
    case 'error':
      return { label: 'Error de Drive', dotClass: 'bg-[#A65336]', icon: 'offline' };
    default:
      return { label: 'Només local', dotClass: 'bg-[#9AA7A1]', icon: 'local' };
  }
}

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenSettings,
  onOpenHelp,
  activeHabitsCount,
  driveStatus,
  children,
}: AppShellProps) {
  const indicator = getDriveIndicator(driveStatus);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1E2623] md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#E5DFD3] md:bg-[#FFFFFF]">
        <div className="flex items-center gap-3 border-b border-[#EFEAE0] px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2A5C4F] text-[#FAF8F4]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-editorial text-lg font-semibold leading-tight text-[#1E2623]">
              Brúixola
            </p>
            <p className="text-xs text-[#4B5953]">Benestar quotidià</p>
          </div>
        </div>

        <nav aria-label="Navegació principal" className="flex-1 space-y-1.5 px-4 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E8F1EE] text-[#1E463B]'
                    : 'text-[#4B5953] hover:bg-[#F4F0E8] hover:text-[#1E2623]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'pla' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      isActive
                        ? 'bg-[#2A5C4F] text-white'
                        : 'bg-[#EFEAE0] text-[#4B5953]'
                    }`}
                  >
                    {activeHabitsCount}/3
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-[#EFEAE0] p-4">
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2.5 rounded-xl bg-[#FAF8F4] px-3 py-2 text-left text-xs text-[#3E4A45] transition-colors hover:bg-[#F1ECE2]"
          >
            {indicator.icon === 'syncing' ? (
              <RefreshCw
                className="h-3.5 w-3.5 shrink-0 animate-spin text-[#2A5C4F]"
                aria-hidden="true"
              />
            ) : indicator.icon === 'synced' ? (
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
            ) : indicator.icon === 'offline' ? (
              <CloudOff className="h-3.5 w-3.5 shrink-0 text-[#8A5E1E]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate font-medium">{indicator.label}</span>
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${indicator.dotClass}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDD6C8] bg-white px-3 py-2 text-sm font-medium text-[#1E2623] transition-colors hover:bg-[#F5F1E8]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
            Dades i configuració
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium text-[#4B5953] transition-colors hover:bg-[#F4F0E8] hover:text-[#1E2623]"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
            Guia d’ús
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile top header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#E5DFD3] bg-[#FAF8F4]/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2A5C4F] text-[#FAF8F4]">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="truncate font-editorial text-base font-semibold text-[#1E2623]">
              Brúixola
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenHelp}
              aria-label="Obrir guia d'ús"
              className="flex items-center gap-1 rounded-lg border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5953] hover:bg-[#F5F1E8]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
              Guia
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={`Obrir dades, Google Drive i configuració (${indicator.label})`}
              className="flex items-center gap-1.5 rounded-lg border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E2623] hover:bg-[#F5F1E8]"
            >
              <span
                className={`h-2 w-2 rounded-full ${indicator.dotClass}`}
                aria-hidden="true"
              />
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#2A5C4F]" aria-hidden="true" />
              Dades
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>

        {/* Mobile bottom navigation */}
        <nav
          aria-label="Navegació inferior"
          className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[#E5DFD3] bg-[#FFFFFF]/95 backdrop-blur md:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                    isActive ? 'text-[#2A5C4F]' : 'text-[#5C6963] hover:text-[#1E2623]'
                  }`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-[#E8F1EE]' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

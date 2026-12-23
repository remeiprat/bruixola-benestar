import {
  Bell,
  BookOpen,
  Cloud,
  HelpCircle,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { DisclaimerBanner } from '../layout/DisclaimerBanner';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2623]/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E5DFD3] bg-[#FAF8F4] p-5 shadow-xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F1EE] text-[#2A5C4F]">
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="help-modal-title"
                className="font-editorial text-xl font-semibold text-[#1E2623]"
              >
                Guia d’ús
              </h2>
              <p className="text-xs text-[#4B5953]">
                Com treure profit de Brúixola de Benestar al teu ritme
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar guia d'ús"
            className="rounded-xl p-2 text-[#4B5953] hover:bg-[#ECE7DC] hover:text-[#1E2623]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-[#2D3833]">
          {/* Step by step */}
          <section className="space-y-2.5 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <BookOpen className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              <h3>Com funciona pas a pas</h3>
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-xs sm:text-sm text-[#3E4A45]">
              <li>
                <strong className="text-[#1E2623]">Avaluació inicial (&lt; 2 min):</strong>{' '}
                Puntua de l’1 al 5 els 9 factors quotidians per identificar punts forts i les 2
                àrees amb més marge de millora. Pots repetir-la quan vulguis des de{' '}
                <em>Pla → Revisar avaluació</em>.
              </li>
              <li>
                <strong className="text-[#1E2623]">Pla enfocat (1–3 micro-hàbits):</strong> Limitar
                els hàbits actius a un màxim de 3 evita la sobrecàrrega. Pots editar-ne el text,
                crear-ne de propis o canviar-los sempre que vulguis.
              </li>
              <li>
                <strong className="text-[#1E2623]">Avui (registre complet d’un sol toc):</strong>{' '}
                Marca ànim, energia i, opcionalment, estrès, sentit del dia, son (hores i qualitat),
                grau de companyia i soledat, les activitats realitzades (llista personalitzable),
                minuts de natura, ús passiu de xarxes, context extern, hàbits i una nota breu.
              </li>
              <li>
                <strong className="text-[#1E2623]">Progrés sense culpa (3 horitzons):</strong>{' '}
                Evolució de 7 i 30 dies sense ratxes punitives, i anàlisis progressives (primeres
                setmanes, primers mesos i diversos mesos) amb 3 modes de lectura a escollir:{' '}
                <em>Visual</em>, <em>Estàndard</em> o <em>Detall estadístic</em>.
              </li>
              <li>
                <strong className="text-[#1E2623]">Evidència («Per què funciona?»):</strong> Resums
                científics, magnituds, fonts originals i secció sobre determinants estructurals i
                límits de la ciència.
              </li>
            </ol>
          </section>

          {/* Install PWA */}
          <section className="space-y-2 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <Smartphone className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              <h3>Instal·lar-la al mòbil com una app (PWA)</h3>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#3E4A45]">
              <li>
                <strong className="text-[#1E2623]">Android (Chrome):</strong> menú{' '}
                <code>⋮</code> → <em>Afegir a la pantalla d’inici</em> / <em>Instal·lar l’aplicació</em>.
              </li>
              <li>
                <strong className="text-[#1E2623]">iPhone / iPad (Safari):</strong> botó{' '}
                <em>Compartir</em> → <em>Afegir a la pantalla d’inici</em>.
              </li>
            </ul>
          </section>

          {/* Google Drive & Multi-device */}
          <section className="space-y-2 rounded-2xl border border-[#C5DDD5] bg-[#E8F1EE]/75 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E463B]">
              <Cloud className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              <h3>Sincronització opcional amb Google Drive (mòbil i ordinador)</h3>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#24473D]">
              <li>
                <strong>Sense Google Drive:</strong> totes les dades viuen només al navegador del
                dispositiu actual (<code>localStorage</code>) i no se sincronitzen entre mòbil i
                ordinador.
              </li>
              <li>
                <strong>Amb Google Drive connectat:</strong> l’app guarda el teu fitxer visible a{' '}
                <em>El meu Drive → Brúixola de Benestar/bruixola-benestar-dades.json</em> i només
                té permís sobre aquest fitxer propi (<code>drive.file</code>).
              </li>
              <li>
                <strong>Fusió intel·ligent per dia:</strong> si registres un dia al mòbil i un altre
                a l’ordinador, en sincronitzar-se es combinen automàticament sense sobreescriure
                dies diferents.
              </li>
            </ul>
          </section>

          {/* Reminders */}
          <section className="space-y-2 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <Bell className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              <h3>Avisos i recordatoris regulars</h3>
            </div>
            <p className="text-xs sm:text-sm text-[#3E4A45]">
              Des del botó <strong>Avisos</strong> a la vista <em>Avui</em> (o dins de{' '}
              <em>Dades i configuració</em>) pots definir dos recordatoris separats: un pel registre
              habitual i un de setmanal per revisar el progrés. Com que l’app no té servidor propi,
              pots afegir-los al teu <strong>calendari</strong> (Google Calendar o fitxer{' '}
              <code>.ics</code> per a iPhone/Android, que sonen sempre encara que l’app estigui
              tancada) i activar també les notificacions suaus del navegador (s’ometen si ja has fet
              el registre avui).
            </p>
          </section>

          {/* Privacy & Backups */}
          <section className="space-y-2 rounded-2xl border border-[#E5DFD3] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2623]">
              <ShieldCheck className="h-4 w-4 text-[#2A5C4F]" aria-hidden="true" />
              <h3>Privacitat, ús individual i còpia JSON</h3>
            </div>
            <p className="text-xs sm:text-sm text-[#3E4A45]">
              Cada persona que obri l’enllaç al seu mòbil o ordinador té el seu espai privat
              independent. Si comparteixes ordinador amb algú altre, feu servir perfils de navegador
              separats. Des de <strong>Dades i configuració</strong> pots exportar o importar una
              còpia JSON manual en qualsevol moment.
            </p>
          </section>

          <DisclaimerBanner variant="detailed" />
        </div>
      </div>
    </div>
  );
}

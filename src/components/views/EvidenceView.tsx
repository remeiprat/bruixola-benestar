import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CONTEXT_EVIDENCE_CARDS,
  MAGNITUDE_COMPARISON_TABLE,
  MAX_ACTIVE_HABITS,
  PILLARS_BY_ID,
  REPORT_METADATA,
  WELLBEING_FACTORS,
  WELLBEING_PILLARS,
} from '../../data/wellbeingEvidence';
import type {
  ActiveHabit,
  FactorId,
  MicroHabitTemplate,
  PillarId,
} from '../../types/wellbeing';
import { DisclaimerBanner } from '../layout/DisclaimerBanner';

interface EvidenceViewProps {
  highlightedFactorId: FactorId | null;
  activeHabits: ActiveHabit[];
  onAddHabit: (habit: ActiveHabit) => void;
  onClearHighlight: () => void;
}

export function EvidenceView({
  highlightedFactorId,
  activeHabits,
  onAddHabit,
  onClearHighlight,
}: EvidenceViewProps) {
  const [section, setSection] = useState<'factors' | 'context'>('factors');
  const [selectedPillar, setSelectedPillar] = useState<'tots' | PillarId>('tots');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (highlightedFactorId) {
      setSection('factors');
      setSelectedPillar('tots');
      setQuery('');
      const el = document.getElementById(`factor-${highlightedFactorId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [highlightedFactorId]);

  const filteredFactors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WELLBEING_FACTORS.filter((factor) => {
      if (selectedPillar !== 'tots' && factor.pillarId !== selectedPillar) {
        return false;
      }
      if (!q) return true;
      return (
        factor.name.toLowerCase().includes(q) ||
        factor.evidenceSummary.toLowerCase().includes(q) ||
        factor.caveats.toLowerCase().includes(q) ||
        factor.microHabits.some((m) => m.title.toLowerCase().includes(q))
      );
    });
  }, [selectedPillar, query]);

  const isAtLimit = activeHabits.length >= MAX_ACTIVE_HABITS;

  const handleAddTemplate = (tpl: MicroHabitTemplate) => {
    if (isAtLimit) return;
    onAddHabit({
      id: `habit-${tpl.id}-${Date.now()}`,
      templateId: tpl.id,
      factorId: tpl.factorId,
      title: tpl.title,
      cue: tpl.cue,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2A5C4F]">
          Biblioteca d’evidència · «Per què funciona?»
        </p>
        <h1 className="font-editorial text-2xl font-semibold text-[#1E2623] sm:text-3xl">
          Què diu realment la ciència del benestar
        </h1>
        <p className="text-sm leading-relaxed text-[#4B5953]">
          Totes les fitxes resumeixen exclusivament la síntesi d’evidència científica (
          {REPORT_METADATA.date}), indicant magnituds reals i el grau de suport causal sense
          exageracions.
        </p>
      </header>

      {/* Section toggle */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('factors')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            section === 'factors'
              ? 'bg-[#2A5C4F] text-white'
              : 'border border-[#DDD6C8] bg-white text-[#4B5953] hover:bg-[#F5F1E8]'
          }`}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          9 factors modificables
        </button>
        <button
          type="button"
          onClick={() => {
            setSection('context');
            onClearHighlight();
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            section === 'context'
              ? 'bg-[#2A5C4F] text-white'
              : 'border border-[#DDD6C8] bg-white text-[#4B5953] hover:bg-[#F5F1E8]'
          }`}
        >
          <Scale className="h-4 w-4" aria-hidden="true" />
          Context estructural, magnituds i límits
        </button>
      </div>

      {section === 'factors' && (
        <div className="space-y-5">
          {/* Search and pillar filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5DFD3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A74]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca factor, estudi o micro-hàbit..."
                aria-label="Cercar a la biblioteca d'evidència"
                className="w-full rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1E2623] placeholder:text-[#76847E] focus:border-[#2A5C4F] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPillar('tots')}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  selectedPillar === 'tots'
                    ? 'bg-[#2A5C4F] text-white'
                    : 'border border-[#DDD6C8] bg-[#FAF8F4] text-[#4B5953]'
                }`}
              >
                Tots
              </button>
              {WELLBEING_PILLARS.map((pillar) => (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setSelectedPillar(pillar.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    selectedPillar === pillar.id
                      ? 'bg-[#2A5C4F] text-white'
                      : 'border border-[#DDD6C8] bg-[#FAF8F4] text-[#4B5953]'
                  }`}
                >
                  {pillar.shortName}
                </button>
              ))}
            </div>
          </div>

          {/* Factor cards */}
          <div className="space-y-4">
            {filteredFactors.map((factor) => {
              const pillar = PILLARS_BY_ID[factor.pillarId];
              const isHighlighted = highlightedFactorId === factor.id;
              return (
                <article
                  key={factor.id}
                  id={`factor-${factor.id}`}
                  className={`space-y-4 rounded-3xl border bg-white p-5 sm:p-6 ${
                    isHighlighted
                      ? 'border-[#2A5C4F] ring-2 ring-[#2A5C4F]/20'
                      : 'border-[#E5DFD3]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pillar.badgeClass}`}
                      >
                        {pillar.name}
                      </span>
                      <span className="inline-flex rounded-full border border-[#DFD8CA] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#3E4A45]">
                        {factor.strengthLabel}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1E2623]">
                      {factor.name}
                    </h2>
                  </div>

                  <p className="text-sm leading-relaxed text-[#2D3833]">
                    {factor.evidenceSummary}
                  </p>

                  <div className="grid gap-3 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-semibold uppercase tracking-wide text-[#5B6963]">
                        Magnitud reportada
                      </p>
                      <p className="mt-1 font-medium text-[#1E2623]">{factor.effectSizeLabel}</p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wide text-[#5B6963]">
                        Tipus de suport causal
                      </p>
                      <p className="mt-1 text-[#2D3833]">{factor.causalSupport}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="font-semibold uppercase tracking-wide text-[#5B6963]">
                        Matisos i prudència
                      </p>
                      <p className="mt-1 leading-relaxed text-[#3E4A45]">{factor.caveats}</p>
                    </div>
                  </div>

                  {/* Actionable micro-habits */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#2A5C4F]">
                      Micro-hàbits sobre els quals pots incidir avui
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {factor.microHabits.map((tpl) => {
                        const alreadyAdded = activeHabits.some((h) => h.templateId === tpl.id);
                        return (
                          <div
                            key={tpl.id}
                            className="flex items-start justify-between gap-2 rounded-xl border border-[#EFEAE0] bg-white p-3"
                          >
                            <div className="space-y-0.5">
                              <p className="text-xs font-medium leading-snug text-[#1E2623]">
                                {tpl.title}
                              </p>
                              <p className="text-[11px] text-[#5B6963]">{tpl.cue}</p>
                            </div>
                            <button
                              type="button"
                              disabled={alreadyAdded || isAtLimit}
                              onClick={() => handleAddTemplate(tpl)}
                              className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                alreadyAdded
                                  ? 'bg-[#E8F1EE] text-[#1E463B]'
                                  : isAtLimit
                                    ? 'cursor-not-allowed bg-[#EFEAE0] text-[#7D8A84]'
                                    : 'bg-[#2A5C4F] text-white hover:bg-[#214A3F]'
                              }`}
                            >
                              {alreadyAdded ? (
                                <span className="inline-flex items-center gap-0.5">
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  Al pla
                                </span>
                              ) : (
                                '+ Pla'
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Citations */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EBE1] pt-3">
                    <span className="text-[11px] font-medium text-[#5B6963]">Fonts:</span>
                    {factor.citations.map((cit) => (
                      <a
                        key={cit.url}
                        href={cit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#2A5C4F] hover:bg-[#E8F1EE]"
                      >
                        {cit.label}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {section === 'context' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {CONTEXT_EVIDENCE_CARDS.map((card) => (
              <article
                key={card.id}
                className="flex flex-col justify-between space-y-3 rounded-3xl border border-[#E5DFD3] bg-white p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#2A5C4F]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{card.subtitle}</span>
                  </div>
                  <h2 className="font-editorial text-lg font-semibold text-[#1E2623]">
                    {card.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#3E4A45]">{card.summary}</p>
                  <p className="rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#2D3833]">
                    {card.keyData}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {card.citations.map((cit) => (
                    <a
                      key={cit.url}
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-1 text-[11px] font-medium text-[#2A5C4F] hover:bg-[#E8F1EE]"
                    >
                      {cit.label}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>

          {/* Magnitude comparison table from section 11 */}
          <section className="space-y-3 rounded-3xl border border-[#E5DFD3] bg-white p-5 sm:p-6">
            <div className="space-y-1">
              <h2 className="font-editorial text-xl font-semibold text-[#1E2623]">
                Comparar magnituds: què pesa més?
              </h2>
              <p className="text-xs leading-relaxed text-[#4B5953]">
                Les mides d’efecte provenen de dissenys diferents (assajos, cohorts, enquestes) i
                no són directament intercanviables, però mostren una jerarquia clara: les relacions
                socials i la situació laboral pesen més que les intervencions individuals aïllades.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] text-[#4B5953]">
                    <th className="py-2.5 pr-3 font-semibold">Factor</th>
                    <th className="py-2.5 pr-3 font-semibold">Efecte quantificat</th>
                    <th className="py-2.5 pr-3 font-semibold">Solidesa</th>
                    <th className="py-2.5 font-semibold">Font</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE1]">
                  {MAGNITUDE_COMPARISON_TABLE.map((row) => (
                    <tr key={row.factor} className="align-top">
                      <td className="py-2.5 pr-3 font-semibold text-[#1E2623]">{row.factor}</td>
                      <td className="py-2.5 pr-3 text-[#2D3833]">{row.effect}</td>
                      <td className="py-2.5 pr-3 text-[#4B5953]">{row.strength}</td>
                      <td className="py-2.5">
                        <a
                          href={row.citationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#2A5C4F] hover:underline"
                        >
                          {row.citationLabel}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <DisclaimerBanner variant="detailed" />
        </div>
      )}
    </div>
  );
}

import type { MonthlySummaryPoint, RollingTrendPoint } from '../../utils/analytics';
import { formatShortDateCa } from '../../utils/dates';

interface RollingTrendChartProps {
  points: RollingTrendPoint[];
}

export function RollingTrendChart({ points }: RollingTrendChartProps) {
  if (points.length < 2) return null;

  const width = 620;
  const height = 210;
  const padLeft = 34;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    padLeft + (idx / Math.max(1, points.length - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - ((val - 1) / 4) * plotH;

  const buildPath = (getter: (p: RollingTrendPoint) => number | null) =>
    points
      .map((p, idx) => {
        const val = getter(p);
        return val !== null ? `${xFor(idx).toFixed(1)} ${yFor(val).toFixed(1)}` : null;
      })
      .filter((s): s is string => s !== null)
      .map((coords, i) => `${i === 0 ? 'M' : 'L'} ${coords}`)
      .join(' ');

  const moodPath = buildPath((p) => p.moodAvg7);
  const energyPath = buildPath((p) => p.energyAvg7);

  const labelStep = Math.max(1, Math.floor(points.length / 5));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5953]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full bg-[#2A5C4F]" />
          Ànim (mitjana mòbil 7 d)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full bg-[#A65336]" />
          Energia (mitjana mòbil 7 d)
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Tendència suavitzada de 7 dies per a ànim i energia"
          className="h-auto w-full"
        >
          {[1, 2, 3, 4, 5].map((lvl) => {
            const y = yFor(lvl);
            return (
              <g key={lvl}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E7E1D6"
                  strokeWidth={1}
                  strokeDasharray={lvl === 3 ? '3 3' : undefined}
                />
                <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="#66756F">
                  {lvl}
                </text>
              </g>
            );
          })}

          {energyPath && (
            <path
              d={energyPath}
              fill="none"
              stroke="#A65336"
              strokeWidth={2.2}
              strokeDasharray="5 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {moodPath && (
            <path
              d={moodPath}
              fill="none"
              stroke="#2A5C4F"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p, idx) => {
            if (idx !== 0 && idx !== points.length - 1 && idx % labelStep !== 0) return null;
            return (
              <text
                key={p.date}
                x={xFor(idx)}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#5B6963"
              >
                {formatShortDateCa(p.date)}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface MonthlyBandChartProps {
  months: MonthlySummaryPoint[];
}

export function MonthlyBandChart({ months }: MonthlyBandChartProps) {
  if (months.length < 2) return null;

  const width = 620;
  const height = 210;
  const padLeft = 34;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    padLeft + (idx / Math.max(1, months.length - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - ((val - 1) / 4) * plotH;

  const upper = months.map((m, idx) => `${xFor(idx).toFixed(1)},${yFor(m.wellbeingQ75).toFixed(1)}`);
  const lower = months
    .slice()
    .reverse()
    .map((m, revIdx) => {
      const idx = months.length - 1 - revIdx;
      return `${xFor(idx).toFixed(1)},${yFor(m.wellbeingQ25).toFixed(1)}`;
    });
  const bandPolygon = [...upper, ...lower].join(' ');

  const meanPath = months
    .map((m, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(m.wellbeingMean).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5953]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full bg-[#2A5C4F]" />
          Benestar mitjà mensual
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-[#2A5C4F]/20" />
          Banda central (IQR 25%–75%)
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Evolució mensual del benestar amb banda interquartílica"
          className="h-auto w-full"
        >
          {[1, 2, 3, 4, 5].map((lvl) => {
            const y = yFor(lvl);
            return (
              <g key={lvl}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E7E1D6"
                  strokeWidth={1}
                  strokeDasharray={lvl === 3 ? '3 3' : undefined}
                />
                <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="#66756F">
                  {lvl}
                </text>
              </g>
            );
          })}

          <polygon points={bandPolygon} fill="#2A5C4F" fillOpacity={0.16} />
          <path
            d={meanPath}
            fill="none"
            stroke="#2A5C4F"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {months.map((m, idx) => (
            <g key={m.monthKey}>
              <circle
                cx={xFor(idx)}
                cy={yFor(m.wellbeingMean)}
                r={4.2}
                fill="#2A5C4F"
                stroke="#FFFFFF"
                strokeWidth={1.8}
              />
              <text
                x={xFor(idx)}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#5B6963"
              >
                {m.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

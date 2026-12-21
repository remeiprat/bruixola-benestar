import type { WeekdayProfileItem } from '../../utils/analytics';

interface WeekdayChartProps {
  items: WeekdayProfileItem[];
  showValues: boolean;
}

export function WeekdayChart({ items, showValues }: WeekdayChartProps) {
  const width = 560;
  const height = 195;
  const padLeft = 32;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / Math.max(1, items.length);
  const barW = Math.min(20, groupW * 0.28);

  const yFor = (val: number) => padTop + plotH - ((val - 1) / 4) * plotH;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B5953]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3 rounded-sm bg-[#2A5C4F]" />
          Ànim mitjà
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3 rounded-sm bg-[#C78365]" />
          Energia mitjana
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Perfil d'ànim i energia segons el dia de la setmana"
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

          {items.map((item, idx) => {
            const centerX = padLeft + groupW * idx + groupW / 2;
            const moodH =
              item.moodAvg !== null ? padTop + plotH - yFor(item.moodAvg) : 0;
            const energyH =
              item.energyAvg !== null ? padTop + plotH - yFor(item.energyAvg) : 0;

            return (
              <g key={item.dayOfWeek}>
                {item.moodAvg !== null && (
                  <rect
                    x={centerX - barW - 2}
                    y={yFor(item.moodAvg)}
                    width={barW}
                    height={Math.max(4, moodH)}
                    rx={4}
                    fill="#2A5C4F"
                  />
                )}
                {item.energyAvg !== null && (
                  <rect
                    x={centerX + 2}
                    y={yFor(item.energyAvg)}
                    width={barW}
                    height={Math.max(4, energyH)}
                    rx={4}
                    fill="#C78365"
                  />
                )}
                {showValues && item.moodAvg !== null && (
                  <text
                    x={centerX - barW / 2 - 2}
                    y={Math.max(12, yFor(item.moodAvg) - 4)}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#2A5C4F"
                  >
                    {item.moodAvg}
                  </text>
                )}
                <text
                  x={centerX}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#4B5953"
                >
                  {item.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

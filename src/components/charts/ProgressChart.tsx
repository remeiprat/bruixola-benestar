import { useState } from 'react';
import type { ProgressDayPoint } from '../../utils/scoring';
import { formatShortDateCa, formatWeekdayShortCa } from '../../utils/dates';

interface ProgressChartProps {
  days: ProgressDayPoint[];
  maxHabits: number;
}

export function ProgressChart({ days, maxHabits }: ProgressChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(() => {
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].hasCheckIn) return i;
    }
    return null;
  });

  const width = 640;
  const height = 240;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const stepX = days.length > 1 ? plotWidth / (days.length - 1) : plotWidth;
  const xFor = (idx: number) =>
    days.length === 1 ? padLeft + plotWidth / 2 : padLeft + idx * stepX;

  const yForWellbeing = (val: number) =>
    padTop + plotHeight - ((val - 1) / 4) * plotHeight;

  const barMaxHeight = plotHeight * 0.42;
  const habitScaleMax = Math.max(1, maxHabits);
  const barWidth = days.length <= 7 ? 24 : 10;

  // Build line segments connecting consecutive logged days (break softly if gaps > 2 days)
  const loggedPoints = days
    .map((d, idx) =>
      d.hasCheckIn && d.wellbeingIndex !== null
        ? { idx, x: xFor(idx), y: yForWellbeing(d.wellbeingIndex), day: d }
        : null
    )
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const linePath = loggedPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const selectedDay =
    selectedIndex !== null && days[selectedIndex] ? days[selectedIndex] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5953]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2A5C4F]" />
            Benestar percebut (mitjana ànim i energia, 1–5)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3 rounded-sm bg-[#C6DDD6]" />
            Micro-hàbits completats
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#EFEAE0] bg-[#FAF8F4]/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Evolució del benestar percebut i els micro-hàbits completats"
          className="h-auto w-full"
        >
          {/* Horizontal grid lines for 1..5 */}
          {[1, 2, 3, 4, 5].map((lvl) => {
            const y = yForWellbeing(lvl);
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
                <text
                  x={padLeft - 10}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#66756F"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {/* Habit completion bars */}
          {days.map((d, idx) => {
            if (d.completedHabitsCount <= 0) return null;
            const x = xFor(idx);
            const h = Math.min(1, d.completedHabitsCount / habitScaleMax) * barMaxHeight;
            const y = padTop + plotHeight - h;
            const isSelected = selectedIndex === idx;
            return (
              <rect
                key={`bar-${d.date}`}
                x={x - barWidth / 2}
                y={y}
                width={barWidth}
                height={h}
                rx={4}
                fill={isSelected ? '#86B5A7' : '#C6DDD6'}
              />
            );
          })}

          {/* Wellbeing trend line */}
          {loggedPoints.length >= 2 && (
            <path
              d={linePath}
              fill="none"
              stroke="#2A5C4F"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive day dots & invisible hit columns */}
          {days.map((d, idx) => {
            const x = xFor(idx);
            const isSelected = selectedIndex === idx;
            const showLabel =
              days.length <= 7 ||
              idx === 0 ||
              idx === days.length - 1 ||
              idx % 5 === 0;

            return (
              <g key={d.date}>
                {d.hasCheckIn && d.wellbeingIndex !== null && (
                  <circle
                    cx={x}
                    cy={yForWellbeing(d.wellbeingIndex)}
                    r={isSelected ? 6 : 4.2}
                    fill={isSelected ? '#A65336' : '#2A5C4F'}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                )}

                {showLabel && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isSelected ? '700' : '400'}
                    fill={isSelected ? '#1E2623' : '#5B6963'}
                  >
                    {days.length <= 7
                      ? formatWeekdayShortCa(d.date)
                      : formatShortDateCa(d.date)}
                  </text>
                )}

                <rect
                  x={x - Math.max(10, stepX / 2)}
                  y={padTop}
                  width={Math.max(20, stepX)}
                  height={plotHeight + 24}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => setSelectedIndex(idx)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected day detail pill */}
      {selectedDay && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE4D9] bg-white px-4 py-2.5 text-sm">
          <div className="font-medium text-[#1E2623]">
            {formatShortDateCa(selectedDay.date)} ({formatWeekdayShortCa(selectedDay.date)})
          </div>
          {selectedDay.hasCheckIn ? (
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#4B5953]">
              <span>
                Ànim: <strong className="text-[#1E2623]">{selectedDay.mood}/5</strong>
              </span>
              <span>
                Energia: <strong className="text-[#1E2623]">{selectedDay.energy}/5</strong>
              </span>
              <span>
                Hàbits:{' '}
                <strong className="text-[#2A5C4F]">
                  {selectedDay.completedHabitsCount}
                </strong>
              </span>
            </div>
          ) : (
            <span className="text-xs text-[#64736D]">
              Dia sense registre (cap problema, pots reprendre-ho quan vulguis).
            </span>
          )}
        </div>
      )}
    </div>
  );
}

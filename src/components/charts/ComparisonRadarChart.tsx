import { WELLBEING_FACTORS } from '../../data/wellbeingEvidence';
import type { FactorId } from '../../types/wellbeing';
import { clampScore } from '../../utils/scoring';

interface ComparisonRadarChartProps {
  firstScores: Record<FactorId, number>;
  latestScores: Record<FactorId, number>;
  firstLabel: string;
  latestLabel: string;
}

export function ComparisonRadarChart({
  firstScores,
  latestScores,
  firstLabel,
  latestLabel,
}: ComparisonRadarChartProps) {
  const width = 520;
  const height = 420;
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = 114;
  const labelRadius = 138;
  const count = WELLBEING_FACTORS.length;

  const angleForIndex = (index: number) => (Math.PI * 2 * index) / count - Math.PI / 2;
  const pointAt = (index: number, radius: number) => {
    const angle = angleForIndex(index);
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const buildPolygon = (scores: Record<FactorId, number>) =>
    WELLBEING_FACTORS.map((f, idx) => {
      const s = clampScore(scores[f.id] ?? 3);
      const p = pointAt(idx, (s / 5) * maxRadius);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#4B5953]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full border border-dashed border-[#A65336] bg-[#A65336]/10" />
          Inicial ({firstLabel})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full bg-[#2A5C4F]" />
          Més recent ({latestLabel})
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Radar comparatiu entre l'avaluació inicial i la més recent"
          className="mx-auto h-auto w-full max-w-[440px]"
        >
          {[1, 2, 3, 4, 5].map((lvl) => {
            const r = (lvl / 5) * maxRadius;
            const pts = WELLBEING_FACTORS.map((_, idx) => {
              const p = pointAt(idx, r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ');
            return (
              <polygon
                key={lvl}
                points={pts}
                fill={lvl % 2 === 0 ? '#FAF8F4' : 'none'}
                stroke="#E2DCD0"
                strokeWidth={lvl === 5 ? 1.2 : 0.9}
              />
            );
          })}

          {WELLBEING_FACTORS.map((f, idx) => {
            const end = pointAt(idx, maxRadius);
            return (
              <line
                key={f.id}
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="#E2DCD0"
                strokeWidth={1}
              />
            );
          })}

          {/* Initial assessment polygon */}
          <polygon
            points={buildPolygon(firstScores)}
            fill="#A65336"
            fillOpacity={0.08}
            stroke="#A65336"
            strokeWidth={1.8}
            strokeDasharray="4 3"
          />

          {/* Latest assessment polygon */}
          <polygon
            points={buildPolygon(latestScores)}
            fill="#2A5C4F"
            fillOpacity={0.22}
            stroke="#2A5C4F"
            strokeWidth={2.2}
          />

          {WELLBEING_FACTORS.map((f, idx) => {
            const pos = pointAt(idx, labelRadius);
            const firstS = clampScore(firstScores[f.id] ?? 3);
            const latestS = clampScore(latestScores[f.id] ?? 3);
            const delta = latestS - firstS;
            let textAnchor: 'start' | 'middle' | 'end' = 'middle';
            if (pos.x < cx - 18) textAnchor = 'end';
            else if (pos.x > cx + 18) textAnchor = 'start';

            return (
              <g key={`cmp-${f.id}`}>
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor={textAnchor}
                  fontSize="10.5"
                  fontWeight="600"
                  fill="#313D38"
                >
                  {f.shortName}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 13}
                  textAnchor={textAnchor}
                  fontSize="9.5"
                  fill={delta > 0 ? '#1E463B' : delta < 0 ? '#8B3F25' : '#5B6963'}
                >
                  {latestS}/5 {delta !== 0 ? `(${delta > 0 ? '+' : ''}${delta})` : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

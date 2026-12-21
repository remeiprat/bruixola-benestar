import { WELLBEING_FACTORS } from '../../data/wellbeingEvidence';
import type { FactorId } from '../../types/wellbeing';
import { clampScore } from '../../utils/scoring';

interface RadarChartProps {
  scores: Record<FactorId, number>;
  priorityFactorIds?: FactorId[];
}

export function RadarChart({ scores, priorityFactorIds = [] }: RadarChartProps) {
  const width = 520;
  const height = 420;
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = 114;
  const labelRadius = 138;
  const levels = [1, 2, 3, 4, 5];
  const count = WELLBEING_FACTORS.length;
  const prioritySet = new Set(priorityFactorIds);

  const angleForIndex = (index: number) => (Math.PI * 2 * index) / count - Math.PI / 2;

  const pointAt = (index: number, radius: number) => {
    const angle = angleForIndex(index);
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const dataPoints = WELLBEING_FACTORS.map((factor, idx) => {
    const score = clampScore(scores[factor.id] ?? 3);
    const radius = (score / 5) * maxRadius;
    return {
      factor,
      score,
      ...pointAt(idx, radius),
    };
  });

  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Gràfic de radar amb les puntuacions de l'1 al 5 dels 9 factors del benestar"
        className="mx-auto h-auto w-full max-w-[440px]"
      >
        {/* Concentric grid polygons */}
        {levels.map((lvl) => {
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
              strokeWidth={lvl === 5 ? 1.25 : 0.9}
            />
          );
        })}

        {/* Axis lines */}
        {WELLBEING_FACTORS.map((factor, idx) => {
          const end = pointAt(idx, maxRadius);
          return (
            <line
              key={factor.id}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#E2DCD0"
              strokeWidth={1}
            />
          );
        })}

        {/* Scale markers on vertical axis */}
        {[2, 4, 5].map((lvl) => (
          <text
            key={lvl}
            x={cx + 5}
            y={cy - (lvl / 5) * maxRadius + 3}
            fontSize="9"
            fill="#6C7A74"
          >
            {lvl}
          </text>
        ))}

        {/* User score polygon */}
        <polygon
          points={polygonPoints}
          fill="#2A5C4F"
          fillOpacity={0.2}
          stroke="#2A5C4F"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Score nodes */}
        {dataPoints.map((p) => {
          const isPriority = prioritySet.has(p.factor.id);
          return (
            <g key={p.factor.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isPriority ? 5.5 : 4.2}
                fill={isPriority ? '#A65336' : '#2A5C4F'}
                stroke="#FFFFFF"
                strokeWidth={1.8}
              />
            </g>
          );
        })}

        {/* Factor labels */}
        {WELLBEING_FACTORS.map((factor, idx) => {
          const pos = pointAt(idx, labelRadius);
          const isPriority = prioritySet.has(factor.id);
          const score = clampScore(scores[factor.id] ?? 3);

          let textAnchor: 'start' | 'middle' | 'end' = 'middle';
          if (pos.x < cx - 18) textAnchor = 'end';
          else if (pos.x > cx + 18) textAnchor = 'start';

          return (
            <g key={`label-${factor.id}`}>
              <text
                x={pos.x}
                y={pos.y}
                textAnchor={textAnchor}
                fontSize="10.5"
                fontWeight={isPriority ? '700' : '500'}
                fill={isPriority ? '#8B3F25' : '#313D38'}
              >
                {factor.shortName}
              </text>
              <text
                x={pos.x}
                y={pos.y + 13}
                textAnchor={textAnchor}
                fontSize="9.5"
                fill={isPriority ? '#A65336' : '#5B6963'}
              >
                {score}/5
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

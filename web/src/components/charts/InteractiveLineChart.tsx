import { useState } from 'react';
import { useI18n } from '@/hooks/useI18n';

export interface ChartPoint {
  label: string;
  value: number;
}

interface InteractiveLineChartProps {
  points: ChartPoint[];
  color?: string;
  unit?: string;
  targetValue?: number;
  emptyMessage: string;
}

export function InteractiveLineChart({
  points,
  color = 'var(--primary-bright)',
  unit = '',
  targetValue,
  emptyMessage,
}: InteractiveLineChartProps) {
  const { isAr } = useI18n();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < 2) {
    return <div className="muted">{emptyMessage}</div>;
  }

  const values = points.map((p) => p.value);
  if (targetValue != null) values.push(targetValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(1, (rawMax - rawMin) * 0.12);
  const min = rawMin - pad;
  const max = rawMax + pad;
  const span = Math.max(1, max - min);

  const w = 360;
  const h = 145;
  const leftPad = isAr ? 16 : 38;
  const rightPad = isAr ? 38 : 16;
  const topPad = 14;
  const bottomPad = 24;
  const plotW = w - leftPad - rightPad;
  const plotH = h - topPad - bottomPad;

  const coords = points.map((p, i) => {
    const frac = i / (points.length - 1);
    const x = isAr ? w - rightPad - frac * plotW : leftPad + frac * plotW;
    const y = topPad + plotH - ((p.value - min) / span) * plotH;
    return { x, y, ...p };
  });

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints = `${coords[0].x},${topPad + plotH} ${linePoints} ${coords[coords.length - 1].x},${topPad + plotH}`;
  const targetY =
    targetValue != null ? topPad + plotH - ((targetValue - min) / span) * plotH : null;

  const activeIdx = hoverIdx ?? coords.length - 1;
  const active = coords[activeIdx];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
        <span className="muted">{active.label}</span>
        <strong className="tabular-nums" style={{ color }}>
          <bdi dir="ltr">
            {active.value} {unit}
          </bdi>
        </strong>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{
          width: '100%',
          height: 155,
          background: 'var(--inner-bg)',
          borderRadius: 12,
          border: '1px solid var(--outline)',
        }}
      >
        {[0, 0.5, 1].map((frac, idx) => {
          const y = topPad + plotH * frac;
          const labelVal = Math.round(max - span * frac);
          return (
            <g key={idx}>
              <line
                x1={leftPad}
                y1={y}
                x2={w - rightPad}
                y2={y}
                stroke="var(--outline)"
                strokeWidth="1"
              />
              <text
                x={isAr ? w - 4 : 4}
                y={y + 3}
                textAnchor={isAr ? 'end' : 'start'}
                fill="var(--muted)"
                fontSize="9"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {targetY != null && (
          <line
            x1={leftPad}
            y1={targetY}
            x2={w - rightPad}
            y2={targetY}
            stroke="var(--amber)"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
        )}

        <polygon points={areaPoints} fill={color} opacity="0.16" />
        <polyline fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round" points={linePoints} />

        {coords.map((c, idx) => (
          <g
            key={`${c.label}_${idx}`}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoverIdx(idx)}
            onClick={() => setHoverIdx(idx)}
          >
            <circle cx={c.x} cy={c.y} r={idx === activeIdx ? 5.5 : 3.5} fill={color} />
            <circle cx={c.x} cy={c.y} r={12} fill="transparent" />
          </g>
        ))}

        <text
          x={isAr ? w - rightPad : leftPad}
          y={h - 6}
          textAnchor={isAr ? 'end' : 'start'}
          fill="var(--muted)"
          fontSize="9"
        >
          {coords[0].label}
        </text>
        <text
          x={isAr ? leftPad : w - rightPad}
          y={h - 6}
          textAnchor={isAr ? 'start' : 'end'}
          fill="var(--muted)"
          fontSize="9"
        >
          {coords[coords.length - 1].label}
        </text>
      </svg>
    </div>
  );
}

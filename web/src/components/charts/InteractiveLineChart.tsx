import { useState } from 'react';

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
  color = '#06B6D4',
  unit = '',
  targetValue,
  emptyMessage,
}: InteractiveLineChartProps) {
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
  const leftPad = 36;
  const rightPad = 14;
  const topPad = 14;
  const bottomPad = 24;
  const plotW = w - leftPad - rightPad;
  const plotH = h - topPad - bottomPad;

  const coords = points.map((p, i) => {
    const x = leftPad + (i / (points.length - 1)) * plotW;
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
        <strong style={{ color }}>
          {active.value} {unit}
        </strong>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{
          width: '100%',
          height: 155,
          background: 'var(--bg)',
          borderRadius: 12,
          border: '1px solid var(--outline)',
        }}
      >
        {[0, 0.5, 1].map((frac, idx) => {
          const y = topPad + plotH * frac;
          const labelVal = Math.round(max - span * frac);
          return (
            <g key={idx}>
              <line x1={leftPad} y1={y} x2={w - rightPad} y2={y} stroke="rgba(143,151,200,0.16)" strokeWidth="1" />
              <text x={4} y={y + 3} fill="#8F97C8" fontSize="9">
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
            stroke="#F59E0B"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
        )}

        <polygon points={areaPoints} fill={color} opacity="0.14" />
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

        <text x={leftPad} y={h - 6} fill="#8F97C8" fontSize="9">
          {coords[0].label}
        </text>
        <text x={w - rightPad} y={h - 6} textAnchor="end" fill="#8F97C8" fontSize="9">
          {coords[coords.length - 1].label}
        </text>
      </svg>
    </div>
  );
}

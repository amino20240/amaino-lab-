interface MacroBarProps {
  label: string;
  current: number;
  target: number;
  unit: string;
  color: string;
}

export function MacroBar({ label, current, target, unit, color }: MacroBarProps) {
  const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));

  return (
    <div className="stat-box">
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, gap: 6 }}>
        <span className="muted">{label}</span>
        <strong className="tabular-nums">
          <bdi dir="ltr">
            {current} / {target} {unit}
          </bdi>
        </strong>
      </div>
      <div className="progress-track" style={{ marginTop: 6 }}>
        <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

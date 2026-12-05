import { useEffect, useState } from 'react';
import { Activity, Eye, EyeOff, Timer, Zap } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';

interface WorkoutSessionBarProps {
  workoutStartMs: number | null;
  completedSets: number;
  totalSets: number;
  liveVolumeKg: number;
  defaultRestSec: number;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onChangeDefaultRest: (sec: number) => void;
  onAutoFill: () => void;
}

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkoutSessionBar({
  workoutStartMs,
  completedSets,
  totalSets,
  liveVolumeKg,
  defaultRestSec,
  focusMode,
  onToggleFocusMode,
  onChangeDefaultRest,
  onAutoFill,
}: WorkoutSessionBarProps) {
  const { t } = useI18n();
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!workoutStartMs) {
      setElapsedSec(0);
      return;
    }
    const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - workoutStartMs) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [workoutStartMs]);

  const progressPct = totalSets > 0 ? Math.min(100, Math.round((completedSets / totalSets) * 100)) : 0;

  return (
    <div className="card" style={{ borderColor: workoutStartMs ? 'var(--primary)' : 'var(--outline)' }}>
      <div className="card-title">
        <span className="card-title-inline">
          <Activity size={17} className="card-title-icon" />
          <span>{t.plan.liveSessionTitle}</span>
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onAutoFill}>
            <Zap size={13} />
            <span>{t.plan.autoFillBtn}</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onToggleFocusMode}>
            {focusMode ? <Eye size={13} /> : <EyeOff size={13} />}
            <span>{focusMode ? t.plan.focusModeOff : t.plan.focusModeOn}</span>
          </button>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 10 }}>
        <div className="stat-box" style={{ padding: 10 }}>
          <div className="stat-label">{t.plan.elapsedLbl}</div>
          <div className="stat-val tabular-nums" style={{ fontSize: 17, color: 'var(--cyan)' }}>
            {formatDuration(elapsedSec)}
          </div>
        </div>
        <div className="stat-box" style={{ padding: 10 }}>
          <div className="stat-label">{t.plan.setsDoneLbl}</div>
          <div className="stat-val tabular-nums" style={{ fontSize: 17 }}>
            {completedSets} / {totalSets}
          </div>
        </div>
        <div className="stat-box" style={{ padding: 10 }}>
          <div className="stat-label">{t.plan.volumeLbl}</div>
          <div className="stat-val tabular-nums" style={{ fontSize: 17 }}>
            {Math.round(liveVolumeKg)} kg
          </div>
        </div>
      </div>

      <div className="progress-track" style={{ marginBottom: 10 }}>
        <div className="progress-fill" style={{ width: `${progressPct}%`, background: 'var(--emerald)' }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Timer size={14} color="var(--muted)" />
        <span className="muted">{t.plan.restDefaultLbl}</span>
        {[60, 90, 120, 180].map((sec) => (
          <button
            key={sec}
            type="button"
            className={`chip tabular-nums ${defaultRestSec === sec ? 'active' : ''}`}
            style={{ minHeight: 30, padding: '3px 10px', fontSize: 11 }}
            onClick={() => onChangeDefaultRest(sec)}
          >
            {sec}s
          </button>
        ))}
      </div>
    </div>
  );
}

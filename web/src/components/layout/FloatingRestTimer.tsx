import { CheckCircle2, Pause, Play, Timer, X } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

function formatRestDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FloatingRestTimer() {
  const { t } = useI18n();
  const restStatus = useAppStore((s) => s.restStatus);
  const restSecondsLeft = useAppStore((s) => s.restSecondsLeft);
  const restTotalSeconds = useAppStore((s) => s.restTotalSeconds);

  const pauseRestTimer = useAppStore((s) => s.pauseRestTimer);
  const resumeRestTimer = useAppStore((s) => s.resumeRestTimer);
  const adjustRestTimer = useAppStore((s) => s.adjustRestTimer);
  const cancelRestTimer = useAppStore((s) => s.cancelRestTimer);

  if (restStatus === 'idle') return null;

  const pct =
    restTotalSeconds > 0
      ? Math.min(100, Math.max(0, Math.round((restSecondsLeft / restTotalSeconds) * 100)))
      : 0;

  const isDone = restStatus === 'done';
  const isPaused = restStatus === 'paused';

  const barColor = isDone
    ? 'var(--emerald)'
    : isPaused
      ? 'var(--amber)'
      : 'var(--primary)';

  return (
    <div className={`floating-rest-bar ${restStatus}`} role="region" aria-label={t.plan.restLeft}>
      <div className="floating-rest-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isDone ? (
            <CheckCircle2 size={20} color="var(--emerald)" />
          ) : (
            <Timer size={20} color={isPaused ? 'var(--amber)' : 'var(--primary-bright)'} />
          )}
          <div>
            <div className="muted" style={{ fontSize: 11, fontWeight: 700 }}>
              {isDone ? t.plan.restDone : isPaused ? t.plan.restPaused : t.plan.restLeft}
            </div>
            {!isDone && (
              <div
                className="floating-rest-time tabular-nums"
                style={{ color: isPaused ? 'var(--amber)' : 'var(--text)' }}
              >
                <bdi dir="ltr">{formatRestDuration(restSecondsLeft)}</bdi>
              </div>
            )}
          </div>
        </div>

        <div className="floating-rest-actions">
          {!isDone && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm tabular-nums"
                onClick={() => adjustRestTimer(-15)}
              >
                -15s
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm tabular-nums"
                onClick={() => adjustRestTimer(15)}
              >
                +15s
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => (isPaused ? resumeRestTimer() : pauseRestTimer())}
                aria-label={isPaused ? t.plan.restResume : t.plan.restPause}
                title={isPaused ? t.plan.restResume : t.plan.restPause}
              >
                {isPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </>
          )}
          <button
            type="button"
            className={`btn btn-sm ${isDone ? 'btn-emerald' : 'btn-danger'}`}
            onClick={cancelRestTimer}
          >
            <X size={14} />
            <span>{isDone ? t.plan.restDismiss : t.plan.restSkip}</span>
          </button>
        </div>
      </div>

      {!isDone && (
        <div className="progress-track" style={{ marginTop: 8, height: 6 }}>
          <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
        </div>
      )}
    </div>
  );
}

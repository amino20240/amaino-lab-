import { useState } from 'react';
import { ChevronDown, ChevronUp, History, RotateCcw } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { WorkoutSession } from '@/types';
import { getSplitById } from '@/utils/calculations';

export function WorkoutHistoryList() {
  const { t } = useI18n();
  const workouts = useAppStore((s) => s.workouts);
  const repeatWorkoutWeights = useAppStore((s) => s.repeatWorkoutWeights);
  const showToast = useAppStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = workouts.filter((w) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      w.dayName.toLowerCase().includes(q) ||
      w.dateISO.includes(q) ||
      (w.exercises ?? []).some((ex) => ex.name.toLowerCase().includes(q))
    );
  });

  const handleRepeat = (w: WorkoutSession) => {
    const split = getSplitById(w.splitId);
    const matchIdx = split.days.findIndex(
      (d) => d.ar === w.dayName || d.en === w.dayName
    );
    repeatWorkoutWeights(w.splitId, matchIdx >= 0 ? matchIdx : 0, w);
    showToast(t.progress.repeatedToast);
  };

  return (
    <section className="bento-tile bento-span-12" style={{ justifyContent: 'flex-start' }}>
      <div className="card-title">
        <span className="card-title-inline">
          <History size={17} className="card-title-icon" />
          <span>{t.progress.historyTitle}</span>
        </span>
        <span className="badge tabular-nums">{workouts.length}</span>
      </div>

      {workouts.length > 0 && (
        <input
          className="input"
          placeholder={t.progress.filterHistoryPh}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ marginBottom: 10 }}
        />
      )}

      {filtered.length === 0 ? (
        <div className="muted">{t.progress.noWorkouts}</div>
      ) : (
        filtered.slice(0, 20).map((w) => {
          const isOpen = expandedId === w.id;
          return (
            <div key={w.id} className="stat-box" style={{ marginBottom: 8 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                }}
                onClick={() => setExpandedId(isOpen ? null : w.id)}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>
                    {w.dayName} — {w.dateISO}
                  </div>
                  <div className="muted tabular-nums">
                    {w.completedSets} sets • {w.totalVolume} kg • {Math.round(w.durationSec / 60)} min
                  </div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm">
                  {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  <span>{isOpen ? t.progress.hideDetails : t.progress.expandDetails}</span>
                </button>
              </div>

              {isOpen && (
                <div style={{ marginTop: 10, borderTop: '1px solid var(--outline)', paddingTop: 8 }}>
                  {w.exercises && w.exercises.length > 0 ? (
                    w.exercises.map((ex) => (
                      <div key={ex.exerciseId} style={{ marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: 12 }}>{ex.name}</div>
                        <div className="chip-row" style={{ marginTop: 3 }}>
                          {ex.sets.map((st) => (
                            <span key={st.setNumber} className="badge tabular-nums">
                              <bdi dir="ltr">
                                #{st.setNumber}: {st.weightKg}kg × {st.reps}
                              </bdi>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="muted">
                      {w.muscles.map((m) => t.muscles[m]).join(', ')}
                    </div>
                  )}

                  {w.exercises && w.exercises.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ marginTop: 6 }}
                      onClick={() => handleRepeat(w)}
                    >
                      <RotateCcw size={13} />
                      <span>{t.progress.repeatWeightsBtn}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}

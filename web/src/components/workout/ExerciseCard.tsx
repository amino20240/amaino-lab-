import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Lightbulb,
  Minus,
  Plus,
  RotateCcw,
  SkipForward,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { findLibraryExercise } from '@/data/exercises';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { Exercise, PoseExerciseId, SplitExerciseSlot } from '@/types';
import { playBeep } from '@/utils/audio';
import { resolveExercise } from '@/utils/calculations';
import { mapExerciseIdToPose } from '@/utils/poseBiomechanics';

interface ExerciseCardProps {
  slot: SplitExerciseSlot;
  splitId: string;
  dayIdx: number;
  onSetCompleted: () => void;
  onInspectExercise?: (exercise: Exercise) => void;
  onOpenFormCam?: (poseEx: PoseExerciseId) => void;
}

export function ExerciseCard({
  slot,
  splitId,
  dayIdx,
  onSetCompleted,
  onInspectExercise,
  onOpenFormCam,
}: ExerciseCardProps) {
  const { t, pick } = useI18n();
  const equip = useAppStore((s) => s.profile.equip);
  const injury = useAppStore((s) => s.profile.injury);
  const coachLibraryExercises = useAppStore((s) => s.coachLibraryExercises);
  const activeSets = useAppStore((s) => s.activeSets);
  const exerciseBests = useAppStore((s) => s.exerciseBests);
  const setCountOverrides = useAppStore((s) => s.setCountOverrides);
  const sessionSwaps = useAppStore((s) => s.sessionSwaps);

  const updateSetEntry = useAppStore((s) => s.updateSetEntry);
  const updateExerciseBest = useAppStore((s) => s.updateExerciseBest);
  const adjustExerciseSetCount = useAppStore((s) => s.adjustExerciseSetCount);
  const removeSetWithUndo = useAppStore((s) => s.removeSetWithUndo);
  const swapSessionExercise = useAppStore((s) => s.swapSessionExercise);
  const deleteCustomExercise = useAppStore((s) => s.deleteCustomExercise);
  const showToast = useAppStore((s) => s.showToast);

  const slotKey = `${splitId}_${dayIdx}_${slot.id}`;
  const effectiveSlot: SplitExerciseSlot = sessionSwaps[slotKey]
    ? { ...slot, id: sessionSwaps[slotKey] }
    : slot;

  const resolved = resolveExercise(effectiveSlot, equip, injury, coachLibraryExercises);
  const ex = resolved.info;
  const fullExercise = findLibraryExercise(ex.id, coachLibraryExercises);
  const best = exerciseBests[ex.id];
  const defaultReps = slot.reps.replace(/\D/g, '') || '10';
  const totalSets = setCountOverrides[slotKey] ?? slot.sets;

  const [selectedSetIdx, setSelectedSetIdx] = useState(0);
  const safeSetIdx = Math.min(selectedSetIdx, Math.max(0, totalSets - 1));

  // Long-press stepper timer refs
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const stopHold = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const getSetEntry = (idx: number) => {
    const key = `${slotKey}_${idx}`;
    const histSet = best?.lastSets?.[idx];
    const prevWeight = histSet?.weightKg ?? best?.bestWeight;
    const prevReps = histSet?.reps ?? best?.bestReps;
    const entry = activeSets[key] ?? {
      weight: prevWeight ? String(prevWeight) : '',
      reps: defaultReps,
      completed: false,
      skipped: false,
      isPr: false,
    };
    return { key, entry, prevWeight, prevReps };
  };

  const advanceToNextPending = (fromIdx: number) => {
    for (let i = 0; i < totalSets; i++) {
      const candidate = (fromIdx + 1 + i) % totalSets;
      const st = getSetEntry(candidate).entry;
      if (!st.completed && !st.skipped) {
        setSelectedSetIdx(candidate);
        return;
      }
    }
  };

  const startStepperHold = (applyStep: () => void) => {
    stopHold();
    applyStep();
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(applyStep, 95);
    }, 340);
  };

  const stepWeight = (setIdx: number, delta: number) => {
    const { key, entry } = getSetEntry(setIdx);
    const curr = parseFloat(entry.weight) || 0;
    const next = Math.max(0, Math.round((curr + delta) * 10) / 10);
    updateSetEntry(key, { weight: String(next) });
  };

  const stepReps = (setIdx: number, delta: number) => {
    const { key, entry } = getSetEntry(setIdx);
    const curr = parseInt(entry.reps, 10) || 0;
    const next = Math.max(1, curr + delta);
    updateSetEntry(key, { reps: String(next) });
  };

  const handleCompleteSet = (setIdx: number) => {
    const { key, entry } = getSetEntry(setIdx);
    const nextDone = !entry.completed;
    const w = parseFloat(entry.weight) || 0;
    const r = parseInt(entry.reps, 10) || 0;
    let achievedPr = false;

    if (nextDone) {
      achievedPr = updateExerciseBest(ex.id, w, r);
      updateSetEntry(key, {
        weight: entry.weight,
        reps: entry.reps,
        completed: true,
        skipped: false,
        isPr: achievedPr || entry.isPr,
      });
      playBeep(880, 0.08);
      onSetCompleted();
      if (achievedPr) {
        const e1rm = Math.round(w * (1 + r / 30));
        showToast(`${t.plan.newPr} ${e1rm} kg e1RM`);
      }
      advanceToNextPending(setIdx);
    } else {
      updateSetEntry(key, {
        completed: false,
        skipped: false,
        isPr: false,
      });
    }
  };

  const handleSkipSet = (setIdx: number) => {
    const { key } = getSetEntry(setIdx);
    updateSetEntry(key, { completed: false, skipped: true });
    advanceToNextPending(setIdx);
  };

  const handleSwap = () => {
    if (ex.alt.length === 0) return;
    const nextAlt = ex.alt[0];
    swapSessionExercise(slotKey, nextAlt);
    showToast(t.plan.swappedToast);
  };

  const activeData = getSetEntry(safeSetIdx);
  const activeWeightVal = activeData.entry.weight;
  const activeRepsVal = activeData.entry.reps;
  const prevLabel =
    activeData.prevWeight && activeData.prevReps
      ? `${activeData.prevWeight}×${activeData.prevReps}`
      : null;

  return (
    <div className="card ex-gym-card">
      <div className="card-title">
        <div>
          <div className="ex-gym-title">{pick(ex.ar, ex.en)}</div>
          <div className="muted tabular-nums" style={{ marginTop: 2 }}>
            {totalSets} {t.plan.sets} × {slot.reps}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {(resolved.pivoted || sessionSwaps[slotKey]) && (
            <span className="badge warn">{t.plan.smartPivot}</span>
          )}
          {best && (
            <span className="badge ok tabular-nums">
              <Trophy size={12} />
              <span>PR: {Math.round(best.e1rm)} kg</span>
            </span>
          )}
          {fullExercise && onInspectExercise && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onInspectExercise(fullExercise)}
              title={t.exerciseLib.detailsBtn}
            >
              <BookOpen size={14} />
              <span>{t.exerciseLib.detailsBtn}</span>
            </button>
          )}
          {onOpenFormCam && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onOpenFormCam(mapExerciseIdToPose(ex.id, ex.en))}
              title={t.plan.formCam}
              aria-label={t.plan.formCam}
            >
              <Camera size={14} />
            </button>
          )}
          {ex.alt.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSwap}
              title={t.plan.swapExBtn}
            >
              <ArrowLeftRight size={14} />
              <span>{t.plan.swapExBtn}</span>
            </button>
          )}
          {slot.customId && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => deleteCustomExercise(slot.customId!)}
              aria-label={t.common.delete}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <Lightbulb size={14} color="var(--amber)" style={{ flexShrink: 0 }} />
        <span>{pick(ex.tipAr, ex.tipEn)}</span>
      </div>

      {/* Set Rows Selector with Visual States: Pending, Active, Completed, Skipped, PR */}
      <div className="ex-set-pills">
        {Array.from({ length: totalSets }).map((_, setIdx) => {
          const { key, entry } = getSetEntry(setIdx);
          const isActive = setIdx === safeSetIdx;
          const stateClass = entry.completed
            ? 'completed'
            : entry.skipped
              ? 'skipped'
              : isActive
                ? 'active'
                : 'pending';

          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              className={`ex-set-pill ${stateClass} ${isActive ? 'active' : ''} ${entry.isPr ? 'pr' : ''}`}
              onClick={() => setSelectedSetIdx(setIdx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSetIdx(setIdx);
                }
              }}
            >
              {totalSets > 1 && (
                <button
                  type="button"
                  className="ex-set-delete-btn"
                  aria-label={t.plan.removeSetBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSetWithUndo(slotKey, slot.sets, setIdx, t.plan.undoDeletedSet, t.plan.undoBtn);
                  }}
                >
                  <X size={12} />
                </button>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <span>
                  {t.plan.setCol} {setIdx + 1}
                </span>
                {entry.isPr && <Trophy size={12} color="var(--amber)" />}
                {entry.completed && <Check size={13} color="var(--emerald)" />}
                {entry.skipped && <SkipForward size={12} color="var(--muted)" />}
              </div>

              <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 800 }}>
                <bdi dir="ltr">
                  {entry.weight || '0'} kg × {entry.reps || '0'}
                </bdi>
              </div>
            </div>
          );
        })}
      </div>

      {/* One-Handed Active Set Focus Box */}
      <div className="ex-active-focus">
        <div className="ex-active-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge tabular-nums">
              {t.plan.activeSetLbl}: <bdi dir="ltr">{safeSetIdx + 1} / {totalSets}</bdi>
            </span>
            {activeData.entry.isPr && (
              <span className="badge warn">
                <Trophy size={12} />
                <span>{t.plan.prSetBadge}</span>
              </span>
            )}
            {activeData.entry.completed && (
              <span className="badge ok">{t.plan.completedSetLbl}</span>
            )}
            {activeData.entry.skipped && (
              <span className="badge info">{t.plan.skippedSetLbl}</span>
            )}
          </div>

          {prevLabel && (
            <button
              type="button"
              className="chip tabular-nums"
              onClick={() => {
                updateSetEntry(activeData.key, {
                  weight: String(activeData.prevWeight),
                  reps: String(activeData.prevReps),
                });
              }}
            >
              <RotateCcw size={13} />
              <span>
                {t.plan.fillPrevBtn}: <bdi dir="ltr">{prevLabel}</bdi>
              </span>
            </button>
          )}
        </div>

        <div className="ex-steppers-grid">
          {/* Weight Stepper (40px tabular numbers + 54px square long-press +/- buttons) */}
          <div className="ex-stepper-box">
            <span className="field-label">{t.plan.kgCol}</span>
            <div className="ex-stepper-controls">
              <button
                type="button"
                className="ex-step-btn"
                aria-label={`-2.5 ${t.plan.kgCol}`}
                onPointerDown={() => startStepperHold(() => stepWeight(safeSetIdx, -2.5))}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
              >
                <Minus size={22} />
              </button>

              <input
                className="ex-big-input"
                type="number"
                step="0.5"
                inputMode="decimal"
                aria-label={t.plan.kgCol}
                value={activeWeightVal}
                placeholder="0"
                onChange={(e) => updateSetEntry(activeData.key, { weight: e.target.value })}
              />

              <button
                type="button"
                className="ex-step-btn"
                aria-label={`+2.5 ${t.plan.kgCol}`}
                onPointerDown={() => startStepperHold(() => stepWeight(safeSetIdx, 2.5))}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
              >
                <Plus size={22} />
              </button>
            </div>
          </div>

          {/* Reps Stepper (40px tabular numbers + 54px square long-press +/- buttons) */}
          <div className="ex-stepper-box">
            <span className="field-label">{t.plan.repsCol}</span>
            <div className="ex-stepper-controls">
              <button
                type="button"
                className="ex-step-btn"
                aria-label={`-1 ${t.plan.repsCol}`}
                onPointerDown={() => startStepperHold(() => stepReps(safeSetIdx, -1))}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
              >
                <Minus size={22} />
              </button>

              <input
                className="ex-big-input"
                type="number"
                inputMode="numeric"
                aria-label={t.plan.repsCol}
                value={activeRepsVal}
                placeholder="0"
                onChange={(e) => updateSetEntry(activeData.key, { reps: e.target.value })}
              />

              <button
                type="button"
                className="ex-step-btn"
                aria-label={`+1 ${t.plan.repsCol}`}
                onPointerDown={() => startStepperHold(() => stepReps(safeSetIdx, 1))}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
              >
                <Plus size={22} />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`btn ex-complete-cta ${activeData.entry.completed ? 'btn-emerald' : ''}`}
          onClick={() => handleCompleteSet(safeSetIdx)}
        >
          <CheckCircle2 size={22} />
          <span>
            {activeData.entry.completed
              ? `${t.plan.completedSetLbl} (${t.plan.setCol} ${safeSetIdx + 1})`
              : `${t.plan.completeSetBtn} — ${t.plan.setCol} ${safeSetIdx + 1}`}
          </span>
        </button>

        <div className="ex-secondary-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            onClick={() => handleSkipSet(safeSetIdx)}
          >
            <SkipForward size={14} />
            <span>{t.plan.skipSetBtn}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              adjustExerciseSetCount(slotKey, slot.sets, 1);
              setSelectedSetIdx(totalSets);
            }}
          >
            <Plus size={14} />
            <span>{t.plan.addSetBtn}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={totalSets <= 1}
            onClick={() =>
              removeSetWithUndo(slotKey, slot.sets, safeSetIdx, t.plan.undoDeletedSet, t.plan.undoBtn)
            }
          >
            <Minus size={14} />
            <span>{t.plan.removeSetBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

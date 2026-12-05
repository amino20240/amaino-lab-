import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Disc,
  Dumbbell,
  Plus,
  Shield,
  Timer,
  Zap,
} from 'lucide-react';
import { CoachCustomExerciseModal } from '@/components/trainer/CoachCustomExerciseModal';
import { ExerciseCard } from '@/components/workout/ExerciseCard';
import { ExerciseDetailModal } from '@/components/workout/ExerciseDetailModal';
import { ExerciseLibraryView } from '@/components/workout/ExerciseLibraryView';
import { FormCamModal } from '@/components/workout/FormCamModal';
import { PlateCalcModal } from '@/components/workout/PlateCalcModal';
import { TempoPacerModal } from '@/components/workout/TempoPacerModal';
import { WorkoutSessionBar } from '@/components/workout/WorkoutSessionBar';
import { SPLITS } from '@/data/splits';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type {
  EquipmentFilter,
  Exercise,
  InjuryType,
  LoggedExerciseDetail,
  LoggedSetDetail,
  PoseExerciseId,
  RecoveryZone,
  SplitExerciseSlot,
} from '@/types';
import { getSplitById, resolveExercise, todayISO } from '@/utils/calculations';

export function PlanPage() {
  const { t, pick } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const selectedDayIdx = useAppStore((s) => s.selectedDayIdx);
  const defaultRestSec = useAppStore((s) => s.defaultRestSec);
  const setCountOverrides = useAppStore((s) => s.setCountOverrides);
  const sessionSwaps = useAppStore((s) => s.sessionSwaps);
  const activeSets = useAppStore((s) => s.activeSets);
  const customExercises = useAppStore((s) => s.customExercises);
  const coachLibraryExercises = useAppStore((s) => s.coachLibraryExercises);
  const workoutStartMs = useAppStore((s) => s.workoutStartMs);

  const updateProfile = useAppStore((s) => s.updateProfile);
  const setSelectedDayIdx = useAppStore((s) => s.setSelectedDayIdx);
  const setDefaultRestSec = useAppStore((s) => s.setDefaultRestSec);
  const startRestTimer = useAppStore((s) => s.startRestTimer);
  const cancelRestTimer = useAppStore((s) => s.cancelRestTimer);
  const autoFillFromPrevious = useAppStore((s) => s.autoFillFromPrevious);
  const addCustomExercise = useAppStore((s) => s.addCustomExercise);
  const addLibraryExerciseToDay = useAppStore((s) => s.addLibraryExerciseToDay);
  const logWorkoutSession = useAppStore((s) => s.logWorkoutSession);
  const showToast = useAppStore((s) => s.showToast);
  const quickLaunchTarget = useAppStore((s) => s.quickLaunchTarget);
  const setQuickLaunchTarget = useAppStore((s) => s.setQuickLaunchTarget);

  const [subTab, setSubTab] = useState<'routine' | 'library'>('routine');
  const [focusMode, setFocusMode] = useState(false);
  const [plateOpen, setPlateOpen] = useState(false);
  const [tempoOpen, setTempoOpen] = useState(false);
  const [formCamOpen, setFormCamOpen] = useState(false);
  const [formCamExercise, setFormCamExercise] = useState<PoseExerciseId>('squat');
  const [inspectExercise, setInspectExercise] = useState<Exercise | null>(null);
  const [coachStudioOpen, setCoachStudioOpen] = useState(false);
  const [editingCustomEx, setEditingCustomEx] = useState<Exercise | null>(null);

  useEffect(() => {
    if (quickLaunchTarget === 'formcam') {
      setSubTab('routine');
      setFormCamOpen(true);
      setQuickLaunchTarget(null);
    }
  }, [quickLaunchTarget, setQuickLaunchTarget]);

  const [custName, setCustName] = useState('');
  const [custSets, setCustSets] = useState('3');
  const [custReps, setCustReps] = useState('10-12');

  const split = getSplitById(profile.splitId);
  const safeIdx = Math.min(selectedDayIdx, split.days.length - 1);
  const day = split.days[safeIdx];

  const dayCustomSlots: SplitExerciseSlot[] = customExercises
    .filter((c) => c.splitId === profile.splitId && c.dayIndex === safeIdx)
    .map((c) => ({
      id: c.libraryId ?? c.id,
      sets: c.sets,
      reps: c.reps,
      customName: c.name,
      customId: c.id,
    }));

  const rawSlots = [...day.exercises, ...dayCustomSlots];
  const slots = profile.timeCrunch
    ? rawSlots.slice(0, 4).map((x) => ({ ...x, sets: Math.max(2, x.sets - 1) }))
    : rawSlots;

  const mesoRir =
    profile.mesoWeek === 4 || profile.mesoWeek === 8
      ? 'RIR 4 (Deload)'
      : profile.mesoWeek >= 5
        ? 'RIR 1 (Peak)'
        : 'RIR 2 (Build)';

  let totalDaySets = 0;
  let completedDaySets = 0;
  let liveVolumeKg = 0;

  slots.forEach((slot) => {
    const slotKey = `${profile.splitId}_${safeIdx}_${slot.id}`;
    const setCount = setCountOverrides[slotKey] ?? slot.sets;
    totalDaySets += setCount;
    for (let s = 0; s < setCount; s++) {
      const entry = activeSets[`${slotKey}_${s}`];
      if (entry?.completed) {
        completedDaySets++;
        liveVolumeKg += (parseFloat(entry.weight) || 0) * (parseInt(entry.reps, 10) || 0);
      }
    }
  });

  const handleAutoFill = () => {
    const items = slots.map((slot) => {
      const slotKey = `${profile.splitId}_${safeIdx}_${slot.id}`;
      const effectiveId = sessionSwaps[slotKey] ?? slot.id;
      const ex = resolveExercise(
        { ...slot, id: effectiveId },
        profile.equip,
        profile.injury,
        coachLibraryExercises
      ).info;
      return {
        slotId: slot.id,
        resolvedId: ex.id,
        sets: setCountOverrides[slotKey] ?? slot.sets,
        defaultReps: slot.reps.replace(/\D/g, '') || '10',
      };
    });
    autoFillFromPrevious(profile.splitId, safeIdx, items);
    showToast(t.plan.autoFilledToast);
  };

  const handleAddCustom = () => {
    const trimmed = custName.trim();
    if (!trimmed) {
      showToast(t.plan.enterExName);
      return;
    }
    addCustomExercise({
      splitId: profile.splitId,
      dayIndex: safeIdx,
      name: trimmed,
      sets: Math.max(1, parseInt(custSets, 10) || 3),
      reps: custReps.trim() || '10-12',
    });
    setCustName('');
  };

  const handleFinishWorkout = () => {
    let completedSets = 0;
    let totalVolume = 0;
    const muscles = new Set<RecoveryZone>();
    const exerciseLogs: LoggedExerciseDetail[] = [];

    slots.forEach((slot) => {
      const slotKey = `${profile.splitId}_${safeIdx}_${slot.id}`;
      const effectiveId = sessionSwaps[slotKey] ?? slot.id;
      const ex = resolveExercise(
        { ...slot, id: effectiveId },
        profile.equip,
        profile.injury,
        coachLibraryExercises
      ).info;
      const setCount = setCountOverrides[slotKey] ?? slot.sets;
      const doneSets: LoggedSetDetail[] = [];

      for (let s = 0; s < setCount; s++) {
        const entry = activeSets[`${slotKey}_${s}`];
        if (entry?.completed) {
          const w = parseFloat(entry.weight) || 0;
          const r = parseInt(entry.reps, 10) || 0;
          completedSets++;
          totalVolume += w * r;
          muscles.add(ex.muscle);
          doneSets.push({ setNumber: s + 1, weightKg: w, reps: r });
        }
      }

      if (doneSets.length > 0) {
        exerciseLogs.push({
          exerciseId: ex.id,
          name: pick(ex.ar, ex.en),
          sets: doneSets,
        });
      }
    });

    if (completedSets === 0) {
      showToast(t.plan.needOneSet);
      return;
    }

    const durationSec = workoutStartMs ? Math.round((Date.now() - workoutStartMs) / 1000) : 1800;
    cancelRestTimer();
    logWorkoutSession(
      {
        ts: Date.now(),
        dateISO: todayISO(),
        dayName: pick(day.ar, day.en),
        splitId: profile.splitId,
        completedSets,
        totalVolume: Math.round(totalVolume),
        durationSec,
        muscles: Array.from(muscles),
        exercises: exerciseLogs,
      },
      `${profile.splitId}_${safeIdx}_`
    );
    showToast(t.plan.workoutSaved);
  };

  return (
    <div>
      {subTab === 'routine' && (
        <WorkoutSessionBar
          workoutStartMs={workoutStartMs}
          completedSets={completedDaySets}
          totalSets={totalDaySets}
          liveVolumeKg={liveVolumeKg}
          defaultRestSec={defaultRestSec}
          focusMode={focusMode}
          onToggleFocusMode={() => setFocusMode((f) => !f)}
          onChangeDefaultRest={setDefaultRestSec}
          onAutoFill={handleAutoFill}
        />
      )}

      {!focusMode && (
        <div className="card">
          <div className="card-title">
            <span className="card-title-inline">
              <Dumbbell size={17} className="card-title-icon" />
              <span>{t.plan.title}</span>
            </span>
            <span className="badge tabular-nums">
              {t.plan.week} {profile.mesoWeek}/8 • {mesoRir}
            </span>
          </div>

          <div className="chip-row" style={{ marginBottom: 10 }}>
            <button
              type="button"
              className={`chip ${subTab === 'routine' ? 'active' : ''}`}
              onClick={() => setSubTab('routine')}
            >
              {t.plan.tabRoutine}
            </button>
            <button
              type="button"
              className={`chip ${subTab === 'library' ? 'active' : ''}`}
              onClick={() => setSubTab('library')}
            >
              {t.plan.tabLibrary}
            </button>
          </div>

          {subTab === 'routine' && (
            <>
              <div className="grid-2" style={{ marginBottom: 8 }}>
                <div>
                  <label className="field-label">{t.plan.splitLbl}</label>
                  <select
                    className="input"
                    value={profile.splitId}
                    onChange={(e) => {
                      updateProfile({ splitId: e.target.value });
                      setSelectedDayIdx(0);
                    }}
                  >
                    {SPLITS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pick(s.ar, s.en)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">{t.plan.mesoLbl}</label>
                  <select
                    className="input"
                    value={profile.mesoWeek}
                    onChange={(e) => updateProfile({ mesoWeek: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                      <option key={w} value={w}>
                        {t.plan.week} {w}
                        {w === 4 || w === 8 ? ' (Deload)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 8 }}>
                <div>
                  <label className="field-label">{t.plan.equipLbl}</label>
                  <select
                    className="input"
                    value={profile.equip}
                    onChange={(e) => updateProfile({ equip: e.target.value as EquipmentFilter })}
                  >
                    <option value="all">{t.plan.eqAll}</option>
                    <option value="db">{t.plan.eqDb}</option>
                    <option value="bw">{t.plan.eqBw}</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">{t.plan.injuryLbl}</label>
                  <select
                    className="input"
                    value={profile.injury}
                    onChange={(e) => updateProfile({ injury: e.target.value as InjuryType })}
                  >
                    <option value="none">{t.plan.injNone}</option>
                    <option value="shoulder">{t.plan.injShoulder}</option>
                    <option value="knee">{t.plan.injKnee}</option>
                    <option value="back">{t.plan.injBack}</option>
                  </select>
                </div>
              </div>

              <div className="chip-row">
                <button
                  type="button"
                  className={`chip ${profile.timeCrunch ? 'active' : ''}`}
                  onClick={() => updateProfile({ timeCrunch: !profile.timeCrunch })}
                >
                  <Zap size={14} />
                  <span>{t.plan.timeCrunch}</span>
                </button>
                <button
                  type="button"
                  className={`chip ${profile.deloadToday ? 'active' : ''}`}
                  onClick={() => updateProfile({ deloadToday: !profile.deloadToday })}
                >
                  <Shield size={14} />
                  <span>Deload</span>
                </button>
                <button type="button" className="chip" onClick={() => setPlateOpen(true)}>
                  <Disc size={14} />
                  <span>{t.plan.plateCalc}</span>
                </button>
                <button type="button" className="chip" onClick={() => setTempoOpen(true)}>
                  <Timer size={14} />
                  <span>{t.plan.tempoPacer}</span>
                </button>
                <button type="button" className="chip" onClick={() => setFormCamOpen(true)}>
                  <Camera size={14} />
                  <span>{t.plan.formCam}</span>
                </button>
              </div>

              <div className="chip-row" style={{ marginTop: 8 }}>
                {split.days.map((d, idx) => (
                  <button
                    key={d.en}
                    type="button"
                    className={`chip ${safeIdx === idx ? 'active' : ''}`}
                    onClick={() => setSelectedDayIdx(idx)}
                  >
                    {pick(d.ar, d.en)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'routine' ? (
        <>
          {slots.map((slot) => (
            <ExerciseCard
              key={`${slot.id}_${slot.customId ?? ''}`}
              slot={slot}
              splitId={profile.splitId}
              dayIdx={safeIdx}
              onSetCompleted={() => startRestTimer(defaultRestSec)}
              onInspectExercise={(ex) => setInspectExercise(ex)}
              onOpenFormCam={(poseEx) => {
                setFormCamExercise(poseEx);
                setFormCamOpen(true);
              }}
            />
          ))}

          {!focusMode && (
            <div className="card">
              <div className="card-title">
                <span className="card-title-inline">
                  <Plus size={16} className="card-title-icon" />
                  <span>{t.plan.addCustomTitle}</span>
                </span>
              </div>
              <div className="grid-3">
                <input
                  className="input"
                  placeholder={t.plan.exNamePh}
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                />
                <input
                  className="input"
                  type="number"
                  value={custSets}
                  onChange={(e) => setCustSets(e.target.value)}
                  placeholder="Sets"
                />
                <input
                  className="input"
                  value={custReps}
                  onChange={(e) => setCustReps(e.target.value)}
                  placeholder="Reps"
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: 8 }}
                onClick={handleAddCustom}
              >
                <Plus size={15} />
                <span>{t.plan.addToDay}</span>
              </button>
            </div>
          )}

          <div className="card">
            <button
              type="button"
              className="btn btn-emerald"
              style={{ width: '100%', minHeight: 54, fontSize: 15 }}
              onClick={handleFinishWorkout}
            >
              <CheckCircle2 size={18} />
              <span>{t.plan.finishWorkout}</span>
            </button>
          </div>
        </>
      ) : (
        <ExerciseLibraryView
          onSelectExercise={(ex) => setInspectExercise(ex)}
          onOpenCoachStudio={() => {
            setEditingCustomEx(null);
            setCoachStudioOpen(true);
          }}
        />
      )}

      <PlateCalcModal open={plateOpen} onClose={() => setPlateOpen(false)} />
      <TempoPacerModal open={tempoOpen} onClose={() => setTempoOpen(false)} />
      <FormCamModal
        open={formCamOpen}
        initialExercise={formCamExercise}
        onClose={() => setFormCamOpen(false)}
      />

      <ExerciseDetailModal
        open={Boolean(inspectExercise)}
        exercise={inspectExercise}
        onClose={() => setInspectExercise(null)}
        onAddToToday={(ex) => {
          addLibraryExerciseToDay(ex, profile.splitId, safeIdx, 3, '10-12');
          showToast(t.exerciseLib.addedToTodayToast);
          setSubTab('routine');
        }}
        onEditCustom={(ex) => {
          setEditingCustomEx(ex);
          setCoachStudioOpen(true);
        }}
      />

      <CoachCustomExerciseModal
        open={coachStudioOpen}
        editingExercise={editingCustomEx}
        onClose={() => {
          setCoachStudioOpen(false);
          setEditingCustomEx(null);
        }}
      />
    </div>
  );
}

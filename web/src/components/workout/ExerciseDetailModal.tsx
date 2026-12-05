import { AlertTriangle, CheckCircle2, Edit3, Film, PlusCircle, Trash2 } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { Exercise } from '@/types';
import { getExerciseImageUrl } from '@/utils/exerciseMedia';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  open: boolean;
  onClose: () => void;
  onAddToToday?: (ex: Exercise) => void;
  onEditCustom?: (ex: Exercise) => void;
}

export function ExerciseDetailModal({
  exercise,
  open,
  onClose,
  onAddToToday,
  onEditCustom,
}: ExerciseDetailModalProps) {
  const { t, pick } = useI18n();
  const role = useAppStore((s) => s.profile.role);
  const deleteCoachLibraryExercise = useAppStore((s) => s.deleteCoachLibraryExercise);
  const showToast = useAppStore((s) => s.showToast);

  if (!exercise) return null;

  const isCoach = role === 'coach';
  const diffLabel =
    exercise.difficulty === 'Beginner'
      ? t.exerciseLib.diffBeginner
      : exercise.difficulty === 'Intermediate'
        ? t.exerciseLib.diffIntermediate
        : t.exerciseLib.diffAdvanced;

  const diffClass =
    exercise.difficulty === 'Beginner'
      ? 'ok'
      : exercise.difficulty === 'Intermediate'
        ? ''
        : 'warn';

  const handleDelete = () => {
    deleteCoachLibraryExercise(exercise.id);
    showToast(t.exerciseLib.customDeletedToast);
    onClose();
  };

  return (
    <Modal open={open} title={pick(exercise.name_ar, exercise.name_en)} onClose={onClose}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        <span className={`badge ${exercise.is_custom ? 'warn' : 'ok'}`}>
          {exercise.is_custom ? t.exerciseLib.coachCustomBadge : t.exerciseLib.amainoOriginalBadge}
        </span>
        <span className="badge">{t.exerciseLib.muscleNames[exercise.muscle_group]}</span>
        <span className="badge">{t.exerciseLib.equipmentNames[exercise.equipment]}</span>
        <span className={`badge ${diffClass}`}>{diffLabel}</span>
      </div>

      <div className="stat-box" style={{ marginBottom: 12, padding: 10 }}>
        <div
          className="muted"
          style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, fontWeight: 700 }}
        >
          <Film size={14} />
          <span>{t.exerciseLib.mediaPreviewLbl}</span>
        </div>

        <img
          src={getExerciseImageUrl(exercise)}
          alt={pick(exercise.name_ar, exercise.name_en)}
          style={{
            width: '100%',
            height: 168,
            objectFit: 'cover',
            borderRadius: 12,
            border: '1px solid var(--outline)',
            marginBottom: exercise.short_video_url ? 8 : 10,
          }}
        />

        {exercise.short_video_url && (
          <video
            src={exercise.short_video_url}
            controls
            playsInline
            loop
            className="cam-preview"
            style={{ marginBottom: 8 }}
          />
        )}

        <div className="amaino-motion-track" aria-label={t.exerciseLib.cadenceGuideLbl}>
          <div className="amaino-motion-dot" />
        </div>
        <div className="muted" style={{ fontSize: 11, textAlign: 'center', marginTop: 6 }}>
          {t.exerciseLib.cadenceGuideLbl}
        </div>
      </div>

      {exercise.secondary_muscles.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div className="field-label">{t.exerciseLib.secondaryMusclesLbl}</div>
          <div className="chip-row" style={{ margin: 0 }}>
            {exercise.secondary_muscles.map((sm) => (
              <span key={sm} className="badge">
                {t.exerciseLib.muscleNames[sm]}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="stat-box" style={{ marginBottom: 10 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 800,
            fontSize: 13,
            marginBottom: 8,
            color: 'var(--cyan)',
          }}
        >
          <CheckCircle2 size={15} />
          <span>{t.exerciseLib.stepsTitle}</span>
        </div>
        <ol style={{ margin: 0, paddingInlineStart: 20, fontSize: 13 }}>
          {exercise.execution_steps.map((step, idx) => (
            <li key={idx} style={{ marginBottom: 5 }}>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div
        className="stat-box"
        style={{
          marginBottom: 12,
          borderColor: 'rgba(255, 184, 107, 0.38)',
          background: 'rgba(255, 184, 107, 0.1)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 800,
            fontSize: 13,
            marginBottom: 8,
            color: 'var(--amber)',
          }}
        >
          <AlertTriangle size={15} />
          <span>{t.exerciseLib.cuesTitle}</span>
        </div>
        <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 13 }}>
          {exercise.form_cues.map((cue, idx) => (
            <li key={idx} style={{ marginBottom: 4 }}>
              {cue}
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {onAddToToday && (
          <button
            type="button"
            className="btn btn-emerald"
            style={{ flex: 1 }}
            onClick={() => {
              onAddToToday(exercise);
              onClose();
            }}
          >
            <PlusCircle size={15} />
            <span>{t.exerciseLib.addToTodayBtn}</span>
          </button>
        )}

        {isCoach && exercise.is_custom && onEditCustom && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              onEditCustom(exercise);
            }}
          >
            <Edit3 size={15} />
          </button>
        )}

        {isCoach && exercise.is_custom && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDelete}
            aria-label={t.common.delete}
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </Modal>
  );
}

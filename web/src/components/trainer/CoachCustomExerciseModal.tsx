import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { EQUIPMENT_TYPE_LIST, MUSCLE_GROUP_LIST } from '@/data/exercises';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { EquipmentType, Exercise, MuscleGroup } from '@/types';

interface CoachCustomExerciseModalProps {
  open: boolean;
  editingExercise: Exercise | null;
  onClose: () => void;
}

export function CoachCustomExerciseModal({
  open,
  editingExercise,
  onClose,
}: CoachCustomExerciseModalProps) {
  const { t, pick } = useI18n();
  const clients = useAppStore((s) => s.clients);
  const addCoachLibraryExercise = useAppStore((s) => s.addCoachLibraryExercise);
  const updateCoachLibraryExercise = useAppStore((s) => s.updateCoachLibraryExercise);
  const assignCoachExerciseToClient = useAppStore((s) => s.assignCoachExerciseToClient);
  const showToast = useAppStore((s) => s.showToast);

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Chest');
  const [secondaryMuscles, setSecondaryMuscles] = useState<MuscleGroup[]>([]);
  const [equipment, setEquipment] = useState<EquipmentType>('Dumbbell');
  const [difficulty, setDifficulty] = useState<Exercise['difficulty']>('Intermediate');
  const [shortVideoUrl, setShortVideoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [cuesText, setCuesText] = useState('');
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingExercise) {
      setNameAr(editingExercise.name_ar);
      setNameEn(editingExercise.name_en);
      setMuscleGroup(editingExercise.muscle_group);
      setSecondaryMuscles(editingExercise.secondary_muscles);
      setEquipment(editingExercise.equipment);
      setDifficulty(editingExercise.difficulty);
      setShortVideoUrl(editingExercise.short_video_url ?? '');
      setImageUrl(editingExercise.image_url.startsWith('data:image/svg+xml') ? '' : editingExercise.image_url);
      setStepsText(editingExercise.execution_steps.join('\n'));
      setCuesText(editingExercise.form_cues.join('\n'));
      setSelectedClientIds(editingExercise.assigned_client_ids ?? []);
    } else {
      setNameAr('');
      setNameEn('');
      setMuscleGroup('Chest');
      setSecondaryMuscles([]);
      setEquipment('Dumbbell');
      setDifficulty('Intermediate');
      setShortVideoUrl('');
      setImageUrl('');
      setStepsText('');
      setCuesText('');
      setSelectedClientIds([]);
    }
  }, [open, editingExercise]);

  const toggleSecondary = (m: MuscleGroup) => {
    if (m === muscleGroup) return;
    setSecondaryMuscles((prev) =>
      prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]
    );
  };

  const toggleClient = (id: string) => {
    setSelectedClientIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    const cleanAr = nameAr.trim();
    const cleanEn = nameEn.trim() || cleanAr;
    if (!cleanAr) {
      showToast(t.plan.enterExName);
      return;
    }

    const parsedSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedCues = cuesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const finalSteps =
      parsedSteps.length > 0
        ? parsedSteps
        : [
            pick(
              'ثبّت وضعية الجسم واضبط المسار الحركي قبل البدء.',
              'Set your posture and brace your core before starting.'
            ),
            pick(
              'نفّذ الحركة بتحكم كامل خلال النزول والصعود.',
              'Perform each rep with full eccentric and concentric control.'
            ),
          ];

    const finalCues =
      parsedCues.length > 0
        ? parsedCues
        : [
            pick(
              'حافظ على استقرار المفاصل وتجنب التأرجح بالوزن.',
              'Maintain joint alignment and avoid using momentum.'
            ),
          ];

    if (editingExercise) {
      updateCoachLibraryExercise(editingExercise.id, {
        name_ar: cleanAr,
        name_en: cleanEn,
        muscle_group: muscleGroup,
        secondary_muscles: secondaryMuscles.filter((m) => m !== muscleGroup),
        equipment,
        difficulty,
        image_url: imageUrl.trim(),
        short_video_url: shortVideoUrl.trim() || undefined,
        execution_steps: finalSteps,
        form_cues: finalCues,
        assigned_client_ids: selectedClientIds,
      });
    } else {
      const created = addCoachLibraryExercise({
        name_ar: cleanAr,
        name_en: cleanEn,
        muscle_group: muscleGroup,
        secondary_muscles: secondaryMuscles.filter((m) => m !== muscleGroup),
        equipment,
        difficulty,
        image_url: imageUrl.trim() || undefined,
        short_video_url: shortVideoUrl.trim() || undefined,
        execution_steps: finalSteps,
        form_cues: finalCues,
        assigned_client_ids: selectedClientIds,
      });

      selectedClientIds.forEach((cid) => {
        assignCoachExerciseToClient(created.id, cid);
      });
    }

    showToast(t.exerciseLib.customSavedToast);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingExercise ? t.exerciseLib.studioTitleEdit : t.exerciseLib.studioTitleCreate}
      onClose={onClose}
    >
      <div className="grid-2" style={{ marginBottom: 8 }}>
        <div>
          <label className="field-label">{t.exerciseLib.nameArLbl}</label>
          <input
            className="input"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: ضغط صدر مائل بالكابل"
          />
        </div>
        <div>
          <label className="field-label">{t.exerciseLib.nameEnLbl}</label>
          <input
            className="input"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Incline Cable Press"
          />
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 8 }}>
        <div>
          <label className="field-label">{t.exerciseLib.muscleGroupLbl}</label>
          <select
            className="input"
            value={muscleGroup}
            onChange={(e) => {
              const next = e.target.value as MuscleGroup;
              setMuscleGroup(next);
              setSecondaryMuscles((prev) => prev.filter((m) => m !== next));
            }}
          >
            {MUSCLE_GROUP_LIST.map((mg) => (
              <option key={mg} value={mg}>
                {t.exerciseLib.muscleNames[mg]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">{t.exerciseLib.equipmentLbl}</label>
          <select
            className="input"
            value={equipment}
            onChange={(e) => setEquipment(e.target.value as EquipmentType)}
          >
            {EQUIPMENT_TYPE_LIST.map((eq) => (
              <option key={eq} value={eq}>
                {t.exerciseLib.equipmentNames[eq]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">{t.exerciseLib.difficultyLbl}</label>
          <select
            className="input"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Exercise['difficulty'])}
          >
            <option value="Beginner">{t.exerciseLib.diffBeginner}</option>
            <option value="Intermediate">{t.exerciseLib.diffIntermediate}</option>
            <option value="Advanced">{t.exerciseLib.diffAdvanced}</option>
          </select>
        </div>
      </div>

      <div style={{ marginBottom: 8 }}>
        <label className="field-label">{t.exerciseLib.secondaryMusclesLbl}</label>
        <div className="chip-row" style={{ margin: 0 }}>
          {MUSCLE_GROUP_LIST.filter((m) => m !== muscleGroup).map((mg) => (
            <button
              key={mg}
              type="button"
              className={`chip ${secondaryMuscles.includes(mg) ? 'active' : ''}`}
              onClick={() => toggleSecondary(mg)}
            >
              {t.exerciseLib.muscleNames[mg]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 8 }}>
        <div>
          <label className="field-label">{t.exerciseLib.videoUrlLbl}</label>
          <input
            className="input"
            value={shortVideoUrl}
            onChange={(e) => setShortVideoUrl(e.target.value)}
            placeholder={t.exerciseLib.videoUrlPh}
          />
        </div>
        <div>
          <label className="field-label">{t.exerciseLib.imageUrlLbl}</label>
          <input
            className="input"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://.../exercise.webp"
          />
        </div>
      </div>

      <div style={{ marginBottom: 8 }}>
        <label className="field-label">{t.exerciseLib.stepsInputLbl}</label>
        <textarea
          className="input"
          rows={3}
          value={stepsText}
          onChange={(e) => setStepsText(e.target.value)}
          placeholder={t.exerciseLib.stepsInputPh}
        />
      </div>

      <div style={{ marginBottom: 10 }}>
        <label className="field-label">{t.exerciseLib.cuesInputLbl}</label>
        <textarea
          className="input"
          rows={2}
          value={cuesText}
          onChange={(e) => setCuesText(e.target.value)}
          placeholder={t.exerciseLib.cuesInputPh}
        />
      </div>

      {clients.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <label className="field-label">{t.exerciseLib.assignClientsLbl}</label>
          <div className="chip-row" style={{ margin: 0 }}>
            {clients.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${selectedClientIds.includes(c.id) ? 'active' : ''}`}
                onClick={() => toggleClient(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="button" className="btn btn-emerald" style={{ width: '100%' }} onClick={handleSave}>
        <Save size={15} />
        <span>
          {editingExercise ? t.exerciseLib.updateCustomBtn : t.exerciseLib.saveCustomBtn}
        </span>
      </button>
    </Modal>
  );
}

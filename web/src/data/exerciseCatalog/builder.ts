import type { EquipmentType, Exercise, MuscleGroup } from '@/types';
import { buildAmainoExerciseImage } from '@/utils/exerciseMedia';

export type RawExerciseSeed = [
  id: string,
  name_en: string,
  name_ar: string,
  muscle_group: MuscleGroup,
  secondary_muscles: MuscleGroup[],
  equipment: EquipmentType,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  execution_steps: [string, string, string],
  form_cues: [string, string],
];

export function buildExercises(seeds: RawExerciseSeed[]): Exercise[] {
  return seeds.map(
    ([
      id,
      name_en,
      name_ar,
      muscle_group,
      secondary_muscles,
      equipment,
      difficulty,
      execution_steps,
      form_cues,
    ]) => ({
      id,
      name_en,
      name_ar,
      muscle_group,
      secondary_muscles,
      equipment,
      difficulty,
      image_url: buildAmainoExerciseImage(muscle_group, equipment, false),
      execution_steps,
      form_cues,
      is_custom: false,
      coach_id: null,
    })
  );
}

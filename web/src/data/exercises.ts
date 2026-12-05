import { ARMS_CORE_EXERCISES } from '@/data/exerciseCatalog/armsAndCore';
import { LOWER_BODY_EXERCISES } from '@/data/exerciseCatalog/lowerBody';
import { UPPER_BODY_EXERCISES } from '@/data/exerciseCatalog/upperBody';
import type { EquipmentType, Exercise, ExerciseInfo, InjuryType, MuscleGroup } from '@/types';
import { mapEquipmentToLegacy, mapMuscleToRecoveryZone } from '@/utils/exerciseMedia';

export const MUSCLE_GROUP_LIST: MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Abs',
  'Forearms',
  'Full Body',
];

export const EQUIPMENT_TYPE_LIST: EquipmentType[] = [
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'Band',
  'Smith Machine',
];

export const EXERCISE_LIBRARY: Exercise[] = [
  ...UPPER_BODY_EXERCISES,
  ...LOWER_BODY_EXERCISES,
  ...ARMS_CORE_EXERCISES,
];

const LEGACY_INJURY_MAP: Record<string, { avoid: InjuryType[]; alt: string[] }> = {
  bench: { avoid: ['shoulder'], alt: ['incdb', 'pushup', 'cablefly'] },
  incdb: { avoid: [], alt: ['pushup', 'cablefly', 'bench'] },
  cablefly: { avoid: [], alt: ['incdb', 'pushup'] },
  pushup: { avoid: [], alt: ['incdb', 'cablefly'] },
  lat: { avoid: [], alt: ['dbrow', 'cablerow'] },
  row: { avoid: ['back'], alt: ['cablerow', 'dbrow', 'chest_supp_row'] },
  cablerow: { avoid: [], alt: ['dbrow', 'lat'] },
  dbrow: { avoid: [], alt: ['cablerow', 'lat'] },
  deadlift: { avoid: ['back'], alt: ['cablerow', 'gbridge'] },
  squat: { avoid: ['knee', 'back'], alt: ['lpress', 'gbridge', 'lunge'] },
  rdl: { avoid: ['back'], alt: ['legcurl', 'gbridge'] },
  lpress: { avoid: ['knee'], alt: ['gbridge', 'legcurl'] },
  legcurl: { avoid: [], alt: ['gbridge', 'rdl'] },
  legext: { avoid: ['knee'], alt: ['gbridge', 'lunge'] },
  lunge: { avoid: ['knee'], alt: ['gbridge', 'legcurl'] },
  gbridge: { avoid: [], alt: ['legcurl', 'rdl'] },
  calf: { avoid: [], alt: ['gbridge'] },
  ohp: { avoid: ['shoulder', 'back'], alt: ['latraise', 'facepull', 'landmine_press'] },
  latraise: { avoid: [], alt: ['facepull', 'cable_lat_raise'] },
  facepull: { avoid: [], alt: ['latraise', 'rev_pec_deck'] },
  bicep: { avoid: [], alt: ['hammer', 'ez_curl'] },
  hammer: { avoid: [], alt: ['bicep', 'cross_hammer'] },
  tri: { avoid: [], alt: ['pushup', 'bar_pushdown'] },
  plank: { avoid: [], alt: ['dead_bug'] },
};

export function toExerciseInfo(ex: Exercise): ExerciseInfo {
  const legacyMeta = LEGACY_INJURY_MAP[ex.id];
  const defaultAvoid: InjuryType[] =
    ex.muscle_group === 'Shoulders' && ex.equipment === 'Barbell'
      ? ['shoulder']
      : ex.muscle_group === 'Quads' && ex.equipment === 'Barbell'
        ? ['knee', 'back']
        : [];

  return {
    id: ex.id,
    muscle: mapMuscleToRecoveryZone(ex.muscle_group),
    equip: mapEquipmentToLegacy(ex.equipment),
    avoid: legacyMeta?.avoid ?? defaultAvoid,
    alt: legacyMeta?.alt ?? [],
    ar: ex.name_ar,
    en: ex.name_en,
    tipAr: ex.form_cues[0] ?? ex.execution_steps[0] ?? 'حافظ على التحكم في الأداء.',
    tipEn: ex.execution_steps[0] ?? 'Control each rep with steady form.',
  };
}

export const EXERCISES: ExerciseInfo[] = EXERCISE_LIBRARY.map(toExerciseInfo);

export function findLibraryExercise(
  id: string,
  customExercises: Exercise[] = []
): Exercise | undefined {
  return customExercises.find((e) => e.id === id) ?? EXERCISE_LIBRARY.find((e) => e.id === id);
}

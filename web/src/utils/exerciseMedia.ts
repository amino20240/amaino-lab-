import type { EquipmentType, Exercise, MuscleGroup, RecoveryZone } from '@/types';

export function mapMuscleToRecoveryZone(muscle: MuscleGroup): RecoveryZone {
  switch (muscle) {
    case 'Chest':
      return 'chest';
    case 'Back':
      return 'back';
    case 'Shoulders':
      return 'shoulders';
    case 'Biceps':
    case 'Triceps':
    case 'Forearms':
      return 'arms';
    case 'Quads':
    case 'Hamstrings':
    case 'Glutes':
    case 'Calves':
      return 'legs';
    case 'Abs':
    case 'Full Body':
    default:
      return 'core';
  }
}

export function mapEquipmentToLegacy(eq: EquipmentType): 'barbell' | 'dumbbell' | 'cable' | 'bodyweight' | 'all' {
  switch (eq) {
    case 'Barbell':
    case 'Smith Machine':
      return 'barbell';
    case 'Dumbbell':
      return 'dumbbell';
    case 'Cable':
    case 'Machine':
      return 'cable';
    case 'Bodyweight':
    case 'Band':
      return 'bodyweight';
  }
}

const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  Chest: '#F72585',
  Back: '#8EE7FF',
  Shoulders: '#FFE066',
  Biceps: '#FF8FAB',
  Triceps: '#FF6B35',
  Quads: '#FFB86B',
  Hamstrings: '#FF5C7A',
  Glutes: '#F72585',
  Calves: '#8EE7FF',
  Abs: '#FFE066',
  Forearms: '#C084FC',
  'Full Body': '#FF6B35',
};

export function buildAmainoExerciseImage(
  muscle: MuscleGroup,
  equipment: EquipmentType,
  isCustom = false
): string {
  const accent = MUSCLE_COLORS[muscle] ?? '#F72585';
  const badge = isCustom ? 'AMAINO COACH LAB' : 'AMAINO EXERCISE LAB';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1A0A14"/>
        <stop offset="100%" stop-color="#36122B"/>
      </linearGradient>
    </defs>
    <rect width="320" height="180" rx="18" fill="url(#g)"/>
    <circle cx="250" cy="48" r="54" fill="${accent}" opacity="0.18"/>
    <circle cx="80" cy="140" r="60" fill="#F72585" opacity="0.12"/>
    <g transform="translate(22, 24)">
      <rect x="0" y="0" width="130" height="22" rx="11" fill="${accent}" opacity="0.22"/>
      <text x="12" y="15" fill="${accent}" font-family="system-ui,sans-serif" font-size="10" font-weight="800">${badge}</text>
      <text x="0" y="64" fill="#FFF7F2" font-family="system-ui,sans-serif" font-size="22" font-weight="800">${muscle}</text>
      <text x="0" y="90" fill="#D4B5C4" font-family="system-ui,sans-serif" font-size="13" font-weight="600">Equipment: ${equipment}</text>
      <rect x="0" y="112" width="136" height="6" rx="3" fill="#3A182F"/>
      <rect x="0" y="112" width="92" height="6" rx="3" fill="${accent}"/>
    </g>
    <g transform="translate(212, 34)">
      <circle cx="42" cy="16" r="10" fill="#6D3B5B"/>
      <rect x="22" y="30" width="40" height="24" rx="6" fill="${muscle === 'Chest' || muscle === 'Back' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="26" y="56" width="32" height="22" rx="5" fill="${muscle === 'Abs' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="8" y="30" width="11" height="14" rx="4" fill="${muscle === 'Shoulders' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="65" y="30" width="11" height="14" rx="4" fill="${muscle === 'Shoulders' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="8" y="46" width="10" height="26" rx="4" fill="${muscle === 'Biceps' || muscle === 'Triceps' || muscle === 'Forearms' ? accent : '#4A233D'}"/>
      <rect x="66" y="46" width="10" height="26" rx="4" fill="${muscle === 'Biceps' || muscle === 'Triceps' || muscle === 'Forearms' ? accent : '#4A233D'}"/>
      <rect x="24" y="82" width="15" height="36" rx="5" fill="${muscle === 'Quads' || muscle === 'Hamstrings' || muscle === 'Glutes' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="45" y="82" width="15" height="36" rx="5" fill="${muscle === 'Quads' || muscle === 'Hamstrings' || muscle === 'Glutes' || muscle === 'Full Body' ? accent : '#4A233D'}"/>
      <rect x="25" y="120" width="13" height="14" rx="4" fill="${muscle === 'Calves' ? accent : '#4A233D'}"/>
      <rect x="46" y="120" width="13" height="14" rx="4" fill="${muscle === 'Calves' ? accent : '#4A233D'}"/>
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getExerciseImageUrl(ex: Pick<Exercise, 'image_url' | 'muscle_group' | 'equipment' | 'is_custom'>): string {
  if (ex.image_url && ex.image_url.trim().length > 0) {
    return ex.image_url;
  }
  return buildAmainoExerciseImage(ex.muscle_group, ex.equipment, ex.is_custom);
}

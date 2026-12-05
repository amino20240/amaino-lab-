import type { WorkoutSplit } from '@/types';

export const SPLITS: WorkoutSplit[] = [
  {
    id: 'ul4',
    ar: 'علوي / سفلي (4 أيام)',
    en: 'Upper / Lower (4 Days)',
    days: [
      {
        ar: 'علوي A',
        en: 'Upper A',
        heavy: false,
        exercises: [
          { id: 'bench', sets: 4, reps: '8' },
          { id: 'row', sets: 4, reps: '8' },
          { id: 'ohp', sets: 3, reps: '10' },
          { id: 'lat', sets: 3, reps: '10' },
          { id: 'tri', sets: 3, reps: '12' },
        ],
      },
      {
        ar: 'سفلي A',
        en: 'Lower A',
        heavy: true,
        exercises: [
          { id: 'squat', sets: 4, reps: '8' },
          { id: 'rdl', sets: 3, reps: '10' },
          { id: 'lpress', sets: 3, reps: '12' },
          { id: 'calf', sets: 4, reps: '15' },
        ],
      },
      {
        ar: 'علوي B',
        en: 'Upper B',
        heavy: false,
        exercises: [
          { id: 'incdb', sets: 4, reps: '10' },
          { id: 'cablerow', sets: 4, reps: '10' },
          { id: 'latraise', sets: 4, reps: '15' },
          { id: 'bicep', sets: 3, reps: '12' },
          { id: 'facepull', sets: 3, reps: '15' },
        ],
      },
      {
        ar: 'سفلي B',
        en: 'Lower B',
        heavy: true,
        exercises: [
          { id: 'deadlift', sets: 3, reps: '5' },
          { id: 'legcurl', sets: 3, reps: '12' },
          { id: 'legext', sets: 3, reps: '15' },
          { id: 'plank', sets: 3, reps: '45s' },
        ],
      },
    ],
  },
  {
    id: 'ppl6',
    ar: 'دفع / سحب / رجل (6 أيام)',
    en: 'Push / Pull / Legs (6 Days)',
    days: [
      {
        ar: 'دفع (Push)',
        en: 'Push',
        heavy: false,
        exercises: [
          { id: 'bench', sets: 4, reps: '8' },
          { id: 'incdb', sets: 3, reps: '10' },
          { id: 'ohp', sets: 3, reps: '10' },
          { id: 'latraise', sets: 4, reps: '15' },
          { id: 'tri', sets: 3, reps: '12' },
        ],
      },
      {
        ar: 'سحب (Pull)',
        en: 'Pull',
        heavy: false,
        exercises: [
          { id: 'lat', sets: 4, reps: '10' },
          { id: 'row', sets: 4, reps: '8' },
          { id: 'facepull', sets: 3, reps: '15' },
          { id: 'bicep', sets: 3, reps: '12' },
          { id: 'hammer', sets: 3, reps: '12' },
        ],
      },
      {
        ar: 'رجل (Legs)',
        en: 'Legs',
        heavy: true,
        exercises: [
          { id: 'squat', sets: 4, reps: '8' },
          { id: 'rdl', sets: 3, reps: '10' },
          { id: 'lpress', sets: 3, reps: '12' },
          { id: 'legcurl', sets: 3, reps: '12' },
          { id: 'calf', sets: 4, reps: '15' },
        ],
      },
    ],
  },
  {
    id: 'fb3',
    ar: 'جسم كامل (3 أيام)',
    en: 'Full Body (3 Days)',
    days: [
      {
        ar: 'جسم كامل A',
        en: 'Full Body A',
        heavy: true,
        exercises: [
          { id: 'squat', sets: 3, reps: '8' },
          { id: 'bench', sets: 3, reps: '8' },
          { id: 'lat', sets: 3, reps: '10' },
          { id: 'latraise', sets: 3, reps: '12' },
          { id: 'plank', sets: 3, reps: '45s' },
        ],
      },
      {
        ar: 'جسم كامل B',
        en: 'Full Body B',
        heavy: false,
        exercises: [
          { id: 'rdl', sets: 3, reps: '10' },
          { id: 'ohp', sets: 3, reps: '10' },
          { id: 'cablerow', sets: 3, reps: '10' },
          { id: 'bicep', sets: 3, reps: '12' },
          { id: 'tri', sets: 3, reps: '12' },
        ],
      },
    ],
  },
  {
    id: 'home3',
    ar: 'تمرين منزلي',
    en: 'Home Workout',
    days: [
      {
        ar: 'منزلي علوي',
        en: 'Home Upper',
        heavy: false,
        exercises: [
          { id: 'pushup', sets: 4, reps: '15' },
          { id: 'dbrow', sets: 4, reps: '12' },
          { id: 'latraise', sets: 3, reps: '15' },
          { id: 'bicep', sets: 3, reps: '12' },
        ],
      },
      {
        ar: 'منزلي سفلي',
        en: 'Home Lower',
        heavy: true,
        exercises: [
          { id: 'lunge', sets: 4, reps: '12' },
          { id: 'gbridge', sets: 4, reps: '15' },
          { id: 'calf', sets: 4, reps: '15' },
          { id: 'plank', sets: 3, reps: '60s' },
        ],
      },
    ],
  },
];

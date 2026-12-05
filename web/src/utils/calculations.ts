import { EXERCISES, toExerciseInfo } from '@/data/exercises';
import { FOOD_PRESETS } from '@/data/foods';
import { SPLITS } from '@/data/splits';
import type {
  BarbellPlate,
  BodyLog,
  BudgetMealPlan,
  Currency,
  EquipmentFilter,
  Exercise,
  ExerciseInfo,
  InjuryType,
  MacroTarget,
  MealLog,
  RecoveryZone,
  SplitExerciseSlot,
  UserProfile,
  WorkoutSession,
  WorkoutSplit,
} from '@/types';
import { getDictionary } from '@/i18n';

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getSplitById(splitId: string): WorkoutSplit {
  return SPLITS.find((s) => s.id === splitId) ?? SPLITS[0];
}

export function resolveExercise(
  slot: SplitExerciseSlot,
  equip: EquipmentFilter,
  injury: InjuryType,
  customLibrary: Exercise[] = []
): { info: ExerciseInfo; pivoted: boolean } {
  const customLibItem = customLibrary.find((e) => e.id === slot.id);
  const base: ExerciseInfo =
    EXERCISES.find((e) => e.id === slot.id) ??
    (customLibItem ? toExerciseInfo(customLibItem) : undefined) ?? {
      id: slot.id,
      muscle: 'core',
      equip: 'all',
      avoid: [],
      alt: [],
      ar: slot.customName ?? slot.id,
      en: slot.customName ?? slot.id,
      tipAr: 'تحكم في الحركة وركز على العضلة المستهدفة.',
      tipEn: 'Control the tempo and focus on target muscle.',
    };

  const needsPivot =
    (injury !== 'none' && base.avoid.includes(injury)) ||
    (equip === 'bw' && base.equip !== 'bodyweight') ||
    (equip === 'db' && base.equip !== 'dumbbell' && base.equip !== 'bodyweight');

  if (needsPivot) {
    for (const altId of base.alt) {
      const cand = EXERCISES.find((e) => e.id === altId);
      if (!cand) continue;
      if (injury !== 'none' && cand.avoid.includes(injury)) continue;
      if (equip === 'bw' && cand.equip !== 'bodyweight') continue;
      if (equip === 'db' && cand.equip !== 'dumbbell' && cand.equip !== 'bodyweight') continue;
      return { info: cand, pivoted: true };
    }
  }

  return { info: base, pivoted: false };
}

export function calculateMifflinMacros(
  profile: Pick<UserProfile, 'sex' | 'age' | 'weightKg' | 'heightCm' | 'goal' | 'actMultiplier'>
): MacroTarget {
  const bmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.sex === 'm' ? 5 : -161);

  let kcal = Math.round(bmr * profile.actMultiplier);
  if (profile.goal === 'bulk') kcal += 350;
  if (profile.goal === 'cut') kcal = Math.max(1200, kcal - 450);

  const protein = Math.round(profile.weightKg * (profile.goal === 'cut' ? 2.2 : 2.0));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return { kcal, protein, carbs, fat };
}

export function calculateEffectiveMacros(
  profile: UserProfile,
  dayIsHeavy: boolean
): { macros: MacroTarget; note: string } {
  const dict = getDictionary(profile.lang);
  let kcal = profile.targetKcal;
  let carbs = profile.targetCarbs;
  let note = dict.food.syncOn;

  if (!profile.syncNutr) {
    note = dict.food.syncOff;
  } else if (profile.deloadToday) {
    kcal = Math.max(1200, kcal - 200);
    carbs = Math.max(40, carbs - 50);
    note = dict.food.deloadNote;
  } else if (dayIsHeavy) {
    kcal += 250;
    carbs += 60;
    note = dict.food.heavyNote;
  }

  return {
    macros: { kcal, protein: profile.targetProtein, carbs, fat: profile.targetFat },
    note,
  };
}

export function calculateAdaptiveTDEE(bodyLogs: BodyLog[], meals: MealLog[]): number | null {
  if (bodyLogs.length < 2) return null;
  const sorted = [...bodyLogs].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  const firstDate = new Date(sorted[0].dateISO).getTime();
  const lastDate = new Date(sorted[sorted.length - 1].dateISO).getTime();
  const days = Math.round((lastDate - firstDate) / 86_400_000);
  if (days < 3) return null;

  const byDay: Record<string, number> = {};
  for (const m of meals) {
    byDay[m.dateISO] = (byDay[m.dateISO] ?? 0) + m.cal;
  }
  const validDays = Object.values(byDay).filter((v) => v > 500);
  if (validDays.length === 0) return null;

  const avgIntake = validDays.reduce((acc, v) => acc + v, 0) / validDays.length;
  const weightDelta = sorted[sorted.length - 1].weightKg - sorted[0].weightKg;
  const dailyDelta = (weightDelta * 7700) / days;
  return Math.max(1300, Math.min(4500, Math.round(avgIntake - dailyDelta)));
}

export function optimizeBudgetMeals(
  budget: number,
  currency: Currency,
  targetKcal: number
): BudgetMealPlan {
  const safeBudget = Math.max(20, budget);
  const mult = currency === 'SAR' || currency === 'AED' ? 0.08 : currency === 'USD' ? 0.022 : 1;
  const egpBudget = safeBudget / mult;
  const ranked = [...FOOD_PRESETS].sort((a, b) => b.protein / b.costEgp - a.protein / a.costEgp);

  let spent = 0;
  let totalCal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  const items = [];

  for (let pass = 0; pass < 2; pass++) {
    for (const item of ranked) {
      if (spent + item.costEgp <= egpBudget && totalCal < targetKcal) {
        items.push(item);
        spent += item.costEgp;
        totalCal += item.cal;
        totalProtein += item.protein;
        totalCarbs += item.carbs;
        totalFat += item.fat;
      }
    }
  }

  const costVal = spent * mult;
  const costStr = currency === 'USD' ? costVal.toFixed(2) : String(Math.round(costVal));

  return {
    items,
    totalCostDisplay: `${costStr} ${currency}`,
    totalCal,
    totalProtein,
    totalCarbs,
    totalFat,
  };
}

export function calculateMuscleRecovery(workouts: WorkoutSession[]): Record<RecoveryZone, number> {
  const now = Date.now();
  const status: Record<RecoveryZone, number> = {
    chest: 72,
    back: 72,
    legs: 72,
    shoulders: 72,
    arms: 72,
    core: 72,
  };

  for (const w of workouts) {
    const hrs = (now - w.ts) / 3_600_000;
    if (hrs >= 0 && hrs <= 72) {
      for (const m of w.muscles) {
        if (hrs < status[m]) status[m] = hrs;
      }
    }
  }

  return status;
}

export function calculateReadinessScore(
  recovery: Record<RecoveryZone, number>,
  streak: number,
  waterCups: number
): number {
  let score = 95;
  for (const hrs of Object.values(recovery)) {
    if (hrs < 24) score -= 7;
    else if (hrs < 48) score -= 3;
  }
  if (streak >= 5) score -= 10;
  if (waterCups >= 6) score += 3;
  return Math.min(99, Math.max(45, score));
}

export function calculateBarbellPlates(targetWeightKg: number): BarbellPlate[] {
  const specs: BarbellPlate[] = [
    { weightKg: 20, color: '#2563EB', heightPx: 70, widthPx: 18 },
    { weightKg: 15, color: '#EAB308', heightPx: 62, widthPx: 16 },
    { weightKg: 10, color: '#16A34A', heightPx: 54, widthPx: 15 },
    { weightKg: 5, color: '#64748B', heightPx: 44, widthPx: 14 },
    { weightKg: 2.5, color: '#DC2626', heightPx: 36, widthPx: 12 },
    { weightKg: 1.25, color: '#94A3B8', heightPx: 28, widthPx: 10 },
  ];

  let perSide = Math.max(0, (targetWeightKg - 20) / 2);
  const plates: BarbellPlate[] = [];

  for (const spec of specs) {
    while (perSide >= spec.weightKg - 0.01) {
      plates.push(spec);
      perSide -= spec.weightKg;
    }
  }

  return plates;
}

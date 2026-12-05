import { supabase } from '@/services/supabaseClient';
import type {
  BodyLog,
  ClientStatus,
  ClientWeightPoint,
  CoachAssignment,
  CoachClient,
  CoachMessage,
  CustomExercise,
  CustomFoodItem,
  EquipmentType,
  Exercise,
  ExerciseBest,
  FitnessGoal,
  MealLog,
  MealSlotType,
  MuscleGroup,
  ProgressPhoto,
  RecoveryZone,
  SyncQueueItem,
  UserProfile,
  WorkoutSession,
} from '@/types';
import { todayISO } from '@/utils/calculations';

export interface CloudSnapshot {
  profile: Partial<UserProfile>;
  workouts: WorkoutSession[];
  meals: MealLog[];
  customFoods: CustomFoodItem[];
  bodyLogs: BodyLog[];
  exerciseBests: Record<string, ExerciseBest>;
  customExercises: CustomExercise[];
  coachLibraryExercises: Exercise[];
  clients: CoachClient[];
  coachMessages: CoachMessage[];
  coachAssignments: CoachAssignment[];
  photos: ProgressPhoto[];
}

export function profileToDbRow(userId: string, p: UserProfile): Record<string, unknown> {
  return {
    id: userId,
    email: p.email,
    full_name: p.name,
    role: p.role,
    sex: p.sex,
    age: p.age,
    weight_kg: p.weightKg,
    height_cm: p.heightCm,
    goal: p.goal,
    act_multiplier: p.actMultiplier,
    target_kcal: p.targetKcal,
    target_protein: p.targetProtein,
    target_carbs: p.targetCarbs,
    target_fat: p.targetFat,
    split_id: p.splitId,
    equip: p.equip,
    injury: p.injury,
    meso_week: p.mesoWeek,
    sync_nutr: p.syncNutr,
    time_crunch: p.timeCrunch,
    deload_today: p.deloadToday,
    lang: p.lang,
    dark_theme: p.darkTheme,
    water_cups: p.waterCups,
    water_date: p.waterDate,
    updated_at: new Date().toISOString(),
  };
}

export function clientToDbRow(coachId: string, c: CoachClient): Record<string, unknown> {
  return {
    id: c.id,
    coach_id: coachId,
    trainee_id: c.traineeId ?? null,
    name: c.name,
    email: c.email ?? '',
    status: c.status,
    goal: c.goal,
    target_kcal: c.targetKcal,
    target_protein: c.targetProtein,
    target_carbs: c.targetCarbs,
    target_fat: c.targetFat,
    split_id: c.splitId,
    notes: c.notes ?? '',
    tags: c.tags,
    current_weight_kg: c.currentWeightKg,
    start_weight_kg: c.startWeightKg,
    waist_cm: c.waistCm ?? null,
    chest_cm: c.chestCm ?? null,
    arm_cm: c.armCm ?? null,
    workout_done_today: c.workoutDoneToday,
    meals_logged_today: c.mealsLoggedToday,
    today_kcal_logged: c.todayKcalLogged,
    streak_days: c.streakDays,
    weight_history: c.weightHistory,
    updated_at: new Date().toISOString(),
  };
}

function dbRowToClient(r: Record<string, unknown>): CoachClient {
  const history = Array.isArray(r.weight_history)
    ? (r.weight_history as ClientWeightPoint[])
    : [];
  const curW = Number(r.current_weight_kg ?? 75);
  return {
    id: String(r.id),
    traineeId: r.trainee_id ? String(r.trainee_id) : undefined,
    name: String(r.name),
    email: r.email ? String(r.email) : undefined,
    status: (r.status as ClientStatus) ?? 'active',
    goal: (r.goal as FitnessGoal) ?? 'bulk',
    targetKcal: Number(r.target_kcal ?? 2500),
    targetProtein: Number(r.target_protein ?? 165),
    targetCarbs: Number(r.target_carbs ?? 280),
    targetFat: Number(r.target_fat ?? 70),
    splitId: String(r.split_id ?? 'ul4'),
    notes: r.notes ? String(r.notes) : undefined,
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    workoutDoneToday: Boolean(r.workout_done_today ?? false),
    mealsLoggedToday: Boolean(r.meals_logged_today ?? false),
    todayKcalLogged: Number(r.today_kcal_logged ?? 0),
    streakDays: Number(r.streak_days ?? 0),
    currentWeightKg: curW,
    startWeightKg: Number(r.start_weight_kg ?? curW),
    waistCm: r.waist_cm != null ? Number(r.waist_cm) : undefined,
    chestCm: r.chest_cm != null ? Number(r.chest_cm) : undefined,
    armCm: r.arm_cm != null ? Number(r.arm_cm) : undefined,
    weightHistory: history,
  };
}

function dbRowToProfile(row: Record<string, unknown>): Partial<UserProfile> {
  return {
    name: String(row.full_name ?? 'Athlete'),
    email: String(row.email ?? ''),
    role: row.role === 'coach' ? 'coach' : 'trainee',
    sex: row.sex === 'f' ? 'f' : 'm',
    age: Number(row.age ?? 25),
    weightKg: Number(row.weight_kg ?? 75),
    heightCm: Number(row.height_cm ?? 175),
    goal: (row.goal as UserProfile['goal']) ?? 'bulk',
    actMultiplier: Number(row.act_multiplier ?? 1.55),
    targetKcal: Number(row.target_kcal ?? 2800),
    targetProtein: Number(row.target_protein ?? 165),
    targetCarbs: Number(row.target_carbs ?? 340),
    targetFat: Number(row.target_fat ?? 80),
    splitId: String(row.split_id ?? 'ul4'),
    equip: (row.equip as UserProfile['equip']) ?? 'all',
    injury: (row.injury as UserProfile['injury']) ?? 'none',
    mesoWeek: Number(row.meso_week ?? 1),
    syncNutr: Boolean(row.sync_nutr ?? true),
    timeCrunch: Boolean(row.time_crunch ?? false),
    deloadToday: Boolean(row.deload_today ?? false),
    lang: row.lang === 'en' ? 'en' : 'ar',
    darkTheme: Boolean(row.dark_theme ?? true),
    waterCups: Number(row.water_cups ?? 0),
    waterDate: String(row.water_date ?? ''),
  };
}

export async function flushSyncQueue(
  userId: string,
  queue: SyncQueueItem[]
): Promise<{ remaining: SyncQueueItem[]; syncedCount: number; error: string | null }> {
  if (!supabase || queue.length === 0) {
    return { remaining: queue, syncedCount: 0, error: null };
  }
  if (!navigator.onLine) {
    return { remaining: queue, syncedCount: 0, error: 'offline' };
  }

  const remaining: SyncQueueItem[] = [];
  let syncedCount = 0;
  let lastError: string | null = null;

  for (const item of queue) {
    try {
      if (item.op === 'upsert' && item.payload) {
        const row = { ...item.payload };
        if (item.table === 'profiles') {
          row.id = userId;
        } else if (
          item.table === 'coach_clients' ||
          item.table === 'coach_assignments' ||
          item.table === 'exercises'
        ) {
          row.coach_id = userId;
        } else if (item.table === 'coach_messages') {
          if (!row.coach_id) row.coach_id = userId;
        } else {
          row.user_id = userId;
        }
        const { error } = await supabase.from(item.table).upsert(row, { onConflict: 'id' });
        if (error) throw error;
      } else if (item.op === 'delete') {
        const { error } = await supabase.from(item.table).delete().eq('id', item.recordId);
        if (error) throw error;
      }
      syncedCount++;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Sync failed';
      remaining.push(item);
    }
  }

  return { remaining, syncedCount, error: lastError };
}

export async function fetchLinkedTraineeTelemetry(
  traineeId: string
): Promise<Partial<CoachClient> | null> {
  if (!supabase || !navigator.onLine || !traineeId) return null;
  const today = todayISO();

  const [wRes, mRes, bRes] = await Promise.all([
    supabase
      .from('workout_sessions')
      .select('date_iso')
      .eq('user_id', traineeId)
      .order('ts', { ascending: false })
      .limit(30),
    supabase
      .from('meal_logs')
      .select('cal')
      .eq('user_id', traineeId)
      .eq('date_iso', today),
    supabase
      .from('body_logs')
      .select('date_iso, weight_kg, waist_cm, chest_cm, arm_cm')
      .eq('user_id', traineeId)
      .order('date_iso', { ascending: true })
      .limit(40),
  ]);

  const workouts = wRes.data ?? [];
  const meals = mRes.data ?? [];
  const body = bRes.data ?? [];

  const workoutDoneToday = workouts.some((w) => w.date_iso === today);
  const streakDays = new Set(workouts.map((w) => String(w.date_iso))).size;
  const todayKcalLogged = meals.reduce((sum, m) => sum + Number(m.cal ?? 0), 0);
  const mealsLoggedToday = meals.length > 0;

  const weightHistory: ClientWeightPoint[] = body.map((b) => ({
    dateISO: String(b.date_iso),
    weightKg: Number(b.weight_kg),
    waistCm: b.waist_cm != null ? Number(b.waist_cm) : undefined,
  }));

  const latestBody = body[body.length - 1];
  return {
    workoutDoneToday,
    mealsLoggedToday,
    todayKcalLogged,
    streakDays,
    ...(latestBody
      ? {
          currentWeightKg: Number(latestBody.weight_kg),
          waistCm: latestBody.waist_cm != null ? Number(latestBody.waist_cm) : undefined,
          chestCm: latestBody.chest_cm != null ? Number(latestBody.chest_cm) : undefined,
          armCm: latestBody.arm_cm != null ? Number(latestBody.arm_cm) : undefined,
        }
      : {}),
    ...(weightHistory.length > 0 ? { weightHistory } : {}),
  };
}

export async function pullCloudSnapshot(userId: string): Promise<CloudSnapshot | null> {
  if (!supabase || !navigator.onLine) return null;

  const [
    profileRes,
    workoutsRes,
    mealsRes,
    customFoodsRes,
    bodyRes,
    bestsRes,
    customExRes,
    libraryExRes,
    clientsRes,
    messagesRes,
    assignmentsRes,
    photosRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('ts', { ascending: false })
      .limit(100),
    supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', userId)
      .order('date_iso', { ascending: false })
      .limit(150),
    supabase
      .from('custom_foods')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('body_logs')
      .select('*')
      .eq('user_id', userId)
      .order('date_iso', { ascending: true })
      .limit(100),
    supabase.from('exercise_bests').select('*').eq('user_id', userId),
    supabase.from('custom_exercises').select('*').eq('user_id', userId),
    supabase.from('exercises').select('*').eq('is_custom', true),
    supabase.from('coach_clients').select('*').eq('coach_id', userId),
    supabase
      .from('coach_messages')
      .select('*')
      .or(`coach_id.eq.${userId},trainee_id.eq.${userId}`)
      .order('created_at', { ascending: true })
      .limit(200),
    supabase
      .from('coach_assignments')
      .select('*')
      .or(`coach_id.eq.${userId},trainee_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('progress_photos')
      .select('*')
      .eq('user_id', userId)
      .order('date_iso', { ascending: true }),
  ]);

  const exerciseBests: Record<string, ExerciseBest> = {};
  for (const row of bestsRes.data ?? []) {
    exerciseBests[String(row.exercise_id)] = {
      bestWeight: Number(row.best_weight ?? 0),
      bestReps: Number(row.best_reps ?? 0),
      e1rm: Number(row.e1rm ?? 0),
    };
  }

  return {
    profile: profileRes.data ? dbRowToProfile(profileRes.data) : {},
    workouts: (workoutsRes.data ?? []).map((r) => ({
      id: String(r.id),
      ts: Number(r.ts),
      dateISO: String(r.date_iso),
      dayName: String(r.day_name),
      splitId: String(r.split_id),
      completedSets: Number(r.completed_sets),
      totalVolume: Number(r.total_volume),
      durationSec: Number(r.duration_sec),
      muscles: (Array.isArray(r.muscles) ? r.muscles : []) as RecoveryZone[],
      exercises: Array.isArray(r.exercise_logs)
        ? (r.exercise_logs as WorkoutSession['exercises'])
        : undefined,
    })),
    meals: (mealsRes.data ?? []).map((r) => ({
      id: String(r.id),
      dateISO: String(r.date_iso),
      name: String(r.name),
      cal: Number(r.cal),
      protein: Number(r.protein),
      carbs: Number(r.carbs),
      fat: Number(r.fat),
      mealType: (r.meal_type as MealSlotType) ?? 'lunch',
      servings: r.servings != null ? Number(r.servings) : 1,
      barcode: r.barcode ? String(r.barcode) : undefined,
      source: (r.source as MealLog['source']) ?? 'manual',
    })),
    customFoods: (customFoodsRes.data ?? []).map((r) => ({
      id: String(r.id),
      nameAr: String(r.name_ar ?? ''),
      nameEn: r.name_en ? String(r.name_en) : undefined,
      servingLabel: String(r.serving_label ?? '100g'),
      cal: Number(r.cal ?? 0),
      protein: Number(r.protein ?? 0),
      carbs: Number(r.carbs ?? 0),
      fat: Number(r.fat ?? 0),
      costEgp: Number(r.cost_egp ?? 0),
      barcode: r.barcode ? String(r.barcode) : undefined,
      createdAt: new Date(String(r.updated_at ?? Date.now())).getTime(),
    })),
    bodyLogs: (bodyRes.data ?? []).map((r) => ({
      id: String(r.id),
      dateISO: String(r.date_iso),
      weightKg: Number(r.weight_kg),
      chestCm: r.chest_cm != null ? Number(r.chest_cm) : undefined,
      waistCm: r.waist_cm != null ? Number(r.waist_cm) : undefined,
      armCm: r.arm_cm != null ? Number(r.arm_cm) : undefined,
    })),
    exerciseBests,
    customExercises: (customExRes.data ?? []).map((r) => ({
      id: String(r.id),
      splitId: String(r.split_id),
      dayIndex: Number(r.day_index),
      name: String(r.name),
      sets: Number(r.sets),
      reps: String(r.reps),
    })),
    coachLibraryExercises: (libraryExRes.data ?? []).map((r) => ({
      id: String(r.id),
      name_en: String(r.name_en ?? ''),
      name_ar: String(r.name_ar ?? ''),
      muscle_group: (r.muscle_group as MuscleGroup) ?? 'Chest',
      secondary_muscles: (Array.isArray(r.secondary_muscles) ? r.secondary_muscles : []) as MuscleGroup[],
      equipment: (r.equipment as EquipmentType) ?? 'Dumbbell',
      difficulty: (r.difficulty as Exercise['difficulty']) ?? 'Intermediate',
      image_url: String(r.image_url ?? ''),
      short_video_url: r.short_video_url ? String(r.short_video_url) : undefined,
      execution_steps: Array.isArray(r.execution_steps) ? r.execution_steps.map(String) : [],
      form_cues: Array.isArray(r.form_cues) ? r.form_cues.map(String) : [],
      is_custom: Boolean(r.is_custom ?? true),
      coach_id: r.coach_id ? String(r.coach_id) : null,
      assigned_client_ids: Array.isArray(r.assigned_client_ids) ? r.assigned_client_ids.map(String) : [],
      created_at: r.created_at ? String(r.created_at) : undefined,
    })),
    clients: (clientsRes.data ?? []).map((r) => dbRowToClient(r as Record<string, unknown>)),
    coachMessages: (messagesRes.data ?? []).map((r) => ({
      id: String(r.id),
      clientId: String(r.client_id),
      traineeId: r.trainee_id ? String(r.trainee_id) : undefined,
      senderRole: r.sender_role === 'coach' ? 'coach' : 'trainee',
      senderName: String(r.sender_name ?? ''),
      text: String(r.body ?? ''),
      createdAt: new Date(String(r.created_at ?? Date.now())).getTime(),
      dateISO: String(r.created_at ?? '').slice(0, 10) || todayISO(),
      read: Boolean(r.is_read ?? false),
    })),
    coachAssignments: (assignmentsRes.data ?? []).map((r) => ({
      id: String(r.id),
      clientId: String(r.client_id),
      traineeId: r.trainee_id ? String(r.trainee_id) : undefined,
      splitId: String(r.split_id),
      targetKcal: Number(r.target_kcal),
      targetProtein: Number(r.target_protein ?? 165),
      targetCarbs: Number(r.target_carbs ?? 280),
      targetFat: Number(r.target_fat ?? 70),
      notes: String(r.notes ?? ''),
      createdAt: new Date(String(r.created_at ?? Date.now())).getTime(),
    })),
    photos: (photosRes.data ?? []).map((r) => ({
      id: String(r.id),
      dateISO: String(r.date_iso),
      dataUrl: String(r.public_url ?? ''),
      storagePath: String(r.storage_path ?? ''),
    })),
  };
}

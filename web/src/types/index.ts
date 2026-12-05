export type Language = 'ar' | 'en';
export type UserRole = 'trainee' | 'coach';
export type AuthMode = 'signed_out' | 'authenticated' | 'offline_guest';
export type Sex = 'm' | 'f';
export type FitnessGoal = 'bulk' | 'cut' | 'maint';
export type EquipmentFilter = 'all' | 'db' | 'bw';
export type InjuryType = 'none' | 'shoulder' | 'knee' | 'back';
export type RecoveryZone = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Abs'
  | 'Forearms'
  | 'Full Body';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'Band'
  | 'Smith Machine';

export interface Exercise {
  id: string;
  name_en: string;
  name_ar: string;
  muscle_group: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: EquipmentType;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  image_url: string;
  short_video_url?: string;
  execution_steps: string[];
  form_cues: string[];
  is_custom: boolean;
  coach_id?: string | null;
  assigned_client_ids?: string[];
  created_at?: string;
}

export type TabId = 'home' | 'plan' | 'food' | 'coach' | 'progress' | 'portal';
export type Currency = 'EGP' | 'SAR' | 'AED' | 'USD';
export type ClientStatus = 'active' | 'needs_attention' | 'at_risk' | 'paused';
export type FoodCategory =
  | 'all'
  | 'traditional'
  | 'street'
  | 'protein'
  | 'carbs'
  | 'dairy'
  | 'snacks';
export type MealSlotType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface AuthUser {
  id: string;
  email: string;
  phone?: string;
  role: UserRole;
  provider?: string;
}

export type SyncTableName =
  | 'profiles'
  | 'workout_sessions'
  | 'meal_logs'
  | 'custom_foods'
  | 'body_logs'
  | 'exercise_bests'
  | 'custom_exercises'
  | 'exercises'
  | 'coach_clients'
  | 'coach_assignments'
  | 'coach_messages'
  | 'progress_photos';

export interface SyncQueueItem {
  id: string;
  table: SyncTableName;
  op: 'upsert' | 'delete';
  recordId: string;
  payload?: Record<string, unknown>;
  createdAt: number;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'local_only';

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  goal: FitnessGoal;
  actMultiplier: number;
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  splitId: string;
  equip: EquipmentFilter;
  injury: InjuryType;
  mesoWeek: number;
  syncNutr: boolean;
  timeCrunch: boolean;
  deloadToday: boolean;
  lang: Language;
  darkTheme: boolean;
  waterCups: number;
  waterDate: string;
  geminiApiKey: string;
}

export interface ExerciseInfo {
  id: string;
  muscle: RecoveryZone;
  equip: 'barbell' | 'dumbbell' | 'cable' | 'bodyweight' | 'all';
  avoid: InjuryType[];
  alt: string[];
  ar: string;
  en: string;
  tipAr: string;
  tipEn: string;
}

export interface SplitExerciseSlot {
  id: string;
  sets: number;
  reps: string;
  customName?: string;
  customId?: string;
}

export interface SplitDay {
  ar: string;
  en: string;
  heavy: boolean;
  exercises: SplitExerciseSlot[];
}

export interface WorkoutSplit {
  id: string;
  ar: string;
  en: string;
  days: SplitDay[];
}

export interface FoodPreset {
  id?: string;
  ar: string;
  en: string;
  category?: Exclude<FoodCategory, 'all'>;
  servingAr?: string;
  servingEn?: string;
  servingGrams?: number;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  costEgp: number;
  barcode?: string;
}

export interface CustomFoodItem {
  id: string;
  nameAr: string;
  nameEn?: string;
  servingLabel: string;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  costEgp: number;
  barcode?: string;
  createdAt: number;
}

export type RestTimerStatus = 'idle' | 'running' | 'paused' | 'done';

export interface SetEntryState {
  weight: string;
  reps: string;
  completed: boolean;
  skipped?: boolean;
  isPr?: boolean;
  rpe?: number;
}

export interface LoggedSetDetail {
  setNumber: number;
  weightKg: number;
  reps: number;
}

export interface LoggedExerciseDetail {
  exerciseId: string;
  name: string;
  sets: LoggedSetDetail[];
}

export interface WorkoutSession {
  id: string;
  ts: number;
  dateISO: string;
  dayName: string;
  splitId: string;
  completedSets: number;
  totalVolume: number;
  durationSec: number;
  muscles: RecoveryZone[];
  exercises?: LoggedExerciseDetail[];
}

export interface MealLog {
  id: string;
  dateISO: string;
  name: string;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType?: MealSlotType;
  servings?: number;
  barcode?: string;
  source: 'manual' | 'preset' | 'scanner' | 'barcode' | 'budget' | 'custom';
}

export interface BodyLog {
  id: string;
  dateISO: string;
  weightKg: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
}

export interface ExerciseBest {
  bestWeight: number;
  bestReps: number;
  e1rm: number;
  lastSets?: LoggedSetDetail[];
}

export interface CustomExercise {
  id: string;
  splitId: string;
  dayIndex: number;
  name: string;
  sets: number;
  reps: string;
  libraryId?: string;
}

export interface ClientWeightPoint {
  dateISO: string;
  weightKg: number;
  waistCm?: number;
}

export interface CoachClient {
  id: string;
  traineeId?: string;
  name: string;
  email?: string;
  status: ClientStatus;
  goal: FitnessGoal;
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  splitId: string;
  notes?: string;
  tags: string[];
  workoutDoneToday: boolean;
  mealsLoggedToday: boolean;
  todayKcalLogged: number;
  streakDays: number;
  lastCheckInISO?: string;
  currentWeightKg: number;
  startWeightKg: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  weightHistory: ClientWeightPoint[];
}

export interface CoachMessage {
  id: string;
  clientId: string;
  traineeId?: string;
  senderRole: 'coach' | 'trainee';
  senderName: string;
  text: string;
  createdAt: number;
  dateISO: string;
  read: boolean;
}

export interface CoachAssignment {
  id: string;
  clientId: string;
  traineeId?: string;
  splitId: string;
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  notes: string;
  createdAt: number;
}

export interface ProgressPhoto {
  id: string;
  dateISO: string;
  dataUrl: string;
  storagePath?: string;
}

export interface ChatMessage {
  id: string;
  from: 'user' | 'bot';
  text: string;
}

export interface BudgetMealPlan {
  items: FoodPreset[];
  totalCostDisplay: string;
  totalCal: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export interface ScannedMeal {
  name: string;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  servingInfo: string;
  mode: 'meal' | 'label';
}

export interface MacroTarget {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface BarbellPlate {
  weightKg: number;
  color: string;
  heightPx: number;
  widthPx: number;
}

export interface ReminderSettings {
  enabled: boolean;
  workoutEnabled: boolean;
  workoutTime: string;
  waterEnabled: boolean;
  waterIntervalMin: number;
  mealEnabled: boolean;
  mealTimes: string[];
  quietStart: string;
  quietEnd: string;
  lastSent: Record<string, string>;
}

export type PoseExerciseId = 'squat' | 'pushup' | 'deadlift' | 'ohp' | 'bicep';

export type PoseSeverity = 'good' | 'warn' | 'error' | 'neutral';

export type PoseRepPhase = 'up' | 'down';

export interface PoseJointMetrics {
  primaryAngle: number;
  secondaryAngle?: number;
  postureAngle?: number;
  symmetryDiff?: number;
}

export interface PoseAnalysisResult {
  exercise: PoseExerciseId;
  detected: boolean;
  formScore: number;
  severity: PoseSeverity;
  feedbackAr: string;
  feedbackEn: string;
  cueId: string;
  phase: PoseRepPhase;
  repIncrement: boolean;
  metrics: PoseJointMetrics;
}


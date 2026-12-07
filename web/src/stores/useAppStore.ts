import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ar } from '@/i18n/ar';
import { signOutUser } from '@/services/authService';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import {
  clientToDbRow,
  fetchLinkedTraineeTelemetry,
  flushSyncQueue,
  profileToDbRow,
  pullCloudSnapshot,
} from '@/services/syncService';
import type {
  AuthMode,
  AuthUser,
  BodyLog,
  BudgetMealPlan,
  ChatMessage,
  ClientStatus,
  CoachAssignment,
  CoachClient,
  CoachMessage,
  Currency,
  CustomExercise,
  CustomFoodItem,
  Exercise,
  ExerciseBest,
  Language,
  MealLog,
  ProgressPhoto,
  ReminderSettings,
  RestTimerStatus,
  SetEntryState,
  SyncQueueItem,
  SyncStatus,
  TabId,
  UserProfile,
  WorkoutSession,
} from '@/types';
import { calculateMifflinMacros, optimizeBudgetMeals, todayISO } from '@/utils/calculations';
import { buildAmainoExerciseImage } from '@/utils/exerciseMedia';

export interface AppState {
  authMode: AuthMode;
  authUser: AuthUser | null;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  syncQueue: SyncQueueItem[];
  migratedUserIds: string[];
  lastOwnerUserId: string | null;

  tab: TabId;
  toastMessage: string | null;
  undoToast: { id: string; message: string; undoLabel: string; onUndo: () => void } | null;
  restStatus: RestTimerStatus;
  restSecondsLeft: number;
  restTotalSeconds: number;
  profile: UserProfile;
  selectedDayIdx: number;
  workoutStartMs: number | null;
  defaultRestSec: number;
  setCountOverrides: Record<string, number>;
  sessionSwaps: Record<string, string>;
  activeSets: Record<string, SetEntryState>;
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
  chat: ChatMessage[];
  budgetInput: number;
  budgetCurrency: Currency;
  lastBudgetPlan: BudgetMealPlan | null;
  reminders: ReminderSettings;
  installBannerDismissed: boolean;
  hasCompletedOnboarding: boolean;
  quickLaunchTarget: 'formcam' | 'budget' | null;

  setTab: (tab: TabId) => void;
  setQuickLaunchTarget: (target: 'formcam' | 'budget' | null) => void;
  completeOnboarding: (skipped?: boolean) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  showUndoToast: (message: string, undoLabel: string, onUndo: () => void) => void;
  clearUndoToast: () => void;
  startRestTimer: (sec?: number) => void;
  pauseRestTimer: () => void;
  resumeRestTimer: () => void;
  adjustRestTimer: (delta: number) => void;
  tickRestTimer: () => void;
  cancelRestTimer: () => void;
  setOfflineGuestMode: () => void;
  setAuthenticatedUser: (user: AuthUser | null) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  setSyncStatus: (status: SyncStatus) => void;

  toggleLang: () => void;
  toggleTheme: () => void;
  updateProfile: (patch: Partial<UserProfile>, recalcMacros?: boolean) => void;
  addWater: (delta: number) => void;
  setSelectedDayIdx: (idx: number) => void;
  setDefaultRestSec: (sec: number) => void;
  adjustExerciseSetCount: (slotKey: string, defaultSets: number, delta: number) => void;
  removeSetWithUndo: (
    slotKey: string,
    defaultSets: number,
    setIdx: number,
    deletedMsg: string,
    undoLabel: string
  ) => void;
  swapSessionExercise: (slotKey: string, altId: string) => void;
  autoFillFromPrevious: (
    splitId: string,
    dayIdx: number,
    items: { slotId: string; resolvedId: string; sets: number; defaultReps: string }[]
  ) => void;
  repeatWorkoutWeights: (splitId: string, dayIdx: number, session: WorkoutSession) => void;
  updateSetEntry: (key: string, patch: Partial<SetEntryState>) => void;
  updateExerciseBest: (exerciseId: string, weight: number, reps: number) => boolean;
  addCustomExercise: (ex: Omit<CustomExercise, 'id'>) => void;
  deleteCustomExercise: (id: string) => void;
  addLibraryExerciseToDay: (
    ex: Exercise,
    splitId: string,
    dayIndex: number,
    sets?: number,
    reps?: string
  ) => void;
  addCoachLibraryExercise: (
    ex: Omit<Exercise, 'id' | 'is_custom' | 'coach_id' | 'created_at' | 'image_url'> & {
      image_url?: string;
    }
  ) => Exercise;
  updateCoachLibraryExercise: (id: string, patch: Partial<Exercise>) => void;
  deleteCoachLibraryExercise: (id: string) => void;
  assignCoachExerciseToClient: (exerciseId: string, clientId: string) => void;
  logWorkoutSession: (session: Omit<WorkoutSession, 'id'>, clearPrefix: string) => void;
  addMeal: (meal: Omit<MealLog, 'id' | 'dateISO'> & { dateISO?: string }) => void;
  deleteMeal: (id: string) => void;
  addCustomFood: (food: Omit<CustomFoodItem, 'id' | 'createdAt'>) => CustomFoodItem;
  deleteCustomFood: (id: string) => void;
  applyCoachNutritionTarget: (assignmentId?: string) => void;
  runBudgetOptimizer: (budget: number, currency: Currency) => void;
  logBudgetPlan: () => void;
  addBodyLog: (log: Omit<BodyLog, 'id' | 'dateISO'>) => void;
  addPhoto: (dataUrl: string) => void;

  // Trainer Dashboard Actions
  addCoachClient: (
    client: Pick<CoachClient, 'name' | 'email' | 'targetKcal' | 'splitId' | 'notes' | 'goal'> & {
      currentWeightKg?: number;
      tags?: string[];
    }
  ) => void;
  updateCoachClient: (id: string, patch: Partial<CoachClient>) => void;
  deleteCoachClient: (id: string) => void;
  assignProgramToClient: (
    clientId: string,
    payload: {
      splitId: string;
      targetKcal: number;
      targetProtein: number;
      targetCarbs: number;
      targetFat: number;
      notes: string;
    }
  ) => void;
  logClientCheckIn: (
    clientId: string,
    metrics: { weightKg: number; waistCm?: number; chestCm?: number; armCm?: number }
  ) => void;
  sendCoachMessage: (clientId: string, text: string, senderRole?: 'coach' | 'trainee') => void;
  markClientMessagesRead: (clientId: string) => void;
  bulkUpdateClients: (
    clientIds: string[],
    opts: { splitId?: string; broadcastMessage?: string; status?: ClientStatus }
  ) => void;
  refreshClientTelemetry: (clientId: string) => Promise<void>;
  applyCoachClient: (clientId: string) => void;

  appendChatMessage: (msg: Omit<ChatMessage, 'id'>) => void;
  updateReminders: (patch: Partial<ReminderSettings>) => void;
  markReminderSent: (key: string, stamp: string) => void;
  dismissInstallBanner: () => void;
  importState: (snapshot: Partial<AppState>) => void;
}

const initialProfile: UserProfile = {
  name: 'أمين',
  email: '',
  role: 'trainee',
  sex: 'm',
  age: 25,
  weightKg: 75,
  heightCm: 175,
  goal: 'bulk',
  actMultiplier: 1.55,
  targetKcal: 2800,
  targetProtein: 165,
  targetCarbs: 340,
  targetFat: 80,
  splitId: 'ul4',
  equip: 'all',
  injury: 'none',
  mesoWeek: 1,
  syncNutr: true,
  timeCrunch: false,
  deloadToday: false,
  lang: 'ar',
  darkTheme: true,
  waterCups: 3,
  waterDate: todayISO(),
};

const initialClients: CoachClient[] = [
  {
    id: 'c1',
    name: 'كريم طارق',
    email: 'kareem@example.com',
    status: 'active',
    goal: 'bulk',
    targetKcal: 2950,
    targetProtein: 180,
    targetCarbs: 360,
    targetFat: 85,
    splitId: 'ppl6',
    notes: 'تضخيم نظيف - تركيز على الصدر العلوي',
    tags: ['VIP', 'تضخيم'],
    workoutDoneToday: true,
    mealsLoggedToday: true,
    todayKcalLogged: 2450,
    streakDays: 11,
    lastCheckInISO: todayISO(),
    currentWeightKg: 78.4,
    startWeightKg: 75.0,
    waistCm: 81,
    chestCm: 105,
    armCm: 38,
    weightHistory: [
      { dateISO: '2026-11-01', weightKg: 75.0, waistCm: 80 },
      { dateISO: '2026-11-08', weightKg: 76.2, waistCm: 80.5 },
      { dateISO: '2026-11-15', weightKg: 77.3, waistCm: 81 },
      { dateISO: todayISO(), weightKg: 78.4, waistCm: 81 },
    ],
  },
  {
    id: 'c2',
    name: 'يوسف سامي',
    email: 'youssef@example.com',
    status: 'needs_attention',
    goal: 'cut',
    targetKcal: 2150,
    targetProtein: 175,
    targetCarbs: 205,
    targetFat: 65,
    splitId: 'ul4',
    notes: 'تنشيف - حساسية خفيفة في الركبة',
    tags: ['تنشيف', 'ركبة'],
    workoutDoneToday: false,
    mealsLoggedToday: true,
    todayKcalLogged: 1620,
    streakDays: 4,
    lastCheckInISO: '2026-11-20',
    currentWeightKg: 86.2,
    startWeightKg: 91.0,
    waistCm: 92,
    chestCm: 108,
    armCm: 39,
    weightHistory: [
      { dateISO: '2026-11-01', weightKg: 91.0, waistCm: 97 },
      { dateISO: '2026-11-08', weightKg: 89.4, waistCm: 95 },
      { dateISO: '2026-11-15', weightKg: 87.8, waistCm: 93.5 },
      { dateISO: todayISO(), weightKg: 86.2, waistCm: 92 },
    ],
  },
  {
    id: 'c3',
    name: 'أحمد هشام',
    email: 'ahmed@example.com',
    status: 'at_risk',
    goal: 'cut',
    targetKcal: 2000,
    targetProtein: 160,
    targetCarbs: 190,
    targetFat: 62,
    splitId: 'fb3',
    notes: 'تذكير يومي بتسجيل الوجبات وشرب المياه',
    tags: ['أونلاين'],
    workoutDoneToday: false,
    mealsLoggedToday: false,
    todayKcalLogged: 0,
    streakDays: 1,
    lastCheckInISO: '2026-11-16',
    currentWeightKg: 94.5,
    startWeightKg: 96.0,
    waistCm: 99,
    weightHistory: [
      { dateISO: '2026-11-01', weightKg: 96.0, waistCm: 100 },
      { dateISO: todayISO(), weightKg: 94.5, waistCm: 99 },
    ],
  },
];

const initialCoachMessages: CoachMessage[] = [
  {
    id: 'cm1',
    clientId: 'c1',
    senderRole: 'trainee',
    senderName: 'كريم طارق',
    text: 'يا كابتن خلصت تمرين الـ Push النهاردة وزودت 2.5 كجم في البنش!',
    createdAt: Date.now() - 3600_000 * 3,
    dateISO: todayISO(),
    read: false,
  },
  {
    id: 'cm2',
    clientId: 'c2',
    senderRole: 'coach',
    senderName: 'الكابتن',
    text: 'بدل السكوات بالـ Leg Press الأسبوع ده عشان ركبتك ترتاح.',
    createdAt: Date.now() - 3600_000 * 12,
    dateISO: todayISO(),
    read: true,
  },
];

function mergeById<T extends { id: string }>(localItems: T[], cloudItems: T[]): T[] {
  const map = new Map<string, T>();
  cloudItems.forEach((item) => map.set(item.id, item));
  localItems.forEach((item) => {
    if (!map.has(item.id)) map.set(item.id, item);
  });
  return Array.from(map.values());
}

function enqueueItem(
  queue: SyncQueueItem[],
  next: Omit<SyncQueueItem, 'id' | 'createdAt'>
): SyncQueueItem[] {
  const filtered = queue.filter((q) => !(q.table === next.table && q.recordId === next.recordId));
  return [
    ...filtered,
    {
      ...next,
      id: `sq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    },
  ];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const triggerSync = () => {
        const s = get();
        if (s.authMode === 'authenticated' && s.authUser && isSupabaseConfigured) {
          if (navigator.onLine) {
            void get().syncNow();
          } else {
            set({ syncStatus: 'offline' });
          }
        }
      };

      return {
        authMode: 'signed_out',
        authUser: null,
        syncStatus: 'local_only',
        lastSyncedAt: null,
        syncQueue: [],
        migratedUserIds: [],
        lastOwnerUserId: null,

        tab: 'home',
        toastMessage: null,
        profile: initialProfile,
        selectedDayIdx: 0,
        workoutStartMs: null,
        defaultRestSec: 90,
        setCountOverrides: {},
        sessionSwaps: {},
        activeSets: {},
        workouts: [],
        meals: [],
        customFoods: [],
        bodyLogs: [
          { id: 'b_init', dateISO: todayISO(), weightKg: 75, chestCm: 102, waistCm: 82, armCm: 36 },
        ],
        exerciseBests: {},
        customExercises: [],
        coachLibraryExercises: [],
        clients: initialClients,
        coachMessages: initialCoachMessages,
        coachAssignments: [],
        photos: [],
        chat: [{ id: 'welcome', from: 'bot', text: ar.coach.welcomeBot }],
        budgetInput: 150,
        budgetCurrency: 'EGP',
        lastBudgetPlan: null,
        reminders: {
          enabled: false,
          workoutEnabled: true,
          workoutTime: '18:00',
          waterEnabled: true,
          waterIntervalMin: 120,
          mealEnabled: true,
          mealTimes: ['09:30', '14:30', '20:00'],
          quietStart: '23:30',
          quietEnd: '07:30',
          lastSent: {},
        },
        installBannerDismissed: false,
        hasCompletedOnboarding: false,
        quickLaunchTarget: null,
        undoToast: null,
        restStatus: 'idle',
        restSecondsLeft: 0,
        restTotalSeconds: 90,

        setTab: (tab) => set({ tab }),
        setQuickLaunchTarget: (quickLaunchTarget) => set({ quickLaunchTarget }),
        completeOnboarding: () => {
          set({ hasCompletedOnboarding: true });
          triggerSync();
        },
        showToast: (msg) => set({ toastMessage: msg }),
        clearToast: () => set({ toastMessage: null }),
        showUndoToast: (message, undoLabel, onUndo) =>
          set({
            undoToast: { id: `undo_${Date.now()}`, message, undoLabel, onUndo },
          }),
        clearUndoToast: () => set({ undoToast: null }),
        startRestTimer: (sec) => {
          const safe = Math.max(10, sec ?? get().defaultRestSec);
          set({
            restStatus: 'running',
            restTotalSeconds: safe,
            restSecondsLeft: safe,
          });
        },
        pauseRestTimer: () =>
          set((s) => (s.restStatus === 'running' ? { restStatus: 'paused' } : s)),
        resumeRestTimer: () =>
          set((s) =>
            s.restStatus === 'paused' && s.restSecondsLeft > 0 ? { restStatus: 'running' } : s
          ),
        adjustRestTimer: (delta) =>
          set((s) => {
            if (s.restStatus === 'idle') return s;
            const next = Math.max(0, s.restSecondsLeft + delta);
            if (next === 0) {
              return { restSecondsLeft: 0, restStatus: 'done' };
            }
            return {
              restSecondsLeft: next,
              restTotalSeconds: Math.max(s.restTotalSeconds, next),
              restStatus: s.restStatus === 'done' ? 'running' : s.restStatus,
            };
          }),
        tickRestTimer: () =>
          set((s) => {
            if (s.restStatus !== 'running') return s;
            if (s.restSecondsLeft <= 1) {
              return { restSecondsLeft: 0, restStatus: 'done' };
            }
            return { restSecondsLeft: s.restSecondsLeft - 1 };
          }),
        cancelRestTimer: () => set({ restStatus: 'idle', restSecondsLeft: 0 }),
        setSyncStatus: (syncStatus) => set({ syncStatus }),

        setOfflineGuestMode: () =>
          set({
            authMode: 'offline_guest',
            authUser: null,
            syncStatus: 'local_only',
          }),

        setAuthenticatedUser: async (user) => {
          if (!user) {
            const mode = get().authMode === 'offline_guest' ? 'offline_guest' : 'signed_out';
            set({ authUser: null, authMode: mode, syncStatus: 'local_only' });
            return;
          }

          set((s) => ({
            authUser: user,
            authMode: 'authenticated',
            syncStatus: navigator.onLine ? 'syncing' : 'offline',
            profile: {
              ...s.profile,
              email: user.email || s.profile.email,
              role: user.role,
            },
          }));

          await get().syncNow();
          if (navigator.onLine && isSupabaseConfigured) {
            try {
              const cloud = await pullCloudSnapshot(user.id);
              if (cloud) {
                let migrationQueue: SyncQueueItem[] = [];
                set((s) => {
                  const alreadyMigrated = s.migratedUserIds.includes(user.id);
                  const canMigrateLocal =
                    !alreadyMigrated && (!s.lastOwnerUserId || s.lastOwnerUserId === user.id);

                  const latestAssign = cloud.coachAssignments[0];
                  const nextProfile: UserProfile = {
                    ...s.profile,
                    ...cloud.profile,
                    email: user.email || cloud.profile.email || s.profile.email,
                    role: cloud.profile.role ?? user.role,
                    ...(s.profile.role === 'trainee' && latestAssign
                      ? {
                          splitId: latestAssign.splitId,
                          targetKcal: latestAssign.targetKcal,
                          targetProtein: latestAssign.targetProtein,
                          targetCarbs: latestAssign.targetCarbs,
                          targetFat: latestAssign.targetFat,
                        }
                      : {}),
                  };

                  let q = s.syncQueue;
                  if (canMigrateLocal) {
                    const hasUserLocalData =
                      s.workouts.length > 0 ||
                      s.meals.length > 0 ||
                      s.customFoods.length > 0 ||
                      s.customExercises.length > 0 ||
                      s.bodyLogs.some((b) => b.id !== 'b_init') ||
                      s.hasCompletedOnboarding;

                    if (hasUserLocalData) {
                      const cloudWorkoutIds = new Set(cloud.workouts.map((w) => w.id));
                      const cloudMealIds = new Set(cloud.meals.map((m) => m.id));
                      const cloudBodyIds = new Set(cloud.bodyLogs.map((b) => b.id));
                      const cloudFoodIds = new Set(cloud.customFoods.map((cf) => cf.id));
                      const cloudExIds = new Set(cloud.customExercises.map((ce) => ce.id));

                      if (!cloud.profile.name && s.hasCompletedOnboarding) {
                        q = enqueueItem(q, {
                          table: 'profiles',
                          op: 'upsert',
                          recordId: user.id,
                          payload: profileToDbRow(user.id, { ...s.profile, email: user.email || s.profile.email }),
                        });
                      }
                      s.workouts.forEach((w) => {
                        if (!cloudWorkoutIds.has(w.id)) {
                          q = enqueueItem(q, {
                            table: 'workout_sessions',
                            op: 'upsert',
                            recordId: w.id,
                            payload: {
                              id: w.id,
                              ts: w.ts,
                              date_iso: w.dateISO,
                              day_name: w.dayName,
                              split_id: w.splitId,
                              completed_sets: w.completedSets,
                              total_volume: w.totalVolume,
                              duration_sec: w.durationSec,
                              muscles: w.muscles,
                              exercise_logs: w.exercises ?? [],
                              updated_at: new Date().toISOString(),
                            },
                          });
                        }
                      });
                      s.meals.forEach((m) => {
                        if (!cloudMealIds.has(m.id)) {
                          q = enqueueItem(q, {
                            table: 'meal_logs',
                            op: 'upsert',
                            recordId: m.id,
                            payload: {
                              id: m.id,
                              date_iso: m.dateISO,
                              name: m.name,
                              cal: m.cal,
                              protein: m.protein,
                              carbs: m.carbs,
                              fat: m.fat,
                              meal_type: m.mealType ?? 'lunch',
                              servings: m.servings ?? 1,
                              barcode: m.barcode ?? '',
                              source: m.source,
                              updated_at: new Date().toISOString(),
                            },
                          });
                        }
                      });
                      s.customFoods.forEach((cf) => {
                        if (!cloudFoodIds.has(cf.id)) {
                          q = enqueueItem(q, {
                            table: 'custom_foods',
                            op: 'upsert',
                            recordId: cf.id,
                            payload: {
                              id: cf.id,
                              name_ar: cf.nameAr,
                              name_en: cf.nameEn ?? '',
                              serving_label: cf.servingLabel,
                              cal: cf.cal,
                              protein: cf.protein,
                              carbs: cf.carbs,
                              fat: cf.fat,
                              cost_egp: cf.costEgp,
                              barcode: cf.barcode ?? '',
                              updated_at: new Date().toISOString(),
                            },
                          });
                        }
                      });
                      s.bodyLogs.forEach((b) => {
                        if (!cloudBodyIds.has(b.id) && (b.id !== 'b_init' || cloud.bodyLogs.length === 0)) {
                          q = enqueueItem(q, {
                            table: 'body_logs',
                            op: 'upsert',
                            recordId: b.id,
                            payload: {
                              id: b.id,
                              date_iso: b.dateISO,
                              weight_kg: b.weightKg,
                              chest_cm: b.chestCm ?? null,
                              waist_cm: b.waistCm ?? null,
                              arm_cm: b.armCm ?? null,
                              updated_at: new Date().toISOString(),
                            },
                          });
                        }
                      });
                      s.customExercises.forEach((ce) => {
                        if (!cloudExIds.has(ce.id)) {
                          q = enqueueItem(q, {
                            table: 'custom_exercises',
                            op: 'upsert',
                            recordId: ce.id,
                            payload: {
                              id: ce.id,
                              split_id: ce.splitId,
                              day_index: ce.dayIndex,
                              name: ce.name,
                              sets: ce.sets,
                              reps: ce.reps,
                              updated_at: new Date().toISOString(),
                            },
                          });
                        }
                      });
                    }
                  }
                  migrationQueue = q;

                  return {
                    profile: nextProfile,
                    workouts: mergeById(s.workouts, cloud.workouts).sort((a, b) => b.ts - a.ts),
                    meals: mergeById(s.meals, cloud.meals),
                    customFoods: mergeById(s.customFoods, cloud.customFoods),
                    bodyLogs: mergeById(s.bodyLogs, cloud.bodyLogs).sort((a, b) =>
                      a.dateISO.localeCompare(b.dateISO)
                    ),
                    exerciseBests: { ...s.exerciseBests, ...cloud.exerciseBests },
                    customExercises: mergeById(s.customExercises, cloud.customExercises),
                    coachLibraryExercises: mergeById(
                      s.coachLibraryExercises,
                      cloud.coachLibraryExercises
                    ),
                    clients:
                      cloud.clients.length > 0 ? mergeById(s.clients, cloud.clients) : s.clients,
                    coachMessages: mergeById(s.coachMessages, cloud.coachMessages).sort(
                      (a, b) => a.createdAt - b.createdAt
                    ),
                    coachAssignments: mergeById(s.coachAssignments, cloud.coachAssignments),
                    photos: cloud.photos.length > 0 ? mergeById(s.photos, cloud.photos) : s.photos,
                    hasCompletedOnboarding:
                      s.hasCompletedOnboarding ||
                      cloud.workouts.length > 0 ||
                      cloud.meals.length > 0 ||
                      cloud.bodyLogs.length > 1,
                    syncQueue: q,
                    migratedUserIds: alreadyMigrated ? s.migratedUserIds : [...s.migratedUserIds, user.id],
                    lastOwnerUserId: user.id,
                    syncStatus: 'synced',
                    lastSyncedAt: Date.now(),
                  };
                });
                if (migrationQueue.length > 0) {
                  await get().syncNow();
                }
              }
            } catch {
              set({ syncStatus: 'error' });
            }
          }
        },

        signOut: async () => {
          await signOutUser();
          set({
            authUser: null,
            authMode: 'signed_out',
            syncStatus: 'local_only',
            tab: 'home',
          });
        },

        syncNow: async () => {
          const s = get();
          if (s.authMode !== 'authenticated' || !s.authUser || !isSupabaseConfigured) {
            set({ syncStatus: 'local_only' });
            return;
          }
          if (!navigator.onLine) {
            set({ syncStatus: 'offline' });
            return;
          }
          if (s.syncQueue.length === 0) {
            set({ syncStatus: 'synced', lastSyncedAt: Date.now() });
            return;
          }

          set({ syncStatus: 'syncing' });
          const res = await flushSyncQueue(s.authUser.id, s.syncQueue);
          set({
            syncQueue: res.remaining,
            syncStatus: res.error ? (res.error === 'offline' ? 'offline' : 'error') : 'synced',
            lastSyncedAt: res.error ? s.lastSyncedAt : Date.now(),
          });
        },

        toggleLang: () => {
          set((s) => {
            const nextLang: Language = s.profile.lang === 'ar' ? 'en' : 'ar';
            const nextProfile = { ...s.profile, lang: nextLang };
            const nextQueue =
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'profiles',
                    op: 'upsert',
                    recordId: s.authUser.id,
                    payload: profileToDbRow(s.authUser.id, nextProfile),
                  })
                : s.syncQueue;
            return { profile: nextProfile, syncQueue: nextQueue };
          });
          triggerSync();
        },

        toggleTheme: () => {
          set((s) => {
            const nextProfile = { ...s.profile, darkTheme: !s.profile.darkTheme };
            const nextQueue =
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'profiles',
                    op: 'upsert',
                    recordId: s.authUser.id,
                    payload: profileToDbRow(s.authUser.id, nextProfile),
                  })
                : s.syncQueue;
            return { profile: nextProfile, syncQueue: nextQueue };
          });
          triggerSync();
        },

        updateProfile: (patch, recalcMacros = false) => {
          set((s) => {
            const merged = { ...s.profile, ...patch };
            if (recalcMacros) {
              const m = calculateMifflinMacros(merged);
              merged.targetKcal = m.kcal;
              merged.targetProtein = m.protein;
              merged.targetCarbs = m.carbs;
              merged.targetFat = m.fat;
            }
            const nextAuthUser =
              s.authUser && patch.role ? { ...s.authUser, role: patch.role } : s.authUser;
            const nextQueue =
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'profiles',
                    op: 'upsert',
                    recordId: s.authUser.id,
                    payload: profileToDbRow(s.authUser.id, merged),
                  })
                : s.syncQueue;
            return { profile: merged, authUser: nextAuthUser, syncQueue: nextQueue };
          });
          triggerSync();
        },

        addWater: (delta) => {
          set((s) => {
            const today = todayISO();
            const current = s.profile.waterDate === today ? s.profile.waterCups : 0;
            const nextProfile = {
              ...s.profile,
              waterCups: Math.max(0, Math.min(16, current + delta)),
              waterDate: today,
            };
            const nextQueue =
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'profiles',
                    op: 'upsert',
                    recordId: s.authUser.id,
                    payload: profileToDbRow(s.authUser.id, nextProfile),
                  })
                : s.syncQueue;
            return { profile: nextProfile, syncQueue: nextQueue };
          });
          triggerSync();
        },

        setSelectedDayIdx: (idx) => set({ selectedDayIdx: idx }),

        setDefaultRestSec: (sec) => set({ defaultRestSec: Math.max(15, Math.min(300, sec)) }),

        adjustExerciseSetCount: (slotKey, defaultSets, delta) =>
          set((s) => {
            const cur = s.setCountOverrides[slotKey] ?? defaultSets;
            const next = Math.max(1, Math.min(10, cur + delta));
            return {
              setCountOverrides: { ...s.setCountOverrides, [slotKey]: next },
            };
          }),

        removeSetWithUndo: (slotKey, defaultSets, setIdx, deletedMsg, undoLabel) => {
          const prevState = get();
          const curCount = prevState.setCountOverrides[slotKey] ?? defaultSets;
          if (curCount <= 1) return;

          const snapshotSets: Record<string, SetEntryState | undefined> = {};
          for (let i = 0; i < curCount; i++) {
            snapshotSets[`${slotKey}_${i}`] = prevState.activeSets[`${slotKey}_${i}`];
          }
          const hadOverride = Object.prototype.hasOwnProperty.call(
            prevState.setCountOverrides,
            slotKey
          );
          const prevOverrideVal = prevState.setCountOverrides[slotKey];

          set((s) => {
            const nextActive = { ...s.activeSets };
            for (let i = setIdx; i < curCount - 1; i++) {
              const nextItem = nextActive[`${slotKey}_${i + 1}`];
              if (nextItem) {
                nextActive[`${slotKey}_${i}`] = nextItem;
              } else {
                delete nextActive[`${slotKey}_${i}`];
              }
            }
            delete nextActive[`${slotKey}_${curCount - 1}`];
            return {
              setCountOverrides: { ...s.setCountOverrides, [slotKey]: curCount - 1 },
              activeSets: nextActive,
              undoToast: {
                id: `undo_${Date.now()}`,
                message: deletedMsg,
                undoLabel,
                onUndo: () => {
                  set((cur) => {
                    const restoredActive = { ...cur.activeSets };
                    Object.entries(snapshotSets).forEach(([k, val]) => {
                      if (val) restoredActive[k] = val;
                      else delete restoredActive[k];
                    });
                    const restoredOverrides = { ...cur.setCountOverrides };
                    if (hadOverride) restoredOverrides[slotKey] = prevOverrideVal;
                    else delete restoredOverrides[slotKey];
                    return {
                      activeSets: restoredActive,
                      setCountOverrides: restoredOverrides,
                      undoToast: null,
                    };
                  });
                },
              },
            };
          });
        },

        swapSessionExercise: (slotKey, altId) =>
          set((s) => ({
            sessionSwaps: { ...s.sessionSwaps, [slotKey]: altId },
          })),

        autoFillFromPrevious: (splitId, dayIdx, items) =>
          set((s) => {
            const nextSets = { ...s.activeSets };
            items.forEach((item) => {
              const best = s.exerciseBests[item.resolvedId];
              for (let i = 0; i < item.sets; i++) {
                const key = `${splitId}_${dayIdx}_${item.slotId}_${i}`;
                if (nextSets[key]?.completed) continue;
                const histSet = best?.lastSets?.[i];
                const w = histSet
                  ? String(histSet.weightKg)
                  : best
                    ? String(best.bestWeight)
                    : nextSets[key]?.weight ?? '';
                const r = histSet
                  ? String(histSet.reps)
                  : best
                    ? String(best.bestReps)
                    : item.defaultReps;
                nextSets[key] = { weight: w, reps: r, completed: false };
              }
            });
            return {
              workoutStartMs: s.workoutStartMs ?? Date.now(),
              activeSets: nextSets,
            };
          }),

        repeatWorkoutWeights: (splitId, dayIdx, session) =>
          set((s) => {
            const nextSets = { ...s.activeSets };
            (session.exercises ?? []).forEach((ex) => {
              ex.sets.forEach((st, idx) => {
                const key = `${splitId}_${dayIdx}_${ex.exerciseId}_${idx}`;
                nextSets[key] = {
                  weight: String(st.weightKg),
                  reps: String(st.reps),
                  completed: false,
                };
              });
            });
            return {
              tab: 'plan',
              selectedDayIdx: dayIdx,
              workoutStartMs: Date.now(),
              activeSets: nextSets,
            };
          }),

        updateSetEntry: (key, patch) =>
          set((s) => {
            const prev = s.activeSets[key] ?? { weight: '', reps: '10', completed: false };
            return {
              workoutStartMs: s.workoutStartMs ?? Date.now(),
              activeSets: { ...s.activeSets, [key]: { ...prev, ...patch } },
            };
          }),

        updateExerciseBest: (exerciseId, weight, reps) => {
          if (weight <= 0 || reps <= 0) return false;
          const e1rm = weight * (1 + reps / 30);
          const prev = get().exerciseBests[exerciseId];
          if (!prev || e1rm > prev.e1rm) {
            set((s) => {
              const best: ExerciseBest = {
                bestWeight: weight,
                bestReps: reps,
                e1rm,
                lastSets: prev?.lastSets,
              };
              const recordId = `${s.authUser?.id ?? 'local'}_${exerciseId}`;
              const nextQueue =
                s.authMode === 'authenticated' && s.authUser
                  ? enqueueItem(s.syncQueue, {
                      table: 'exercise_bests',
                      op: 'upsert',
                      recordId,
                      payload: {
                        id: recordId,
                        exercise_id: exerciseId,
                        best_weight: weight,
                        best_reps: reps,
                        e1rm,
                        updated_at: new Date().toISOString(),
                      },
                    })
                  : s.syncQueue;
              return {
                exerciseBests: { ...s.exerciseBests, [exerciseId]: best },
                syncQueue: nextQueue,
              };
            });
            triggerSync();
            return true;
          }
          return false;
        },

        addCustomExercise: (ex) => {
          const item: CustomExercise = { ...ex, id: `cust_${Date.now()}` };
          set((s) => ({
            customExercises: [...s.customExercises, item],
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'custom_exercises',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      split_id: item.splitId,
                      day_index: item.dayIndex,
                      name: item.name,
                      sets: item.sets,
                      reps: item.reps,
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        deleteCustomExercise: (id) => {
          set((s) => ({
            customExercises: s.customExercises.filter((c) => c.id !== id),
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'custom_exercises',
                    op: 'delete',
                    recordId: id,
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        addLibraryExerciseToDay: (ex, splitId, dayIndex, sets = 3, reps = '10-12') => {
          const item: CustomExercise = {
            id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            splitId,
            dayIndex,
            name: get().profile.lang === 'ar' ? ex.name_ar : ex.name_en,
            sets,
            reps,
            libraryId: ex.id,
          };
          set((s) => ({
            customExercises: [...s.customExercises, item],
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'custom_exercises',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      split_id: item.splitId,
                      day_index: item.dayIndex,
                      name: item.name,
                      sets: item.sets,
                      reps: item.reps,
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        addCoachLibraryExercise: (exInput) => {
          const s = get();
          const nowIso = new Date().toISOString();
          const item: Exercise = {
            ...exInput,
            id: `coach_ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            image_url:
              exInput.image_url?.trim() ||
              buildAmainoExerciseImage(exInput.muscle_group, exInput.equipment, true),
            is_custom: true,
            coach_id: s.authUser?.id ?? 'local_coach',
            assigned_client_ids: exInput.assigned_client_ids ?? [],
            created_at: nowIso,
          };
          set((prev) => ({
            coachLibraryExercises: [item, ...prev.coachLibraryExercises],
            syncQueue:
              prev.authMode === 'authenticated' && prev.authUser
                ? enqueueItem(prev.syncQueue, {
                    table: 'exercises',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      name_en: item.name_en,
                      name_ar: item.name_ar,
                      muscle_group: item.muscle_group,
                      secondary_muscles: item.secondary_muscles,
                      equipment: item.equipment,
                      difficulty: item.difficulty,
                      image_url: item.image_url,
                      short_video_url: item.short_video_url ?? null,
                      execution_steps: item.execution_steps,
                      form_cues: item.form_cues,
                      is_custom: true,
                      coach_id: prev.authUser.id,
                      assigned_client_ids: item.assigned_client_ids ?? [],
                      updated_at: nowIso,
                    },
                  })
                : prev.syncQueue,
          }));
          triggerSync();
          return item;
        },

        updateCoachLibraryExercise: (id, patch) => {
          set((s) => {
            let updated: Exercise | null = null;
            const coachLibraryExercises = s.coachLibraryExercises.map((ex) => {
              if (ex.id !== id) return ex;
              const nextMuscle = patch.muscle_group ?? ex.muscle_group;
              const nextEquip = patch.equipment ?? ex.equipment;
              updated = {
                ...ex,
                ...patch,
                image_url:
                  patch.image_url !== undefined
                    ? patch.image_url.trim() || buildAmainoExerciseImage(nextMuscle, nextEquip, true)
                    : ex.image_url || buildAmainoExerciseImage(nextMuscle, nextEquip, true),
              };
              return updated;
            });
            const nextQueue =
              updated && s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'exercises',
                    op: 'upsert',
                    recordId: id,
                    payload: {
                      id: updated.id,
                      name_en: updated.name_en,
                      name_ar: updated.name_ar,
                      muscle_group: updated.muscle_group,
                      secondary_muscles: updated.secondary_muscles,
                      equipment: updated.equipment,
                      difficulty: updated.difficulty,
                      image_url: updated.image_url,
                      short_video_url: updated.short_video_url ?? null,
                      execution_steps: updated.execution_steps,
                      form_cues: updated.form_cues,
                      is_custom: true,
                      coach_id: s.authUser.id,
                      assigned_client_ids: updated.assigned_client_ids ?? [],
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue;
            return { coachLibraryExercises, syncQueue: nextQueue };
          });
          triggerSync();
        },

        deleteCoachLibraryExercise: (id) => {
          set((s) => ({
            coachLibraryExercises: s.coachLibraryExercises.filter((ex) => ex.id !== id),
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'exercises',
                    op: 'delete',
                    recordId: id,
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        assignCoachExerciseToClient: (exerciseId, clientId) => {
          const s = get();
          const ex = s.coachLibraryExercises.find((e) => e.id === exerciseId);
          if (!ex) return;
          const existing = ex.assigned_client_ids ?? [];
          const nextAssigned = existing.includes(clientId) ? existing : [...existing, clientId];
          get().updateCoachLibraryExercise(exerciseId, { assigned_client_ids: nextAssigned });
          const exLabel = s.profile.lang === 'ar' ? ex.name_ar : ex.name_en;
          const noteText =
            s.profile.lang === 'ar'
              ? `أضاف لك الكابتن تمريناً خاصاً جديداً: ${exLabel} (${ex.muscle_group} • ${ex.equipment})`
              : `Coach assigned a custom exercise: ${exLabel} (${ex.muscle_group} • ${ex.equipment})`;
          get().sendCoachMessage(clientId, noteText, 'coach');
        },

        logWorkoutSession: (session, clearPrefix) => {
          const item: WorkoutSession = { ...session, id: `w_${Date.now()}` };
          set((s) => {
            const nextSets = { ...s.activeSets };
            Object.keys(nextSets).forEach((k) => {
              if (k.startsWith(clearPrefix)) delete nextSets[k];
            });
            const nextBests = { ...s.exerciseBests };
            (session.exercises ?? []).forEach((ex) => {
              if (ex.sets.length === 0) return;
              const curBest = nextBests[ex.exerciseId];
              const maxSet = ex.sets.reduce((best, st) => {
                const e1rm = st.weightKg * (1 + st.reps / 30);
                return e1rm > best.e1rm ? { w: st.weightKg, r: st.reps, e1rm } : best;
              }, { w: curBest?.bestWeight ?? 0, r: curBest?.bestReps ?? 0, e1rm: curBest?.e1rm ?? 0 });
              nextBests[ex.exerciseId] = {
                bestWeight: maxSet.w,
                bestReps: maxSet.r,
                e1rm: maxSet.e1rm,
                lastSets: ex.sets,
              };
            });

            return {
              workouts: [item, ...s.workouts],
              activeSets: nextSets,
              exerciseBests: nextBests,
              workoutStartMs: null,
              setCountOverrides: {},
              sessionSwaps: {},
              syncQueue:
                s.authMode === 'authenticated'
                  ? enqueueItem(s.syncQueue, {
                      table: 'workout_sessions',
                      op: 'upsert',
                      recordId: item.id,
                      payload: {
                        id: item.id,
                        ts: item.ts,
                        date_iso: item.dateISO,
                        day_name: item.dayName,
                        split_id: item.splitId,
                        completed_sets: item.completedSets,
                        total_volume: item.totalVolume,
                        duration_sec: item.durationSec,
                        muscles: item.muscles,
                        exercise_logs: item.exercises ?? [],
                        updated_at: new Date().toISOString(),
                      },
                    })
                  : s.syncQueue,
            };
          });
          triggerSync();
        },

        addMeal: (meal) => {
          const item: MealLog = {
            ...meal,
            id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            dateISO: meal.dateISO ?? todayISO(),
            mealType: meal.mealType ?? 'lunch',
            servings: meal.servings ?? 1,
          };
          set((s) => ({
            meals: [item, ...s.meals],
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'meal_logs',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      date_iso: item.dateISO,
                      name: item.name,
                      cal: item.cal,
                      protein: item.protein,
                      carbs: item.carbs,
                      fat: item.fat,
                      meal_type: item.mealType ?? 'lunch',
                      servings: item.servings ?? 1,
                      barcode: item.barcode ?? '',
                      source: item.source,
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        deleteMeal: (id) => {
          set((s) => ({
            meals: s.meals.filter((m) => m.id !== id),
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'meal_logs',
                    op: 'delete',
                    recordId: id,
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        addCustomFood: (food) => {
          const item: CustomFoodItem = {
            ...food,
            id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: Date.now(),
          };
          set((s) => ({
            customFoods: [item, ...s.customFoods],
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'custom_foods',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      name_ar: item.nameAr,
                      name_en: item.nameEn ?? '',
                      serving_label: item.servingLabel,
                      cal: item.cal,
                      protein: item.protein,
                      carbs: item.carbs,
                      fat: item.fat,
                      cost_egp: item.costEgp,
                      barcode: item.barcode ?? '',
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue,
          }));
          triggerSync();
          return item;
        },

        deleteCustomFood: (id) => {
          set((s) => ({
            customFoods: s.customFoods.filter((cf) => cf.id !== id),
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'custom_foods',
                    op: 'delete',
                    recordId: id,
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        applyCoachNutritionTarget: (assignmentId) => {
          const s = get();
          const target = assignmentId
            ? s.coachAssignments.find((a) => a.id === assignmentId)
            : s.coachAssignments[0];
          if (!target) return;
          get().updateProfile({
            splitId: target.splitId,
            targetKcal: target.targetKcal,
            targetProtein: target.targetProtein,
            targetCarbs: target.targetCarbs,
            targetFat: target.targetFat,
          });
        },

        runBudgetOptimizer: (budget, currency) =>
          set((s) => ({
            budgetInput: budget,
            budgetCurrency: currency,
            lastBudgetPlan: optimizeBudgetMeals(budget, currency, s.profile.targetKcal),
          })),

        logBudgetPlan: () => {
          const plan = get().lastBudgetPlan;
          if (!plan) return;
          const isAr = get().profile.lang === 'ar';
          plan.items.forEach((item) => {
            get().addMeal({
              name: isAr ? item.ar : item.en,
              cal: item.cal,
              protein: item.protein,
              carbs: item.carbs,
              fat: item.fat,
              source: 'budget',
            });
          });
        },

        addBodyLog: (log) => {
          const item: BodyLog = { ...log, id: `b_${Date.now()}`, dateISO: todayISO() };
          set((s) => {
            const nextProfile = { ...s.profile, weightKg: log.weightKg };
            let nextQueue = s.syncQueue;
            if (s.authMode === 'authenticated' && s.authUser) {
              nextQueue = enqueueItem(nextQueue, {
                table: 'body_logs',
                op: 'upsert',
                recordId: item.id,
                payload: {
                  id: item.id,
                  date_iso: item.dateISO,
                  weight_kg: item.weightKg,
                  chest_cm: item.chestCm ?? null,
                  waist_cm: item.waistCm ?? null,
                  arm_cm: item.armCm ?? null,
                  updated_at: new Date().toISOString(),
                },
              });
              nextQueue = enqueueItem(nextQueue, {
                table: 'profiles',
                op: 'upsert',
                recordId: s.authUser.id,
                payload: profileToDbRow(s.authUser.id, nextProfile),
              });
            }
            return {
              bodyLogs: [...s.bodyLogs, item],
              profile: nextProfile,
              syncQueue: nextQueue,
            };
          });
          triggerSync();
        },

        addPhoto: (dataUrl) => {
          const item: ProgressPhoto = { id: `ph_${Date.now()}`, dateISO: todayISO(), dataUrl };
          set((s) => ({
            photos: [...s.photos, item],
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'progress_photos',
                    op: 'upsert',
                    recordId: item.id,
                    payload: {
                      id: item.id,
                      date_iso: item.dateISO,
                      public_url: dataUrl.length < 45000 ? dataUrl : '',
                      storage_path: `local/${item.id}`,
                      updated_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        addCoachClient: (clientInput) => {
          const w = clientInput.currentWeightKg ?? 75;
          const kcal = clientInput.targetKcal || 2500;
          const item: CoachClient = {
            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: clientInput.name,
            email: clientInput.email,
            status: 'active',
            goal: clientInput.goal ?? 'bulk',
            targetKcal: kcal,
            targetProtein: Math.round(w * 2),
            targetFat: Math.round((kcal * 0.25) / 9),
            targetCarbs: Math.max(50, Math.round((kcal - w * 8 - kcal * 0.25) / 4)),
            splitId: clientInput.splitId,
            notes: clientInput.notes,
            tags: clientInput.tags ?? [],
            workoutDoneToday: false,
            mealsLoggedToday: false,
            todayKcalLogged: 0,
            streakDays: 0,
            lastCheckInISO: todayISO(),
            currentWeightKg: w,
            startWeightKg: w,
            weightHistory: [{ dateISO: todayISO(), weightKg: w }],
          };
          set((s) => ({
            clients: [item, ...s.clients],
            syncQueue:
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'coach_clients',
                    op: 'upsert',
                    recordId: item.id,
                    payload: clientToDbRow(s.authUser.id, item),
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        updateCoachClient: (id, patch) => {
          set((s) => {
            let updatedClient: CoachClient | null = null;
            const clients = s.clients.map((c) => {
              if (c.id !== id) return c;
              updatedClient = { ...c, ...patch };
              return updatedClient;
            });
            const nextQueue =
              updatedClient && s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'coach_clients',
                    op: 'upsert',
                    recordId: id,
                    payload: clientToDbRow(s.authUser.id, updatedClient),
                  })
                : s.syncQueue;
            return { clients, syncQueue: nextQueue };
          });
          triggerSync();
        },

        deleteCoachClient: (id) => {
          set((s) => ({
            clients: s.clients.filter((c) => c.id !== id),
            syncQueue:
              s.authMode === 'authenticated'
                ? enqueueItem(s.syncQueue, {
                    table: 'coach_clients',
                    op: 'delete',
                    recordId: id,
                  })
                : s.syncQueue,
          }));
          triggerSync();
        },

        assignProgramToClient: (clientId, payload) => {
          const client = get().clients.find((c) => c.id === clientId);
          if (!client) return;

          const assignment: CoachAssignment = {
            id: `asg_${Date.now()}`,
            clientId,
            traineeId: client.traineeId,
            ...payload,
            createdAt: Date.now(),
          };

          const msgText =
            get().profile.lang === 'ar'
              ? `تم تحديث خطتك: جدول (${payload.splitId}) • ${payload.targetKcal} سعرة (${payload.targetProtein}P / ${payload.targetCarbs}C / ${payload.targetFat}F)${payload.notes ? `\nملاحظة: ${payload.notes}` : ''}`
              : `Plan Updated: Split (${payload.splitId}) • ${payload.targetKcal} kcal (${payload.targetProtein}P / ${payload.targetCarbs}C / ${payload.targetFat}F)${payload.notes ? `\nNote: ${payload.notes}` : ''}`;

          set((s) => {
            const updatedClient: CoachClient = {
              ...client,
              splitId: payload.splitId,
              targetKcal: payload.targetKcal,
              targetProtein: payload.targetProtein,
              targetCarbs: payload.targetCarbs,
              targetFat: payload.targetFat,
              notes: payload.notes,
            };
            const clients = s.clients.map((c) => (c.id === clientId ? updatedClient : c));

            const msg: CoachMessage = {
              id: `cm_${Date.now()}`,
              clientId,
              traineeId: client.traineeId,
              senderRole: 'coach',
              senderName: s.profile.name || 'Coach',
              text: msgText,
              createdAt: Date.now(),
              dateISO: todayISO(),
              read: false,
            };

            let nextQueue = s.syncQueue;
            if (s.authMode === 'authenticated' && s.authUser) {
              nextQueue = enqueueItem(nextQueue, {
                table: 'coach_clients',
                op: 'upsert',
                recordId: clientId,
                payload: clientToDbRow(s.authUser.id, updatedClient),
              });
              nextQueue = enqueueItem(nextQueue, {
                table: 'coach_assignments',
                op: 'upsert',
                recordId: assignment.id,
                payload: {
                  id: assignment.id,
                  trainee_id: client.traineeId ?? null,
                  client_id: clientId,
                  split_id: payload.splitId,
                  target_kcal: payload.targetKcal,
                  target_protein: payload.targetProtein,
                  target_carbs: payload.targetCarbs,
                  target_fat: payload.targetFat,
                  notes: payload.notes,
                  created_at: new Date().toISOString(),
                },
              });
              nextQueue = enqueueItem(nextQueue, {
                table: 'coach_messages',
                op: 'upsert',
                recordId: msg.id,
                payload: {
                  id: msg.id,
                  coach_id: s.authUser.id,
                  trainee_id: client.traineeId ?? null,
                  client_id: clientId,
                  sender_role: 'coach',
                  sender_name: msg.senderName,
                  body: msg.text,
                  is_read: false,
                  created_at: new Date().toISOString(),
                },
              });
            }

            return {
              clients,
              coachAssignments: [assignment, ...s.coachAssignments],
              coachMessages: [...s.coachMessages, msg],
              syncQueue: nextQueue,
            };
          });
          triggerSync();
        },

        logClientCheckIn: (clientId, metrics) => {
          const client = get().clients.find((c) => c.id === clientId);
          if (!client) return;
          const updated: CoachClient = {
            ...client,
            currentWeightKg: metrics.weightKg,
            waistCm: metrics.waistCm ?? client.waistCm,
            chestCm: metrics.chestCm ?? client.chestCm,
            armCm: metrics.armCm ?? client.armCm,
            lastCheckInISO: todayISO(),
            weightHistory: [
              ...client.weightHistory,
              { dateISO: todayISO(), weightKg: metrics.weightKg, waistCm: metrics.waistCm },
            ],
          };
          get().updateCoachClient(clientId, updated);
        },

        sendCoachMessage: (clientId, text, senderRole = 'coach') => {
          const trimmed = text.trim();
          if (!trimmed) return;
          const client = get().clients.find((c) => c.id === clientId);
          set((s) => {
            const msg: CoachMessage = {
              id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              clientId,
              traineeId: client?.traineeId ?? (senderRole === 'trainee' ? s.authUser?.id : undefined),
              senderRole,
              senderName: s.profile.name || (senderRole === 'coach' ? 'Coach' : 'Trainee'),
              text: trimmed,
              createdAt: Date.now(),
              dateISO: todayISO(),
              read: senderRole === 'coach',
            };
            const nextQueue =
              s.authMode === 'authenticated' && s.authUser
                ? enqueueItem(s.syncQueue, {
                    table: 'coach_messages',
                    op: 'upsert',
                    recordId: msg.id,
                    payload: {
                      id: msg.id,
                      ...(senderRole === 'coach' ? { coach_id: s.authUser.id } : {}),
                      trainee_id: msg.traineeId ?? null,
                      client_id: clientId,
                      sender_role: senderRole,
                      sender_name: msg.senderName,
                      body: msg.text,
                      is_read: msg.read,
                      created_at: new Date().toISOString(),
                    },
                  })
                : s.syncQueue;
            return {
              coachMessages: [...s.coachMessages, msg],
              syncQueue: nextQueue,
            };
          });
          triggerSync();
        },

        markClientMessagesRead: (clientId) =>
          set((s) => ({
            coachMessages: s.coachMessages.map((m) =>
              m.clientId === clientId ? { ...m, read: true } : m
            ),
          })),

        bulkUpdateClients: (clientIds, opts) => {
          if (clientIds.length === 0) return;
          const idSet = new Set(clientIds);
          set((s) => {
            let nextQueue = s.syncQueue;
            const nextMsgs = [...s.coachMessages];
            const clients = s.clients.map((c) => {
              if (!idSet.has(c.id)) return c;
              const updated: CoachClient = {
                ...c,
                ...(opts.splitId ? { splitId: opts.splitId } : {}),
                ...(opts.status ? { status: opts.status } : {}),
              };
              if (s.authMode === 'authenticated' && s.authUser) {
                nextQueue = enqueueItem(nextQueue, {
                  table: 'coach_clients',
                  op: 'upsert',
                  recordId: c.id,
                  payload: clientToDbRow(s.authUser.id, updated),
                });
              }
              if (opts.broadcastMessage?.trim()) {
                const msg: CoachMessage = {
                  id: `cm_${Date.now()}_${c.id}_${Math.random().toString(36).slice(2, 4)}`,
                  clientId: c.id,
                  traineeId: c.traineeId,
                  senderRole: 'coach',
                  senderName: s.profile.name || 'Coach',
                  text: opts.broadcastMessage.trim(),
                  createdAt: Date.now(),
                  dateISO: todayISO(),
                  read: false,
                };
                nextMsgs.push(msg);
                if (s.authMode === 'authenticated' && s.authUser) {
                  nextQueue = enqueueItem(nextQueue, {
                    table: 'coach_messages',
                    op: 'upsert',
                    recordId: msg.id,
                    payload: {
                      id: msg.id,
                      coach_id: s.authUser.id,
                      trainee_id: c.traineeId ?? null,
                      client_id: c.id,
                      sender_role: 'coach',
                      sender_name: msg.senderName,
                      body: msg.text,
                      is_read: false,
                      created_at: new Date().toISOString(),
                    },
                  });
                }
              }
              return updated;
            });
            return { clients, coachMessages: nextMsgs, syncQueue: nextQueue };
          });
          triggerSync();
        },

        refreshClientTelemetry: async (clientId) => {
          const client = get().clients.find((c) => c.id === clientId);
          if (!client?.traineeId) return;
          const telemetry = await fetchLinkedTraineeTelemetry(client.traineeId);
          if (telemetry) {
            get().updateCoachClient(clientId, telemetry);
          }
        },

        applyCoachClient: (clientId) => {
          set((s) => {
            const c = s.clients.find((cl) => cl.id === clientId);
            if (!c) return s;
            return {
              selectedDayIdx: 0,
              profile: { ...s.profile, targetKcal: c.targetKcal, splitId: c.splitId },
            };
          });
        },

        appendChatMessage: (msg) =>
          set((s) => ({
            chat: [
              ...s.chat,
              { ...msg, id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}` },
            ],
          })),

        updateReminders: (patch) =>
          set((s) => ({
            reminders: { ...s.reminders, ...patch },
          })),

        markReminderSent: (key, stamp) =>
          set((s) => ({
            reminders: {
              ...s.reminders,
              lastSent: { ...s.reminders.lastSent, [key]: stamp },
            },
          })),

        dismissInstallBanner: () => set({ installBannerDismissed: true }),

        importState: (snapshot) =>
          set((s) => ({
            ...s,
            ...snapshot,
            profile: { ...s.profile, ...(snapshot.profile ?? {}) },
          })),
      };
    },
    {
      name: 'amaino_lab_web_store_v3',
      partialize: (state) => ({
        authMode: state.authMode,
        authUser: state.authUser,
        syncQueue: state.syncQueue,
        migratedUserIds: state.migratedUserIds,
        lastOwnerUserId: state.lastOwnerUserId,
        lastSyncedAt: state.lastSyncedAt,
        tab: state.tab,
        profile: state.profile,
        selectedDayIdx: state.selectedDayIdx,
        defaultRestSec: state.defaultRestSec,
        setCountOverrides: state.setCountOverrides,
        sessionSwaps: state.sessionSwaps,
        activeSets: state.activeSets,
        workouts: state.workouts,
        meals: state.meals,
        customFoods: state.customFoods,
        bodyLogs: state.bodyLogs,
        exerciseBests: state.exerciseBests,
        customExercises: state.customExercises,
        coachLibraryExercises: state.coachLibraryExercises,
        clients: state.clients,
        coachMessages: state.coachMessages,
        coachAssignments: state.coachAssignments,
        photos: state.photos,
        chat: state.chat,
        budgetInput: state.budgetInput,
        budgetCurrency: state.budgetCurrency,
        reminders: state.reminders,
        installBannerDismissed: state.installBannerDismissed,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<AppState> | undefined) ?? {};
        const hasPriorActivity =
          (persisted.workouts?.length ?? 0) > 0 || (persisted.meals?.length ?? 0) > 0;
        return {
          ...currentState,
          ...persisted,
          profile: {
            ...currentState.profile,
            ...(persisted.profile ?? {}),
          },
          hasCompletedOnboarding: Boolean(persisted.hasCompletedOnboarding || hasPriorActivity),
        };
      },
    }
  )
);

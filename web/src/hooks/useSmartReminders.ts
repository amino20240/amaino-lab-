import { useEffect } from 'react';
import { getDictionary } from '@/i18n';
import { showPwaNotification } from '@/services/pwaService';
import { useAppStore } from '@/stores/useAppStore';
import { todayISO } from '@/utils/calculations';

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
}

function isWithinQuietHours(nowMin: number, quietStart: string, quietEnd: string): boolean {
  const start = parseHHMM(quietStart);
  const end = parseHHMM(quietEnd);
  if (start === end) return false;
  if (start < end) {
    return nowMin >= start && nowMin < end;
  }
  return nowMin >= start || nowMin < end;
}

export function useSmartReminders(): void {
  const reminders = useAppStore((s) => s.reminders);
  const lang = useAppStore((s) => s.profile.lang);
  const waterCups = useAppStore((s) => s.profile.waterCups);
  const waterDate = useAppStore((s) => s.profile.waterDate);
  const workouts = useAppStore((s) => s.workouts);
  const meals = useAppStore((s) => s.meals);
  const markReminderSent = useAppStore((s) => s.markReminderSent);
  const showToast = useAppStore((s) => s.showToast);

  useEffect(() => {
    if (!reminders.enabled) return;

    const evaluateReminders = async () => {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      if (isWithinQuietHours(nowMin, reminders.quietStart, reminders.quietEnd)) {
        return;
      }

      const today = todayISO();
      const dict = getDictionary(lang);

      // 1. Smart Workout Reminder (only if no workout logged today)
      if (reminders.workoutEnabled) {
        const workedOutToday = workouts.some((w) => w.dateISO === today);
        const targetMin = parseHHMM(reminders.workoutTime);
        const alreadySent = reminders.lastSent.workout === today;

        if (!workedOutToday && !alreadySent && nowMin >= targetMin && nowMin <= targetMin + 90) {
          markReminderSent('workout', today);
          const sent = await showPwaNotification(
            dict.reminders.notifWorkoutTitle,
            dict.reminders.notifWorkoutBody,
            { tag: 'amaino-workout', url: '/?tab=plan' }
          );
          if (!sent) showToast(dict.reminders.notifWorkoutTitle);
        }
      }

      // 2. Smart Hydration Reminder (only if < 8 cups logged today)
      if (reminders.waterEnabled) {
        const todayCups = waterDate === today ? waterCups : 0;
        const lastWaterMs = Number(reminders.lastSent.water ?? 0);
        const intervalMs = Math.max(30, reminders.waterIntervalMin) * 60_000;

        if (todayCups < 8 && Date.now() - lastWaterMs >= intervalMs) {
          markReminderSent('water', String(Date.now()));
          const sent = await showPwaNotification(
            dict.reminders.notifWaterTitle,
            dict.reminders.notifWaterBody,
            { tag: 'amaino-water', url: '/?tab=home' }
          );
          if (!sent) showToast(dict.reminders.notifWaterTitle);
        }
      }

      // 3. Smart Meal Logging Reminder (checks configured windows if few meals logged)
      if (reminders.mealEnabled) {
        const todayMealsCount = meals.filter((m) => m.dateISO === today).length;
        for (let idx = 0; idx < reminders.mealTimes.length; idx++) {
          const slotTime = reminders.mealTimes[idx];
          const slotMin = parseHHMM(slotTime);
          const key = `meal_${slotTime}`;
          const alreadySent = reminders.lastSent[key] === today;

          if (!alreadySent && nowMin >= slotMin && nowMin <= slotMin + 60 && todayMealsCount <= idx) {
            markReminderSent(key, today);
            const sent = await showPwaNotification(
              dict.reminders.notifMealTitle,
              dict.reminders.notifMealBody,
              { tag: key, url: '/?tab=food' }
            );
            if (!sent) showToast(dict.reminders.notifMealTitle);
            break;
          }
        }
      }
    };

    void evaluateReminders();
    const timer = window.setInterval(() => {
      void evaluateReminders();
    }, 60_000);

    return () => window.clearInterval(timer);
  }, [reminders, lang, waterCups, waterDate, workouts, meals, markReminderSent, showToast]);
}

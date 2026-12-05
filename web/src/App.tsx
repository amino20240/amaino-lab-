import { useEffect, useRef, useState } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ProfileModal } from '@/components/common/ProfileModal';
import { BottomNav } from '@/components/layout/BottomNav';
import { SettingsSheetModal } from '@/components/layout/SettingsSheetModal';
import { Toast } from '@/components/layout/Toast';
import { TopBar } from '@/components/layout/TopBar';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { PwaInstallBanner } from '@/components/pwa/PwaInstallBanner';
import { RemindersModal } from '@/components/pwa/RemindersModal';
import { useI18n } from '@/hooks/useI18n';
import { useNetworkSync } from '@/hooks/useNetworkSync';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useSmartReminders } from '@/hooks/useSmartReminders';
import { AuthPage } from '@/pages/AuthPage';
import { CoachPage } from '@/pages/CoachPage';
import { CoachPortalPage } from '@/pages/CoachPortalPage';
import { FoodPage } from '@/pages/FoodPage';
import { HomePage } from '@/pages/HomePage';
import { PlanPage } from '@/pages/PlanPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { showPwaNotification } from '@/services/pwaService';
import { useAppStore } from '@/stores/useAppStore';
import type { TabId } from '@/types';
import { playBeep } from '@/utils/audio';
import {
  calculateMuscleRecovery,
  calculateReadinessScore,
  todayISO,
} from '@/utils/calculations';

const VALID_TABS: TabId[] = ['home', 'plan', 'food', 'coach', 'progress', 'portal'];

export function App() {
  const { t } = useI18n();
  useNetworkSync();
  useSmartReminders();

  const pwa = usePwaInstall();
  const authMode = useAppStore((s) => s.authMode);
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);
  const activeTab = useAppStore((s) => s.tab);
  const setTab = useAppStore((s) => s.setTab);
  const restStatus = useAppStore((s) => s.restStatus);
  const tickRestTimer = useAppStore((s) => s.tickRestTimer);
  const showToast = useAppStore((s) => s.showToast);

  const workouts = useAppStore((s) => s.workouts);
  const waterDate = useAppStore((s) => s.profile.waterDate);
  const waterCups = useAppStore((s) => s.profile.waterCups);

  const [profileOpen, setProfileOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const prevRestStatusRef = useRef(restStatus);

  const recovery = calculateMuscleRecovery(workouts);
  const streak = new Set(workouts.map((w) => w.dateISO)).size;
  const todayWater = waterDate === todayISO() ? waterCups : 0;
  const readiness = calculateReadinessScore(recovery, streak, todayWater);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--glow',
      readiness >= 75 ? '#FFE066' : '#F72585'
    );
  }, [readiness]);

  useEffect(() => {
    if (restStatus !== 'running') return undefined;
    const id = window.setInterval(() => {
      tickRestTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [restStatus, tickRestTimer]);

  useEffect(() => {
    if (prevRestStatusRef.current === 'running' && restStatus === 'done') {
      playBeep(960, 0.16);
      showToast(t.plan.restDone);
      void showPwaNotification('Amaino Lab', t.plan.restDone, {
        tag: 'amaino-rest-done',
        url: '/?tab=plan',
      });
    }
    prevRestStatusRef.current = restStatus;
  }, [restStatus, showToast, t.plan.restDone]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reqTab = params.get('tab') as TabId | null;
    if (reqTab && VALID_TABS.includes(reqTab)) {
      setTab(reqTab);
    }

    if ('serviceWorker' in navigator) {
      const handler = (event: MessageEvent) => {
        const data = event.data as { type?: string; url?: string } | undefined;
        if (data?.type === 'OPEN_TAB' && data.url) {
          const parsed = new URL(data.url, window.location.origin);
          const nextTab = parsed.searchParams.get('tab') as TabId | null;
          if (nextTab && VALID_TABS.includes(nextTab)) {
            setTab(nextTab);
          }
        }
      };
      navigator.serviceWorker.addEventListener('message', handler);
      return () => navigator.serviceWorker.removeEventListener('message', handler);
    }
    return undefined;
  }, [setTab]);

  if (authMode === 'signed_out') {
    return (
      <>
        <Toast />
        <AuthPage />
      </>
    );
  }

  if (!hasCompletedOnboarding) {
    return (
      <>
        <Toast />
        <OnboardingWizard />
      </>
    );
  }

  return (
    <>
      <Toast />
      <div className="app-shell">
        <TopBar onOpenSettings={() => setSettingsOpen(true)} />
        <PwaInstallBanner
          canInstall={pwa.canInstall}
          isInstalled={pwa.isInstalled}
          isIos={pwa.isIos}
          isOnline={pwa.isOnline}
          updateAvailable={pwa.updateAvailable}
          onInstall={pwa.promptInstall}
          onApplyUpdate={pwa.applyUpdate}
        />
        <main>
          {activeTab === 'home' && <HomePage />}
          {activeTab === 'plan' && <PlanPage />}
          {activeTab === 'food' && <FoodPage />}
          {activeTab === 'coach' && <CoachPage />}
          {activeTab === 'progress' && <ProgressPage />}
          {activeTab === 'portal' && (
            <ProtectedRoute allowedRoles={['coach']}>
              <CoachPortalPage />
            </ProtectedRoute>
          )}
        </main>
      </div>
      <BottomNav />
      <SettingsSheetModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenReminders={() => setRemindersOpen(true)}
      />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <RemindersModal
        open={remindersOpen}
        canInstall={pwa.canInstall}
        isInstalled={pwa.isInstalled}
        onInstall={pwa.promptInstall}
        onClose={() => setRemindersOpen(false)}
      />
    </>
  );
}

import {
  Activity,
  Bell,
  Cloud,
  CloudOff,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

interface TopBarProps {
  onOpenProfile: () => void;
  onOpenReminders: () => void;
}

export function TopBar({ onOpenProfile, onOpenReminders }: TopBarProps) {
  const { t } = useI18n();
  const darkTheme = useAppStore((s) => s.profile.darkTheme);
  const role = useAppStore((s) => s.profile.role);
  const authMode = useAppStore((s) => s.authMode);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const pendingCount = useAppStore((s) => s.syncQueue.length);

  const toggleLang = useAppStore((s) => s.toggleLang);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const syncNow = useAppStore((s) => s.syncNow);
  const signOut = useAppStore((s) => s.signOut);
  const showToast = useAppStore((s) => s.showToast);

  const renderSyncBadge = () => {
    if (authMode !== 'authenticated') {
      return (
        <span className="badge">
          <CloudOff size={12} />
          <span>{t.sync.localOnly}</span>
        </span>
      );
    }

    if (syncStatus === 'syncing') {
      return (
        <span className="badge warn">
          <RefreshCw size={12} />
          <span>{t.sync.syncing}</span>
        </span>
      );
    }

    if (syncStatus === 'offline') {
      return (
        <span className="badge warn">
          <CloudOff size={12} />
          <span>
            {t.sync.offline}
            {pendingCount > 0 ? ` (${pendingCount})` : ''}
          </span>
        </span>
      );
    }

    if (pendingCount > 0 || syncStatus === 'error') {
      return (
        <button
          type="button"
          className="badge err"
          style={{ cursor: 'pointer' }}
          onClick={() => {
            void syncNow().then(() => showToast(t.sync.syncSuccess));
          }}
        >
          <RefreshCw size={12} />
          <span>
            {t.sync.pending} ({pendingCount})
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        className="badge ok"
        style={{ cursor: 'pointer' }}
        onClick={() => {
          void syncNow().then(() => showToast(t.sync.syncSuccess));
        }}
      >
        <Cloud size={12} />
        <span>{t.sync.synced}</span>
      </button>
    );
  };

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-logo" aria-hidden="true">
          <Activity size={20} strokeWidth={2.4} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="brand-title">{t.appName}</span>
            <span className="badge">{role === 'coach' ? t.auth.roleCoach : t.auth.roleTrainee}</span>
            {renderSyncBadge()}
          </div>
          <div className="brand-sub">{t.subBanner}</div>
        </div>
      </div>

      <div className="top-actions">
        <button type="button" className="icon-btn" onClick={toggleLang}>
          <Globe size={14} />
          <span>{t.langToggle}</span>
        </button>
        <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
          {darkTheme ? <Sun size={14} /> : <Moon size={14} />}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenReminders}
          aria-label={t.reminders.btnLbl}
        >
          <Bell size={14} />
          <span>{t.reminders.btnLbl}</span>
        </button>
        <button type="button" className="icon-btn" onClick={onOpenProfile}>
          <Settings size={14} />
          <span>{t.profileBtn}</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => void signOut()}
          aria-label={t.auth.signOut}
          title={t.auth.signOut}
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  );
}

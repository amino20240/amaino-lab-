import {
  Bell,
  Cloud,
  CloudOff,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

interface SettingsSheetModalProps {
  open: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
  onOpenReminders: () => void;
}

export function SettingsSheetModal({
  open,
  onClose,
  onOpenProfile,
  onOpenReminders,
}: SettingsSheetModalProps) {
  const { lang, t, pick } = useI18n();
  const darkTheme = useAppStore((s) => s.profile.darkTheme);
  const role = useAppStore((s) => s.profile.role);
  const profileName = useAppStore((s) => s.profile.name);
  const authMode = useAppStore((s) => s.authMode);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const pendingCount = useAppStore((s) => s.syncQueue.length);

  const toggleLang = useAppStore((s) => s.toggleLang);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const syncNow = useAppStore((s) => s.syncNow);
  const signOut = useAppStore((s) => s.signOut);
  const showToast = useAppStore((s) => s.showToast);

  const renderSyncRow = () => {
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
          <X size={12} aria-hidden="true" />
          <RefreshCw size={12} aria-hidden="true" />
          <span>
            {syncStatus === 'error' ? t.sync.error : t.sync.pending}{' '}
            <bdi dir="ltr">({pendingCount})</bdi>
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
    <Modal
      open={open}
      title={pick('الإعدادات والحساب', 'Settings & Account')}
      onClose={onClose}
    >
      <div className="settings-sheet-grid">
        <div className="stat-box settings-account-card">
          <div className="settings-account-head">
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>
                {profileName || t.appName}
              </div>
              <div className="muted" style={{ marginTop: 2 }}>
                {t.subBanner}
              </div>
            </div>
            <span className="badge">
              <Shield size={12} />
              <span>{role === 'coach' ? t.auth.roleCoach : t.auth.roleTrainee}</span>
            </span>
          </div>

          <div className="settings-sync-row">
            {renderSyncRow()}
            {authMode === 'authenticated' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  void syncNow().then(() => showToast(t.sync.syncSuccess));
                }}
              >
                <RefreshCw size={13} />
                <span>{t.sync.syncNow}</span>
              </button>
            )}
          </div>
        </div>

        <div className="stat-box">
          <div className="settings-control-row">
            <span className="title-inline" style={{ fontWeight: 700, fontSize: 13 }}>
              <Globe size={15} />
              <span>{pick('اللغة', 'Language')}</span>
            </span>
            <div className="segmented-control" role="group" aria-label={pick('اللغة', 'Language')}>
              <button
                type="button"
                className={`segmented-btn ${lang === 'ar' ? 'active' : ''}`}
                onClick={() => {
                  if (lang !== 'ar') toggleLang();
                }}
              >
                العربية
              </button>
              <button
                type="button"
                className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => {
                  if (lang !== 'en') toggleLang();
                }}
              >
                EN
              </button>
            </div>
          </div>

          <div className="settings-control-row" style={{ marginTop: 10 }}>
            <span className="title-inline" style={{ fontWeight: 700, fontSize: 13 }}>
              {darkTheme ? <Moon size={15} /> : <Sun size={15} />}
              <span>{pick('المظهر', 'Appearance')}</span>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {darkTheme ? <Sun size={14} /> : <Moon size={14} />}
              <span>
                {darkTheme
                  ? pick('الوضع الفاتح (Sunrise)', 'Light Sunrise')
                  : pick('الوضع الداكن (Glass Sunset)', 'Dark Glass Sunset')}
              </span>
            </button>
          </div>
        </div>

        <div className="grid-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              onOpenReminders();
            }}
          >
            <Bell size={15} />
            <span>{t.reminders.btnLbl}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              onOpenProfile();
            }}
          >
            <User size={15} />
            <span>{t.profileBtn}</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          style={{ width: '100%' }}
          onClick={() => {
            onClose();
            void signOut();
          }}
        >
          <LogOut size={15} />
          <span>{t.auth.signOut}</span>
        </button>
      </div>
    </Modal>
  );
}

import { Activity, Settings } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

interface TopBarProps {
  onOpenSettings: () => void;
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const { t, pick } = useI18n();
  const profileName = useAppStore((s) => s.profile.name);
  const authMode = useAppStore((s) => s.authMode);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const pendingCount = useAppStore((s) => s.syncQueue.length);

  const getSyncDotState = (): { cls: string; label: string } => {
    if (authMode !== 'authenticated') {
      return { cls: 'local', label: t.sync.localOnly };
    }
    if (syncStatus === 'error') {
      return { cls: 'err', label: t.sync.error };
    }
    if (syncStatus === 'syncing' || syncStatus === 'offline' || pendingCount > 0) {
      return {
        cls: 'warn',
        label: syncStatus === 'offline' ? t.sync.offline : t.sync.syncing,
      };
    }
    return { cls: 'ok', label: t.sync.synced };
  };

  const dot = getSyncDotState();
  const greetingText = profileName
    ? `${t.appName} • ${profileName}`
    : t.appName;

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-logo" aria-hidden="true">
          <Activity size={18} strokeWidth={2.4} />
        </div>
        <span className="brand-title">{greetingText}</span>
      </div>

      <button
        type="button"
        className="topbar-account-btn"
        onClick={onOpenSettings}
        aria-label={`${pick('الإعدادات والحساب', 'Settings & Account')} (${dot.label})`}
        title={`${pick('الإعدادات والحساب', 'Settings & Account')} — ${dot.label}`}
      >
        <Settings size={18} />
        <span className={`sync-dot ${dot.cls}`} aria-hidden="true">
          {dot.cls === 'err' ? '×' : ''}
        </span>
      </button>
    </header>
  );
}

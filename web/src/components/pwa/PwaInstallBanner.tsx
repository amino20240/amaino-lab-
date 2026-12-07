import { Download, RefreshCw, Smartphone, Sparkles, WifiOff, X } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

interface PwaInstallBannerProps {
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  isOnline: boolean;
  updateAvailable: boolean;
  onInstall: () => Promise<boolean>;
  onApplyUpdate: () => void;
}

export function PwaInstallBanner({
  canInstall,
  isInstalled,
  isIos,
  isOnline,
  updateAvailable,
  onInstall,
  onApplyUpdate,
}: PwaInstallBannerProps) {
  const { t } = useI18n();
  const dismissed = useAppStore((s) => s.installBannerDismissed);
  const dismissInstallBanner = useAppStore((s) => s.dismissInstallBanner);

  const showInstallPrompt = !isInstalled && !dismissed && (canInstall || isIos);

  return (
    <>
      {!isOnline && (
        <div
          className="card"
          style={{
            borderColor: 'var(--amber)',
            background: 'rgba(255, 184, 107, 0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
          }}
        >
          <WifiOff size={18} style={{ color: 'var(--amber)', flexShrink: 0 }} />
          <div style={{ fontSize: 12, fontWeight: 700 }}>{t.pwa.offlineBanner}</div>
        </div>
      )}

      {updateAvailable && (
        <div
          className="card"
          style={{
            borderColor: 'var(--cyan)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} />
            <span>{t.pwa.updateReady}</span>
          </span>
          <button type="button" className="btn btn-sm" onClick={onApplyUpdate}>
            <RefreshCw size={14} />
            <span>{t.pwa.updateBtn}</span>
          </button>
        </div>
      )}

      {showInstallPrompt && (
        <div
          className="card"
          style={{
            borderColor: 'var(--primary)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Smartphone size={14} />
              <span>{t.pwa.installTitle}</span>
            </div>
            <div className="muted" style={{ marginTop: 2 }}>
              {canInstall ? t.pwa.installSub : t.pwa.iosHint}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {canInstall && (
              <button type="button" className="btn btn-sm" onClick={() => void onInstall()}>
                <Download size={14} />
                <span>{t.pwa.installBtn}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={dismissInstallBanner}
              aria-label={t.common.close}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

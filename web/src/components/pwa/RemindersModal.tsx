import { useState } from 'react';
import { Bell, Download, Droplets, Dumbbell, Send, Utensils } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showPwaNotification,
} from '@/services/pwaService';
import { useAppStore } from '@/stores/useAppStore';

interface RemindersModalProps {
  open: boolean;
  canInstall: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function RemindersModal({
  open,
  canInstall,
  isInstalled,
  onInstall,
  onClose,
}: RemindersModalProps) {
  const { t } = useI18n();
  const reminders = useAppStore((s) => s.reminders);
  const updateReminders = useAppStore((s) => s.updateReminders);
  const showToast = useAppStore((s) => s.showToast);

  const [perm, setPerm] = useState(getNotificationPermission);

  const handleRequestPerm = async () => {
    const next = await requestNotificationPermission();
    setPerm(next);
    if (next === 'granted') {
      updateReminders({ enabled: true });
    }
  };

  const handleTest = async () => {
    let curPerm = perm;
    if (curPerm === 'default') {
      curPerm = await requestNotificationPermission();
      setPerm(curPerm);
    }
    const ok = await showPwaNotification(
      t.reminders.notifWorkoutTitle,
      t.reminders.notifWorkoutBody,
      { tag: 'amaino-test' }
    );
    showToast(ok ? t.reminders.testSent : t.reminders.notifWorkoutTitle);
  };

  const permLabel =
    perm === 'granted'
      ? t.reminders.permGranted
      : perm === 'denied'
        ? t.reminders.permDenied
        : perm === 'unsupported'
          ? t.reminders.permUnsupported
          : t.reminders.permDefault;

  const permBadgeClass = perm === 'granted' ? 'ok' : perm === 'denied' ? 'err' : 'warn';

  return (
    <Modal
      open={open}
      title={
        <>
          <Bell size={16} />
          <span>{t.reminders.title}</span>
        </>
      }
      onClose={onClose}
    >
      <div
        className="stat-box"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700 }}>{t.reminders.permLbl}</div>
          <span className={`badge ${permBadgeClass}`} style={{ marginTop: 4 }}>
            {permLabel}
          </span>
        </div>
        {perm === 'default' && (
          <button type="button" className="btn btn-sm" onClick={() => void handleRequestPerm()}>
            <Bell size={14} />
            <span>{t.reminders.enablePermBtn}</span>
          </button>
        )}
      </div>

      <div className="stat-box" style={{ marginBottom: 10 }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <strong style={{ fontSize: 13 }}>{t.reminders.masterToggle}</strong>
          <input
            type="checkbox"
            checked={reminders.enabled}
            onChange={(e) => {
              const checked = e.target.checked;
              if (checked && perm === 'default') {
                void handleRequestPerm();
              }
              updateReminders({ enabled: checked });
            }}
          />
        </label>
      </div>

      <div className="stat-box" style={{ marginBottom: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Dumbbell size={14} />
            <span>{t.reminders.workoutLbl}</span>
          </span>
          <input
            type="checkbox"
            checked={reminders.workoutEnabled}
            onChange={(e) => updateReminders({ workoutEnabled: e.target.checked })}
          />
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <span className="muted">{t.reminders.workoutTimeLbl}</span>
          <input
            className="input"
            type="time"
            value={reminders.workoutTime}
            onChange={(e) => updateReminders({ workoutTime: e.target.value })}
            style={{ width: 130 }}
          />
        </div>
      </div>

      <div className="stat-box" style={{ marginBottom: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Droplets size={14} />
            <span>{t.reminders.waterLbl}</span>
          </span>
          <input
            type="checkbox"
            checked={reminders.waterEnabled}
            onChange={(e) => updateReminders({ waterEnabled: e.target.checked })}
          />
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <span className="muted">{t.reminders.waterEveryLbl}</span>
          <select
            className="input"
            value={reminders.waterIntervalMin}
            onChange={(e) => updateReminders({ waterIntervalMin: Number(e.target.value) })}
            style={{ width: 130 }}
          >
            <option value={60}>60 min</option>
            <option value={90}>90 min</option>
            <option value={120}>120 min</option>
            <option value={180}>180 min</option>
          </select>
        </div>
      </div>

      <div className="stat-box" style={{ marginBottom: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Utensils size={14} />
            <span>{t.reminders.mealLbl}</span>
          </span>
          <input
            type="checkbox"
            checked={reminders.mealEnabled}
            onChange={(e) => updateReminders({ mealEnabled: e.target.checked })}
          />
        </label>
        <div className="chip-row" style={{ marginTop: 6 }}>
          {reminders.mealTimes.map((mt) => (
            <span key={mt} className="badge">
              {mt}
            </span>
          ))}
        </div>
      </div>

      <div className="stat-box" style={{ marginBottom: 12 }}>
        <div className="field-label">{t.reminders.quietHoursLbl}</div>
        <div className="grid-2">
          <input
            className="input"
            type="time"
            value={reminders.quietStart}
            onChange={(e) => updateReminders({ quietStart: e.target.value })}
          />
          <input
            className="input"
            type="time"
            value={reminders.quietEnd}
            onChange={(e) => updateReminders({ quietEnd: e.target.value })}
          />
        </div>
      </div>

      <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => void handleTest()}>
        <Send size={14} />
        <span>{t.reminders.testBtn}</span>
      </button>

      <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="badge ok">{t.pwa.offlineReadyBadge}</span>
        {isInstalled ? (
          <span className="badge ok">{t.pwa.installedBadge}</span>
        ) : (
          canInstall && (
            <button type="button" className="btn btn-sm" onClick={() => void onInstall()}>
              <Download size={14} />
              <span>{t.pwa.installBtn}</span>
            </button>
          )
        )}
      </div>
    </Modal>
  );
}

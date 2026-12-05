import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { t } = useI18n();
  const role = useAppStore((s) => s.profile.role);
  const setTab = useAppStore((s) => s.setTab);

  if (!allowedRoles.includes(role)) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <ShieldAlert size={40} color="var(--amber)" />
        </div>
        <h3 style={{ margin: '0 0 8px 0' }}>{t.guard.restrictedTitle}</h3>
        <p className="muted" style={{ marginBottom: 16 }}>
          {t.guard.restrictedDesc}
        </p>
        <button type="button" className="btn" onClick={() => setTab('home')}>
          {t.guard.backHome}
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

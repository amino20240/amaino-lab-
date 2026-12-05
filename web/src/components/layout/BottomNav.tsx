import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Bot, Dumbbell, Home, TrendingUp, Users, Utensils } from 'lucide-react';
import { FloatingRestTimer } from '@/components/layout/FloatingRestTimer';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { TabId } from '@/types';

export function BottomNav() {
  const { t } = useI18n();
  const activeTab = useAppStore((s) => s.tab);
  const role = useAppStore((s) => s.profile.role);
  const setTab = useAppStore((s) => s.setTab);

  const [minimized, setMinimized] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const curr = window.scrollY || 0;
      const delta = curr - lastScrollY.current;
      if (curr < 48) {
        setMinimized(false);
      } else if (delta > 12) {
        setMinimized(true);
      } else if (delta < -10) {
        setMinimized(false);
      }
      lastScrollY.current = curr;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const primaryItems: { id: TabId; label: string; icon: ReactNode }[] = [
    { id: 'home', label: t.nav.home, icon: <Home size={19} /> },
    { id: 'plan', label: t.nav.plan, icon: <Dumbbell size={19} /> },
    { id: 'food', label: t.nav.food, icon: <Utensils size={19} /> },
    { id: 'progress', label: t.nav.progress, icon: <TrendingUp size={19} /> },
  ];

  return (
    <div className="floating-dock-wrap">
      <FloatingRestTimer />

      <div className="floating-nav-row">
        <nav className={`floating-pill ${minimized ? 'minimized' : ''}`} aria-label="Main Navigation">
          {primaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`floating-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
            >
              {item.icon}
              <span className="floating-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {role === 'coach' && (
          <button
            type="button"
            className={`floating-portal-btn ${activeTab === 'portal' ? 'active' : ''}`}
            onClick={() => setTab('portal')}
            aria-label={t.nav.portal}
            title={t.nav.portal}
          >
            <Users size={18} />
            {!minimized && <span className="floating-portal-label">{t.nav.portal}</span>}
          </button>
        )}

        <button
          type="button"
          className={`floating-ai-btn ${activeTab === 'coach' ? 'active' : ''} ${minimized ? 'minimized' : ''}`}
          onClick={() => setTab('coach')}
          aria-label={t.nav.coach}
          title={t.nav.coach}
        >
          <Bot size={22} />
        </button>
      </div>
    </div>
  );
}

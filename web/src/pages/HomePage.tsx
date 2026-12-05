import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Droplets,
  Dumbbell,
  Flame,
  GraduationCap,
  Play,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { RecoveryZone } from '@/types';
import {
  calculateEffectiveMacros,
  calculateMuscleRecovery,
  calculateReadinessScore,
  getSplitById,
  todayISO,
} from '@/utils/calculations';

function muscleColor(hours: number): string {
  if (hours < 24) return '#FFB86B';
  if (hours < 48) return '#8EE7FF';
  return '#FFE066';
}

export function HomePage() {
  const { t, isAr, pick } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const selectedDayIdx = useAppStore((s) => s.selectedDayIdx);
  const workouts = useAppStore((s) => s.workouts);
  const meals = useAppStore((s) => s.meals);
  const coachMessages = useAppStore((s) => s.coachMessages);
  const coachAssignments = useAppStore((s) => s.coachAssignments);
  const addWater = useAppStore((s) => s.addWater);
  const sendCoachMessage = useAppStore((s) => s.sendCoachMessage);
  const setTab = useAppStore((s) => s.setTab);
  const setQuickLaunchTarget = useAppStore((s) => s.setQuickLaunchTarget);
  const showToast = useAppStore((s) => s.showToast);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [replyText, setReplyText] = useState('');
  const [toolsExpanded, setToolsExpanded] = useState(
    () => workouts.length > 0 || meals.length > 0
  );

  const recovery = calculateMuscleRecovery(workouts);
  const streak = new Set(workouts.map((w) => w.dateISO)).size;
  const waterCups = profile.waterDate === todayISO() ? profile.waterCups : 0;
  const readiness = calculateReadinessScore(recovery, streak, waterCups);
  const totalVol = Math.round(workouts.reduce((sum, w) => sum + w.totalVolume, 0));

  const todayDate = todayISO();
  const todayMeals = meals.filter((m) => m.dateISO === todayDate);
  const todayKcal = Math.round(todayMeals.reduce((sum, m) => sum + m.cal, 0));
  const todayProtein = Math.round(todayMeals.reduce((sum, m) => sum + m.protein, 0));
  const todayCarbs = Math.round(todayMeals.reduce((sum, m) => sum + m.carbs, 0));
  const todayFat = Math.round(todayMeals.reduce((sum, m) => sum + m.fat, 0));

  const split = getSplitById(profile.splitId);
  const day = split.days[Math.min(selectedDayIdx, split.days.length - 1)];
  const eff = calculateEffectiveMacros(profile, day.heavy);
  const kcalPct = Math.min(100, Math.round((todayKcal / Math.max(1, eff.macros.kcal)) * 100));
  const remainingKcal = Math.max(0, eff.macros.kcal - todayKcal);

  const monthPrefix = todayDate.slice(0, 7);
  const monthWorkouts = workouts.filter((w) => w.dateISO.startsWith(monthPrefix)).length;
  const monthVol = Math.round(
    workouts
      .filter((w) => w.dateISO.startsWith(monthPrefix))
      .reduce((sum, w) => sum + w.totalVolume, 0)
  );

  useEffect(() => {
    if (!toolsExpanded) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isLight = document.body.classList.contains('light');
    const lineStroke = isLight ? '#F2570F' : '#FF6B35';
    const dotFill = isLight ? '#0E8FB5' : '#8EE7FF';
    const labelFill = isLight ? '#7A5668' : 'rgba(255, 247, 242, 0.72)';

    const mapX = (hr: number) =>
      isAr ? w - 15 - (hr / 23) * (w - 30) : (hr / 23) * (w - 30) + 15;

    ctx.strokeStyle = lineStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let hr = 0; hr <= 23; hr++) {
      const val = 0.45 + 0.42 * Math.sin(((hr - 7) / 14) * Math.PI);
      const x = mapX(hr);
      const y = h - 20 - Math.max(0.1, Math.min(0.95, val)) * (h - 40);
      if (hr === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const nowHr = new Date().getHours();
    const nx = mapX(nowHr);
    const nval = 0.45 + 0.42 * Math.sin(((nowHr - 7) / 14) * Math.PI);
    const ny = h - 20 - Math.max(0.1, Math.min(0.95, nval)) * (h - 40);
    ctx.fillStyle = dotFill;
    ctx.beginPath();
    ctx.arc(nx, ny, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = labelFill;
    ctx.font = '12px Inter, system-ui';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillText(t.home.peakWindow, isAr ? w - 16 : 16, 20);
  }, [isAr, profile.darkTheme, t.home.peakWindow, toolsExpanded]);

  const isRecoveryFocus = readiness < 80;
  const ringRadius = 10;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - readiness / 100);
  const muscleKeys: RecoveryZone[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'];

  const latestAssignment = coachAssignments[0];
  const recentCoachMsgs = coachMessages.slice(-4);
  const activeClientId = recentCoachMsgs[0]?.clientId ?? latestAssignment?.clientId ?? 'c1';

  const handleSendTraineeReply = () => {
    if (!replyText.trim()) return;
    sendCoachMessage(activeClientId, replyText.trim(), 'trainee');
    setReplyText('');
  };

  return (
    <div className="home-bento-grid">
      {/* CORE HERO TILE: Today's Workout 1-Tap Start + Remaining Calories */}
      <section className="bento-tile bento-hero">
        <div className="bento-hero-top">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Sparkles size={18} className="card-title-icon" />
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                {t.home.welcome} {profile.name}
              </h2>
            </div>
            <div className="muted" style={{ marginTop: 4 }}>
              {isRecoveryFocus ? t.home.recoveryDayPositive : `${t.home.todaySplitLbl}: ${pick(day.ar, day.en)}`}
            </div>
          </div>

          <span className="readiness-pill tabular-nums">
            <svg className="readiness-ring-svg" viewBox="0 0 28 28" aria-hidden="true">
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                fill="none"
                stroke="var(--outline)"
                strokeWidth="3"
              />
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                fill="none"
                stroke="var(--emerald)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span>
              {t.home.readiness}: <bdi dir="ltr">{readiness}%</bdi>
            </span>
          </span>
        </div>

        <div className="bento-hero-split">
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <div className="grid-2">
              <div className="stat-box">
                <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Flame size={13} color="var(--amber)" />
                  <span>{t.home.workouts}</span>
                </div>
                <div className="stat-val">{streak}</div>
              </div>

              <div className="stat-box">
                <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Dumbbell size={13} color="var(--cyan)" />
                  <span>{t.home.totalVolume}</span>
                </div>
                <div className="stat-val">{totalVol.toLocaleString()} kg</div>
              </div>
            </div>

            <button
              type="button"
              className="btn"
              style={{ width: '100%', minHeight: 54, fontSize: 15, borderRadius: 14 }}
              onClick={() => setTab('plan')}
            >
              <Play size={17} fill="currentColor" />
              <span>
                {t.home.startWorkout} — {pick(day.ar, day.en)}
              </span>
            </button>
          </div>

          <div className="bento-kcal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="stat-label">{t.home.remainingKcal}</span>
              <span className="badge tabular-nums">{eff.note}</span>
            </div>

            <div>
              <div className="kpi-big-num tabular-nums">
                {remainingKcal} <span style={{ fontSize: 14, color: 'var(--muted)' }}>kcal</span>
              </div>
              <div className="muted tabular-nums" style={{ marginTop: 2 }}>
                {t.home.todayKcal}: <bdi dir="ltr">{todayKcal} / {eff.macros.kcal}</bdi> ({kcalPct}%)
              </div>
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${kcalPct}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* CORE MEDIUM TILE 1: Daily Macros Split + Water Hydration */}
      <section className="bento-tile bento-span-8" style={{ gap: 12 }}>
        <div>
          <div className="card-title">
            <span className="card-title-inline">
              <Utensils size={16} className="card-title-icon" />
              <span>{t.home.macrosBreakdownTitle}</span>
            </span>
            <span className="muted tabular-nums">
              <bdi dir="ltr">{todayKcal} / {eff.macros.kcal} kcal</bdi>
            </span>
          </div>

          <div className="bento-macro-row">
            {[
              {
                label: t.home.proteinShort,
                val: todayProtein,
                target: eff.macros.protein,
                color: 'var(--emerald)',
              },
              {
                label: t.home.carbsShort,
                val: todayCarbs,
                target: eff.macros.carbs,
                color: 'var(--pink-soft)',
              },
              {
                label: t.home.fatShort,
                val: todayFat,
                target: eff.macros.fat,
                color: 'var(--amber)',
              },
            ].map((m) => {
              const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
              return (
                <div key={m.label} className="bento-macro-pill">
                  <div className="stat-label">{m.label}</div>
                  <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}>
                    <bdi dir="ltr">
                      {m.val}g <span className="muted">/ {m.target}g</span>
                    </bdi>
                  </div>
                  <div className="progress-track" style={{ marginTop: 6, height: 6 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: m.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="stat-box" style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="card-title-inline" style={{ fontSize: 13, fontWeight: 800 }}>
              <Droplets size={15} color="var(--cyan)" />
              <span>{t.home.hydrationTitle}</span>
            </span>
            <strong className="tabular-nums" style={{ fontSize: 13 }}>
              <bdi dir="ltr">{waterCups} / 8</bdi> {t.home.cups}
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn btn-secondary btn-sm tabular-nums" onClick={() => addWater(-1)}>
              -1
            </button>
            <div className="progress-track" style={{ flex: 1 }}>
              <div
                className="progress-fill hydration"
                style={{ width: `${Math.min(100, (waterCups / 8) * 100)}%` }}
              />
            </div>
            <button type="button" className="btn btn-sm tabular-nums" onClick={() => addWater(1)}>
              +1 {t.home.cup}
            </button>
          </div>
        </div>
      </section>

      {/* CORE MEDIUM TILE 2: Essential Quick Actions */}
      <section className="bento-tile bento-span-4">
        <div className="card-title">
          <span className="card-title-inline">
            <Zap size={16} className="card-title-icon" />
            <span>{t.home.quickActionsTitle}</span>
          </span>
        </div>
        <div className="bento-quick-grid">
          <button type="button" className="bento-quick-btn" onClick={() => setTab('food')}>
            <span className="card-title-inline">
              <Utensils size={16} color="var(--emerald)" />
              <span>{t.home.quickLogMeal}</span>
            </span>
            <ChevronRight size={16} color="var(--muted)" className="rtl-flip-icon" />
          </button>

          <button
            type="button"
            className="bento-quick-btn"
            onClick={() => {
              addWater(1);
              showToast(`${t.home.hydrationTitle}: ${Math.min(16, waterCups + 1)} / 8`);
            }}
          >
            <span className="card-title-inline">
              <Droplets size={16} color="var(--cyan)" />
              <span>{t.home.quickWater}</span>
            </span>
            <span className="badge info tabular-nums">
              <bdi dir="ltr">{waterCups}/8</bdi>
            </span>
          </button>

          <button type="button" className="bento-quick-btn" onClick={() => setTab('coach')}>
            <span className="card-title-inline">
              <Bot size={16} color="var(--primary-bright)" />
              <span>{t.home.quickAiCoach}</span>
            </span>
            <ChevronRight size={16} color="var(--muted)" className="rtl-flip-icon" />
          </button>
        </div>
      </section>

      {/* PROGRESSIVE DISCLOSURE: Collapsible Advanced Smart Tools */}
      <section className="bento-tile bento-span-12" style={{ gap: 14 }}>
        <button
          type="button"
          className="disclosure-toggle"
          onClick={() => setToolsExpanded((prev) => !prev)}
          aria-expanded={toolsExpanded}
        >
          <div style={{ textAlign: 'start' }}>
            <div className="card-title-inline" style={{ fontSize: 15, fontWeight: 800 }}>
              <SlidersHorizontal size={17} className="card-title-icon" />
              <span>{t.home.advancedToolsTitle}</span>
              <span className="badge info">{t.home.advancedToolsCount}</span>
            </div>
            <div className="muted" style={{ marginTop: 3 }}>
              {t.home.advancedToolsSub}
            </div>
          </div>
          <span className="disclosure-chevron">
            {toolsExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </span>
        </button>

        {toolsExpanded && (
          <div className="home-bento-grid" style={{ marginTop: 4 }}>
            {/* MediaPipe FormCam Quick Launcher */}
            <div className="bento-tile bento-span-6" style={{ background: 'var(--surface-var)', padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="onboarding-choice-icon">
                    <Camera size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{t.home.openFormCam}</div>
                    <div className="muted">{t.home.openFormCamDesc}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setQuickLaunchTarget('formcam');
                    setTab('plan');
                  }}
                >
                  <Play size={14} fill="currentColor" />
                </button>
              </div>
            </div>

            {/* Smart Budget Meal Optimizer Quick Launcher */}
            <div className="bento-tile bento-span-6" style={{ background: 'var(--surface-var)', padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="onboarding-choice-icon" style={{ color: 'var(--emerald)' }}>
                    <Wallet size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{t.home.openBudget}</div>
                    <div className="muted">{t.home.openBudgetDesc}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-emerald"
                  onClick={() => {
                    setQuickLaunchTarget('budget');
                    setTab('food');
                  }}
                >
                  <ChevronRight size={15} className="rtl-flip-icon" />
                </button>
              </div>
            </div>

            {/* 24h Bio-Rhythm Strength Curve */}
            <div className="bento-tile bento-span-6" style={{ background: 'var(--inner-bg)', padding: 14 }}>
              <div className="card-title">
                <span className="card-title-inline">
                  <Activity size={16} className="card-title-icon" />
                  <span>{t.home.bioTitle}</span>
                </span>
                <span className="muted tabular-nums">
                  <bdi dir="ltr">{new Date().getHours()}:00</bdi>
                </span>
              </div>
              <canvas
                ref={canvasRef}
                width={640}
                height={150}
                style={{
                  width: '100%',
                  height: 128,
                  background: 'var(--surface)',
                  borderRadius: 14,
                  border: '1px solid var(--outline)',
                }}
              />
            </div>

            {/* Monthly Challenges */}
            <div className="bento-tile bento-span-6" style={{ background: 'var(--inner-bg)', padding: 14 }}>
              <div className="card-title">
                <span className="card-title-inline">
                  <Trophy size={16} color="var(--amber)" />
                  <span>{t.home.challengesTitle}</span>
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="stat-box">
                  <div className="stat-label">{t.home.challengeWorkouts}</div>
                  <div className="stat-val" style={{ fontSize: 16 }}>
                    <bdi dir="ltr">{monthWorkouts} / 12</bdi>
                  </div>
                  <div className="progress-track" style={{ marginTop: 6 }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(100, (monthWorkouts / 12) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="stat-box">
                  <div className="stat-label">{t.home.challengeVolume}</div>
                  <div className="stat-val" style={{ fontSize: 16 }}>
                    <bdi dir="ltr">{monthVol.toLocaleString()} / 50,000</bdi>
                  </div>
                  <div className="progress-track" style={{ marginTop: 6 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (monthVol / 50000) * 100)}%`,
                        background: 'var(--emerald)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 72h Interactive Muscle Recovery Map */}
            <div className="bento-tile bento-span-12" style={{ background: 'var(--inner-bg)', padding: 14 }}>
              <div className="card-title">
                <span className="card-title-inline">
                  <Activity size={16} className="card-title-icon" />
                  <span>{t.home.recoveryTitle}</span>
                </span>
                <span className="badge ok">{t.home.greenReady}</span>
              </div>

              <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                <svg
                  viewBox="0 0 120 180"
                  width="106"
                  height="160"
                  aria-label={t.home.recoveryTitle}
                  style={{
                    flexShrink: 0,
                    background: 'var(--surface)',
                    borderRadius: 14,
                    border: '1px solid var(--outline)',
                    padding: 6,
                  }}
                >
                  <circle cx="60" cy="20" r="12" fill="var(--outline)" />
                  <rect x="38" y="38" width="44" height="24" rx="6" fill={muscleColor(recovery.chest)} />
                  <rect x="42" y="65" width="36" height="24" rx="5" fill={muscleColor(recovery.core)} />
                  <rect x="20" y="38" width="14" height="16" rx="5" fill={muscleColor(recovery.shoulders)} />
                  <rect x="86" y="38" width="14" height="16" rx="5" fill={muscleColor(recovery.shoulders)} />
                  <rect x="20" y="57" width="13" height="32" rx="5" fill={muscleColor(recovery.arms)} />
                  <rect x="87" y="57" width="13" height="32" rx="5" fill={muscleColor(recovery.arms)} />
                  <rect x="40" y="93" width="17" height="58" rx="6" fill={muscleColor(recovery.legs)} />
                  <rect x="63" y="93" width="17" height="58" rx="6" fill={muscleColor(recovery.legs)} />
                  <rect x="44" y="155" width="32" height="10" rx="4" fill={muscleColor(recovery.back)} />
                </svg>

                <div className="grid-2" style={{ flex: 1, minWidth: 190 }}>
                  {muscleKeys.map((key) => {
                    const hrs = Math.round(recovery[key]);
                    const pct = Math.min(100, Math.round((hrs / 72) * 100));
                    return (
                      <div key={key} className="stat-box" style={{ padding: 9 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                          <span>{t.muscles[key]}</span>
                          <span className="tabular-nums" style={{ color: muscleColor(hrs) }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="muted tabular-nums">
                          {hrs >= 72 ? t.home.recovered : `${hrs}${t.home.hoursAgo}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* COACH NOTES & MESSAGES TILE (Trainee only when active) */}
      {profile.role === 'trainee' && (recentCoachMsgs.length > 0 || latestAssignment) && (
        <section className="bento-tile bento-span-12">
          <div className="card-title">
            <span className="card-title-inline">
              <GraduationCap size={17} className="card-title-icon" />
              <span>{t.home.coachNotesTitle}</span>
            </span>
            <span className="badge">
              {t.home.assignedPlanLbl} {pick(split.ar, split.en)}
            </span>
          </div>
          {latestAssignment?.notes && (
            <div className="stat-box" style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{latestAssignment.notes}</div>
            </div>
          )}
          <div className="chat-box" style={{ maxHeight: 190 }}>
            {recentCoachMsgs.map((m) => (
              <div key={m.id} className={`msg ${m.senderRole === 'trainee' ? 'user' : 'bot'}`}>
                <div style={{ fontSize: 10, opacity: 0.75 }}>{m.senderName}</div>
                {m.text}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder={t.home.replyPlaceholder}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendTraineeReply();
              }}
            />
            <button type="button" className="btn btn-sm" onClick={handleSendTraineeReply}>
              <Send size={14} />
              <span>{t.home.sendReply}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

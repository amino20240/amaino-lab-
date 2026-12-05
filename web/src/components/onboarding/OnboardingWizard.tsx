import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Dumbbell,
  Flame,
  GraduationCap,
  Home,
  Scale,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { EquipmentFilter, FitnessGoal, Sex, UserRole } from '@/types';
import { calculateMifflinMacros } from '@/utils/calculations';

export function OnboardingWizard() {
  const { t, isAr } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const addBodyLog = useAppStore((s) => s.addBodyLog);
  const setSelectedDayIdx = useAppStore((s) => s.setSelectedDayIdx);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setTab = useAppStore((s) => s.setTab);
  const showToast = useAppStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(profile.name === 'أمين' ? '' : profile.name);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [age, setAge] = useState(String(profile.age));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [actMultiplier, setActMultiplier] = useState(String(profile.actMultiplier));
  const [equip, setEquip] = useState<EquipmentFilter>(profile.equip);

  const parsedAge = Math.max(14, Math.min(90, Number(age) || 25));
  const parsedWeight = Math.max(35, Math.min(250, Number(weightKg) || 75));
  const parsedHeight = Math.max(120, Math.min(230, Number(heightCm) || 175));
  const parsedAct = Number(actMultiplier) || 1.55;

  const liveMacros = useMemo(
    () =>
      calculateMifflinMacros({
        ...profile,
        sex,
        age: parsedAge,
        weightKg: parsedWeight,
        heightCm: parsedHeight,
        goal,
        actMultiplier: parsedAct,
      }),
    [profile, sex, parsedAge, parsedWeight, parsedHeight, goal, parsedAct]
  );

  const handleSkip = () => {
    completeOnboarding(true);
    setTab('home');
  };

  const handleFinish = () => {
    const splitId = equip === 'all' ? 'ul4' : 'home3';
    updateProfile(
      {
        name: name.trim() || profile.name,
        role,
        goal,
        sex,
        age: parsedAge,
        weightKg: parsedWeight,
        heightCm: parsedHeight,
        actMultiplier: parsedAct,
        equip,
        splitId,
        mesoWeek: 1,
      },
      true
    );
    if (parsedWeight !== profile.weightKg) {
      addBodyLog({ weightKg: parsedWeight });
    }
    setSelectedDayIdx(0);
    completeOnboarding(false);
    setTab('home');
    showToast(t.profile.savedToast);
  };

  const ForwardIcon = isAr ? ArrowLeft : ArrowRight;
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card">
        {/* Header with step count & Skip button */}
        <div className="onboarding-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-logo" aria-hidden="true" style={{ width: 34, height: 34 }}>
              <Activity size={18} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{t.appName}</div>
              <div className="muted tabular-nums">
                {t.onboarding.stepLabel} {step} {t.onboarding.ofLabel}
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSkip}>
            {t.onboarding.skipBtn}
          </button>
        </div>

        {/* 3-Step Progress Bar */}
        <div className="onboarding-steps-bar" aria-label="Onboarding progress">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={`onboarding-step-seg ${idx <= step ? 'active' : ''}`} />
          ))}
        </div>

        {/* STEP 1: Role + Goal */}
        {step === 1 && (
          <div className="onboarding-body">
            <div>
              <h2 className="onboarding-title">{t.onboarding.step1Title}</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                {t.onboarding.step1Sub}
              </p>
            </div>

            <div>
              <label className="field-label">{t.onboarding.nameOptional}</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={profile.name}
              />
            </div>

            <div>
              <label className="field-label">{t.onboarding.roleTitle}</label>
              <div className="onboarding-choice-grid">
                <button
                  type="button"
                  className={`onboarding-choice-card ${role === 'trainee' ? 'active' : ''}`}
                  onClick={() => setRole('trainee')}
                >
                  <div className="onboarding-choice-icon">
                    <Dumbbell size={18} />
                  </div>
                  <div>
                    <div className="onboarding-choice-title">{t.auth.roleTrainee}</div>
                    <div className="muted">{t.onboarding.traineeDesc}</div>
                  </div>
                </button>

                <button
                  type="button"
                  className={`onboarding-choice-card ${role === 'coach' ? 'active' : ''}`}
                  onClick={() => setRole('coach')}
                >
                  <div className="onboarding-choice-icon">
                    <GraduationCap size={18} />
                  </div>
                  <div>
                    <div className="onboarding-choice-title">{t.auth.roleCoach}</div>
                    <div className="muted">{t.onboarding.coachDesc}</div>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="field-label">{t.onboarding.goalTitle}</label>
              <div className="onboarding-choice-stack">
                {[
                  {
                    id: 'bulk' as FitnessGoal,
                    title: t.onboarding.goalBulk,
                    desc: t.onboarding.goalBulkDesc,
                    icon: <TrendingUp size={18} />,
                  },
                  {
                    id: 'cut' as FitnessGoal,
                    title: t.onboarding.goalCut,
                    desc: t.onboarding.goalCutDesc,
                    icon: <Flame size={18} />,
                  },
                  {
                    id: 'maint' as FitnessGoal,
                    title: t.onboarding.goalMaint,
                    desc: t.onboarding.goalMaintDesc,
                    icon: <Scale size={18} />,
                  },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`onboarding-choice-card ${goal === g.id ? 'active' : ''}`}
                    onClick={() => setGoal(g.id)}
                  >
                    <div className="onboarding-choice-icon">{g.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div className="onboarding-choice-title">{g.title}</div>
                      <div className="muted">{g.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Biometrics + Auto Macro Preview */}
        {step === 2 && (
          <div className="onboarding-body">
            <div>
              <h2 className="onboarding-title">{t.onboarding.step2Title}</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                {t.onboarding.step2Sub}
              </p>
            </div>

            <div>
              <label className="field-label">{t.profile.sex}</label>
              <div className="chip-row" style={{ marginTop: 2 }}>
                <button
                  type="button"
                  className={`chip ${sex === 'm' ? 'active' : ''}`}
                  style={{ flex: 1, justifyContent: 'center', minHeight: 44 }}
                  onClick={() => setSex('m')}
                >
                  {t.profile.male}
                </button>
                <button
                  type="button"
                  className={`chip ${sex === 'f' ? 'active' : ''}`}
                  style={{ flex: 1, justifyContent: 'center', minHeight: 44 }}
                  onClick={() => setSex('f')}
                >
                  {t.profile.female}
                </button>
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label className="field-label">{t.profile.age}</label>
                <input
                  className="input tabular-nums"
                  type="number"
                  min={14}
                  max={90}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">{t.profile.weight}</label>
                <input
                  className="input tabular-nums"
                  type="number"
                  step="0.5"
                  min={35}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">{t.profile.height}</label>
                <input
                  className="input tabular-nums"
                  type="number"
                  min={120}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="field-label">{t.profile.activity}</label>
              <div className="chip-row">
                {[
                  { val: '1.375', lbl: t.profile.actLow },
                  { val: '1.55', lbl: t.profile.actMed },
                  { val: '1.725', lbl: t.profile.actHigh },
                ].map((act) => (
                  <button
                    key={act.val}
                    type="button"
                    className={`chip ${actMultiplier === act.val ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center', minHeight: 42 }}
                    onClick={() => setActMultiplier(act.val)}
                  >
                    {act.lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="bento-kcal-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13 }}>
                <Sparkles size={15} color="var(--primary-bright)" />
                <span>{t.onboarding.liveMacroPreview}</span>
              </div>
              <div className="bento-stats-4" style={{ gap: 8 }}>
                <div className="stat-box" style={{ padding: 9 }}>
                  <div className="stat-label">{t.home.dailyTarget}</div>
                  <div className="stat-val tabular-nums" style={{ fontSize: 17, color: 'var(--primary-bright)' }}>
                    {liveMacros.kcal}
                  </div>
                </div>
                <div className="stat-box" style={{ padding: 9 }}>
                  <div className="stat-label">{t.home.proteinShort}</div>
                  <div className="stat-val tabular-nums" style={{ fontSize: 17, color: 'var(--emerald)' }}>
                    {liveMacros.protein}g
                  </div>
                </div>
                <div className="stat-box" style={{ padding: 9 }}>
                  <div className="stat-label">{t.home.carbsShort}</div>
                  <div className="stat-val tabular-nums" style={{ fontSize: 17, color: 'var(--cyan)' }}>
                    {liveMacros.carbs}g
                  </div>
                </div>
                <div className="stat-box" style={{ padding: 9 }}>
                  <div className="stat-label">{t.home.fatShort}</div>
                  <div className="stat-val tabular-nums" style={{ fontSize: 17, color: 'var(--amber)' }}>
                    {liveMacros.fat}g
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Equipment / Training Place */}
        {step === 3 && (
          <div className="onboarding-body">
            <div>
              <h2 className="onboarding-title">{t.onboarding.step3Title}</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                {t.onboarding.step3Sub}
              </p>
            </div>

            <div className="onboarding-choice-stack">
              {[
                {
                  id: 'all' as EquipmentFilter,
                  title: t.onboarding.placeGym,
                  desc: t.onboarding.placeGymDesc,
                  icon: <Building2 size={19} />,
                },
                {
                  id: 'db' as EquipmentFilter,
                  title: t.onboarding.placeDb,
                  desc: t.onboarding.placeDbDesc,
                  icon: <Dumbbell size={19} />,
                },
                {
                  id: 'bw' as EquipmentFilter,
                  title: t.onboarding.placeBw,
                  desc: t.onboarding.placeBwDesc,
                  icon: <Home size={19} />,
                },
              ].map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  className={`onboarding-choice-card ${equip === pl.id ? 'active' : ''}`}
                  onClick={() => setEquip(pl.id)}
                >
                  <div className="onboarding-choice-icon">{pl.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div className="onboarding-choice-title">{pl.title}</div>
                    <div className="muted">{pl.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="stat-box" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCheck size={18} color="var(--emerald)" />
              <div className="tabular-nums" style={{ fontSize: 13, fontWeight: 700 }}>
                {liveMacros.kcal} kcal • {liveMacros.protein}g P • {liveMacros.carbs}g C • {liveMacros.fat}g F
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="onboarding-footer">
          {step > 1 ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            >
              <BackIcon size={16} />
              <span>{t.onboarding.backBtn}</span>
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              className="btn"
              style={{ minWidth: 136 }}
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
            >
              <span>{t.onboarding.nextBtn}</span>
              <ForwardIcon size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-emerald"
              style={{ minWidth: 190 }}
              onClick={handleFinish}
            >
              <Check size={17} />
              <span>{t.onboarding.finishBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

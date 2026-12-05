import { useEffect, useState, type ReactNode } from 'react';
import {
  Apple,
  Barcode,
  Bookmark,
  Brain,
  Calendar,
  Camera,
  Check,
  Coffee,
  FileText,
  Loader2,
  Mic,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Tag,
  Target,
  Trash2,
  Utensils,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { MacroBar } from '@/components/common/MacroBar';
import { BarcodeScannerModal } from '@/components/nutrition/BarcodeScannerModal';
import { CustomFoodModal } from '@/components/nutrition/CustomFoodModal';
import { MealScannerModal } from '@/components/nutrition/MealScannerModal';
import { FOOD_PRESETS } from '@/data/foods';
import { useI18n } from '@/hooks/useI18n';
import { parseNaturalMealInput } from '@/services/aiService';
import { useAppStore } from '@/stores/useAppStore';
import type { Currency, FoodCategory, FoodPreset, MealSlotType } from '@/types';
import {
  calculateAdaptiveTDEE,
  calculateEffectiveMacros,
  getSplitById,
  todayISO,
} from '@/utils/calculations';

type FoodTabFilter = FoodCategory | 'custom';

export function FoodPage() {
  const { t, pick } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const selectedDayIdx = useAppStore((s) => s.selectedDayIdx);
  const meals = useAppStore((s) => s.meals);
  const customFoods = useAppStore((s) => s.customFoods);
  const coachAssignments = useAppStore((s) => s.coachAssignments);
  const bodyLogs = useAppStore((s) => s.bodyLogs);
  const budgetInput = useAppStore((s) => s.budgetInput);
  const budgetCurrency = useAppStore((s) => s.budgetCurrency);
  const lastBudgetPlan = useAppStore((s) => s.lastBudgetPlan);

  const updateProfile = useAppStore((s) => s.updateProfile);
  const addMeal = useAppStore((s) => s.addMeal);
  const deleteMeal = useAppStore((s) => s.deleteMeal);
  const applyCoachNutritionTarget = useAppStore((s) => s.applyCoachNutritionTarget);
  const runBudgetOptimizer = useAppStore((s) => s.runBudgetOptimizer);
  const logBudgetPlan = useAppStore((s) => s.logBudgetPlan);
  const showToast = useAppStore((s) => s.showToast);
  const quickLaunchTarget = useAppStore((s) => s.quickLaunchTarget);
  const setQuickLaunchTarget = useAppStore((s) => s.setQuickLaunchTarget);

  useEffect(() => {
    if (quickLaunchTarget === 'budget') {
      const el = document.getElementById('budget-optimizer-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setQuickLaunchTarget(null);
    }
  }, [quickLaunchTarget, setQuickLaunchTarget]);

  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [mealSlot, setMealSlot] = useState<MealSlotType>('lunch');
  const [portionMult, setPortionMult] = useState(1);
  const [foodCategory, setFoodCategory] = useState<FoodTabFilter>('all');
  const [foodSearch, setFoodSearch] = useState('');

  const [aiQuickInput, setAiQuickInput] = useState('');
  const [aiQuickBusy, setAiQuickBusy] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);

  const [budAmt, setBudAmt] = useState(String(budgetInput));
  const [budCur, setBudCur] = useState<Currency>(budgetCurrency);

  const [manName, setManName] = useState('');
  const [manCal, setManCal] = useState('');
  const [manP, setManP] = useState('');
  const [manC, setManC] = useState('');
  const [manF, setManF] = useState('');

  const split = getSplitById(profile.splitId);
  const day = split.days[Math.min(selectedDayIdx, split.days.length - 1)];
  const eff = calculateEffectiveMacros(profile, day.heavy);
  const adTdee = calculateAdaptiveTDEE(bodyLogs, meals);

  const dayMeals = meals.filter((m) => m.dateISO === selectedDate);
  const totals = dayMeals.reduce(
    (acc, m) => ({
      cal: acc.cal + m.cal,
      p: acc.p + m.protein,
      c: acc.c + m.carbs,
      f: acc.f + m.fat,
    }),
    { cal: 0, p: 0, c: 0, f: 0 }
  );

  const calDiff = eff.macros.kcal - totals.cal;
  const latestCoachPlan = coachAssignments[0];
  const isCoachTargetSynced =
    latestCoachPlan &&
    profile.targetKcal === latestCoachPlan.targetKcal &&
    profile.targetProtein === latestCoachPlan.targetProtein &&
    profile.targetCarbs === latestCoachPlan.targetCarbs;

  const q = foodSearch.trim().toLowerCase();
  const filteredFoods = FOOD_PRESETS.filter((fp) => {
    if (foodCategory !== 'all' && foodCategory !== 'custom' && fp.category !== foodCategory) {
      return false;
    }
    if (!q) return true;
    return (
      fp.ar.toLowerCase().includes(q) ||
      fp.en.toLowerCase().includes(q) ||
      (fp.barcode?.includes(q) ?? false)
    );
  });

  const filteredCustomFoods = customFoods.filter((cf) => {
    if (!q) return true;
    return (
      cf.nameAr.toLowerCase().includes(q) ||
      (cf.nameEn?.toLowerCase().includes(q) ?? false) ||
      (cf.barcode?.includes(q) ?? false)
    );
  });

  const handleAiQuickLog = async (overrideText?: string) => {
    const query = (overrideText ?? aiQuickInput).trim();
    if (!query || aiQuickBusy) return;
    setAiQuickBusy(true);
    try {
      const parsed = await parseNaturalMealInput(query, profile.geminiApiKey, profile.lang === 'ar');
      addMeal({
        name: parsed.name,
        cal: parsed.cal,
        protein: parsed.protein,
        carbs: parsed.carbs,
        fat: parsed.fat,
        mealType: mealSlot,
        dateISO: selectedDate,
        source: 'manual',
      });
      setAiQuickInput('');
      showToast(`${t.food.mealAdded}: ${parsed.cal} kcal • ${parsed.protein}g P`);
    } finally {
      setAiQuickBusy(false);
    }
  };

  const handleQuickVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      showToast(t.food.voiceUnsupported);
      return;
    }
    const rec = new SR();
    rec.lang = profile.lang === 'ar' ? 'ar-EG' : 'en-US';
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript;
      if (spoken) {
        setAiQuickInput(spoken);
        void handleAiQuickLog(spoken);
      }
    };
    rec.start();
  };

  const handleLogPreset = (fp: FoodPreset) => {
    const label = portionMult !== 1 ? ` ×${portionMult}` : '';
    addMeal({
      name: `${pick(fp.ar, fp.en)}${label}`,
      cal: Math.round(fp.cal * portionMult),
      protein: Math.round(fp.protein * portionMult),
      carbs: Math.round(fp.carbs * portionMult),
      fat: Math.round(fp.fat * portionMult),
      mealType: mealSlot,
      servings: portionMult,
      barcode: fp.barcode,
      dateISO: selectedDate,
      source: 'preset',
    });
    showToast(t.food.mealAdded);
  };

  const handleManualAdd = () => {
    const p = parseInt(manP, 10) || 0;
    const c = parseInt(manC, 10) || 0;
    const f = parseInt(manF, 10) || 0;
    const cal = parseInt(manCal, 10) || p * 4 + c * 4 + f * 9;
    if (cal <= 0 && p <= 0) {
      showToast(t.food.enterMacros);
      return;
    }
    addMeal({
      name: manName.trim() || pick('وجبة مخصصة', 'Custom Meal'),
      cal,
      protein: p,
      carbs: c,
      fat: f,
      mealType: mealSlot,
      dateISO: selectedDate,
      source: 'manual',
    });
    setManName('');
    setManCal('');
    setManP('');
    setManC('');
    setManF('');
    showToast(t.food.mealAdded);
  };

  const mealSlots: { id: MealSlotType; label: string; icon: ReactNode }[] = [
    { id: 'breakfast', label: t.food.slotBreakfast, icon: <Coffee size={13} /> },
    { id: 'lunch', label: t.food.slotLunch, icon: <Utensils size={13} /> },
    { id: 'dinner', label: t.food.slotDinner, icon: <Moon size={13} /> },
    { id: 'snack', label: t.food.slotSnack, icon: <Apple size={13} /> },
  ];

  const categories: { id: FoodTabFilter; label: string }[] = [
    { id: 'all', label: t.food.catAll },
    { id: 'traditional', label: t.food.catTraditional },
    { id: 'street', label: t.food.catStreet },
    { id: 'protein', label: t.food.catProtein },
    { id: 'carbs', label: t.food.catCarbs },
    { id: 'dairy', label: t.food.catDairy },
    { id: 'snacks', label: t.food.catSnacks },
    { id: 'custom', label: `${t.food.catCustom} (${customFoods.length})` },
  ];

  return (
    <div className="home-bento-grid">
      {/* AI CONVERSATIONAL QUICK-LOG BAR + ACTION CHIPS */}
      <section className="ai-quicklog-tile">
        <div className="card-title">
          <span className="card-title-inline">
            <Sparkles size={18} className="card-title-icon" />
            <span>{t.food.aiQuickLogTitle}</span>
          </span>
          <span className="muted">{t.food.aiQuickLogHint}</span>
        </div>

        <div className="ai-quicklog-row">
          <input
            className="ai-quicklog-input"
            placeholder={t.food.aiQuickLogPh}
            value={aiQuickInput}
            onChange={(e) => setAiQuickInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleAiQuickLog();
            }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minWidth: 48, minHeight: 48, padding: '0 12px', borderRadius: 14 }}
            onClick={handleQuickVoice}
            aria-label={t.food.voiceBtnLbl}
            title={t.food.voiceBtnLbl}
          >
            <Mic size={18} />
          </button>
          <button
            type="button"
            className="btn"
            disabled={aiQuickBusy || !aiQuickInput.trim()}
            style={{ minHeight: 48, padding: '0 18px', borderRadius: 14 }}
            onClick={() => void handleAiQuickLog()}
          >
            {aiQuickBusy ? <Loader2 size={16} /> : <Send size={16} />}
            <span>{aiQuickBusy ? t.food.aiQuickLogAnalyzing : t.food.aiQuickLogBtn}</span>
          </button>
        </div>

        <div className="chip-row" style={{ marginTop: 12, marginBottom: 0 }}>
          <button type="button" className="chip" onClick={() => setBarcodeOpen(true)}>
            <Barcode size={14} color="var(--primary-bright)" />
            <span>{t.food.barcodeBtn}</span>
          </button>
          <button type="button" className="chip" onClick={() => setScannerOpen(true)}>
            <Camera size={14} color="var(--cyan)" />
            <span>{t.food.scannerBtn}</span>
          </button>
          <button type="button" className="chip" onClick={() => setCustomOpen(true)}>
            <UtensilsCrossed size={14} color="var(--emerald)" />
            <span>{t.food.customFoodBtn}</span>
          </button>
          <button
            type="button"
            className={`chip ${profile.syncNutr ? 'active' : ''}`}
            onClick={() => updateProfile({ syncNutr: !profile.syncNutr })}
          >
            <RefreshCw size={13} />
            <span>{t.food.syncWorkout}</span>
          </button>
        </div>
      </section>

      {/* COACH ASSIGNED TARGETS */}
      {latestCoachPlan && (
        <section className="bento-tile bento-span-12" style={{ borderColor: 'rgba(255, 224, 102, 0.45)' }}>
          <div className="card-title">
            <span className="card-title-inline">
              <Target size={17} color="var(--emerald)" />
              <span>{t.food.coachTargetTitle}</span>
            </span>
            <span className={`badge ${isCoachTargetSynced ? 'ok' : 'info'} tabular-nums`}>
              <bdi dir="ltr">
                {latestCoachPlan.targetKcal} kcal • {latestCoachPlan.targetProtein}P /{' '}
                {latestCoachPlan.targetCarbs}C / {latestCoachPlan.targetFat}F
              </bdi>
            </span>
          </div>
          {latestCoachPlan.notes && (
            <div
              className="muted"
              style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}
            >
              <FileText size={14} color="var(--muted)" />
              <span>{latestCoachPlan.notes}</span>
            </div>
          )}
          {!isCoachTargetSynced ? (
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => {
                applyCoachNutritionTarget(latestCoachPlan.id);
                showToast(t.food.coachTargetToast);
              }}
            >
              {t.food.applyCoachTarget}
            </button>
          ) : (
            <span className="badge ok" style={{ alignSelf: 'flex-start' }}>
              <Check size={12} />
              <span>{t.food.coachTargetApplied}</span>
            </span>
          )}
        </section>
      )}

      {/* BENTO MEDIUM 1: MACROS & REMAINING CALORIES */}
      <section className="bento-tile bento-medium">
        <div>
          <div className="card-title">
            <span className="card-title-inline">
              <Utensils size={16} className="card-title-icon" />
              <span>{t.food.title}</span>
            </span>
            {/* Encouraging/Neutral badge — never punitive red */}
            <span className={`badge ${calDiff >= 0 ? 'ok' : 'info'} tabular-nums`}>
              {calDiff >= 0
                ? `${t.food.remainingLbl} ${Math.round(calDiff)}`
                : `${t.food.overLbl} +${Math.round(Math.abs(calDiff))}`}{' '}
              kcal
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <Calendar size={15} color="var(--muted)" />
            <input
              className="input tabular-nums"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || todayISO())}
              style={{ flex: 1 }}
            />
            {selectedDate !== todayISO() && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedDate(todayISO())}
              >
                {t.food.todayBtn}
              </button>
            )}
          </div>

          <div
            className="muted"
            style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}
          >
            <span>{eff.note}</span>
            {adTdee && (
              <span className="badge info tabular-nums">
                <Brain size={12} />
                <span>
                  {t.food.adaptiveTdee} {adTdee} kcal
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="grid-2">
          <MacroBar
            label={t.food.calories}
            current={Math.round(totals.cal)}
            target={eff.macros.kcal}
            unit="kcal"
            color="var(--text)"
          />
          <MacroBar
            label={t.food.protein}
            current={Math.round(totals.p)}
            target={eff.macros.protein}
            unit="g"
            color="var(--emerald)"
          />
          <MacroBar
            label={t.food.carbs}
            current={Math.round(totals.c)}
            target={eff.macros.carbs}
            unit="g"
            color="var(--pink-soft)"
          />
          <MacroBar
            label={t.food.fat}
            current={Math.round(totals.f)}
            target={eff.macros.fat}
            unit="g"
            color="var(--amber)"
          />
        </div>
      </section>

      {/* BENTO MEDIUM 2: BUDGET MEAL OPTIMIZER */}
      <section
        id="budget-optimizer-section"
        className="bento-tile bento-medium"
        style={{ justifyContent: 'flex-start', gap: 12 }}
      >
        <div className="card-title" style={{ marginBottom: 0 }}>
          <span className="card-title-inline">
            <Wallet size={16} color="var(--emerald)" />
            <span>{t.food.budgetTitle}</span>
          </span>
        </div>

        <div className="grid-3">
          <input
            className="input tabular-nums"
            type="number"
            value={budAmt}
            onChange={(e) => setBudAmt(e.target.value)}
            placeholder={t.food.budgetPh}
          />
          <select
            className="input"
            value={budCur}
            onChange={(e) => setBudCur(e.target.value as Currency)}
          >
            {(['EGP', 'SAR', 'AED', 'USD'] as Currency[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn"
            onClick={() => runBudgetOptimizer(Math.max(20, Number(budAmt) || 150), budCur)}
          >
            {t.food.optimizeBtn}
          </button>
        </div>

        {lastBudgetPlan && (
          <div className="stat-box">
            <div
              className="tabular-nums"
              style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 13 }}
            >
              <span>
                {t.food.costLbl} {lastBudgetPlan.totalCostDisplay}
              </span>
              <span style={{ color: 'var(--emerald)' }}>
                {lastBudgetPlan.totalCal} kcal • {lastBudgetPlan.totalProtein}g P
              </span>
            </div>
            <div className="muted" style={{ margin: '8px 0' }}>
              {lastBudgetPlan.items.map((it) => pick(it.ar, it.en)).join(' + ')}
            </div>
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={() => {
                logBudgetPlan();
                showToast(t.food.mealAdded);
              }}
            >
              <Plus size={14} />
              <span>{t.food.logPlan}</span>
            </button>
          </div>
        )}
      </section>

      {/* BENTO SPAN 7/8 OR MEDIUM: EGYPTIAN & FITNESS FOOD DATABASE */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'flex-start' }}>
        <div className="card-title">
          <span className="card-title-inline">
            <UtensilsCrossed size={16} className="card-title-icon" />
            <span>{t.food.quickAddTitle}</span>
          </span>
          <span className="badge tabular-nums">{FOOD_PRESETS.length + customFoods.length}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <div className="chip-row">
            {mealSlots.map((sl) => (
              <button
                key={sl.id}
                type="button"
                className={`chip ${mealSlot === sl.id ? 'active' : ''}`}
                onClick={() => setMealSlot(sl.id)}
              >
                {sl.icon}
                <span>{sl.label}</span>
              </button>
            ))}
          </div>

          <div className="chip-row">
            {[0.5, 1, 1.5, 2].map((mult) => (
              <button
                key={mult}
                type="button"
                className={`chip tabular-nums ${portionMult === mult ? 'active' : ''}`}
                onClick={() => setPortionMult(mult)}
              >
                {mult}×
              </button>
            ))}
          </div>
        </div>

        <input
          className="input"
          placeholder={t.food.searchFoodPh}
          value={foodSearch}
          onChange={(e) => setFoodSearch(e.target.value)}
          style={{ marginBottom: 8 }}
        />

        <div className="chip-row" style={{ marginBottom: 10 }}>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`chip ${foodCategory === cat.id ? 'active' : ''}`}
              onClick={() => setFoodCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div style={{ maxHeight: 310, overflowY: 'auto', display: 'grid', gap: 8 }}>
          {(foodCategory === 'all' || foodCategory === 'custom') &&
            filteredCustomFoods.map((cf) => (
              <div key={cf.id} className="food-item-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Bookmark size={13} color="var(--amber)" />
                    <span>
                      {pick(cf.nameAr, cf.nameEn || cf.nameAr)} ({cf.servingLabel})
                    </span>
                  </div>
                  <div className="muted tabular-nums">
                    {Math.round(cf.cal * portionMult)} kcal • {Math.round(cf.protein * portionMult)}g P •{' '}
                    {Math.round(cf.carbs * portionMult)}g C • {Math.round(cf.fat * portionMult)}g F
                    {cf.costEgp > 0 ? ` • ~${cf.costEgp} ${t.food.egpUnit}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ minWidth: 44, minHeight: 40 }}
                  onClick={() => {
                    addMeal({
                      name: `${pick(cf.nameAr, cf.nameEn || cf.nameAr)}${portionMult !== 1 ? ` ×${portionMult}` : ''}`,
                      cal: Math.round(cf.cal * portionMult),
                      protein: Math.round(cf.protein * portionMult),
                      carbs: Math.round(cf.carbs * portionMult),
                      fat: Math.round(cf.fat * portionMult),
                      mealType: mealSlot,
                      servings: portionMult,
                      barcode: cf.barcode,
                      dateISO: selectedDate,
                      source: 'custom',
                    });
                    showToast(t.food.mealAdded);
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}

          {foodCategory !== 'custom' &&
            filteredFoods.map((fp) => (
              <div key={fp.id ?? fp.en} className="food-item-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{pick(fp.ar, fp.en)}</span>
                    {fp.barcode && <Tag size={12} color="var(--cyan)" />}
                  </div>
                  <div className="muted tabular-nums">
                    {Math.round(fp.cal * portionMult)} kcal • {Math.round(fp.protein * portionMult)}g P •{' '}
                    {Math.round(fp.carbs * portionMult)}g C • {Math.round(fp.fat * portionMult)}g F •{' '}
                    {Math.round(fp.costEgp * portionMult)} {t.food.egpUnit}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ minWidth: 44, minHeight: 40 }}
                  onClick={() => handleLogPreset(fp)}
                  aria-label={t.food.addManualBtn}
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--outline)', margin: '14px 0' }} />

        <div className="grid-2" style={{ marginBottom: 8 }}>
          <input
            className="input"
            placeholder={t.food.mealNamePh}
            value={manName}
            onChange={(e) => setManName(e.target.value)}
          />
          <input
            className="input tabular-nums"
            type="number"
            placeholder={t.food.calPh}
            value={manCal}
            onChange={(e) => setManCal(e.target.value)}
          />
        </div>
        <div className="grid-3">
          <input
            className="input tabular-nums"
            type="number"
            placeholder={t.food.proPh}
            value={manP}
            onChange={(e) => setManP(e.target.value)}
          />
          <input
            className="input tabular-nums"
            type="number"
            placeholder={t.food.carbPh}
            value={manC}
            onChange={(e) => setManC(e.target.value)}
          />
          <input
            className="input tabular-nums"
            type="number"
            placeholder={t.food.fatPh}
            value={manF}
            onChange={(e) => setManF(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%', marginTop: 10 }}
          onClick={handleManualAdd}
        >
          <Plus size={15} />
          <span>{t.food.addManualBtn}</span>
        </button>
      </section>

      {/* BENTO MEDIUM: DAILY MEAL LOG */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'flex-start' }}>
        <div className="card-title">
          <span className="card-title-inline">
            <Utensils size={16} className="card-title-icon" />
            <span>
              {t.food.todayLog} ({selectedDate})
            </span>
          </span>
          <span className="badge tabular-nums">{dayMeals.length}</span>
        </div>

        {dayMeals.length === 0 ? (
          <div className="muted">{t.food.noMeals}</div>
        ) : (
          mealSlots.map((slot) => {
            const slotMeals = dayMeals.filter((m) => (m.mealType ?? 'lunch') === slot.id);
            if (slotMeals.length === 0) return null;
            const slotKcal = Math.round(slotMeals.reduce((s, m) => s + m.cal, 0));
            const slotPro = Math.round(slotMeals.reduce((s, m) => s + m.protein, 0));

            return (
              <div key={slot.id} style={{ marginBottom: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12,
                    fontWeight: 800,
                    marginBottom: 6,
                    color: 'var(--cyan)',
                  }}
                >
                  <span className="card-title-inline">
                    {slot.icon}
                    <span>{slot.label}</span>
                  </span>
                  <span className="tabular-nums">
                    {slotKcal} kcal • {slotPro}g P
                  </span>
                </div>

                {slotMeals.map((m) => (
                  <div key={m.id} className="food-item-row" style={{ marginBottom: 6 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{m.name}</div>
                      <div className="muted tabular-nums">
                        {Math.round(m.cal)} kcal • {Math.round(m.protein)}g P • {Math.round(m.carbs)}g C •{' '}
                        {Math.round(m.fat)}g F
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ minWidth: 44 }}
                      onClick={() => deleteMeal(m.id)}
                      aria-label={t.common.delete}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            );
          })
        )}
      </section>

      <MealScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
      <BarcodeScannerModal
        open={barcodeOpen}
        mealType={mealSlot}
        dateISO={selectedDate}
        onClose={() => setBarcodeOpen(false)}
      />
      <CustomFoodModal
        open={customOpen}
        mealType={mealSlot}
        dateISO={selectedDate}
        onClose={() => setCustomOpen(false)}
      />
    </div>
  );
}

import { useState } from 'react';
import {
  BarChart3,
  Camera,
  Download,
  GraduationCap,
  ImagePlus,
  Ruler,
  Scale,
  Upload,
} from 'lucide-react';
import { InteractiveLineChart, type ChartPoint } from '@/components/charts/InteractiveLineChart';
import { WorkoutHistoryList } from '@/components/progress/WorkoutHistoryList';
import { EXERCISES } from '@/data/exercises';
import { useI18n } from '@/hooks/useI18n';
import { downloadJsonBackup, readFileAsDataUrl, readFileAsText } from '@/services/storageService';
import { useAppStore } from '@/stores/useAppStore';

type AnalyticsTab = 'body' | 'strength' | 'calories';
type BodyMetric = 'weightKg' | 'waistCm' | 'chestCm' | 'armCm';

export function ProgressPage() {
  const { t, isAr, pick } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const meals = useAppStore((s) => s.meals);
  const workouts = useAppStore((s) => s.workouts);
  const bodyLogs = useAppStore((s) => s.bodyLogs);
  const photos = useAppStore((s) => s.photos);

  const addBodyLog = useAppStore((s) => s.addBodyLog);
  const addPhoto = useAppStore((s) => s.addPhoto);
  const setTab = useAppStore((s) => s.setTab);
  const importState = useAppStore((s) => s.importState);
  const showToast = useAppStore((s) => s.showToast);

  const [weight, setWeight] = useState(String(profile.weightKg));
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');
  const [comparePct, setComparePct] = useState(50);

  const [chartTab, setChartTab] = useState<AnalyticsTab>('body');
  const [bodyMetric, setBodyMetric] = useState<BodyMetric>('weightKg');
  const [selectedExId, setSelectedExId] = useState<string>('volume');

  const handleLogBody = () => {
    const w = parseFloat(weight);
    if (!w || w < 30) return;
    addBodyLog({
      weightKg: w,
      waistCm: parseFloat(waist) || undefined,
      chestCm: parseFloat(chest) || undefined,
      armCm: parseFloat(arm) || undefined,
    });
    showToast(t.progress.weightLogged);
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    addPhoto(dataUrl);
  };

  const handleExport = () => {
    const snapshot = useAppStore.getState();
    downloadJsonBackup({
      profile: snapshot.profile,
      workouts: snapshot.workouts,
      meals: snapshot.meals,
      customFoods: snapshot.customFoods,
      bodyLogs: snapshot.bodyLogs,
      exerciseBests: snapshot.exerciseBests,
      customExercises: snapshot.customExercises,
      coachLibraryExercises: snapshot.coachLibraryExercises,
      clients: snapshot.clients,
      coachMessages: snapshot.coachMessages,
      coachAssignments: snapshot.coachAssignments,
    });
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const parsed = JSON.parse(text);
      importState(parsed);
      showToast(t.progress.backupRestored);
    } catch {
      showToast(t.progress.backupError);
    }
  };

  const bodyPoints: ChartPoint[] = bodyLogs
    .filter((b) => b[bodyMetric] != null)
    .map((b) => ({ label: b.dateISO.slice(5), value: Number(b[bodyMetric]) }));

  const strengthPoints: ChartPoint[] = [...workouts]
    .reverse()
    .flatMap((w) => {
      if (selectedExId === 'volume') {
        return [{ label: w.dateISO.slice(5), value: w.totalVolume }];
      }
      const match = w.exercises?.find((ex) => ex.exerciseId === selectedExId);
      if (!match || match.sets.length === 0) return [];
      const topWeight = Math.max(...match.sets.map((st) => st.weightKg));
      return [{ label: w.dateISO.slice(5), value: topWeight }];
    });

  const caloriesByDay = Object.entries(
    meals.reduce<Record<string, number>>((acc, m) => {
      acc[m.dateISO] = (acc[m.dateISO] ?? 0) + m.cal;
      return acc;
    }, {})
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([dateISO, cal]) => ({ label: dateISO.slice(5), value: cal }));

  return (
    <div className="home-bento-grid">
      {/* BENTO MEDIUM 1: BODY MEASUREMENTS LOGGER */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'flex-start' }}>
        <div className="card-title">
          <span className="card-title-inline">
            <Ruler size={16} className="card-title-icon" />
            <span>{t.progress.title}</span>
          </span>
          <span className="badge tabular-nums">
            <Scale size={12} />
            <span>{profile.weightKg} kg</span>
          </span>
        </div>

        <div className="grid-2" style={{ marginBottom: 8 }}>
          <input
            className="input tabular-nums"
            type="number"
            step="0.1"
            placeholder={t.progress.weightPh}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <input
            className="input tabular-nums"
            type="number"
            step="0.5"
            placeholder={t.progress.waistPh}
            value={waist}
            onChange={(e) => setWaist(e.target.value)}
          />
        </div>
        <div className="grid-2" style={{ marginBottom: 10 }}>
          <input
            className="input tabular-nums"
            type="number"
            step="0.5"
            placeholder={t.progress.chestPh}
            value={chest}
            onChange={(e) => setChest(e.target.value)}
          />
          <input
            className="input tabular-nums"
            type="number"
            step="0.5"
            placeholder={t.progress.armPh}
            value={arm}
            onChange={(e) => setArm(e.target.value)}
          />
        </div>
        <button type="button" className="btn" style={{ width: '100%' }} onClick={handleLogBody}>
          <Scale size={15} />
          <span>{t.progress.logBtn}</span>
        </button>
      </section>

      {/* BENTO MEDIUM 2: INTERACTIVE CHARTS */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'flex-start' }}>
        <div className="card-title">
          <span className="card-title-inline">
            <BarChart3 size={16} className="card-title-icon" />
            <span>{t.progress.chartsTitle}</span>
          </span>
        </div>

        <div className="chip-row" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className={`chip ${chartTab === 'body' ? 'active' : ''}`}
            onClick={() => setChartTab('body')}
          >
            {t.progress.chartBodyTab}
          </button>
          <button
            type="button"
            className={`chip ${chartTab === 'strength' ? 'active' : ''}`}
            onClick={() => setChartTab('strength')}
          >
            {t.progress.chartStrengthTab}
          </button>
          <button
            type="button"
            className={`chip ${chartTab === 'calories' ? 'active' : ''}`}
            onClick={() => setChartTab('calories')}
          >
            {t.progress.chartCaloriesTab}
          </button>
        </div>

        {chartTab === 'body' && (
          <>
            <div className="chip-row" style={{ marginBottom: 8 }}>
              {(
                [
                  ['weightKg', t.progress.metricWeight],
                  ['waistCm', t.progress.metricWaist],
                  ['chestCm', t.progress.metricChest],
                  ['armCm', t.progress.metricArm],
                ] as [BodyMetric, string][]
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${bodyMetric === m ? 'active' : ''}`}
                  onClick={() => setBodyMetric(m)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <InteractiveLineChart
              points={bodyPoints}
              color="var(--primary-bright)"
              unit={bodyMetric === 'weightKg' ? 'kg' : 'cm'}
              emptyMessage={t.progress.needMoreLogs}
            />
          </>
        )}

        {chartTab === 'strength' && (
          <>
            <select
              className="input"
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              style={{ marginBottom: 10 }}
            >
              <option value="volume">{t.progress.metricVolume}</option>
              {EXERCISES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {pick(ex.ar, ex.en)} (kg)
                </option>
              ))}
            </select>
            <InteractiveLineChart
              points={strengthPoints}
              color="var(--primary-bright)"
              unit="kg"
              emptyMessage={t.progress.needWorkoutLogs}
            />
          </>
        )}

        {chartTab === 'calories' && (
          <InteractiveLineChart
            points={caloriesByDay}
            color="var(--primary-bright)"
            unit="kcal"
            targetValue={profile.targetKcal}
            emptyMessage={t.progress.needCalorieLogs}
          />
        )}
      </section>

      {/* BENTO MEDIUM 3: BEFORE / AFTER PHOTO COMPARISON */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'flex-start' }}>
        <div className="card-title">
          <span className="card-title-inline">
            <Camera size={16} className="card-title-icon" />
            <span>{t.progress.photosTitle}</span>
          </span>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <ImagePlus size={14} />
            <span>{t.progress.addPhoto}</span>
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        {photos.length >= 2 ? (
          <>
            <div className="compare-wrap">
              <img src={photos[0].dataUrl} alt="Before" />
              <img
                src={photos[photos.length - 1].dataUrl}
                alt="After"
                style={{
                  clipPath: isAr
                    ? `inset(0 ${comparePct}% 0 0)`
                    : `inset(0 0 0 ${comparePct}%)`,
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={comparePct}
              onChange={(e) => setComparePct(Number(e.target.value))}
              style={{ width: '100%', marginTop: 10, accentColor: 'var(--primary)' }}
            />
          </>
        ) : (
          <div className="muted">{t.progress.needTwoPhotos}</div>
        )}
      </section>

      {/* BENTO MEDIUM 4: JSON BACKUP + COACH PORTAL LINK */}
      <section className="bento-tile bento-medium" style={{ justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div className="card-title">
            <span className="card-title-inline">
              <Download size={16} className="card-title-icon" />
              <span>{t.progress.backupTitle}</span>
            </span>
          </div>
          <div className="grid-2">
            <button type="button" className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} />
              <span>{t.progress.exportJson}</span>
            </button>
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={15} />
              <span>{t.progress.importJson}</span>
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={(e) => void handleImport(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        {profile.role === 'coach' && (
          <div className="stat-box">
            <div className="card-title" style={{ marginBottom: 6 }}>
              <span className="card-title-inline">
                <GraduationCap size={16} className="card-title-icon" />
                <span>{t.progress.portalTitle}</span>
              </span>
            </div>
            <p className="muted" style={{ marginTop: 0, marginBottom: 10 }}>
              {t.progress.portalSubtitle}
            </p>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => setTab('portal')}
            >
              <GraduationCap size={16} />
              <span>{t.progress.portalTitle}</span>
            </button>
          </div>
        )}
      </section>

      {/* EXPANDABLE WORKOUT HISTORY */}
      <WorkoutHistoryList />
    </div>
  );
}

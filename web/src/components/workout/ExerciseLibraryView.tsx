import { useMemo, useState } from 'react';
import { BookOpen, Film, Plus, Search } from 'lucide-react';
import {
  EQUIPMENT_TYPE_LIST,
  EXERCISE_LIBRARY,
  MUSCLE_GROUP_LIST,
} from '@/data/exercises';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { EquipmentType, Exercise, MuscleGroup } from '@/types';
import { getExerciseImageUrl } from '@/utils/exerciseMedia';

interface ExerciseLibraryViewProps {
  onSelectExercise: (ex: Exercise) => void;
  onOpenCoachStudio: () => void;
}

export function ExerciseLibraryView({
  onSelectExercise,
  onOpenCoachStudio,
}: ExerciseLibraryViewProps) {
  const { t, pick } = useI18n();
  const role = useAppStore((s) => s.profile.role);
  const coachLibraryExercises = useAppStore((s) => s.coachLibraryExercises);

  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<'all' | MuscleGroup>('all');
  const [equipFilter, setEquipFilter] = useState<'all' | EquipmentType>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | Exercise['difficulty']>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'amaino' | 'coach'>('all');

  const combinedLibrary = useMemo(
    () => [...coachLibraryExercises, ...EXERCISE_LIBRARY],
    [coachLibraryExercises]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedLibrary.filter((ex) => {
      if (sourceFilter === 'amaino' && ex.is_custom) return false;
      if (sourceFilter === 'coach' && !ex.is_custom) return false;
      if (muscleFilter !== 'all' && ex.muscle_group !== muscleFilter) return false;
      if (equipFilter !== 'all' && ex.equipment !== equipFilter) return false;
      if (diffFilter !== 'all' && ex.difficulty !== diffFilter) return false;
      if (!q) return true;
      return (
        ex.name_ar.toLowerCase().includes(q) ||
        ex.name_en.toLowerCase().includes(q) ||
        ex.muscle_group.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q)
      );
    });
  }, [combinedLibrary, searchQuery, sourceFilter, muscleFilter, equipFilter, diffFilter]);

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span className="card-title-inline">
            <BookOpen size={16} />
            <span>{t.exerciseLib.title}</span>
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge ok">
              {filtered.length} / {combinedLibrary.length} {t.exerciseLib.countSuffix}
            </span>
            {role === 'coach' && (
              <button type="button" className="btn btn-sm" onClick={onOpenCoachStudio}>
                <Plus size={14} />
                <span>{t.exerciseLib.createCustomBtn}</span>
              </button>
            )}
          </div>
        </div>

        <div style={{ position: 'relative', marginBottom: 10 }}>
          <input
            className="input"
            placeholder={t.plan.searchEx}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingInlineStart: 34 }}
          />
          <Search
            size={15}
            style={{
              position: 'absolute',
              insetInlineStart: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--muted)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <div className="chip-row" style={{ marginBottom: 8 }}>
          {(
            [
              ['all', t.exerciseLib.sourceAll],
              ['amaino', t.exerciseLib.sourceAmaino],
              ['coach', t.exerciseLib.sourceCoach],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              className={`chip ${sourceFilter === val ? 'active' : ''}`}
              onClick={() => setSourceFilter(val)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="grid-2" style={{ marginBottom: 8 }}>
          <div>
            <label className="field-label">{t.exerciseLib.equipmentLbl}</label>
            <select
              className="input"
              value={equipFilter}
              onChange={(e) => setEquipFilter(e.target.value as 'all' | EquipmentType)}
            >
              <option value="all">{t.exerciseLib.filterAll}</option>
              {EQUIPMENT_TYPE_LIST.map((eq) => (
                <option key={eq} value={eq}>
                  {t.exerciseLib.equipmentNames[eq]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">{t.exerciseLib.difficultyLbl}</label>
            <select
              className="input"
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as 'all' | Exercise['difficulty'])}
            >
              <option value="all">{t.exerciseLib.filterAll}</option>
              <option value="Beginner">{t.exerciseLib.diffBeginner}</option>
              <option value="Intermediate">{t.exerciseLib.diffIntermediate}</option>
              <option value="Advanced">{t.exerciseLib.diffAdvanced}</option>
            </select>
          </div>
        </div>

        <label className="field-label">{t.exerciseLib.muscleGroupLbl}</label>
        <div className="chip-row" style={{ margin: 0 }}>
          <button
            type="button"
            className={`chip ${muscleFilter === 'all' ? 'active' : ''}`}
            onClick={() => setMuscleFilter('all')}
          >
            {t.exerciseLib.filterAll}
          </button>
          {MUSCLE_GROUP_LIST.map((mg) => (
            <button
              key={mg}
              type="button"
              className={`chip ${muscleFilter === mg ? 'active' : ''}`}
              onClick={() => setMuscleFilter(mg)}
            >
              {t.exerciseLib.muscleNames[mg]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <div className="muted">{t.exerciseLib.emptyFilter}</div>
        </div>
      ) : (
        filtered.map((ex) => {
          const diffLabel =
            ex.difficulty === 'Beginner'
              ? t.exerciseLib.diffBeginner
              : ex.difficulty === 'Intermediate'
                ? t.exerciseLib.diffIntermediate
                : t.exerciseLib.diffAdvanced;

          return (
            <div
              key={ex.id}
              className="card ex-lib-card"
              onClick={() => onSelectExercise(ex)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectExercise(ex);
                }
              }}
            >
              <img
                src={getExerciseImageUrl(ex)}
                alt={pick(ex.name_ar, ex.name_en)}
                className="ex-thumb"
                loading="lazy"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 14,
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>{pick(ex.name_ar, ex.name_en)}</span>
                  {ex.short_video_url && <Film size={13} color="var(--cyan)" />}
                </div>
                <div className="muted" style={{ marginBottom: 6 }}>
                  {pick(ex.name_en, ex.name_ar)}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <span className={`badge ${ex.is_custom ? 'warn' : 'ok'}`}>
                    {ex.is_custom
                      ? t.exerciseLib.coachCustomBadge
                      : t.exerciseLib.amainoOriginalBadge}
                  </span>
                  <span className="badge">{t.exerciseLib.muscleNames[ex.muscle_group]}</span>
                  <span className="badge">{t.exerciseLib.equipmentNames[ex.equipment]}</span>
                  <span className="badge">{diffLabel}</span>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

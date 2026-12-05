import { useState } from 'react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { analyzeMealImage } from '@/services/aiService';
import { readFileAsDataUrl } from '@/services/storageService';
import { useAppStore } from '@/stores/useAppStore';
import type { ScannedMeal } from '@/types';

interface MealScannerModalProps {
  open: boolean;
  onClose: () => void;
}

export function MealScannerModal({ open, onClose }: MealScannerModalProps) {
  const { t, isAr } = useI18n();
  const apiKey = useAppStore((s) => s.profile.geminiApiKey);
  const addMeal = useAppStore((s) => s.addMeal);
  const showToast = useAppStore((s) => s.showToast);

  const [mode, setMode] = useState<'meal' | 'label'>('meal');
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState<ScannedMeal | null>(null);
  const [servings, setServings] = useState(1);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setScanned(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await analyzeMealImage(dataUrl, mode, apiKey, isAr);
      setScanned(res);
      setServings(1);
    } finally {
      setLoading(false);
    }
  };

  const handleLog = () => {
    if (!scanned) return;
    addMeal({
      name: `${scanned.name}${servings !== 1 ? ` ×${servings}` : ''}`,
      cal: Math.round(scanned.cal * servings),
      protein: Math.round(scanned.protein * servings),
      carbs: Math.round(scanned.carbs * servings),
      fat: Math.round(scanned.fat * servings),
      source: 'scanner',
    });
    showToast(t.food.mealAdded);
    setScanned(null);
    onClose();
  };

  return (
    <Modal open={open} title={t.food.scannerTitle} onClose={onClose}>
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${mode === 'meal' ? 'active' : ''}`}
          onClick={() => setMode('meal')}
        >
          {t.food.modeMeal}
        </button>
        <button
          type="button"
          className={`chip ${mode === 'label' ? 'active' : ''}`}
          onClick={() => setMode('label')}
        >
          {t.food.modeLabel}
        </button>
      </div>

      <p className="muted">{t.food.uploadHint}</p>
      <input
        className="input"
        type="file"
        accept="image/*"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {loading && (
        <div className="stat-box" style={{ marginTop: 10 }}>
          {t.food.analyzing}
        </div>
      )}

      {scanned && (
        <div className="stat-box" style={{ marginTop: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{scanned.name}</div>
          <div className="muted">{scanned.servingInfo}</div>
          <div style={{ margin: '8px 0', fontWeight: 700, fontSize: 13 }}>
            {Math.round(scanned.cal * servings)} kcal • {Math.round(scanned.protein * servings)}g P •{' '}
            {Math.round(scanned.carbs * servings)}g C • {Math.round(scanned.fat * servings)}g F
          </div>

          <label className="field-label">{t.food.servings}</label>
          <input
            className="input"
            type="number"
            step="0.5"
            min="0.5"
            value={servings}
            onChange={(e) => setServings(Math.max(0.5, Number(e.target.value) || 1))}
          />

          <button
            type="button"
            className="btn btn-emerald"
            style={{ width: '100%', marginTop: 10 }}
            onClick={handleLog}
          >
            {t.food.logScanned}
          </button>
        </div>
      )}
    </Modal>
  );
}

import { useState } from 'react';
import { Plus, Trash2, Utensils } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { MealSlotType } from '@/types';

interface CustomFoodModalProps {
  open: boolean;
  mealType: MealSlotType;
  dateISO: string;
  onClose: () => void;
}

export function CustomFoodModal({ open, mealType, dateISO, onClose }: CustomFoodModalProps) {
  const { t, pick } = useI18n();
  const customFoods = useAppStore((s) => s.customFoods);
  const addCustomFood = useAppStore((s) => s.addCustomFood);
  const deleteCustomFood = useAppStore((s) => s.deleteCustomFood);
  const addMeal = useAppStore((s) => s.addMeal);
  const showToast = useAppStore((s) => s.showToast);

  const [nameAr, setNameAr] = useState('');
  const [servingLabel, setServingLabel] = useState('100g');
  const [cal, setCal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [costEgp, setCostEgp] = useState('');
  const [barcode, setBarcode] = useState('');

  const handleSave = () => {
    const trimmed = nameAr.trim();
    const p = parseInt(protein, 10) || 0;
    const c = parseInt(carbs, 10) || 0;
    const f = parseInt(fat, 10) || 0;
    const finalCal = parseInt(cal, 10) || p * 4 + c * 4 + f * 9;

    if (!trimmed || finalCal <= 0) {
      showToast(t.food.enterMacros);
      return;
    }

    addCustomFood({
      nameAr: trimmed,
      nameEn: trimmed,
      servingLabel: servingLabel.trim() || '100g',
      cal: finalCal,
      protein: p,
      carbs: c,
      fat: f,
      costEgp: parseInt(costEgp, 10) || 0,
      barcode: barcode.trim() || undefined,
    });

    setNameAr('');
    setServingLabel('100g');
    setCal('');
    setProtein('');
    setCarbs('');
    setFat('');
    setCostEgp('');
    setBarcode('');
    showToast(t.food.customSavedToast);
  };

  return (
    <Modal
      open={open}
      title={
        <>
          <Utensils size={16} />
          <span>{t.food.customFoodTitle}</span>
        </>
      }
      onClose={onClose}
    >
      <div className="grid-2" style={{ marginBottom: 8 }}>
        <input
          className="input"
          placeholder={t.food.customNamePh}
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
        />
        <input
          className="input"
          placeholder={t.food.customServingPh}
          value={servingLabel}
          onChange={(e) => setServingLabel(e.target.value)}
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 8 }}>
        <input
          className="input"
          type="number"
          placeholder={t.food.calPh}
          value={cal}
          onChange={(e) => setCal(e.target.value)}
        />
        <input
          className="input"
          type="number"
          placeholder={t.food.proPh}
          value={protein}
          onChange={(e) => setProtein(e.target.value)}
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 8 }}>
        <input
          className="input"
          type="number"
          placeholder={t.food.carbPh}
          value={carbs}
          onChange={(e) => setCarbs(e.target.value)}
        />
        <input
          className="input"
          type="number"
          placeholder={t.food.fatPh}
          value={fat}
          onChange={(e) => setFat(e.target.value)}
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 10 }}>
        <input
          className="input"
          type="number"
          placeholder={t.food.customCostPh}
          value={costEgp}
          onChange={(e) => setCostEgp(e.target.value)}
        />
        <input
          className="input"
          placeholder={t.food.customBarcodePh}
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
        />
      </div>

      <button type="button" className="btn btn-emerald" style={{ width: '100%' }} onClick={handleSave}>
        <Plus size={15} />
        <span>{t.food.customSaveBtn}</span>
      </button>

      <hr style={{ border: 'none', borderTop: '1px solid var(--outline)', margin: '14px 0' }} />

      {customFoods.length === 0 ? (
        <div className="muted">{t.food.customEmpty}</div>
      ) : (
        customFoods.map((cf) => (
          <div
            key={cf.id}
            className="stat-box"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>
                {pick(cf.nameAr, cf.nameEn || cf.nameAr)} ({cf.servingLabel})
              </div>
              <div className="muted">
                {cf.cal} kcal • {cf.protein}g P • {cf.carbs}g C • {cf.fat}g F
                {cf.barcode ? ` • #${cf.barcode}` : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  addMeal({
                    name: pick(cf.nameAr, cf.nameEn || cf.nameAr),
                    cal: cf.cal,
                    protein: cf.protein,
                    carbs: cf.carbs,
                    fat: cf.fat,
                    mealType,
                    dateISO,
                    barcode: cf.barcode,
                    source: 'custom',
                  });
                  showToast(t.food.mealAdded);
                }}
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => deleteCustomFood(cf.id)}
                aria-label={t.common.delete}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))
      )}
    </Modal>
  );
}

import { useState } from 'react';
import { Disc } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { calculateBarbellPlates } from '@/utils/calculations';

interface PlateCalcModalProps {
  open: boolean;
  onClose: () => void;
}

export function PlateCalcModal({ open, onClose }: PlateCalcModalProps) {
  const { t } = useI18n();
  const [targetKg, setTargetKg] = useState('100');

  const plates = calculateBarbellPlates(Math.max(20, parseFloat(targetKg) || 20));
  const summary = plates.length ? plates.map((p) => `${p.weightKg}kg`).join(' + ') : t.plan.emptyBar;

  return (
    <Modal
      open={open}
      title={
        <>
          <Disc size={16} />
          <span>{t.plan.plateTitle}</span>
        </>
      }
      onClose={onClose}
    >
      <label className="field-label">{t.plan.targetWeightKg}</label>
      <input
        className="input"
        type="number"
        step="2.5"
        value={targetKg}
        onChange={(e) => setTargetKg(e.target.value)}
      />

      <div className="muted" style={{ marginTop: 10, marginBottom: 8 }}>
        {t.plan.perSide} <strong>{summary}</strong>
      </div>

      <div className="plate-rack">
        {[...plates].reverse().map((p, idx) => (
          <div
            key={`l_${idx}`}
            className="plate"
            style={{ background: p.color, height: p.heightPx, width: p.widthPx }}
          >
            {p.weightKg}
          </div>
        ))}
        <div className="bar-shaft" />
        {plates.map((p, idx) => (
          <div
            key={`r_${idx}`}
            className="plate"
            style={{ background: p.color, height: p.heightPx, width: p.widthPx }}
          >
            {p.weightKg}
          </div>
        ))}
      </div>
    </Modal>
  );
}

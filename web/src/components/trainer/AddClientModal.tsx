import { useState } from 'react';
import { Modal } from '@/components/layout/Modal';
import { SPLITS } from '@/data/splits';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { FitnessGoal } from '@/types';

interface AddClientModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddClientModal({ open, onClose }: AddClientModalProps) {
  const { t, pick } = useI18n();
  const addCoachClient = useAppStore((s) => s.addCoachClient);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('bulk');
  const [weightKg, setWeightKg] = useState('75');
  const [kcal, setKcal] = useState('2500');
  const [splitId, setSplitId] = useState('ul4');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addCoachClient({
      name: name.trim(),
      email: email.trim() || undefined,
      goal,
      currentWeightKg: parseFloat(weightKg) || 75,
      targetKcal: parseInt(kcal, 10) || 2500,
      splitId,
      notes: notes.trim() || undefined,
      tags: [goal === 'bulk' ? pick('تضخيم', 'Bulk') : goal === 'cut' ? pick('تنشيف', 'Cut') : pick('ثبات', 'Maint')],
    });
    setName('');
    setEmail('');
    setNotes('');
    onClose();
  };

  return (
    <Modal open={open} title={t.trainer.addNewClientBtn} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <label className="field-label">{t.progress.clientNamePh}</label>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ marginBottom: 8 }}
        />

        <label className="field-label">{t.progress.clientEmailPh}</label>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ marginBottom: 8 }}
        />

        <div className="grid-2" style={{ marginBottom: 8 }}>
          <div>
            <label className="field-label">{t.profile.goal}</label>
            <select
              className="input"
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
            >
              <option value="bulk">{t.profile.bulk}</option>
              <option value="cut">{t.profile.cut}</option>
              <option value="maint">{t.profile.maint}</option>
            </select>
          </div>
          <div>
            <label className="field-label">{t.profile.weight}</label>
            <input
              className="input"
              type="number"
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 8 }}>
          <div>
            <label className="field-label">{t.progress.clientKcalPh}</label>
            <input
              className="input"
              type="number"
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">{t.plan.splitLbl}</label>
            <select
              className="input"
              value={splitId}
              onChange={(e) => setSplitId(e.target.value)}
            >
              {SPLITS.map((s) => (
                <option key={s.id} value={s.id}>
                  {pick(s.ar, s.en)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="field-label">{t.progress.clientNotesPh}</label>
        <input
          className="input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          style={{ marginBottom: 12 }}
        />

        <button type="submit" className="btn" style={{ width: '100%' }}>
          {t.progress.addClient}
        </button>
      </form>
    </Modal>
  );
}

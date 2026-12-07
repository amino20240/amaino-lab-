import { useEffect, useState } from 'react';
import { Dumbbell, GraduationCap } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { FitnessGoal, Sex, UserRole } from '@/types';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { t } = useI18n();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const signOut = useAppStore((s) => s.signOut);
  const showToast = useAppStore((s) => s.showToast);

  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [age, setAge] = useState(String(profile.age));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [actMultiplier, setActMultiplier] = useState(String(profile.actMultiplier));

  useEffect(() => {
    if (!open) return;
    setName(profile.name);
    setRole(profile.role);
    setSex(profile.sex);
    setAge(String(profile.age));
    setWeightKg(String(profile.weightKg));
    setHeightCm(String(profile.heightCm));
    setGoal(profile.goal);
    setActMultiplier(String(profile.actMultiplier));
  }, [open, profile]);

  const handleSave = () => {
    updateProfile(
      {
        name: name.trim() || profile.name,
        role,
        sex,
        age: Math.max(14, Number(age) || 25),
        weightKg: Math.max(35, Number(weightKg) || 75),
        heightCm: Math.max(120, Number(heightCm) || 175),
        goal,
        actMultiplier: Number(actMultiplier) || 1.55,
      },
      true
    );
    onClose();
    showToast(t.profile.savedToast);
  };

  return (
    <Modal open={open} title={t.profile.title} onClose={onClose}>
      <label className="field-label">{t.profile.name}</label>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} />

      <label className="field-label" style={{ marginTop: 8 }}>
        {t.profile.role}
      </label>
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${role === 'trainee' ? 'active' : ''}`}
          onClick={() => setRole('trainee')}
        >
          <Dumbbell size={14} />
          <span>{t.auth.roleTrainee}</span>
        </button>
        <button
          type="button"
          className={`chip ${role === 'coach' ? 'active' : ''}`}
          onClick={() => setRole('coach')}
        >
          <GraduationCap size={14} />
          <span>{t.auth.roleCoach}</span>
        </button>
      </div>

      <div className="grid-2" style={{ marginTop: 8 }}>
        <div>
          <label className="field-label">{t.profile.sex}</label>
          <select className="input" value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
            <option value="m">{t.profile.male}</option>
            <option value="f">{t.profile.female}</option>
          </select>
        </div>
        <div>
          <label className="field-label">{t.profile.age}</label>
          <input className="input" type="number" value={age} onChange={(e) => setAge(e.target.value)} />
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 8 }}>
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
        <div>
          <label className="field-label">{t.profile.height}</label>
          <input
            className="input"
            type="number"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 8 }}>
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
          <label className="field-label">{t.profile.activity}</label>
          <select
            className="input"
            value={actMultiplier}
            onChange={(e) => setActMultiplier(e.target.value)}
          >
            <option value="1.375">{t.profile.actLow}</option>
            <option value="1.55">{t.profile.actMed}</option>
            <option value="1.725">{t.profile.actHigh}</option>
          </select>
        </div>
      </div>

      <button
        type="button"
        className="btn"
        style={{ width: '100%', marginTop: 14 }}
        onClick={handleSave}
      >
        {t.profile.saveBtn}
      </button>

      <button
        type="button"
        className="btn btn-danger"
        style={{ width: '100%', marginTop: 8 }}
        onClick={() => {
          onClose();
          void signOut();
        }}
      >
        {t.auth.signOut}
      </button>
    </Modal>
  );
}

import { useEffect, useState } from 'react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { playBeep } from '@/utils/audio';

interface TempoPacerModalProps {
  open: boolean;
  onClose: () => void;
}

export function TempoPacerModal({ open, onClose }: TempoPacerModalProps) {
  const { t } = useI18n();
  const [running, setRunning] = useState(false);
  const [tempo, setTempo] = useState({ phaseIdx: 0, secondsLeft: 0 });

  const phases = [
    { name: t.plan.phaseEccentric, sec: 3, freq: 520 },
    { name: t.plan.phasePause, sec: 1, freq: 720 },
    { name: t.plan.phaseConcentric, sec: 1, freq: 940 },
  ];

  useEffect(() => {
    if (!open) {
      setRunning(false);
      setTempo({ phaseIdx: 0, secondsLeft: 0 });
    }
  }, [open]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTempo((prev) => {
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }
        const nextIdx = (prev.phaseIdx + 1) % 3;
        const nextFreq = nextIdx === 0 ? 520 : nextIdx === 1 ? 720 : 940;
        const nextSec = nextIdx === 0 ? 3 : 1;
        playBeep(nextFreq, 0.1);
        return { phaseIdx: nextIdx, secondsLeft: nextSec };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handleStart = () => {
    setTempo({ phaseIdx: 0, secondsLeft: phases[0].sec });
    playBeep(phases[0].freq, 0.1);
    setRunning(true);
  };

  return (
    <Modal open={open} title={`⏱️ ${t.plan.tempoTitle}`} onClose={onClose}>
      <div className="stat-box" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          {running ? phases[tempo.phaseIdx].name : t.plan.tempoReady}
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, color: 'var(--cyan)' }}>
          {tempo.secondsLeft}
        </div>
      </div>
      <button
        type="button"
        className="btn"
        style={{ width: '100%', marginTop: 12 }}
        onClick={handleStart}
      >
        {t.plan.tempoStart}
      </button>
    </Modal>
  );
}

import { useEffect, useState } from 'react';
import { playBeep } from '@/utils/audio';

export function useRestTimer(onComplete?: () => void) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(90);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playBeep(1040, 0.18);
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, onComplete]);

  return {
    secondsLeft,
    totalSeconds,
    startRest: (sec = 90) => {
      const safe = Math.max(10, sec);
      setTotalSeconds(safe);
      setSecondsLeft(safe);
    },
    adjustRest: (delta: number) => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev + delta);
        setTotalSeconds((tot) => Math.max(tot, next));
        return next;
      });
    },
    cancelRest: () => setSecondsLeft(0),
  };
}

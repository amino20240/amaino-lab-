import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Camera, RefreshCw, RotateCcw, Video, VideoOff, Volume2, VolumeX, X } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { detectPoseFrame, loadPoseLandmarker } from '@/services/poseService';
import { useAppStore } from '@/stores/useAppStore';
import type { PoseAnalysisResult, PoseExerciseId, PoseRepPhase } from '@/types';
import { playBeep, speakCue } from '@/utils/audio';
import { drawPoseSkeleton, evaluateExercisePose } from '@/utils/poseBiomechanics';

interface FormCamModalProps {
  open: boolean;
  initialExercise?: PoseExerciseId;
  onClose: () => void;
}

const EXERCISE_OPTIONS: PoseExerciseId[] = ['squat', 'pushup', 'deadlift', 'ohp', 'bicep'];

export function FormCamModal({ open, initialExercise = 'squat', onClose }: FormCamModalProps) {
  const { t, lang, pick } = useI18n();
  const showToast = useAppStore((s) => s.showToast);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);

  const [selectedEx, setSelectedEx] = useState<PoseExerciseId>(initialExercise);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [camActive, setCamActive] = useState(false);
  const [modelState, setModelState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [repCount, setRepCount] = useState(0);
  const [analysis, setAnalysis] = useState<PoseAnalysisResult | null>(null);

  const selectedExRef = useRef<PoseExerciseId>(selectedEx);
  const facingRef = useRef<'user' | 'environment'>(facingMode);
  const voiceRef = useRef<boolean>(voiceEnabled);
  const phaseRef = useRef<PoseRepPhase>('up');
  const lastCueIdRef = useRef<string>('');
  const lastSpokenMsRef = useRef<number>(0);
  const lastUiUpdateMsRef = useRef<number>(0);
  const lastTimestampMsRef = useRef<number>(0);

  useEffect(() => {
    selectedExRef.current = selectedEx;
    phaseRef.current = 'up';
    lastCueIdRef.current = '';
    setRepCount(0);
    setAnalysis(null);
  }, [selectedEx]);

  useEffect(() => {
    if (open && initialExercise) {
      setSelectedEx(initialExercise);
    }
  }, [open, initialExercise]);

  useEffect(() => {
    facingRef.current = facingMode;
  }, [facingMode]);

  useEffect(() => {
    voiceRef.current = voiceEnabled;
    if (!voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [voiceEnabled]);

  const stopStream = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCamActive(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
    }
    return () => stopStream();
  }, [open, stopStream]);

  const startPoseLoop = useCallback(async (modeOverride?: 'user' | 'environment') => {
    const activeFacing = modeOverride ?? facingRef.current;
    try {
      stopStream();
      setModelState('loading');

      const [stream, landmarker] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: activeFacing, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        }),
        loadPoseLandmarker(),
      ]);

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setModelState('ready');
      setCamActive(true);
      runningRef.current = true;
      phaseRef.current = 'up';
      lastTimestampMsRef.current = 0;

      const tick = () => {
        if (!runningRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;

        const now = performance.now();
        const safeTs = now > lastTimestampMsRef.current ? now : lastTimestampMsRef.current + 1;
        lastTimestampMsRef.current = safeTs;

        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

          const landmarks = detectPoseFrame(landmarker, video, safeTs);
          const result = evaluateExercisePose(selectedExRef.current, landmarks, phaseRef.current);
          phaseRef.current = result.phase;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawPoseSkeleton(
              ctx,
              landmarks,
              canvas.width,
              canvas.height,
              result.severity,
              facingRef.current === 'user'
            );
          }

          if (result.repIncrement) {
            setRepCount((r) => r + 1);
            playBeep(920, 0.08);
          }

          if (now - lastUiUpdateMsRef.current >= 90 || result.repIncrement) {
            lastUiUpdateMsRef.current = now;
            setAnalysis(result);
          }

          if (
            voiceRef.current &&
            result.detected &&
            (result.severity === 'error' || result.severity === 'warn' || result.repIncrement)
          ) {
            const cueChanged = result.cueId !== lastCueIdRef.current;
            const cooldownPassed = now - lastSpokenMsRef.current > (cueChanged ? 2200 : 4200);
            if (cooldownPassed) {
              lastCueIdRef.current = result.cueId;
              lastSpokenMsRef.current = now;
              speakCue(lang === 'ar' ? result.feedbackAr : result.feedbackEn, lang);
            }
          }
        }

        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    } catch (err) {
      stopStream();
      const isMediaErr =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'NotFoundError' || err.name === 'NotReadableError');
      if (isMediaErr) {
        setModelState('idle');
        showToast(t.plan.camDenied);
      } else {
        setModelState('error');
        showToast(t.pose.modelError);
      }
    }
  }, [lang, showToast, stopStream, t.plan.camDenied, t.pose.modelError]);

  const handleFlipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (camActive) {
      void startPoseLoop(next);
    }
  };

  const feedbackText =
    modelState === 'loading'
      ? t.pose.loadingModel
      : modelState === 'error'
        ? t.pose.modelError
        : analysis
          ? pick(analysis.feedbackAr, analysis.feedbackEn)
          : t.plan.formCamHint;

  const isErrorFeedback =
    modelState === 'error' || (Boolean(analysis?.detected) && analysis?.severity === 'error');
  const feedbackClass = isErrorFeedback
    ? 'pose-feedback error'
    : analysis && analysis.detected
      ? `pose-feedback ${analysis.severity}`
      : 'pose-feedback';

  return (
    <Modal
      open={open}
      title={
        <>
          <Camera size={16} />
          <span>{t.plan.formCamTitle}</span>
        </>
      }
      onClose={onClose}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span className="badge ok" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Activity size={12} />
          <span>{t.pose.badge}</span>
        </span>
        {camActive && modelState === 'ready' && (
          <span className="badge">{t.pose.modelReady}</span>
        )}
      </div>

      <label className="field-label">{t.pose.selectExLbl}</label>
      <div className="chip-row" style={{ marginBottom: 10 }}>
        {EXERCISE_OPTIONS.map((exId) => (
          <button
            key={exId}
            type="button"
            className={`chip ${selectedEx === exId ? 'active' : ''}`}
            onClick={() => setSelectedEx(exId)}
          >
            {t.pose.exercises[exId]}
          </button>
        ))}
      </div>

      <div className="pose-stage">
        <video
          ref={videoRef}
          className={`pose-video ${facingMode === 'user' ? 'mirrored' : ''}`}
          autoPlay
          playsInline
          muted
        />
        <canvas ref={canvasRef} className="pose-canvas" />

        {camActive && (
          <div className="pose-hud-overlay">
            <span className="pose-pill">
              {t.pose.repsLbl}: {repCount}
            </span>
            <span className="pose-pill">
              {analysis?.phase === 'down' ? t.pose.phaseDown : t.pose.phaseUp}
            </span>
            <span className="pose-pill">
              {t.pose.scoreLbl}: {analysis?.detected ? `${analysis.formScore}%` : '—'}
            </span>
          </div>
        )}
      </div>

      <div className={feedbackClass} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        {isErrorFeedback && <X size={16} aria-hidden="true" style={{ flexShrink: 0 }} />}
        <span>{feedbackText}</span>
      </div>

      {analysis?.detected && (
        <div className="grid-3" style={{ marginTop: 10 }}>
          <div className="stat-box">
            <div className="stat-label">{t.pose.repsLbl}</div>
            <div className="stat-val" style={{ fontSize: 18 }}>{repCount}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">{t.pose.angleLbl}</div>
            <div className="stat-val" style={{ fontSize: 18 }}>{analysis.metrics.primaryAngle}°</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">{t.pose.postureLbl}</div>
            <div className="stat-val" style={{ fontSize: 18 }}>
              {analysis.metrics.postureAngle != null ? `${analysis.metrics.postureAngle}°` : `${analysis.formScore}%`}
            </div>
          </div>
        </div>
      )}

      <div className="chip-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="chip"
          onClick={handleFlipCamera}
        >
          <RefreshCw size={13} />
          <span>{t.pose.flipCamBtn}</span>
        </button>
        <button
          type="button"
          className={`chip ${voiceEnabled ? 'active' : ''}`}
          onClick={() => setVoiceEnabled((v) => !v)}
        >
          {voiceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span>{voiceEnabled ? t.pose.voiceOn : t.pose.voiceOff}</span>
        </button>
        <button
          type="button"
          className="chip"
          onClick={() => {
            phaseRef.current = 'up';
            setRepCount(0);
          }}
        >
          <RotateCcw size={13} />
          <span>{t.pose.resetRepsBtn}</span>
        </button>
      </div>

      <div className="grid-2" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="btn btn-emerald"
          disabled={modelState === 'loading'}
          onClick={() => void startPoseLoop()}
        >
          <Video size={15} />
          <span>{t.plan.startCam}</span>
        </button>
        <button type="button" className="btn btn-secondary" onClick={stopStream}>
          <VideoOff size={15} />
          <span>{t.plan.stopCam}</span>
        </button>
      </div>
    </Modal>
  );
}

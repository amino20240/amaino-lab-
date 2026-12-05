import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type {
  PoseAnalysisResult,
  PoseExerciseId,
  PoseRepPhase,
  PoseSeverity,
} from '@/types';

export const POSE_LANDMARK = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const POSE_SKELETON_EDGES: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 31],
  [28, 32],
];

function vis(lm: NormalizedLandmark | undefined): number {
  return lm?.visibility ?? 0.9;
}

export function calculateAngleDeg(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const magBA = Math.hypot(bax, bay);
  const magBC = Math.hypot(bcx, bcy);
  if (magBA < 1e-5 || magBC < 1e-5) return 180;
  const cosTheta = Math.max(-1, Math.min(1, (bax * bcx + bay * bcy) / (magBA * magBC)));
  return Math.round((Math.acos(cosTheta) * 180) / Math.PI);
}

function calculateVerticalTiltDeg(top: NormalizedLandmark, bottom: NormalizedLandmark): number {
  const dx = Math.abs(top.x - bottom.x);
  const dy = Math.abs(bottom.y - top.y);
  if (dx < 1e-5 && dy < 1e-5) return 0;
  return Math.round((Math.atan2(dx, Math.max(1e-4, dy)) * 180) / Math.PI);
}

interface SideJoints {
  shoulder: NormalizedLandmark;
  elbow: NormalizedLandmark;
  wrist: NormalizedLandmark;
  hip: NormalizedLandmark;
  knee: NormalizedLandmark;
  ankle: NormalizedLandmark;
  bothSidesVisible: boolean;
}

function selectActiveSide(landmarks: NormalizedLandmark[]): SideJoints | null {
  if (landmarks.length < 29) return null;

  const lVis =
    vis(landmarks[POSE_LANDMARK.LEFT_SHOULDER]) +
    vis(landmarks[POSE_LANDMARK.LEFT_HIP]) +
    vis(landmarks[POSE_LANDMARK.LEFT_KNEE]) +
    vis(landmarks[POSE_LANDMARK.LEFT_ELBOW]);

  const rVis =
    vis(landmarks[POSE_LANDMARK.RIGHT_SHOULDER]) +
    vis(landmarks[POSE_LANDMARK.RIGHT_HIP]) +
    vis(landmarks[POSE_LANDMARK.RIGHT_KNEE]) +
    vis(landmarks[POSE_LANDMARK.RIGHT_ELBOW]);

  if (Math.max(lVis, rVis) < 1.8) return null;

  const useLeft = lVis >= rVis;
  const bothSidesVisible = lVis >= 2.6 && rVis >= 2.6;

  return {
    shoulder: landmarks[useLeft ? POSE_LANDMARK.LEFT_SHOULDER : POSE_LANDMARK.RIGHT_SHOULDER],
    elbow: landmarks[useLeft ? POSE_LANDMARK.LEFT_ELBOW : POSE_LANDMARK.RIGHT_ELBOW],
    wrist: landmarks[useLeft ? POSE_LANDMARK.LEFT_WRIST : POSE_LANDMARK.RIGHT_WRIST],
    hip: landmarks[useLeft ? POSE_LANDMARK.LEFT_HIP : POSE_LANDMARK.RIGHT_HIP],
    knee: landmarks[useLeft ? POSE_LANDMARK.LEFT_KNEE : POSE_LANDMARK.RIGHT_KNEE],
    ankle: landmarks[useLeft ? POSE_LANDMARK.LEFT_ANKLE : POSE_LANDMARK.RIGHT_ANKLE],
    bothSidesVisible,
  };
}

export function mapExerciseIdToPose(exerciseId: string, nameHint = ''): PoseExerciseId {
  const key = `${exerciseId} ${nameHint}`.toLowerCase();
  if (key.includes('push') || key.includes('bench') || key.includes('press_up') || key.includes('dip')) {
    return key.includes('ohp') || key.includes('shoulder') || key.includes('overhead') ? 'ohp' : 'pushup';
  }
  if (key.includes('deadlift') || key.includes('rdl') || key.includes('hinge') || key.includes('good_morning')) {
    return 'deadlift';
  }
  if (key.includes('ohp') || key.includes('shoulder') || key.includes('arnold') || key.includes('military')) {
    return 'ohp';
  }
  if (key.includes('curl') || key.includes('bicep') || key.includes('hammer') || key.includes('preacher')) {
    return 'bicep';
  }
  return 'squat';
}

export function evaluateExercisePose(
  exercise: PoseExerciseId,
  landmarks: NormalizedLandmark[] | undefined,
  prevPhase: PoseRepPhase
): PoseAnalysisResult {
  const side = landmarks ? selectActiveSide(landmarks) : null;
  if (!side || !landmarks) {
    return {
      exercise,
      detected: false,
      formScore: 0,
      severity: 'neutral',
      feedbackAr: 'قف بالكامل داخل إطار الكاميرا (من الجانب أو الأمام) لبدء التحليل.',
      feedbackEn: 'Step back so your full body is visible inside the camera frame.',
      cueId: 'no_pose',
      phase: prevPhase,
      repIncrement: false,
      metrics: { primaryAngle: 0 },
    };
  }

  if (exercise === 'squat') {
    const kneeAngle = calculateAngleDeg(side.hip, side.knee, side.ankle);
    const hipAngle = calculateAngleDeg(side.shoulder, side.hip, side.knee);
    const torsoTilt = calculateVerticalTiltDeg(side.shoulder, side.hip);

    const leftKneeAngle = calculateAngleDeg(
      landmarks[POSE_LANDMARK.LEFT_HIP],
      landmarks[POSE_LANDMARK.LEFT_KNEE],
      landmarks[POSE_LANDMARK.LEFT_ANKLE]
    );
    const rightKneeAngle = calculateAngleDeg(
      landmarks[POSE_LANDMARK.RIGHT_HIP],
      landmarks[POSE_LANDMARK.RIGHT_KNEE],
      landmarks[POSE_LANDMARK.RIGHT_ANKLE]
    );
    const symmetryDiff = side.bothSidesVisible ? Math.abs(leftKneeAngle - rightKneeAngle) : 0;

    let phase: PoseRepPhase = prevPhase;
    let repIncrement = false;
    if (prevPhase === 'up' && kneeAngle <= 104) {
      phase = 'down';
    } else if (prevPhase === 'down' && kneeAngle >= 152) {
      phase = 'up';
      repIncrement = true;
    }

    let score = 96;
    let severity: PoseSeverity = 'good';
    let cueId = 'squat_good';
    let feedbackAr = 'أداء ممتاز! حافظ على استقامة الصدر واتزان النزول.';
    let feedbackEn = 'Clean form! Keep chest proud and balanced tempo.';

    if (torsoTilt > 48) {
      score -= 28;
      severity = 'error';
      cueId = 'squat_lean';
      feedbackAr = 'ارفع صدرك للأعلى ولا تمِل بجذعك للأمام زيادة!';
      feedbackEn = 'Chest up! Excessive forward torso lean detected.';
    } else if (symmetryDiff > 20) {
      score -= 20;
      severity = 'warn';
      cueId = 'squat_symmetry';
      feedbackAr = 'وزّع الحمل بالتساوي بين الرجلين وافتح الركبتين للخارج.';
      feedbackEn = 'Shift weight evenly on both legs and push knees out.';
    } else if (kneeAngle <= 104) {
      score = 98;
      severity = 'good';
      cueId = 'squat_depth_ok';
      feedbackAr = 'عمق مثالي (موازي للأرض)! ادفع من منتصف القدم للأعلى.';
      feedbackEn = 'Great parallel depth! Drive strongly through mid-foot.';
    } else if (kneeAngle < 138) {
      score -= 12;
      severity = 'warn';
      cueId = 'squat_deeper';
      feedbackAr = 'انزل أعمق قليلاً للوصول إلى زاوية 90–100° في الركبة.';
      feedbackEn = 'Squat a bit deeper to hit full 90–100° knee depth.';
    }

    return {
      exercise,
      detected: true,
      formScore: Math.max(40, Math.min(100, score)),
      severity,
      feedbackAr,
      feedbackEn,
      cueId,
      phase,
      repIncrement,
      metrics: {
        primaryAngle: kneeAngle,
        secondaryAngle: hipAngle,
        postureAngle: torsoTilt,
        symmetryDiff,
      },
    };
  }

  if (exercise === 'pushup') {
    const elbowAngle = calculateAngleDeg(side.shoulder, side.elbow, side.wrist);
    const bodyLineAngle = calculateAngleDeg(side.shoulder, side.hip, side.ankle);

    let phase: PoseRepPhase = prevPhase;
    let repIncrement = false;
    if (prevPhase === 'up' && elbowAngle <= 96) {
      phase = 'down';
    } else if (prevPhase === 'down' && elbowAngle >= 154) {
      phase = 'up';
      repIncrement = true;
    }

    let score = 95;
    let severity: PoseSeverity = 'good';
    let cueId = 'pushup_good';
    let feedbackAr = 'جسمك على خط مستقيم! استمر بتحكم كامل.';
    let feedbackEn = 'Strong plank line! Maintain controlled reps.';

    if (bodyLineAngle < 152) {
      score -= 30;
      severity = 'error';
      cueId = 'pushup_hips';
      feedbackAr = 'شد عضلات البطن والمؤخرة — لا تترك الحوض يهبط أو يرتفع!';
      feedbackEn = 'Brace your core & glutes — keep hips aligned in a straight line!';
    } else if (elbowAngle <= 96) {
      score = 99;
      severity = 'good';
      cueId = 'pushup_depth_ok';
      feedbackAr = 'نزول كامل ممتاز! ادفع للأعلى بقوة.';
      feedbackEn = 'Full chest depth! Press smoothly back to lockout.';
    } else if (elbowAngle < 136) {
      score -= 12;
      severity = 'warn';
      cueId = 'pushup_deeper';
      feedbackAr = 'انزل بصدرك أكثر حتى تصبح زاوية الكوع قريبة من 90°.';
      feedbackEn = 'Lower chest closer to the floor (~90° elbow angle).';
    }

    return {
      exercise,
      detected: true,
      formScore: Math.max(40, Math.min(100, score)),
      severity,
      feedbackAr,
      feedbackEn,
      cueId,
      phase,
      repIncrement,
      metrics: {
        primaryAngle: elbowAngle,
        postureAngle: bodyLineAngle,
      },
    };
  }

  if (exercise === 'deadlift') {
    const hipAngle = calculateAngleDeg(side.shoulder, side.hip, side.knee);
    const kneeAngle = calculateAngleDeg(side.hip, side.knee, side.ankle);
    const torsoTilt = calculateVerticalTiltDeg(side.shoulder, side.hip);

    let phase: PoseRepPhase = prevPhase;
    let repIncrement = false;
    if (prevPhase === 'up' && hipAngle <= 122) {
      phase = 'down';
    } else if (prevPhase === 'down' && hipAngle >= 164) {
      phase = 'up';
      repIncrement = true;
    }

    let score = 95;
    let severity: PoseSeverity = 'good';
    let cueId = 'deadlift_good';
    let feedbackAr = 'مفصل الورك مضبوط والظهر ثابت — ادفع الحوض للأمام عند الصعود.';
    let feedbackEn = 'Solid hip hinge & neutral spine — drive hips forward at lockout.';

    if (kneeAngle < 105 && hipAngle < 140) {
      score -= 22;
      severity = 'warn';
      cueId = 'deadlift_squatting';
      feedbackAr = 'ارفع الحوض قليلاً — ادفع الورك للخلف ولا تحوّل الديدليفت إلى سكوات.';
      feedbackEn = 'Keep hips higher — push hips back rather than squatting the weight.';
    } else if (torsoTilt > 75) {
      score -= 25;
      severity = 'error';
      cueId = 'deadlift_torso';
      feedbackAr = 'ارفع الصدر وثبّت اللاتس لتجنب تقوس أسفل الظهر!';
      feedbackEn = 'Engage lats and lift chest — avoid lower-back rounding!';
    } else if (hipAngle >= 166 && prevPhase === 'down') {
      score = 99;
      severity = 'good';
      cueId = 'deadlift_lockout';
      feedbackAr = 'قفل ممتاز للورك بدون ميلان للخلف!';
      feedbackEn = 'Clean glute lockout without hyperextending!';
    }

    return {
      exercise,
      detected: true,
      formScore: Math.max(40, Math.min(100, score)),
      severity,
      feedbackAr,
      feedbackEn,
      cueId,
      phase,
      repIncrement,
      metrics: {
        primaryAngle: hipAngle,
        secondaryAngle: kneeAngle,
        postureAngle: torsoTilt,
      },
    };
  }

  if (exercise === 'ohp') {
    const elbowAngle = calculateAngleDeg(side.shoulder, side.elbow, side.wrist);
    const bodyLineAngle = calculateAngleDeg(side.shoulder, side.hip, side.ankle);
    const wristSymmetryDiff = side.bothSidesVisible
      ? Math.round(Math.abs(landmarks[POSE_LANDMARK.LEFT_WRIST].y - landmarks[POSE_LANDMARK.RIGHT_WRIST].y) * 100)
      : 0;
    const wristAboveShoulder = side.wrist.y < side.shoulder.y;

    let phase: PoseRepPhase = prevPhase;
    let repIncrement = false;
    if (prevPhase === 'up' && elbowAngle <= 105) {
      phase = 'down';
    } else if (prevPhase === 'down' && elbowAngle >= 160 && wristAboveShoulder) {
      phase = 'up';
      repIncrement = true;
    }

    let score = 95;
    let severity: PoseSeverity = 'good';
    let cueId = 'ohp_good';
    let feedbackAr = 'مسار ضغط رأسي نظيف وثابت!';
    let feedbackEn = 'Clean vertical press path with braced core!';

    if (bodyLineAngle < 158) {
      score -= 28;
      severity = 'error';
      cueId = 'ohp_arch';
      feedbackAr = 'شد البطن والمؤخرة فوراً — لا تقوّس أسفل الظهر أثناء الضغط!';
      feedbackEn = 'Brace abs & glutes — stop overarching your lower back!';
    } else if (wristSymmetryDiff > 9) {
      score -= 16;
      severity = 'warn';
      cueId = 'ohp_symmetry';
      feedbackAr = 'ارفع الذراعين بمستوى متوازن في نفس الوقت.';
      feedbackEn = 'Press both arms evenly at the same height.';
    } else if (elbowAngle >= 160 && wristAboveShoulder) {
      score = 99;
      severity = 'good';
      cueId = 'ohp_lockout';
      feedbackAr = 'فرد كامل ممتاز فوق الرأس! انزل بتحكم إلى أعلى الصدر.';
      feedbackEn = 'Full overhead lockout! Lower with control to upper chest.';
    }

    return {
      exercise,
      detected: true,
      formScore: Math.max(40, Math.min(100, score)),
      severity,
      feedbackAr,
      feedbackEn,
      cueId,
      phase,
      repIncrement,
      metrics: {
        primaryAngle: elbowAngle,
        postureAngle: bodyLineAngle,
        symmetryDiff: wristSymmetryDiff,
      },
    };
  }

  // Bicep Curl
  const elbowAngle = calculateAngleDeg(side.shoulder, side.elbow, side.wrist);
  const upperArmSwingAngle = calculateAngleDeg(side.elbow, side.shoulder, side.hip);

  let phase: PoseRepPhase = prevPhase;
  let repIncrement = false;
  if (prevPhase === 'up' && elbowAngle <= 56) {
    phase = 'down';
  } else if (prevPhase === 'down' && elbowAngle >= 148) {
    phase = 'up';
    repIncrement = true;
  }

  let score = 96;
  let severity: PoseSeverity = 'good';
  let cueId = 'bicep_good';
  let feedbackAr = 'كوع ثابت وعزل ممتاز للبايسبس!';
  let feedbackEn = 'Elbows pinned nicely — great bicep isolation!';

  if (upperArmSwingAngle > 34) {
    score -= 26;
    severity = 'error';
    cueId = 'bicep_swing';
    feedbackAr = 'ثبّت مرفقك بجانب جذعك ولا تمرجح الكتف للأمام!';
    feedbackEn = 'Pin elbows to your ribs — stop swinging your upper arm!';
  } else if (elbowAngle <= 56) {
    score = 99;
    severity = 'good';
    cueId = 'bicep_peak';
    feedbackAr = 'انقباض قمة ممتاز! انزل ببطء حتى الفرد الكامل.';
    feedbackEn = 'Strong peak contraction! Lower slowly to full stretch.';
  }

  return {
    exercise,
    detected: true,
    formScore: Math.max(40, Math.min(100, score)),
    severity,
    feedbackAr,
    feedbackEn,
    cueId,
    phase,
    repIncrement,
    metrics: {
      primaryAngle: elbowAngle,
      postureAngle: upperArmSwingAngle,
    },
  };
}

export function drawPoseSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[] | undefined,
  width: number,
  height: number,
  severity: PoseSeverity,
  mirrored: boolean
): void {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length === 0) return;

  const lineColor =
    severity === 'error'
      ? '#EF4444'
      : severity === 'warn'
        ? '#F59E0B'
        : severity === 'good'
          ? '#10B981'
          : '#06B6D4';

  const px = (lm: NormalizedLandmark) => (mirrored ? (1 - lm.x) * width : lm.x * width);
  const py = (lm: NormalizedLandmark) => lm.y * height;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = lineColor;

  for (const [aIdx, bIdx] of POSE_SKELETON_EDGES) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) continue;
    ctx.beginPath();
    ctx.moveTo(px(a), py(a));
    ctx.lineTo(px(b), py(b));
    ctx.stroke();
  }

  const keyIndices = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  for (const idx of keyIndices) {
    const lm = landmarks[idx];
    if (!lm || (lm.visibility ?? 1) < 0.35) continue;
    const x = px(lm);
    const y = py(lm);

    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#0B1020';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = lineColor;
    ctx.stroke();
  }

  ctx.restore();
}

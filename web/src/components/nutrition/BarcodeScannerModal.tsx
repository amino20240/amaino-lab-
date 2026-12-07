import { useEffect, useRef, useState } from 'react';
import { Barcode, Camera, Plus, Search, VideoOff } from 'lucide-react';
import { Modal } from '@/components/layout/Modal';
import { useI18n } from '@/hooks/useI18n';
import { lookupBarcodeProduct, type BarcodeProductMatch } from '@/services/barcodeService';
import { useAppStore } from '@/stores/useAppStore';
import type { MealSlotType } from '@/types';

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (opts?: { formats?: string[] }): BarcodeDetectorLike;
}

interface BarcodeScannerModalProps {
  open: boolean;
  mealType: MealSlotType;
  dateISO: string;
  onClose: () => void;
}

const SAMPLE_EGYPTIAN_CODES = [
  { code: '6221007001014', labelAr: 'لبن جهينة خالي الدسم', labelEn: 'Juhayna Skim Milk' },
  { code: '6221007002059', labelAr: 'زبادي يوناني جهينة', labelEn: 'Juhayna Greek Yogurt' },
  { code: '6221024000127', labelAr: 'تونة صن شاين', labelEn: 'Sunshine Tuna' },
  { code: '6223003190012', labelAr: 'شوفان أبو عوف', labelEn: 'Abu Auf Oats' },
  { code: '6221032001093', labelAr: 'توست ريتش بيك', labelEn: 'Rich Bake Toast' },
];

export function BarcodeScannerModal({ open, mealType, dateISO, onClose }: BarcodeScannerModalProps) {
  const { t, pick } = useI18n();
  const customFoods = useAppStore((s) => s.customFoods);
  const addMeal = useAppStore((s) => s.addMeal);
  const addCustomFood = useAppStore((s) => s.addCustomFood);
  const showToast = useAppStore((s) => s.showToast);

  const [codeInput, setCodeInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [match, setMatch] = useState<BarcodeProductMatch | null>(null);
  const [grams, setGrams] = useState('100');

  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [customName, setCustomName] = useState('');
  const [customCal, setCustomCal] = useState('');
  const [customP, setCustomP] = useState('');
  const [customC, setCustomC] = useState('');
  const [customF, setCustomF] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
    }
    return () => stopCamera();
  }, [open]);

  const handleLookup = async (raw?: string) => {
    const target = (raw ?? codeInput).trim();
    if (!target) return;
    setCodeInput(target);
    setSearching(true);
    setNotFoundCode(null);
    setMatch(null);
    try {
      const found = await lookupBarcodeProduct(target, customFoods);
      if (found) {
        setMatch(found);
        setGrams(String(found.baseGrams));
      } else {
        setNotFoundCode(target);
      }
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (!camActive) return;
    const win = window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor };
    if (!win.BarcodeDetector) {
      setCamError(t.food.barcodeCamUnsupported);
      stopCamera();
      return;
    }

    const detector = new win.BarcodeDetector({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
    });

    const interval = window.setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        const raw = codes[0]?.rawValue?.trim();
        if (raw) {
          stopCamera();
          void handleLookup(raw);
        }
      } catch {
        // Ignore single frame detection error
      }
    }, 350);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camActive]);

  const startCamera = async () => {
    setCamError(null);
    const win = window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor };
    if (!win.BarcodeDetector) {
      setCamError(t.food.barcodeCamUnsupported);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(t.plan.camDenied);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCamActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCamError(t.plan.camDenied);
    }
  };

  const parsedGrams = Math.max(1, parseFloat(grams) || match?.baseGrams || 100);
  const scale = match ? parsedGrams / Math.max(1, match.baseGrams) : 1;

  const handleLogProduct = () => {
    if (!match) return;
    addMeal({
      name: `${pick(match.nameAr, match.nameEn)} (${parsedGrams}g)`,
      cal: Math.round(match.cal * scale),
      protein: Math.round(match.protein * scale),
      carbs: Math.round(match.carbs * scale),
      fat: Math.round(match.fat * scale),
      mealType,
      servings: Number(scale.toFixed(2)),
      barcode: match.barcode,
      dateISO,
      source: 'barcode',
    });
    showToast(t.food.mealAdded);
    setMatch(null);
    onClose();
  };

  const handleSaveUnknownAsCustom = () => {
    if (!notFoundCode || !customName.trim()) return;
    const p = parseInt(customP, 10) || 0;
    const c = parseInt(customC, 10) || 0;
    const f = parseInt(customF, 10) || 0;
    const cal = parseInt(customCal, 10) || p * 4 + c * 4 + f * 9;
    if (cal <= 0) {
      showToast(t.food.enterMacros);
      return;
    }
    const created = addCustomFood({
      nameAr: customName.trim(),
      nameEn: customName.trim(),
      servingLabel: '100g',
      cal,
      protein: p,
      carbs: c,
      fat: f,
      costEgp: 0,
      barcode: notFoundCode,
    });
    setCustomName('');
    setCustomCal('');
    setCustomP('');
    setCustomC('');
    setCustomF('');
    setNotFoundCode(null);
    setMatch({
      barcode: notFoundCode,
      nameAr: created.nameAr,
      nameEn: created.nameEn || created.nameAr,
      servingLabel: created.servingLabel,
      baseGrams: 100,
      cal: created.cal,
      protein: created.protein,
      carbs: created.carbs,
      fat: created.fat,
      source: 'custom',
    });
    setGrams('100');
    showToast(t.food.customSavedToast);
  };

  return (
    <Modal
      open={open}
      title={
        <>
          <Barcode size={16} />
          <span>{t.food.barcodeTitle}</span>
        </>
      }
      onClose={onClose}
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input
          className="input"
          placeholder={t.food.barcodeInputPh}
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleLookup();
          }}
        />
        <button
          type="button"
          className="btn"
          onClick={() => void handleLookup()}
          disabled={searching}
        >
          <Search size={15} />
          <span>{t.food.barcodeLookupBtn}</span>
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {!camActive ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void startCamera()}>
            <Camera size={14} />
            <span>{t.food.barcodeStartCam}</span>
          </button>
        ) : (
          <button type="button" className="btn btn-danger btn-sm" onClick={stopCamera}>
            <VideoOff size={14} />
            <span>{t.food.barcodeStopCam}</span>
          </button>
        )}
      </div>

      {camError && (
        <div className="badge warn" style={{ marginBottom: 8, display: 'block' }}>
          {camError}
        </div>
      )}

      {camActive && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: '100%',
            borderRadius: 12,
            border: '1px solid var(--outline)',
            marginBottom: 10,
            maxHeight: 210,
            objectFit: 'cover',
          }}
        />
      )}

      <div className="muted" style={{ marginBottom: 4 }}>
        <Barcode size={12} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
        {t.food.barcodeSamples}
      </div>
      <div className="chip-row" style={{ marginBottom: 10 }}>
        {SAMPLE_EGYPTIAN_CODES.map((s) => (
          <button
            key={s.code}
            type="button"
            className="chip"
            onClick={() => void handleLookup(s.code)}
          >
            {pick(s.labelAr, s.labelEn)}
          </button>
        ))}
      </div>

      {searching && <div className="stat-box">{t.food.barcodeSearching}</div>}

      {match && (
        <div className="stat-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 14 }}>{pick(match.nameAr, match.nameEn)}</strong>
            <span className="badge ok">#{match.barcode}</span>
          </div>
          <div className="muted" style={{ marginTop: 2 }}>
            {match.servingLabel} ({match.baseGrams}g base) • {match.source}
          </div>

          <div style={{ marginTop: 8 }}>
            <label className="field-label">{t.food.barcodeGramsLbl}</label>
            <input
              className="input"
              type="number"
              min="1"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
            />
          </div>

          <div style={{ margin: '10px 0', fontWeight: 700, fontSize: 13 }}>
            {Math.round(match.cal * scale)} kcal • {Math.round(match.protein * scale)}g P •{' '}
            {Math.round(match.carbs * scale)}g C • {Math.round(match.fat * scale)}g F
          </div>

          <button type="button" className="btn btn-emerald" style={{ width: '100%' }} onClick={handleLogProduct}>
            {t.food.logScanned}
          </button>
        </div>
      )}

      {notFoundCode && (
        <div className="stat-box">
          <div className="muted" style={{ marginBottom: 8 }}>
            #{notFoundCode} — {t.food.barcodeNotFound}
          </div>
          <div className="grid-2" style={{ marginBottom: 6 }}>
            <input
              className="input"
              placeholder={t.food.customNamePh}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
            <input
              className="input"
              type="number"
              placeholder={t.food.calPh}
              value={customCal}
              onChange={(e) => setCustomCal(e.target.value)}
            />
          </div>
          <div className="grid-3" style={{ marginBottom: 8 }}>
            <input
              className="input"
              type="number"
              placeholder={t.food.proPh}
              value={customP}
              onChange={(e) => setCustomP(e.target.value)}
            />
            <input
              className="input"
              type="number"
              placeholder={t.food.carbPh}
              value={customC}
              onChange={(e) => setCustomC(e.target.value)}
            />
            <input
              className="input"
              type="number"
              placeholder={t.food.fatPh}
              value={customF}
              onChange={(e) => setCustomF(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-sm" style={{ width: '100%' }} onClick={handleSaveUnknownAsCustom}>
            <Plus size={14} />
            <span>{t.food.barcodeSaveCustomBtn}</span>
          </button>
        </div>
      )}
    </Modal>
  );
}

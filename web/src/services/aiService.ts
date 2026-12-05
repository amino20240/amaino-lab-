import { FOOD_PRESETS } from '@/data/foods';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import type { BodyLog, MealLog, ScannedMeal, UserProfile, WorkoutSession } from '@/types';
import { calculateAdaptiveTDEE } from '@/utils/calculations';

interface CoachContext {
  profile: UserProfile;
  workouts: WorkoutSession[];
  meals: MealLog[];
  bodyLogs: BodyLog[];
  readiness: number;
  todayKcal: number;
  todayProtein: number;
}

export interface ParsedQuickMeal {
  name: string;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function hasCloudAiAvailable(personalApiKey?: string): boolean {
  return Boolean(
    personalApiKey?.trim() ||
      import.meta.env.VITE_GEMINI_API_KEY?.trim() ||
      isSupabaseConfigured
  );
}

async function callGeminiProxy(body: Record<string, unknown>): Promise<string | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.functions.invoke('gemini-proxy', { body });
    if (error || !data) return null;
    const text =
      (data as { text?: string; candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
        .text ||
      (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })
        .candidates?.[0]?.content?.parts?.[0]?.text;
    return text?.trim() || null;
  } catch {
    return null;
  }
}

export async function askCoachAi(prompt: string, ctx: CoachContext): Promise<string> {
  const directKey =
    ctx.profile.geminiApiKey.trim() || import.meta.env.VITE_GEMINI_API_KEY?.trim() || '';
  const adTdee = calculateAdaptiveTDEE(ctx.bodyLogs, ctx.meals);
  const isAr = ctx.profile.lang === 'ar';
  const systemContext = `You are Amaino Lab AI Coach. User: ${ctx.profile.name}, Weight: ${ctx.profile.weightKg}kg, Goal: ${ctx.profile.goal}, Target: ${ctx.profile.targetKcal}kcal/${ctx.profile.targetProtein}gP, Readiness: ${ctx.readiness}%, Today Intake: ${ctx.todayKcal}kcal/${ctx.todayProtein}gP, Adaptive TDEE: ${adTdee ?? 'N/A'}. Answer concisely in ${isAr ? 'Arabic' : 'English'}.`;

  // 1. Advanced personal/env key override (if explicitly entered)
  if (directKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(directKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemContext}\nUser Question: ${prompt}` }] }],
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const reply = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) return reply;
      }
    } catch {
      // Fall through to Edge Proxy / local fallback
    }
  }

  // 2. Production-safe Supabase Edge Function proxy (keeps GEMINI_API_KEY on server)
  const proxyReply = await callGeminiProxy({
    mode: 'chat',
    prompt,
    systemContext,
    lang: ctx.profile.lang,
  });
  if (proxyReply) return proxyReply;

  // 3. Deterministic offline coaching fallback
  return buildLocalCoachReply(prompt, ctx, adTdee);
}

function buildLocalCoachReply(prompt: string, ctx: CoachContext, adTdee: number | null): string {
  const p = ctx.profile;
  const isAr = p.lang === 'ar';
  const q = prompt.toLowerCase();

  if (q.includes('تغذ') || q.includes('بروتين') || q.includes('سعر') || q.includes('bulk') || q.includes('meal') || q.includes('protein')) {
    const remKcal = Math.max(0, p.targetKcal - ctx.todayKcal);
    const remPro = Math.max(0, p.targetProtein - ctx.todayProtein);
    return isAr
      ? `تحليل التغذية اليوم:\n• استهلكت ${ctx.todayKcal} سعرة و ${ctx.todayProtein} جم بروتين.\n• المتبقي لهدفك: ${remKcal} سعرة و ${remPro} جم بروتين.\n${adTdee ? `• حرقك الحقيقي المحسوب (Adaptive TDEE): ${adTdee} سعرة.\n` : ''}نصيحة: 150جم صدر دجاج + 200جم أرز توفر ~51جم بروتين وتناسب ما بعد التمرين.`
      : `Today's Nutrition Breakdown:\n• Intake: ${ctx.todayKcal} kcal & ${ctx.todayProtein}g protein.\n• Remaining: ${remKcal} kcal & ${remPro}g protein.\n${adTdee ? `• Adaptive TDEE: ${adTdee} kcal.\n` : ''}Tip: 150g chicken breast + 200g rice delivers ~51g protein post-workout.`;
  }

  return isAr
    ? `تحليل أدائك الآن يا ${p.name}:\n• مؤشر الجاهزية: ${ctx.readiness}%\n• هدفك الحالي: ${p.targetKcal} سعرة (${p.targetProtein}جم بروتين)\n• عدد جلساتك المسجلة: ${ctx.workouts.length}\nالتزم بالزيادة التدريجية (+2.5 كجم عند إكمال كل العدات بنجاح) وحافظ على 8 أكواب مياه يومياً.`
    : `Live Performance Check (${p.name}):\n• Readiness Score: ${ctx.readiness}%\n• Daily Target: ${p.targetKcal} kcal (${p.targetProtein}g protein)\n• Logged Sessions: ${ctx.workouts.length}\nAim for +2.5kg progressive overload once you hit all target reps cleanly.`;
}

function parseScannedMealJson(rawText: string, mode: 'meal' | 'label', isAr: boolean): ScannedMeal | null {
  try {
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      name: String(parsed.name || (isAr ? 'وجبة محللة' : 'Scanned Meal')),
      cal: Number(parsed.cal) || 350,
      protein: Number(parsed.protein) || 28,
      carbs: Number(parsed.carbs) || 38,
      fat: Number(parsed.fat) || 10,
      servingInfo: String(parsed.servingInfo || '1 serving'),
      mode,
    };
  } catch {
    return null;
  }
}

export async function analyzeMealImage(
  base64DataUrl: string,
  mode: 'meal' | 'label',
  apiKey: string,
  isAr: boolean
): Promise<ScannedMeal> {
  const directKey = apiKey.trim() || import.meta.env.VITE_GEMINI_API_KEY?.trim() || '';
  if (base64DataUrl.includes(',')) {
    const [meta, data] = base64DataUrl.split(',');
    const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';
    const instruction =
      mode === 'meal'
        ? 'Estimate meal name, calories, protein(g), carbs(g), fat(g), and servingInfo from this food image. Return strict JSON: {"name":"","cal":0,"protein":0,"carbs":0,"fat":0,"servingInfo":""}'
        : 'Extract nutrition facts label values for 1 serving. Return strict JSON: {"name":"","cal":0,"protein":0,"carbs":0,"fat":0,"servingInfo":""}';

    if (directKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(directKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [{ text: instruction }, { inlineData: { mimeType, data } }],
                },
              ],
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          const rawText: string = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          const parsed = parseScannedMealJson(rawText, mode, isAr);
          if (parsed) return parsed;
        }
      } catch {
        // Fall through to Edge Proxy / fallback
      }
    }

    const proxyText = await callGeminiProxy({
      mode: 'vision',
      instruction,
      imageBase64: data,
      mimeType,
    });
    if (proxyText) {
      const parsed = parseScannedMealJson(proxyText, mode, isAr);
      if (parsed) return parsed;
    }
  }

  return mode === 'meal'
    ? {
        name: isAr ? 'وجبة مشوية متوازنة (تقدير ذكي)' : 'Balanced Grilled Plate (Estimate)',
        cal: 490,
        protein: 42,
        carbs: 48,
        fat: 14,
        servingInfo: isAr ? 'طبق متوسط (350 جم)' : '1 Medium Plate (350g)',
        mode,
      }
    : {
        name: isAr ? 'منتج بروتين / شوفان (ملصق)' : 'Packaged Food Label',
        cal: 210,
        protein: 20,
        carbs: 22,
        fat: 4,
        servingInfo: isAr ? 'حصة واحدة (50 جم)' : '1 Serving (50g)',
        mode,
      };
}

interface QuickKeywordRule {
  tokens: string[];
  baseGrams: number;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
}

const QUICK_FOOD_RULES: QuickKeywordRule[] = [
  { tokens: ['صدور دجاج', 'صدر دجاج', 'فراخ', 'chicken breast', 'chicken'], baseGrams: 150, cal: 248, protein: 46, carbs: 0, fat: 5 },
  { tokens: ['زبادي يوناني', 'greek yogurt'], baseGrams: 170, cal: 125, protein: 15, carbs: 7, fat: 4 },
  { tokens: ['زبادي', 'علبة زبادي', 'yogurt'], baseGrams: 105, cal: 75, protein: 5, carbs: 6, fat: 3 },
  { tokens: ['أرز', 'ارز', 'رز', 'rice'], baseGrams: 200, cal: 260, protein: 5, carbs: 56, fat: 1 },
  { tokens: ['بيض', 'بيضه', 'بيضة', 'egg', 'eggs'], baseGrams: 150, cal: 234, protein: 19, carbs: 2, fat: 16 },
  { tokens: ['تونة', 'تونه', 'tuna'], baseGrams: 140, cal: 155, protein: 32, carbs: 0, fat: 2 },
  { tokens: ['شوفان', 'oats', 'oatmeal'], baseGrams: 80, cal: 304, protein: 10, carbs: 54, fat: 5 },
  { tokens: ['قريش', 'جبنة قريش', 'qareesh', 'cottage'], baseGrams: 200, cal: 196, protein: 26, carbs: 6, fat: 7 },
  { tokens: ['فول', 'foul'], baseGrams: 200, cal: 270, protein: 16, carbs: 38, fat: 6 },
  { tokens: ['كشري', 'koshary'], baseGrams: 350, cal: 560, protein: 18, carbs: 98, fat: 10 },
  { tokens: ['لحم', 'لحمة', 'ستيك', 'beef', 'steak'], baseGrams: 150, cal: 290, protein: 39, carbs: 0, fat: 14 },
  { tokens: ['سمك', 'بلطي', 'fish', 'salmon'], baseGrams: 250, cal: 265, protein: 45, carbs: 2, fat: 7 },
  { tokens: ['لبن', 'حليب', 'milk'], baseGrams: 250, cal: 120, protein: 8, carbs: 12, fat: 4 },
  { tokens: ['موز', 'موزة', 'banana'], baseGrams: 110, cal: 98, protein: 1, carbs: 25, fat: 0 },
  { tokens: ['عيش بلدي', 'رغيف', 'bread', 'baladi'], baseGrams: 100, cal: 260, protein: 9, carbs: 52, fat: 1.5 },
  { tokens: ['بطاطس', 'potato'], baseGrams: 250, cal: 215, protein: 5, carbs: 49, fat: 0 },
  { tokens: ['بطاطا', 'sweet potato'], baseGrams: 200, cal: 180, protein: 4, carbs: 41, fat: 0 },
  { tokens: ['واي بروتين', 'سكوب', 'whey', 'protein shake'], baseGrams: 30, cal: 120, protein: 24, carbs: 3, fat: 1 },
];

function parseMealJson(rawText: string, cleanedInput: string): ParsedQuickMeal | null {
  try {
    const stripped = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(stripped);
    if (Number(parsed.cal) > 0 || Number(parsed.protein) > 0) {
      return {
        name: String(parsed.name || cleanedInput),
        cal: Math.max(0, Math.round(Number(parsed.cal) || 0)),
        protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
        carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
        fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function parseNaturalMealInput(
  text: string,
  apiKey: string,
  isAr: boolean
): Promise<ParsedQuickMeal> {
  const cleanedInput = text.trim();
  const directKey = apiKey.trim() || import.meta.env.VITE_GEMINI_API_KEY?.trim() || '';

  if (cleanedInput) {
    if (directKey) {
      try {
        const instruction = `Parse this natural meal description into realistic nutritional totals (including Egyptian dishes if mentioned): "${cleanedInput}". Return strict JSON ONLY: {"name":"","cal":0,"protein":0,"carbs":0,"fat":0}`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(directKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: instruction }] }],
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const rawText: string = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          const parsed = parseMealJson(rawText, cleanedInput);
          if (parsed) return parsed;
        }
      } catch {
        // Fall through to Edge Proxy / local fallback
      }
    }

    const proxyText = await callGeminiProxy({
      mode: 'meal_parse',
      text: cleanedInput,
    });
    if (proxyText) {
      const parsed = parseMealJson(proxyText, cleanedInput);
      if (parsed) return parsed;
    }
  }

  // Local NLP fallback using Egyptian presets & keyword rules
  const segments = cleanedInput
    .split(/\+|,|،|\band\b|\bو\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  let totalCal = 0;
  let totalP = 0;
  let totalC = 0;
  let totalF = 0;
  let matchedAny = false;

  for (const seg of segments.length > 0 ? segments : [cleanedInput]) {
    const lower = seg.toLowerCase();
    const gramsMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gram|grams|جم|جرام|مل|ml)\b/i);
    const countMatch = !gramsMatch ? lower.match(/^\s*(\d+(?:\.\d+)?)\b/) : null;

    const rule = QUICK_FOOD_RULES.find((r) => r.tokens.some((tok) => lower.includes(tok)));
    if (rule) {
      matchedAny = true;
      let mult = 1;
      if (gramsMatch) {
        mult = Math.max(0.2, parseFloat(gramsMatch[1]) / rule.baseGrams);
      } else if (countMatch) {
        const n = parseFloat(countMatch[1]);
        mult = rule.tokens.includes('بيض') ? n / 3 : Math.min(6, Math.max(0.5, n));
      } else if (lower.includes('نص') || lower.includes('half')) {
        mult = 0.5;
      }
      totalCal += rule.cal * mult;
      totalP += rule.protein * mult;
      totalC += rule.carbs * mult;
      totalF += rule.fat * mult;
      continue;
    }

    const preset = FOOD_PRESETS.find((fp) => {
      const arWords = fp.ar.split(/[\s()]+/).filter((w) => w.length >= 3);
      const enWords = fp.en.toLowerCase().split(/[\s()]+/).filter((w) => w.length >= 3);
      return (
        arWords.some((w) => lower.includes(w)) ||
        enWords.some((w) => lower.includes(w))
      );
    });

    if (preset) {
      matchedAny = true;
      const mult = gramsMatch
        ? Math.max(0.25, parseFloat(gramsMatch[1]) / 150)
        : countMatch
          ? Math.min(5, Math.max(0.5, parseFloat(countMatch[1])))
          : 1;
      totalCal += preset.cal * mult;
      totalP += preset.protein * mult;
      totalC += preset.carbs * mult;
      totalF += preset.fat * mult;
    }
  }

  if (!matchedAny) {
    return {
      name: cleanedInput || (isAr ? 'وجبة سريعة' : 'Quick Meal'),
      cal: 360,
      protein: 26,
      carbs: 38,
      fat: 11,
    };
  }

  return {
    name: cleanedInput,
    cal: Math.round(totalCal),
    protein: Math.round(totalP),
    carbs: Math.round(totalC),
    fat: Math.round(totalF),
  };
}

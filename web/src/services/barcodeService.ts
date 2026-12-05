import { EGYPTIAN_BARCODES } from '@/data/foods';
import type { CustomFoodItem } from '@/types';

export interface BarcodeProductMatch {
  barcode: string;
  nameAr: string;
  nameEn: string;
  servingLabel: string;
  baseGrams: number;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: 'custom' | 'egypt_db' | 'openfoodfacts';
}

export async function lookupBarcodeProduct(
  rawCode: string,
  customFoods: CustomFoodItem[]
): Promise<BarcodeProductMatch | null> {
  const code = rawCode.replace(/\s+/g, '').trim();
  if (!code) return null;

  const customMatch = customFoods.find((cf) => cf.barcode?.trim() === code);
  if (customMatch) {
    return {
      barcode: code,
      nameAr: customMatch.nameAr,
      nameEn: customMatch.nameEn || customMatch.nameAr,
      servingLabel: customMatch.servingLabel,
      baseGrams: 100,
      cal: customMatch.cal,
      protein: customMatch.protein,
      carbs: customMatch.carbs,
      fat: customMatch.fat,
      source: 'custom',
    };
  }

  const localEg = EGYPTIAN_BARCODES[code];
  if (localEg) {
    return {
      barcode: code,
      nameAr: localEg.ar,
      nameEn: localEg.en,
      servingLabel: localEg.servingAr ?? '1 حصة',
      baseGrams: localEg.servingGrams ?? 100,
      cal: localEg.cal,
      protein: localEg.protein,
      carbs: localEg.carbs,
      fat: localEg.fat,
      source: 'egypt_db',
    };
  }

  if (!navigator.onLine) return null;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      status?: number;
      product?: {
        product_name_ar?: string;
        product_name?: string;
        brands?: string;
        serving_size?: string;
        nutriments?: Record<string, number | undefined>;
      };
    };

    if (json.status !== 1 || !json.product) return null;
    const p = json.product;
    const n = p.nutriments ?? {};
    const title = p.product_name_ar || p.product_name || p.brands || `Product ${code}`;
    const cal100 = Math.round(n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0);
    const pro100 = Math.round((n.proteins_100g ?? n.proteins ?? 0) * 10) / 10;
    const carb100 = Math.round((n.carbohydrates_100g ?? n.carbohydrates ?? 0) * 10) / 10;
    const fat100 = Math.round((n.fat_100g ?? n.fat ?? 0) * 10) / 10;

    return {
      barcode: code,
      nameAr: title,
      nameEn: p.product_name || title,
      servingLabel: p.serving_size || '100g',
      baseGrams: 100,
      cal: cal100,
      protein: Math.round(pro100),
      carbs: Math.round(carb100),
      fat: Math.round(fat100),
      source: 'openfoodfacts',
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

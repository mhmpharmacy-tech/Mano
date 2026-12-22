export type DosageFormKey =
  | 'syrup_bottle'
  | 'oral_drops'
  | 'sachet_powder'
  | 'formula_tin'
  | 'skin_tube';

export interface DosageFormIllustrationSpec {
  key: DosageFormKey;
  src: string;
  labelFa: string;
  captionFa: string;
}

const CAPTION_FA = 'تصویرسازی شکل دارویی · عکس واقعی بسته نیست';

export const DOSAGE_FORM_ILLUSTRATIONS: Record<DosageFormKey, DosageFormIllustrationSpec> = {
  syrup_bottle: {
    key: 'syrup_bottle',
    src: '/assets/images/forms/img_form_syrup_bottle.jpg',
    labelFa: 'شربت یا سوسپانسیون خوراکی',
    captionFa: CAPTION_FA,
  },
  oral_drops: {
    key: 'oral_drops',
    src: '/assets/images/forms/img_form_oral_drops.jpg',
    labelFa: 'قطره یا اسپری کودک',
    captionFa: CAPTION_FA,
  },
  sachet_powder: {
    key: 'sachet_powder',
    src: '/assets/images/forms/img_form_sachet_powder.jpg',
    labelFa: 'ساشه، پودر یا فرم جویدنی',
    captionFa: CAPTION_FA,
  },
  formula_tin: {
    key: 'formula_tin',
    src: '/assets/images/forms/img_form_formula_tin.jpg',
    labelFa: 'شیرخشک یا غذای کمکی',
    captionFa: CAPTION_FA,
  },
  skin_tube: {
    key: 'skin_tube',
    src: '/assets/images/forms/img_form_skin_tube.jpg',
    labelFa: 'کرم، پماد یا فرآورده موضعی',
    captionFa: CAPTION_FA,
  },
};

export function resolveDosageFormIllustration(
  category: string,
  name: string,
  form?: string | null,
): DosageFormIllustrationSpec {
  const cat = (category || '').toLowerCase();
  const text = `${name || ''} ${form || ''}`.toLowerCase();

  if (
    cat === 'infant_formula' ||
    cat === 'formula' ||
    cat === 'special_formula' ||
    cat === 'special_nutrition' ||
    cat === 'baby_food' ||
    /شیر\s*خشک|سرلاک|فرنی|حریره|پوره|غذا|formula|cereal|nan\b|aptamil|bebelac|biomil|similac|infatrini|alfamino|neocate|pediasure/.test(text)
  ) {
    return DOSAGE_FORM_ILLUSTRATIONS.formula_tin;
  }

  if (
    cat === 'skin_care' ||
    cat === 'baby_care' ||
    /کرم|پماد|ژل\b|لوسیون|شامپو|بالم|مرطوب|ضد\s*آفتاب|سوختگی|موضعی|cream|ointment|balm|lotion|gel|shampoo|vaseline|rub/.test(text)
  ) {
    return DOSAGE_FORM_ILLUSTRATIONS.skin_tube;
  }

  if (
    /ساشه|پودر|گرانول|قرص|کپسول|پاستیل|جویدنی|ژله|sachet|powder|granule|capsule|tablet|chewable|gumm|ors/.test(text)
  ) {
    return DOSAGE_FORM_ILLUSTRATIONS.sachet_powder;
  }

  if (
    cat === 'vitamin_ad' ||
    /قطره|دراپ|چکان|اسپری|نبول|استنشاق|چشمی|گوشی|بینی|drop|gocce|spray|nasal|otic|ophthalmic|mdi|neb/.test(text)
  ) {
    return DOSAGE_FORM_ILLUSTRATIONS.oral_drops;
  }

  return DOSAGE_FORM_ILLUSTRATIONS.syrup_bottle;
}

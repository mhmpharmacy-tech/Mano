// Ingredient-level educational holds, not Iranian marketing authorizations or minimum dosing ages.
// https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html
// https://www.ema.europa.eu/en/medicines/herbal/hederae-helicis-folium
// https://www.ema.europa.eu/en/documents/herbal-monograph/final-european-union-herbal-monograph-pelargonium-sidoides-dc-pelargonium-reniforme-curt-radix-revision-2_en.pdf §4.4
export function coughVolumeHolds(active:string|null|undefined,months:number|null) {
  if (!active?.trim() || /نامشخص|نیازمند بررسی هویت/.test(active)) return ['ترکیبات باید با داروساز بررسی شوند.'];
  if (months===null || !Number.isInteger(months) || months<0 || months>144)
    return ['سن کودک را به ماه کامل در محدوده ۰ تا ۱۴۴ وارد کنید.'];
  const warnings:string[]=[];
  if (months<12 && active.includes('عسل')) warnings.push('فرآورده حاوی عسل را زیر ۱۲ ماه ندهید. خطر بوتولیسم شیرخوار وجود دارد.');
  if (months<24 && /عشقه|پیچک/.test(active)) warnings.push('طبق راهنمای EMA فرآورده برگ عشقه زیر ۲ سال نباید مصرف شود.');
  if (months<36 && active.includes('پلارگونیوم')) warnings.push('مصرف خوراکی پلارگونیوم زیر ۳ سال توصیه نمی‌شود. با پزشک مشورت کنید.');
  return warnings;
}

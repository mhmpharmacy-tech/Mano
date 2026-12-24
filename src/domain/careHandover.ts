export const CARE_INSTRUCTION_LIMIT = 1500;
export const LIQUID_DIRECTION_LIMIT = 1400;

// Display only the amounts the pharmacist entered. Do not calculate or infer a dose.
function displayAmount(input: unknown): string {
  if (typeof input !== 'string' || input.length > 10) return '';
  const ascii = input.replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x6f0))
    .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x660)).replace(/٫/g, '.');
  if (!/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,3})?$/.test(ascii) || Number(ascii) <= 0) return '';
  return ascii.replace(/\./g, '٫').replace(/[0-9]/g, ch => '۰۱۲۳۴۵۶۷۸۹'[Number(ch)]);
}

// Reserved generated dose heading must not appear in liquid free text.
// Normalize typography only for detection; never modify issued instructions.
export function containsReservedDoseHeading(text: string): boolean {
  const normalized = Array.from(text.normalize('NFKC')).filter(ch => {
    const code = ch.codePointAt(0)!;
    return code !== 0x061c && !(code >= 0x200b && code <= 0x200f) &&
      !(code >= 0x202a && code <= 0x202e) && !(code >= 0x2066 && code <= 0x2069);
  }).join('');
  return /مقدارهرنوبت:/u.test(normalized.replace(/\s/gu, ''));
}

// An explicit per-administration volume belongs in the reviewed dose fields.
// Keep this narrow: preparation and device volumes aren't doses and must remain usable.
const DOSE_OCCASION = String.raw`(?:هر\s*(?:نوبت|دفعه|بار|وعده))`;
const AMOUNT_VOLUME = String.raw`[0-9۰-۹٠-٩]+(?:[.,٫][0-9۰-۹٠-٩]+)?\s*(?:میلی\s*لیتر|سی\s*سی|ml|cc)(?![\p{L}\p{N}])`;
const PREPARATION_LIQUID = String.raw`(?:آب|شیر|حلال|رقیق\s*کننده)(?!\p{L})`;
const EXPLICIT_DOSE_VOLUME = new RegExp(
  String.raw`(?:^|[^\p{L}\p{N}])${DOSE_OCCASION}\s*[:=،؛]?\s*${AMOUNT_VOLUME}(?!\s+${PREPARATION_LIQUID})|(?:^|[^\p{L}\p{N}])${AMOUNT_VOLUME}\s+(?:(?:در|برای|به\s*ازای)\s+)?${DOSE_OCCASION}`,
  'iu',
);

function containsExplicitDoseVolume(text: string): boolean {
  const normalized = text.normalize('NFKC').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .replace(/[\u064a\u0649]/gu, 'ی').replace(/\u0643/gu, 'ک');
  // Do not match across line breaks: adjacent fields can describe different actions.
  return normalized.split(/[\r\n\u2028\u2029]/u).some(line => EXPLICIT_DOSE_VOLUME.test(line));
}

export function composeCareInstructions(mode: unknown, directions: unknown, mg: unknown, ml: unknown): string | null {
  if (typeof directions !== 'string' || directions.includes('\0')) return null;
  const text = directions.trim();
  if (!text || text.length > CARE_INSTRUCTION_LIMIT) return null;
  if (mode === 'other') return text;
  if (mode !== 'liquid' || (containsReservedDoseHeading(text) || containsExplicitDoseVolume(text))) return null;
  const mass = displayAmount(mg);
  const volume = displayAmount(ml);
  if (!mass || !volume || text.length > LIQUID_DIRECTION_LIMIT) return null;
  return `مقدار هر نوبت: ${volume} میلی‌لیتر (معادل ${mass} میلی‌گرم)\n${text}`;
}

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

export function composeCareInstructions(mode: unknown, directions: unknown, mg: unknown, ml: unknown): string | null {
  if (typeof directions !== 'string' || directions.includes('\0')) return null;
  const text = directions.trim();
  if (!text || text.length > CARE_INSTRUCTION_LIMIT) return null;
  if (mode === 'other') return text;
  if (mode !== 'liquid' || containsReservedDoseHeading(text)) return null;
  const mass = displayAmount(mg);
  const volume = displayAmount(ml);
  if (!mass || !volume || text.length > LIQUID_DIRECTION_LIMIT) return null;
  return `مقدار هر نوبت: ${volume} میلی‌لیتر (معادل ${mass} میلی‌گرم)\n${text}`;
}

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

export function composeCareInstructions(mode: unknown, directions: unknown, mg: unknown, ml: unknown): string | null {
  if (typeof directions !== 'string' || directions.includes('\0')) return null;
  const text = directions.trim();
  if (!text || text.length > CARE_INSTRUCTION_LIMIT) return null;
  if (mode === 'other') return text;
  if (mode !== 'liquid') return null;
  const mass = displayAmount(mg);
  const volume = displayAmount(ml);
  if (!mass || !volume || text.length > LIQUID_DIRECTION_LIMIT) return null;
  return `مقدار هر نوبت: ${volume} میلی‌لیتر (معادل ${mass} میلی‌گرم)\n${text}`;
}

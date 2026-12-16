import { composeCareInstructions, containsReservedDoseHeading } from './careHandover.ts';

export type IssuedLiquidDose = { ml: string; mg: string };

// Never extract a dose from unstructured instructions or calculate a new one.
// Require the separately projected issued review to agree with its signed text.
export function issuedLiquidDoseDisplay(dose: IssuedLiquidDose | undefined, instructions: string): {ml:string;mg:string} | null {
  if (!dose || typeof dose.ml !== 'string' || typeof dose.mg !== 'string' || typeof instructions !== 'string') return null;
  const canonical = composeCareInstructions('liquid','visual-check',dose.mg,dose.ml);
  const first = canonical?.split('\n')[0];
  if (!first || instructions.split('\n')[0] !== first) return null;
  if (containsReservedDoseHeading(instructions.split('\n').slice(1).join('\n'))) return null;
  const match = /^مقدار هر نوبت: ([۰-۹٫]+) میلی‌لیتر \(معادل ([۰-۹٫]+) میلی‌گرم\)$/.exec(first);
  return match ? {ml:match[1],mg:match[2]} : null;
}

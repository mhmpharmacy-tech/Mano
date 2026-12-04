import rawRegistry from '../data/clinical-rules/international-clinical-dossiers.json';
import type { UnifiedProduct } from './unifiedProductReview.ts';

export interface InternationalDossierSource {
  authority: string;
  title: string;
  url: string;
}

export interface InternationalClinicalDossier {
  id: string;
  classNameFa: string;
  scopeFa: string;
  productKeys: string[];
  ageRestrictionFa: string;
  warningsFa: string[];
  interactionsFa: string[];
  administrationFa: string;
  sources: InternationalDossierSource[];
  iranLabelVerified: false;
  clinicalApproved: false;
  doseCalculationEligible: false;
}

export interface InternationalDossierRegistry {
  schemaVersion: number;
  mode: string;
  reviewDate: string;
  policy: string;
  dossiers: InternationalClinicalDossier[];
}

export const internationalClinicalDossiersRegistry =
  rawRegistry as unknown as InternationalDossierRegistry;

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.startsWith('https://')) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

export function isValidInternationalDossier(d: unknown): d is InternationalClinicalDossier {
  if (!d || typeof d !== 'object') return false;
  const r = d as Record<string, unknown>;
  if (
    r.iranLabelVerified !== false ||
    r.clinicalApproved !== false ||
    r.doseCalculationEligible !== false
  ) {
    return false;
  }
  const requiredStrings = ['id', 'classNameFa', 'scopeFa', 'ageRestrictionFa', 'administrationFa'];
  if (requiredStrings.some(k => typeof r[k] !== 'string' || !(r[k] as string).trim())) {
    return false;
  }
  if (!Array.isArray(r.productKeys) || r.productKeys.length === 0) return false;
  if (r.productKeys.some(k => typeof k !== 'string' || !k.trim())) return false;
  if (!Array.isArray(r.warningsFa) || r.warningsFa.length === 0) return false;
  if (r.warningsFa.some(w => typeof w !== 'string' || !w.trim())) return false;
  if (!Array.isArray(r.interactionsFa) || r.interactionsFa.length === 0) return false;
  if (r.interactionsFa.some(w => typeof w !== 'string' || !w.trim())) return false;
  if (!Array.isArray(r.sources) || r.sources.length === 0) return false;
  for (const s of r.sources) {
    if (!s || typeof s !== 'object') return false;
    const src = s as Record<string, unknown>;
    if (
      typeof src.authority !== 'string' ||
      !src.authority.trim() ||
      typeof src.title !== 'string' ||
      !src.title.trim() ||
      !isSafeHttpsUrl(src.url)
    ) {
      return false;
    }
  }
  return true;
}

export function validateInternationalDossierRegistry(
  reg: unknown = internationalClinicalDossiersRegistry,
): boolean {
  if (!reg || typeof reg !== 'object') return false;
  const r = reg as Record<string, unknown>;
  if (r.schemaVersion !== 1 || r.mode !== 'international_reference_dossier_review_only') {
    return false;
  }
  if (!Array.isArray(r.dossiers) || r.dossiers.length === 0) return false;
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  for (const d of r.dossiers) {
    if (!isValidInternationalDossier(d)) return false;
    if (seenIds.has(d.id)) return false;
    seenIds.add(d.id);
    for (const k of d.productKeys) {
      if (seenKeys.has(k)) return false;
      seenKeys.add(k);
    }
  }
  return true;
}

/**
 * Returns the authoritative international clinical dossier (FDA, Medscape, UpToDate, NIH ODS, AAP, WHO, EMA)
 * for eligible products awaiting Iranian physical carton verification.
 * Always fail-closed: rejects any record that attempts to bypass iranLabelVerified=false or doseCalculationEligible=false.
 */
export function internationalDossierFor(
  p: Pick<UnifiedProduct, 'key' | 'group' | 'clinicalApproved' | 'labelVerified'>,
  reg: unknown = internationalClinicalDossiersRegistry,
): InternationalClinicalDossier | null {
  if (
    !['medicine', 'cough', 'supplement'].includes(p.group) ||
    p.clinicalApproved !== false ||
    p.labelVerified !== false
  ) {
    return null;
  }
  if (!validateInternationalDossierRegistry(reg)) return null;
  const registry = reg as InternationalDossierRegistry;
  const matches = registry.dossiers.filter(d => d.productKeys.includes(p.key));
  return matches.length === 1 ? matches[0] : null;
}

import outpatientBook from '../data/clinical-rules/outpatient-review.json';
import rawBridge from '../data/clinical-rules/medication-clinical-bridge.json';
import type { AlertSeverity } from './models.ts';
import {
  findPharmacotherapyEntryById,
  getMedscapeReferenceUrl,
  pharmacotherapyKbData,
  type PharmacotherapyEntry,
} from './pharmacotherapyKb.ts';
import {
  internationalClinicalDossiersRegistry,
  validateInternationalDossierRegistry,
  type InternationalClinicalDossier,
} from './internationalClinicalDossiers.ts';
import type { OnlineSession } from '../online/contracts.ts';

export type MedicationSafetyTier = 'INFO' | 'CAUTION' | 'CRITICAL';

export interface MedicationClinicalBridgeEntry {
  canonicalId: string;
  slug: string;
  aliasSlugs?: string[];
  assetProductId: string;
  safetyTier: MedicationSafetyTier;
  safetyTierLabelFa: string;
  safetyRationaleFa: string;
  dosageFormAlertSeverity: Exclude<AlertSeverity, 'success'>;
  avoidanceAlertSeverity: Exclude<AlertSeverity, 'success'>;
  linkedPharmacotherapyIds: string[];
  linkedDossierIds: string[];
  searchableKeywordsFa: string[];
  pendingCartonAudit: boolean;
  verificationNoteFa: string;
}

export interface MedicationClinicalBridgeManifest {
  schemaVersion: number;
  bridgeVersion: string;
  policy: {
    singleSourceOfTruth: boolean;
    pharmacistReferenceRequiresVerifiedStaff: boolean;
    publishUnapprovedDossiersToFamilyAllowed: false;
    threeTierCalmSafetyHierarchy: MedicationSafetyTier[];
  };
  entries: MedicationClinicalBridgeEntry[];
}

export const SAFETY_TIER_FILTERS: readonly { id: 'all' | MedicationSafetyTier; labelFa: string }[] = [
  { id: 'all', labelFa: 'همه سطوح ایمنی' },
  { id: 'INFO', labelFa: 'راهنمای حمایتی' },
  { id: 'CAUTION', labelFa: 'نیازمند دقت غلظت/سن' },
  { id: 'CRITICAL', labelFa: 'محدودیت حساس اطفال' },
];

const VALID_TIERS = new Set<MedicationSafetyTier>(['INFO', 'CAUTION', 'CRITICAL']);
const VALID_SEVERITIES = new Set(['info', 'caution', 'danger']);

export function validateMedicationClinicalBridge(
  raw: unknown = rawBridge,
): raw is MedicationClinicalBridgeManifest {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<MedicationClinicalBridgeManifest>;
  if (
    r.schemaVersion !== 1 ||
    !r.bridgeVersion ||
    !r.policy ||
    r.policy.singleSourceOfTruth !== true ||
    r.policy.pharmacistReferenceRequiresVerifiedStaff !== true ||
    r.policy.publishUnapprovedDossiersToFamilyAllowed !== false ||
    !Array.isArray(r.entries) ||
    r.entries.length === 0
  ) {
    return false;
  }

  const seenCanonical = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const e of r.entries) {
    if (!e || typeof e !== 'object') return false;
    if (
      !e.canonicalId?.trim() ||
      !e.slug?.trim() ||
      !e.assetProductId?.trim() ||
      !VALID_TIERS.has(e.safetyTier) ||
      !VALID_SEVERITIES.has(e.dosageFormAlertSeverity) ||
      !VALID_SEVERITIES.has(e.avoidanceAlertSeverity) ||
      !e.safetyTierLabelFa?.trim() ||
      !e.safetyRationaleFa?.trim() ||
      !e.verificationNoteFa?.trim() ||
      !Array.isArray(e.linkedPharmacotherapyIds) ||
      !Array.isArray(e.linkedDossierIds) ||
      !Array.isArray(e.searchableKeywordsFa)
    ) {
      return false;
    }
    if (seenCanonical.has(e.canonicalId) || seenSlugs.has(e.slug)) {
      return false;
    }
    seenCanonical.add(e.canonicalId);
    seenSlugs.add(e.slug);
    if (e.aliasSlugs !== undefined) {
      if (!Array.isArray(e.aliasSlugs)) return false;
      for (const alias of e.aliasSlugs) {
        if (typeof alias !== 'string' || !alias.trim() || seenSlugs.has(alias)) {
          return false;
        }
        seenSlugs.add(alias);
      }
    }
  }
  return true;
}

export function getMedicationClinicalBridgeManifest(): MedicationClinicalBridgeManifest | null {
  return validateMedicationClinicalBridge(rawBridge) ? rawBridge : null;
}

export function getMedicationBridgeBySlug(slug: string): MedicationClinicalBridgeEntry | null {
  const manifest = getMedicationClinicalBridgeManifest();
  if (!manifest) return null;
  return manifest.entries.find((e) => e.slug === slug || Boolean(e.aliasSlugs?.includes(slug))) ?? null;
}

/**
 * Fail-closed role evaluator for the in-medication Pharmacist Reference tab.
 * Requires a non-pending authenticated session with verified email,
 * server-verified staff flag, and pharmacist or admin role.
 */
export function canAccessPharmacistMedicationReference(
  session: OnlineSession | null | undefined,
): boolean {
  if (!session || session.pending || !session.user) return false;
  const { user } = session;
  return (
    user.emailVerified === true &&
    user.staffVerified === true &&
    (user.staffRole === 'pharmacist' || user.staffRole === 'admin')
  );
}

export interface PharmacistMedicationReferenceBundle {
  canonicalId: string;
  kbRevision: string;
  pharmacotherapyEntries: Array<{
    entry: PharmacotherapyEntry;
    medscapeUrl: string | null;
  }>;
  iranianDossiers: InternationalClinicalDossier[];
  unresolvedVerificationNoteFa: string;
  pendingCartonAudit: boolean;
}

/**
 * Resolves linked professional clinical monographs and unapproved REVIEW_ONLY Iranian dossiers.
 * Strictly fails closed (returns null) unless the caller provides a verified pharmacist/admin session.
 */
export function resolvePharmacistMedicationReference(
  slug: string,
  session: OnlineSession | null | undefined,
): PharmacistMedicationReferenceBundle | null {
  if (!canAccessPharmacistMedicationReference(session)) {
    return null;
  }
  const bridge = getMedicationBridgeBySlug(slug);
  if (!bridge) return null;

  const kb = pharmacotherapyKbData();
  const pharmacotherapyEntries = kb
    ? bridge.linkedPharmacotherapyIds
        .map((id) => findPharmacotherapyEntryById(id, kb))
        .filter((entry): entry is PharmacotherapyEntry => entry !== null)
        .map((entry) => ({
          entry,
          medscapeUrl: getMedscapeReferenceUrl(entry.id),
        }))
    : [];

  const dossierRegistryValid = validateInternationalDossierRegistry(
    internationalClinicalDossiersRegistry,
  );
  const iranianDossiers = dossierRegistryValid
    ? bridge.linkedDossierIds
        .map((id) => internationalClinicalDossiersRegistry.dossiers.find((d) => d.id === id) ?? null)
        .filter(
          (d): d is InternationalClinicalDossier =>
            d !== null &&
            d.iranLabelVerified === false &&
            d.clinicalApproved === false &&
            d.doseCalculationEligible === false,
        )
    : [];

  return {
    canonicalId: bridge.canonicalId,
    kbRevision: kb?.revision ?? 'UNKNOWN',
    pharmacotherapyEntries,
    iranianDossiers,
    unresolvedVerificationNoteFa: bridge.verificationNoteFa,
    pendingCartonAudit: bridge.pendingCartonAudit,
  };
}

export function isSafeClinicalEvidenceUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || !rawUrl.startsWith('https://')) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

// Pharmacist review only. Never return an authorization, dose or family text.
export function reviewOutpatientExposure(drug: string, ageMonths: unknown, facts: readonly string[]) {
  const age = typeof ageMonths === 'number' && Number.isInteger(ageMonths)
    && ageMonths >= 0 && ageMonths < 216 ? ageMonths : null;
  const codes = new Set<string>();
  if (age === null) codes.add('AGE_UNKNOWN');
  if (!outpatientBook.drugs.includes(drug)) codes.add('UNKNOWN_DRUG');
  const observations = new Set(facts);
  let urgent = false;
  for (const rule of outpatientBook.rules) {
    if (rule.drug !== '*' && rule.drug !== drug) continue;
    if (rule.underMonths !== undefined && (age === null || age >= rule.underMonths)) continue;
    if (rule.all && !rule.all.every(item => observations.has(item))) continue;
    if (rule.any && !rule.any.some(item => observations.has(item))) continue;
    codes.add(rule.code);
    if (rule.urgent === true) urgent = true;
  }
  return {
    codes: [...codes].sort(),
    disposition: urgent ? 'URGENT' as const : 'HOLD' as const,
    doseCalculationEligible: false as const,
    clinicalApproved: false as const,
  };
}

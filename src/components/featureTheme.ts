import type { FeatureId } from '../navigation/featureCatalog.ts';

/**
 * 6 Curated Harmonic Icon & Category Families (1:1 Parity with Android ColorTheme.kt):
 *   1. emerald  — Core Brand & Fever Dosing / Pharmacist / Treatment Plan
 *   2. lagoon   — Vaccines, Syrup Scanner & Hydration/Devices
 *   3. coral    — Symptoms, Urgent Warnings & Skin Care
 *   4. honey    — Supplements & Educational Highlights
 *   5. olive    — Growth, Nutrition & Wellness Progress
 *   6. iris     — Medicines Guide, FAQ, Knowledge Base & Child Profile
 */
export type HarmonicFamilyKey = 'emerald' | 'lagoon' | 'coral' | 'honey' | 'olive' | 'iris';

export interface HarmonicFamilyTokens {
  key: HarmonicFamilyKey;
  iconTileClass: string;
  cardHoverClass: string;
  badgeClass: string;
  accentBarClass: string;
  activeTabClass: string;
}

export const HARMONIC_FAMILIES: Record<HarmonicFamilyKey, HarmonicFamilyTokens> = {
  emerald: {
    key: 'emerald',
    iconTileClass:
      'border border-[var(--mano-primary-border)] bg-gradient-to-br from-[var(--mano-primary-soft)] to-[var(--mano-primary-soft)]/70 text-[var(--mano-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-primary-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-primary)] hover:bg-[var(--mano-surface-soft)]/85',
    badgeClass:
      'border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]',
    accentBarClass: 'bg-[var(--mano-primary)]',
    activeTabClass:
      'border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]',
  },
  lagoon: {
    key: 'lagoon',
    iconTileClass:
      'border border-[var(--mano-info-border)] bg-gradient-to-br from-[var(--mano-info-soft)] to-[var(--mano-info-soft)]/70 text-[var(--mano-info)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-info-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-info)] hover:bg-[var(--mano-info-soft)]/60',
    badgeClass:
      'border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]',
    accentBarClass: 'bg-[var(--mano-info)]',
    activeTabClass:
      'border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]',
  },
  coral: {
    key: 'coral',
    iconTileClass:
      'border border-[var(--mano-danger-border)] bg-gradient-to-br from-[var(--mano-danger-soft)] to-[var(--mano-danger-soft)]/70 text-[var(--mano-danger)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-danger-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-danger)] hover:bg-[var(--mano-danger-soft)]/60',
    badgeClass:
      'border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]',
    accentBarClass: 'bg-[var(--mano-danger)]',
    activeTabClass:
      'border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]',
  },
  honey: {
    key: 'honey',
    iconTileClass:
      'border border-[var(--mano-gold-border)] bg-gradient-to-br from-[var(--mano-gold-soft)] to-[var(--mano-gold-soft)]/70 text-[var(--mano-gold)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-gold-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-gold)] hover:bg-[var(--mano-gold-soft)]/60',
    badgeClass:
      'border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]',
    accentBarClass: 'bg-[var(--mano-gold)]',
    activeTabClass:
      'border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]',
  },
  olive: {
    key: 'olive',
    iconTileClass:
      'border border-[var(--mano-success-border)] bg-gradient-to-br from-[var(--mano-success-soft)] to-[var(--mano-success-soft)]/70 text-[var(--mano-success)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-success-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-success)] hover:bg-[var(--mano-success-soft)]/60',
    badgeClass:
      'border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]',
    accentBarClass: 'bg-[var(--mano-success)]',
    activeTabClass:
      'border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]',
  },
  iris: {
    key: 'iris',
    iconTileClass:
      'border border-[var(--mano-plum-border)] bg-gradient-to-br from-[var(--mano-plum-soft)] to-[var(--mano-plum-soft)]/70 text-[var(--mano-plum)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-none transition-transform duration-150 group-hover:scale-[1.04] group-hover:bg-[var(--mano-plum-soft-hover)]',
    cardHoverClass:
      'hover:border-[var(--mano-plum)] hover:bg-[var(--mano-plum-soft)]/60',
    badgeClass:
      'border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]',
    accentBarClass: 'bg-[var(--mano-plum)]',
    activeTabClass:
      'border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]',
  },
};

const FEATURE_FAMILY_MAP: Record<FeatureId, HarmonicFamilyKey> = {
  symptoms: 'coral',
  'fever-dose': 'emerald',
  'syrup-scanner': 'lagoon',
  'treatment-plan': 'emerald',
  vaccines: 'lagoon',
  growth: 'olive',
  medicines: 'iris',
  faq: 'iris',
  'supplements-hygiene': 'honey',
  nutrition: 'olive',
  skin: 'coral',
  devices: 'lagoon',
  topics: 'iris',
  'ask-pharmacist': 'emerald',
  'care-cards': 'honey',
  labs: 'lagoon',
  'my-child': 'iris',
};

export function getFeatureTheme(id: FeatureId): HarmonicFamilyTokens {
  return HARMONIC_FAMILIES[FEATURE_FAMILY_MAP[id]];
}

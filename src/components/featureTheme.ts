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
      'border border-[#BCE2DC] bg-[#E1F3F0] text-[#0F5C58] group-hover:bg-[#D2ECE7] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]',
    cardHoverClass:
      'hover:border-[#0F5C58] hover:bg-[#F1F7F5]/85 dark:hover:border-[#66DFD1] dark:hover:bg-[#192F34]',
    badgeClass:
      'border border-[#BCE2DC] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]',
    accentBarClass: 'bg-[#0F5C58] dark:bg-[#66DFD1]',
    activeTabClass:
      'border border-[#BCE2DC] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]',
  },
  lagoon: {
    key: 'lagoon',
    iconTileClass:
      'border border-[#BCDCE9] bg-[#E1F1F7] text-[#165E7D] group-hover:bg-[#D1E8F2] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]',
    cardHoverClass:
      'hover:border-[#165E7D] hover:bg-[#E1F1F7]/50 dark:hover:border-[#75C9EE] dark:hover:bg-[#142E3D]/75',
    badgeClass:
      'border border-[#BCDCE9] bg-[#E1F1F7] text-[#124C66] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]',
    accentBarClass: 'bg-[#165E7D] dark:bg-[#75C9EE]',
    activeTabClass:
      'border border-[#BCDCE9] bg-[#E1F1F7] text-[#165E7D] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]',
  },
  coral: {
    key: 'coral',
    iconTileClass:
      'border border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] group-hover:bg-[#F9DED6] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]',
    cardHoverClass:
      'hover:border-[#B84231] hover:bg-[#FCECE7]/50 dark:hover:border-[#F49586] dark:hover:bg-[#3A201E]/75',
    badgeClass:
      'border border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]',
    accentBarClass: 'bg-[#B84231] dark:bg-[#F49586]',
    activeTabClass:
      'border border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]',
  },
  honey: {
    key: 'honey',
    iconTileClass:
      'border border-[#EAD19E] bg-[#FBF1DC] text-[#945B10] group-hover:bg-[#F6E6C6] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]',
    cardHoverClass:
      'hover:border-[#945B10] hover:bg-[#FBF1DC]/55 dark:hover:border-[#F0C674] dark:hover:bg-[#332714]/75',
    badgeClass:
      'border border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]',
    accentBarClass: 'bg-[#945B10] dark:bg-[#F0C674]',
    activeTabClass:
      'border border-[#EAD19E] bg-[#FBF1DC] text-[#945B10] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]',
  },
  olive: {
    key: 'olive',
    iconTileClass:
      'border border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] group-hover:bg-[#D8EBDA] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]',
    cardHoverClass:
      'hover:border-[#266B45] hover:bg-[#E7F3E8]/55 dark:hover:border-[#7ED4A3] dark:hover:bg-[#173224]/75',
    badgeClass:
      'border border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]',
    accentBarClass: 'bg-[#266B45] dark:bg-[#7ED4A3]',
    activeTabClass:
      'border border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]',
  },
  iris: {
    key: 'iris',
    iconTileClass:
      'border border-[#D5CBEA] bg-[#EFEBF8] text-[#5B458B] group-hover:bg-[#E4DCF4] dark:border-[#4B3F6E] dark:bg-[#27213B] dark:text-[#C4B3F0]',
    cardHoverClass:
      'hover:border-[#5B458B] hover:bg-[#EFEBF8]/55 dark:hover:border-[#C4B3F0] dark:hover:bg-[#27213B]/75',
    badgeClass:
      'border border-[#D5CBEA] bg-[#EFEBF8] text-[#483572] dark:border-[#4B3F6E] dark:bg-[#27213B] dark:text-[#C4B3F0]',
    accentBarClass: 'bg-[#5B458B] dark:bg-[#C4B3F0]',
    activeTabClass:
      'border border-[#D5CBEA] bg-[#EFEBF8] text-[#5B458B] dark:border-[#4B3F6E] dark:bg-[#27213B] dark:text-[#C4B3F0]',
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

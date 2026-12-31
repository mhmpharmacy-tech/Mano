import orsBox from '../data/catalog-review/ors-guide-example.json' with { type: 'json' };
import { normalizePersian } from "./persianNormalizer.ts";
import photos from '../data/catalog-review/published-product-photos.json';
import { approvedFamilyBrowseVisuals } from './familyVisualRegistry.ts';
import { correctedPackageVisualFor } from './correctedPackageVisuals.ts';
import { normalizedPackshotPath } from './normalizedPackshotPath.ts';
import { isOwnerCatalogVisible } from './unifiedProductReview.ts';
import type { DosageFormFilterId } from './productDisambiguation.ts';

type Form = Exclude<DosageFormFilterId, 'all' | 'formula'> | 'spray';
export const guideForms: Record<Form, string> = {
  drops: 'قطره', syrup_suspension: 'شربت / سوسپانسیون', sachet_powder: 'ساشه',
  spray: 'اسپری بینی', topical: 'کرم / پماد',
};

// Only explicit examples. Never infer a product or strength from patient text.
export const medicineGuides: Record<string, { forms: Form[]; examples: Partial<Record<Form, string>> }> = {
  'acetaminophen-pediatric': { forms: ['drops','syrup_suspension'], examples: { drops: 'family:acetagrophen-drops-100', syrup_suspension: 'family:tylofen-exir' } },
  'ibuprofen-pediatric': { forms: ['syrup_suspension'], examples: { syrup_suspension: 'family:adwikid-alhavi' } },
  'ors-oral-rehydration': { forms: ['sachet_powder'], examples: { sachet_powder: orsBox.key } },
  'otc-cough-cold-caution': { forms: ['syrup_suspension'], examples: { syrup_suspension: 'family:stadin-dc-raha-200' } },
  'antibiotic-suspensions-pediatric': { forms: ['syrup_suspension'], examples: { syrup_suspension: 'family:loprax-exir' } },
  'cetirizine-antihistamine-pediatric': { forms: ['syrup_suspension'], examples: { syrup_suspension: 'family:cetirizine-abidi-60' } },
  'saline-nasal-drops-spray': { forms: ['drops','spray'], examples: { drops: 'family:rinosaltin-sina', spray: 'family:rhinop-spray-09' } },
  'simethicone-dimethicone-drops': { forms: ['drops'], examples: {drops: 'family:simethicone-amin'} },
  'vitamin-d3-iron-drops': { forms: ['drops'], examples: {drops: 'base:bsk-liposofer'} },
  'topical-zinc-vs-steroid-cream': { forms: ['topical'], examples: {topical: 'family:firooz-zinc-10-50'} },
};

// These are distinct subjects already named in the clinical guides, not substitutes
// for one another. Each key points to an existing approved catalog visual.
export const additionalGuideExamples: Partial<Record<string, readonly {form: Form; key: string; caption: string}[]>> = {
  'antibiotic-suspensions-pediatric': [
    {form:'syrup_suspension', key:'family:faramox-bd-200', caption:'آموکسی‌سیلین'},
    {form:'syrup_suspension', key:'family:zimexir-exir', caption:'آزیروسین (آزیترومایسین)'},
  ],
  'vitamin-d3-iron-drops': [
    {form:'drops', key:'family:pediabest-d3-30', caption:'ویتامین D3'},
    {form:'drops', key:'base:vivakids-ad-drops', caption:'ویتامین A+D'},
  ],
  'topical-zinc-vs-steroid-cream': [
    {form:'topical', key:'family:hydrocortisone-irandarou-oint-15', caption:'کورتون — فقط نمونه هشدار'},
  ],
};
const primaryCaptions: Record<string,string> = {
  [orsBox.key]: 'جعبه ORS',
  'family:simethicone-amin': 'دایمتیکون امین',
  'family:loprax-exir': 'سفیکسیم',
  'base:bsk-liposofer': 'آهن',
  'family:firooz-zinc-10-50': 'زینک اکساید',
};

export type GuideFilter = 'all' | Form;
type GuidePhoto = {key:string; name:string; path:string; sourcePath?:string; sourceSha256?:string};
const catalog = [...photos.entries, ...approvedFamilyBrowseVisuals.filter(p => p.displayScope !== 'general_reference')];
// A family reference from a different product is never a profile package.
// Keep the original commercial variant, not a second alias of its photograph.
const profileCatalog = photos.entries.filter(item =>
  isOwnerCatalogVisible(item.productKey) &&
  !('identityConflictReferenceOnly' in item && item.identityConflictReferenceOnly) &&
  item.visualKind !== 'reference_reconstruction');
export function exactProfilePack(name: string) {
  const label = name.trim();
  if (!label) return;
  const matches = profileCatalog.filter(p => p.name === label);
  return matches.length === 1 ? pack(matches[0].productKey) : undefined;
}

function pack(key: string): GuidePhoto | undefined {
  if (key === orsBox.key) return { key, name: orsBox.name, path: orsBox.path };
  const item = catalog.find(p => p.productKey === key);
  if (!item || !isOwnerCatalogVisible(key)) return;
  const correction = correctedPackageVisualFor(key);
  const current = correction ?? item;
  const path = normalizedPackshotPath(current.path, current.sha256);
  // normalizedPackshotPath validates both the registered source hash and later
  // reviewed display-only upgrades. Do not fall through to unapproved raw paths.
  if (path === '/assets/images/normalized-display/' + current.sha256 + '.webp' ||
      (path !== current.path && /^\/assets\/images\/packshot-upgrades\/[a-f0-9]{64}\.webp$/.test(path))) {
    return { key, path, name: 'sourceName' in current ? current.sourceName : current.name,
      sourcePath:current.path, sourceSha256:current.sha256 };
  }
}

export function guidePacks(slug: string, filter: GuideFilter = 'all') {
  const examples = medicineGuides[slug]?.examples ?? {};
  const entries = [
    ...Object.entries(examples).map(([form,key]) => ({form:form as Form,key,caption:primaryCaptions[key] ?? guideForms[form as Form]})),
    ...(additionalGuideExamples[slug] ?? []),
  ];
  return entries.flatMap(({form,key,caption}) => {
    if (filter !== 'all' && form !== filter) return [];
    const photo = pack(key);
    return photo ? [{ ...photo, form, caption }] : [];
  });
}

export const profileGroups = {
  medicine: 'دارو', supplement: 'مکمل', cough: 'سرفه', appetite_growth: 'رشد و اشتها', colic_support: 'کولیک',
};
export type ProfileGroup = keyof typeof profileGroups;

export function profilePacks(group: ProfileGroup, query: string) {
  const terms = normalizePersian(query).split(/\s+/).filter(Boolean);
  return profileCatalog.flatMap(item => {
    if (item.category !== group) return [];
    const name = item.name;
    const label = normalizePersian(name);
    if (!terms.every(term => label.includes(term))) return [];
    const photo = exactProfilePack(name);
    return photo?.key === item.productKey ? [photo] : [];
  });
}

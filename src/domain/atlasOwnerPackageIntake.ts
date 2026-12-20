import intake from '../data/catalog-review/owner-intake-package-references.json';
import { ATLAS_CATEGORIES } from './atlasBrowseTaxonomy.ts';

const validEvidence = new Set(['manufacturer', 'maker_and_pack', 'market_reference']);
const validMarket = new Set(['iran-pack', 'foreign', 'unspecified']);
const hex = /^[a-f0-9]{64}$/;
export function isAtlasOwnerPackageEntry(row: (typeof intake.items)[number]): boolean {
  const productSlug = row.key.startsWith('pack:') ? row.key.slice('pack:'.length) : '';
  return /^([a-z0-9]+-)*[a-z0-9]+$/.test(productSlug)
    && Object.hasOwn(ATLAS_CATEGORIES, row.group)
    && validEvidence.has(row.evidenceType) && validMarket.has(row.market)
    && Boolean(row.nameFa && row.nameEn && row.brand && row.form && row.pack)
    && /^https:\/\/[^/]+\//.test(row.sourceUrl)
    && (!row.photo || (row.evidenceType !== 'market_reference'
      && row.photo.path === '/assets/images/products/mano-intake-' + productSlug + '.webp'
      && hex.test(row.photo.sha256) && hex.test(row.photo.originalSha256)));
}
export const atlasOwnerPackageEntries = intake.schemaVersion === 1
  && intake.scope === 'package_identification_only'
  && intake.clinicalApprovalGranted === false && intake.labelTextVerified === false
  && intake.items.every(isAtlasOwnerPackageEntry)
  && new Set(intake.items.map(row => row.key)).size === intake.items.length ? intake.items : [];
const byKey = new Map(atlasOwnerPackageEntries.map(row => [row.key, row]));
export function atlasOwnerPackageEntry(key: string) { return byKey.get(key); }

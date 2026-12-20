import intake from '../data/catalog-review/owner-intake-package-references.json';
import { ATLAS_CATEGORIES } from './atlasBrowseTaxonomy.ts';

const validEvidence = new Set(['manufacturer', 'maker_and_pack', 'market_reference', 'market_and_reviewed_pack', 'owner_supplied']);
const validMarket = new Set(['iran-pack', 'foreign', 'unspecified']);
const hex = /^[a-f0-9]{64}$/;
type OwnerPackageValidationInput = Pick<(typeof intake.items)[number],
  'key' | 'group' | 'nameFa' | 'nameEn' | 'brand' | 'form' | 'pack' | 'market' | 'evidenceType' | 'sourceUrl'
> & {
  photo: {
    path: string;
    sha256: string;
    originalSha256: string;
    sourceImageUrl?: string;
    rights?: string;
  } | null;
};
function matchesReviewedRetailPhoto(row: OwnerPackageValidationInput): boolean {
  if (row.evidenceType !== 'market_and_reviewed_pack') return true;
  if (row.market !== 'iran-pack' || !row.photo
    || row.photo.rights !== 'owner_attested_exact_retail_file'
    || typeof row.photo.sourceImageUrl !== 'string') return false;
  try {
    const listing = new URL(row.sourceUrl);
    const image = new URL(row.photo.sourceImageUrl);
    return listing.protocol === 'https:' && image.origin === listing.origin
      && !image.username && !image.password && /\.(webp|jpe?g|png)$/i.test(image.pathname);
  } catch {
    return false;
  }
}
export function isAtlasOwnerPackageEntry(row: OwnerPackageValidationInput): boolean {
  const productSlug = row.key.startsWith('pack:') ? row.key.slice('pack:'.length) : '';
  return /^([a-z0-9]+-)*[a-z0-9]+$/.test(productSlug)
    && Object.hasOwn(ATLAS_CATEGORIES, row.group)
    && validEvidence.has(row.evidenceType) && validMarket.has(row.market)
    && Boolean(row.nameFa && row.nameEn && row.brand && row.form && row.pack)
    && /^https:\/\/[^/]+\//.test(row.sourceUrl)
    && matchesReviewedRetailPhoto(row)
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

import pediatricOwnerPins from '../data/catalog-review/20261221-pediatric-owner-image-pins.json';
import intake from '../data/catalog-review/owner-intake-package-references.json';
import shelfIntake from '../data/catalog-review/pediatric-shelf-package-intake.json';
import shelfProvenance from '../../docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json';
import publicMarketProvenance from '../../docs/review/catalog-photo-discovery/20261222-public-market-photo-provenance.json';
import marketIdentities from '../data/catalog-review/20261221-pediatric-market-identities.json';
import marketVisuals from '../data/catalog-review/20261221-pediatric-market-visual-provenance.json';
import { ATLAS_CATEGORIES } from './atlasBrowseTaxonomy.ts';

const validEvidence = new Set(['manufacturer', 'maker_and_pack', 'market_reference', 'market_and_reviewed_pack', 'market_and_reviewed_foreign_pack', 'market_and_reviewed_pinned_cdn_pack', 'retailer_and_reviewed_pack', 'owner_supplied']);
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
// Cross-host provenance is allowed only for these exact product/listing/file/receipt tuples.
const pinnedRetailCdnPhotos = new Map<string, { listing: string; image: string; originalSha256: string }>([
  ["pack:behestan-zinc-gluconate-orange-120", {
    listing: "https://www.marketban.com/product/mkb-8000023649281/%D8%B4%D8%B1%D8%A8%D8%AA-%D8%B2%DB%8C%D9%86%DA%A9-%DA%AF%D9%84%D9%88%DA%A9%D9%88%D9%86%D8%A7%D8%AA-%D8%A8%D9%87%D8%B3%D8%AA%D8%A7%D9%86-120-%D9%85%DB%8C%D9%84%DB%8C-%D9%84%DB%8C%D8%AA%D8%B1-behestan-zink-gluconate",
    image: "https://static.marketban.com/marketban/%D8%B3%D9%84%D8%A7%D9%85%D8%AA_%D9%88_%D9%BE%D8%B2%D8%B4%DA%A9%DB%8C/%D9%85%DA%A9%D9%85%D9%84_%D8%BA%D8%B0%D8%A7%DB%8C%DB%8C_%D9%88_%D9%88%D8%B1%D8%B2%D8%B4%DB%8C/%D9%85%DA%A9%D9%85%D9%84_%D8%BA%D8%B0%D8%A7%DB%8C%DB%8C/%D9%85%DA%A9%D9%85%D9%84_%DA%A9%D9%88%D8%AF%DA%A9_%D9%88_%D9%86%D9%88%D8%B2%D8%A7%D8%AF/%D9%85%DA%A9%D9%85%D9%84_%D8%BA%D8%B0%D8%A7%DB%8C%DB%8C_%DA%A9%D9%88%D8%AF%DA%A9/8000023649281.jpg",
    originalSha256: "e5d002d779c735a526a137b94628fa694d188fe0c1751ef3d6bed81cfa49b187",
  }],
  ["pack:kharazmi-l-arginine-peach-200", {
    listing: "https://nariix.com/%D8%AE%D8%B1%DB%8C%D8%AF/%D9%85%DA%A9%D9%85%D9%84-%D8%AF%D8%A7%D8%B1%D9%88%DB%8C%DB%8C/pid_74547366/%D8%B4%D8%B1%D8%A8%D8%AA-%D8%A7%D9%84-%D8%A2%D8%B1%DA%98%D9%86%DB%8C%D9%86-%D8%AE%D9%88%D8%A7%D8%B1%D8%B2%D9%85%DB%8C-200-%D9%85%DB%8C%D9%84%DB%8C-%DA%AF%D8%B1%D9%85/",
    image: "https://dkstatics-public.digikala.com/digikala-products/62ade193b4e87c8958df4e39d19d9cd16c877c5f_1720182984.jpg?x-oss-process=image%2Fresize%2Cm_lfit%2Ch_800%2Cw_800%2Fquality%2Cq_90",
    originalSha256: "5ed317e30db83cc0f0f21d5e6e633bf905d8243bfc5cfe07e354d5f8a64e34b6",
  }],
]);

function matchesReviewedRetailPhoto(row: OwnerPackageValidationInput): boolean {
  // The owner-supplied Firooz package is pinned to its original and display bytes.
  if (row.key === 'pack:shelf-firooz-nasal-cleaner' || row.photo?.rights === 'owner_supplied_image') {
    return row.key === 'pack:shelf-firooz-nasal-cleaner' && row.evidenceType === 'owner_supplied'
      && row.market === 'iran-pack' && row.sourceUrl === 'https://mosbatesabz.com/product/firooz-nasal-aspirator/'
      && row.photo?.rights === 'owner_supplied_image' && !row.photo.sourceImageUrl
      && row.photo.originalSha256 === 'c900faeea7f7537a3bd56909a0eca38e658aed633686b0af08ca1745a44cc3c1'
      && row.photo.sha256 === '41416d9c8c5c070c8eeb63ce4bc60b373a29802c89ae25e5f157f42ffb5b43fd';
  }
  const ownerPin = (pediatricOwnerPins as Record<string, { original: string; display: string; sourcePage: string; rights?: string }>)[row.key];
  if (ownerPin && row.photo) {
    return row.evidenceType === 'owner_supplied' && row.market === 'iran-pack'
      && row.photo.rights === (ownerPin.rights ?? 'owner_supplied_original') && !row.photo.sourceImageUrl
      && row.sourceUrl === ownerPin.sourcePage && row.photo.originalSha256 === ownerPin.original
      && row.photo.sha256 === ownerPin.display;
  }
  if (row.key === 'pack:ibugun-rougin-120' && row.photo || row.photo?.rights === 'owner_supplied_original') {
    return row.evidenceType === 'owner_supplied' && row.key === 'pack:ibugun-rougin-120'
      && row.market === 'iran-pack' && row.sourceUrl === 'https://pillix.ir/medicine/med-1sl9'
      && row.photo?.rights === 'owner_supplied_original' && !row.photo.sourceImageUrl
      && row.photo.originalSha256 === '61ca827f5b1148ec3a9bb6c077960834bc56c546d27902436ef3465ea9dfda6d'
      && row.photo.sha256 === '9a4435692b4fbfe19d7fe8784bcdd2c42f16106983f982cbbb3218da76408a89';
  }
  // The model-unverified aspirator is a separate detail-only reference.
  if (row.key === 'pack:fteco-nasal-aspirator' && row.photo) return false;
  if (row.evidenceType === 'retailer_and_reviewed_pack') {
    if (row.market !== 'iran-pack' || row.photo?.rights !== 'retailer_published_source' || !row.photo.sourceImageUrl) return false;
    // The Saba product page serves this exact photograph from its media API.
    if (row.key === 'pack:shelf-nini-love-kidsy-cream-rich-body-wash-300'
      && row.sourceUrl === 'https://sabads.com/product/%D8%B4%D8%A7%D9%85%D9%BE%D9%88-%D8%A8%D8%AF%D9%86-%DA%A9%D8%B1%D9%85%DB%8C-%DA%A9%D9%88%D8%AF%DA%A9-%D9%86%DB%8C-%D9%86%DB%8C-%D9%84%D8%A7%D9%88-%D9%85%D8%AF%D9%84-%DA%A9%DB%8C%D8%AF%D8%B2%DB%8C/'
      && row.photo.sourceImageUrl === 'https://api.sabads.com/api/v1/media/01KXWHSHXK07JN3SAKCFBTEF04/variants/product_main'
      && row.photo.originalSha256 === '1ffaf1d31d8485984e4e652af56640a93921044b6fd5e406e5d7bf1d00fcce42'
      && row.photo.sha256 === 'e4b125a4de05883c30be2b69815c7f2e7d6d2705a87eec7f7ea6ab4bbcbaaa3a') return true;
    // Exact pinned Daruland listing and original receipt for the Bili Cut package.
    if (row.key === 'pack:bili-cut-150-15'
      && row.sourceUrl === 'https://www.daruland.shop/products/d-33350'
      && row.photo.sourceImageUrl === 'https://api.daruland.shop/storage/products/d66129f9b63c4c2ebcc3ce66560a8910.webp'
      && row.photo.originalSha256 === '60111fac8b401fe47ad2d88f342b2ef9637629596540e7c0fb88eb6db9d1d287') return true;
    try {
      const listing = new URL(row.sourceUrl);
      const image = new URL(row.photo.sourceImageUrl);
      return listing.protocol === 'https:' && image.origin === listing.origin
        && !listing.username && !listing.password && !image.username && !image.password
        && /\.(webp|jpe?g|png)$/i.test(image.pathname);
    } catch { return false; }
  }
  const pinnedEvidence = row.evidenceType === 'market_and_reviewed_pinned_cdn_pack';
  const pinnedRights = row.photo?.rights === 'owner_attested_exact_pinned_cdn_file';
  if (pinnedEvidence || pinnedRights) {
    const pin = pinnedRetailCdnPhotos.get(row.key);
    return pinnedEvidence && pinnedRights && row.market === 'iran-pack' && pin !== undefined
      && row.sourceUrl === pin.listing && row.photo?.sourceImageUrl === pin.image
      && row.photo?.originalSha256 === pin.originalSha256;
  }
  if (row.key === 'pack:vitarol-kharazmi-d3-30' && row.evidenceType === 'market_and_reviewed_pack') {
    return row.market === 'iran-pack' && row.sourceUrl === 'https://darunet.com/product/kharazmi-vitarol/'
      && row.photo?.rights === 'owner_attested_exact_retail_file' && row.photo.sourceImageUrl === 'https://darunet.com/wp-content/uploads/2025/01/%D9%88%DB%8C%D8%AA%D8%A7%D8%B1%D9%88%D9%84-2.jpg'
      && row.photo.originalSha256 === '0caec6494c2e8b42eb437f1255915960128a4299c5f7663cb0c82c97964b4408' && row.photo.sha256 === '94001211991bbb686dab11e04621b2b234181b47656f31983ac44d422cc5cc79';
  }
  const local = row.evidenceType === 'market_and_reviewed_pack';
  const foreign = row.evidenceType === 'market_and_reviewed_foreign_pack';
  if (!local && !foreign) return row.photo?.rights !== 'owner_attested_exact_foreign_retail_file';
  const expectedMarket = local ? 'iran-pack' : 'foreign';
  const expectedRights = local ? 'owner_attested_exact_retail_file' : 'owner_attested_exact_foreign_retail_file';
  if (row.market !== expectedMarket || !row.photo
    || row.photo.rights !== expectedRights
    || typeof row.photo.sourceImageUrl !== 'string') return false;
  // This exact foreign-market listing serves its 8H photograph from LaSante's image host.
  if (foreign && row.key === "pack:dermagor-atopicalm-visage-8h-40ml") {
    return row.sourceUrl === "https://lasante.net/espace-para/beaute-et-soins/beaute-soins-visage/hydratants-et-nourrissants-visage/dhygie-dermagor-atopicalm-creme-nourrissante-visage-40-ml.html"
      && row.photo.sourceImageUrl === "https://images.lasante.net/50185-175334-large.webp"
      && row.photo.originalSha256 === "d5e8d4b9a50edce506dc5edd82797ef89ee6cf435a72640cf31e51aea9369765"
      && row.photo.sha256 === "cf5b653d0a6badc9151a73833d3e6a689846fb8cda4e278cae6fb47bf4304618";
  }
  try {
    const listing = new URL(row.sourceUrl);
    const image = new URL(row.photo.sourceImageUrl);
    return listing.protocol === 'https:' && !listing.username && !listing.password && image.origin === listing.origin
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
// Public market identities and separately pinned visual evidence remain clinical-review independent.
const marketRows = marketIdentities.schemaVersion === 1
  && marketIdentities.scope === 'package_identification_only'
  && marketIdentities.clinicalApprovalGranted === false && marketIdentities.labelTextVerified === false
  && marketIdentities.items.every(row => {
    const visual = marketVisuals.entries.find(entry => entry.productKey === row.key);
    return isAtlasOwnerPackageEntry(row) && (row.photo === null
      ? row.evidenceType === 'market_reference' && !visual
      : !!visual && visual.clinicalApprovalGranted === false && visual.labelTextVerified === false
        && visual.displayPath === row.photo.path && visual.displaySha256 === row.photo.sha256
        && visual.originalSha256 === row.photo.originalSha256 && visual.sourcePage === row.sourceUrl
        && visual.sourceImageUrl === row.photo.sourceImageUrl);
  }) ? marketIdentities.items : [];
const allRows = [...intake.items, ...marketRows];
export const atlasOwnerPackageEntries = intake.schemaVersion === 1
  && intake.scope === 'package_identification_only'
  && intake.clinicalApprovalGranted === false && intake.labelTextVerified === false
  && allRows.every(isAtlasOwnerPackageEntry)
  && new Set(allRows.map(row => row.key)).size === allRows.length ? allRows : [];
// Shelf evidence is independent of the market and owner ledgers.
export const atlasShelfPackageEntries = shelfIntake.schemaVersion === 1
  && shelfIntake.scope === 'package_identification_only'
  && shelfIntake.clinicalApprovalGranted === false && shelfIntake.labelTextVerified === false
  && shelfIntake.items.every(row => {
    if (!isAtlasOwnerPackageEntry(row)) return false;
    const receipt = [...shelfProvenance.entries, ...publicMarketProvenance.entries].find(entry => entry.key === row.key);
    return row.photo === null ? row.evidenceType === 'market_reference' && !receipt
      : !!receipt && receipt.clinicalApproval === false && (publicMarketProvenance.entries.some(entry => entry.key === row.key)
          ? receipt.ownerVisualApproval === true : receipt.ownerVisualApproval === false)
        && receipt.display === 'public' + row.photo.path
        && receipt.displaySha256 === row.photo.sha256 && receipt.originalSha256 === row.photo.originalSha256
        && receipt.sourcePage === row.sourceUrl && receipt.sourceImage === row.photo.sourceImageUrl;
  })
  && new Set(shelfIntake.items.map(row => row.key)).size === shelfIntake.items.length
  && shelfIntake.items.every(row => !atlasOwnerPackageEntries.some(old => old.key === row.key))
  ? shelfIntake.items : [];
export const atlasBrowsablePackageEntries = [...atlasOwnerPackageEntries, ...atlasShelfPackageEntries];
const byKey = new Map(atlasBrowsablePackageEntries.map(row => [row.key, row]));
export function atlasOwnerPackageEntry(key: string) { return byKey.get(key); }


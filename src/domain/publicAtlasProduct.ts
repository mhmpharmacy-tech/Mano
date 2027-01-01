import { clomazolDisplay } from './clomazolDisplay.ts';
import makerPacks from '../data/catalog-review/20261231-manufacturer-packshots.json';
import ownerEternivitZitoVitapedia from '../data/catalog-review/20261222-owner-eternivit-zito-vitapedia.json';
import owner6755Extra from '../data/catalog-review/20261223-owner-6755-6763.json';
import owner6736 from '../data/catalog-review/20261223-owner-6736-6745.json';
import owner6755 from '../data/catalog-review/20261223-owner-6755.json';
import ownerDec23 from '../data/catalog-review/20261223-owner-package-images.json';
import zilineWeeCare from '../data/catalog-review/20261222-ziline-wee-care-n508.json';
import ownerEyeSupplement from '../data/catalog-review/20261222-owner-eye-supplement-packs.json';
import ownerEye from '../data/catalog-review/20261222-owner-eye-packages.json';
import ownerEyePacks from '../data/catalog-review/20261222-owner-eye-packs.json';
import ownerBiliStop from '../data/catalog-review/20261222-owner-bili-stop-15.json';
import ownerFlixotide from '../data/catalog-review/20261222-owner-flixotide-50.json';
import { correctedPackageVisualFor } from './correctedPackageVisuals.ts';
import shelfFollowup from '../data/catalog-review/20261221-shelf-followup.json';
import shelfReconstructions from '../data/catalog-review/shelf-reference-reconstructions.json';
import babylandGuide from '../data/catalog-review/babyland-guide-packages.json';
import manufacturerRenders from '../data/catalog-review/atlas-manufacturer-pack-renders.json';
import marketVisuals from '../data/catalog-review/20261221-pediatric-market-visual-provenance.json';
import { atlasVisualIdentityText } from './atlasVisualIdentity.ts';
import shelfProvenance from '../../docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json';
import { atlasBrowsablePackageEntries, atlasOwnerPackageEntry, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import regionalPhotos from '../data/catalog-review/atlas-regional-photo-references.json';
import familyVisualCrosswalk from '../data/catalog-review/atlas-family-visual-crosswalk.json';
import published from '../data/catalog-review/published-product-photos.json';
import ownerVisual from '../data/catalog-review/owner-visual-reference-three.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import { resolvedFamilyVisuals } from './familyVisualRegistry.ts';
import catalog from '../data/clinical-rules/unified-product-review.json';
import scope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import { publishedPackageVisualFor } from './publishedPackageVisual.ts';
import { createPackageSearchMatcher, normalizePackageSearch } from './packagePhotoSearch.ts';
import { compareAtlasField, compareAtlasIdentities, type AtlasIdentity } from './atlasComparison.ts';
import { readIdentityConflictKeys } from './identityConflictGate.ts';

type Visual = { sha256?: string; productKey: string; sourceProductKey?: string; name: string; path: string; category?: string; visualKind?: string; displayScope?: string; sourceName?: string; limitation?: string; otherBrandNames?: string[]; representedProductKeys?: string[]; clinicalApprovalGranted?: boolean; labelTextVerified?: boolean; identityConflictReferenceOnly?: boolean; imageOrigin?: string; ownerVisualApproved?: boolean; regionalPhotographicReference?: true };
export type AtlasProduct = { key: string; name: string; group: string; company?: string | null; pack?: string | null; ingredients?: string[]; sources?: string[]; sourceStatus?: string; reportedIdentity?: AtlasIdentity | null; packageIdentificationOnly?: boolean };
type Entry = { visual: Visual; representative: boolean; familyIdentityReference?: true };
const NAN_LF_KEY = 'family:nan-expertpro-lf';
export function atlasVisibleProductName(key: string, name: string) {
  return key === NAN_LF_KEY ? name.replace(/\s*—\s*مستقل از AL\s*110\s*$/i, '') : name;
}
const excluded = new Set<string>(scope.excludedKeys);
// Owner-directed public Atlas visibility only; keep the shared clinical/native catalog intact.
const retiredFromPublicAtlas = new Set<string>(['family:oseltamivir-mahhakim-60', 'pack:shelf-pelargin-adult-120']);
// Owner confirmed this identity for public package identification only. Clinical review scope remains unchanged.
const publicIdentityExceptions = new Set<string>(['family:tamavir-60-75']);
// Preserve the conflicting source figures in the review registry, not as public package strength.
const publicStrengthHolds = new Set<string>(['base:sanostol-plus-iron']);
const products = new Map((catalog.items as AtlasProduct[]).filter(p=>(!excluded.has(p.key)||publicIdentityExceptions.has(p.key))&&!retiredFromPublicAtlas.has(p.key)).map(p=>[
  p.key,
  p.key === NAN_LF_KEY ? {...p, name: atlasVisibleProductName(p.key,p.name)}
    : p.key === 'family:proderma-cicavest' && p.reportedIdentity ? {
      ...p, pack: '100 mL', reportedIdentity: {...p.reportedIdentity, pack: '100 mL'},
    }
    : (p.key === 'family:majan-rice-135' || p.key === 'family:majan-wheat-honey-135') && p.reportedIdentity ? {
      ...p, reportedIdentity: {...p.reportedIdentity, form: 'فرنی آمادهٔ مصرف'},
    }
    : p.key === 'family:bsk-kid3-fort-15' && p.reportedIdentity ? {
      ...p, name: 'قطره کید۳ فورت BSK — ۱۵ میلی‌لیتر',
      reportedIdentity: {...p.reportedIdentity, strength: '12000 IU/mL'},
    }
    : p.key === 'family:eurhovital-calcikid-200' && p.reportedIdentity ? {
      ...p, ingredients: ['کلسیم', 'ویتامین D3 (نوع طبق خوانش بسته؛ مقدار تأیید نشده)', 'ویتامین K2'],
      reportedIdentity: {...p.reportedIdentity, active: 'کلسیم، ویتامین D3 و ویتامین K2', strength: null},
    }
    : p.key === 'base:eurhovital-baby-juice' ? {...p, ingredients: ['ویتامین A','ویتامین D','فهرست کامل طبق برچسب همین بسته']}
    : publicStrengthHolds.has(p.key) && p.reportedIdentity ? {...p, reportedIdentity: {...p.reportedIdentity, strength: null}}
    : p.key === 'base:sanostol-omega3' ? {...p, ingredients:['روغن ماهی','مجموع اسیدهای چرب امگا ۳']}
    : p.key === 'family:farabiotic-reuteflor-sachet-10' && p.reportedIdentity ? {...p, reportedIdentity: {...p.reportedIdentity, active:'Lactobacillus reuteri؛ سویه دقیق تأیید نشده'}}
    : p.key === 'family:arta-baby-synbiotic-30' && p.reportedIdentity ? {...p, reportedIdentity: {...p.reportedIdentity, active: 'سین‌بیوتیک؛ سویه‌های بسته نیازمند تطبیق'}}
    : p,
]));
const photos = new Map<string, Entry>();
for (const row of [...atlasBrowsablePackageEntries, ...zilineWeeCare.items.filter(isAtlasOwnerPackageEntry)]) {
  if (products.has(row.key) || excluded.has(row.key)) continue;
  const name = row.nameFa + ' (' + row.nameEn + ') — ' + row.pack;
  products.set(row.key, {
    key: row.key, name, group: row.group, company: row.brand, sourceStatus: row.evidenceType,
    packageIdentificationOnly: true,
    reportedIdentity: { active: row.ingredients, form: row.form, pack: row.pack, strength: null },
  });
  const marketVisual = marketVisuals.entries.find(entry => entry.productKey === row.key);
  const shelfVisual = shelfProvenance.entries.find(entry => entry.key === row.key);
  const manufacturerRender = row.key === 'pack:gmp-proflor-pouya-10' && row.evidenceType === 'manufacturer'
    && row.photo && 'imageOrigin' in row.photo && row.photo.imageOrigin === 'manufacturer_pack_render'
    && row.photo.rights === 'manufacturer_published_source';
  if (row.photo) photos.set(row.key, { visual: {
    productKey: row.key, name, category: row.group, path: row.photo.path,
    clinicalApprovalGranted: false, labelTextVerified: false, visualKind: manufacturerRender || marketVisual?.imageOrigin === 'manufacturer_pack_render' ? 'manufacturer_pack_render' : (shelfVisual?.origin === 'published_pack_render_normalized' || shelfVisual?.origin === 'owner_authorized_reference_reconstruction') ? 'reference_reconstruction' : 'photographic_reference',
    imageOrigin: manufacturerRender ? 'manufacturer_pack_render' : shelfVisual?.origin ?? marketVisual?.imageOrigin,
    limitation: manufacturerRender ? 'طرح بسته از سایت سازنده؛ تطابق با بسته فعلی بازار ایران و متن برچسب تأیید نشده است.' : shelfVisual?.origin === 'owner_authorized_reference_reconstruction' ? 'بازسازی تصویری؛ جزئیات بسته ممکن است متفاوت باشد و متن برچسب تأیید نشده است.' : shelfVisual?.origin === 'published_pack_render_normalized' ? 'رندر مرجع بسته؛ برای تأیید متن برچسب معتبر نیست.' : row.key === 'pack:colda-maris-throat-carragelose-20' ? 'عکس مرجعِ بستهٔ واقعی برای شناسایی محصول؛ نوشته‌های ریز خوانا نیست و این عکس برای تأیید برچسب یا دستور مصرف نیست.' : row.key === 'pack:fteco-pediatric-spacer' ? 'نمای دمیار و ماسک؛ جعبه در تصویر نیست.' : row.market === 'foreign' ? 'بسته‌بندی خارجی؛ تطبیق با بسته بازار ایران تأیید نشده است.' : 'فقط برای شناسایی ظاهر همین بسته.',
  }, representative: false });
}

// Separate manufacturer evidence; never release held owner originals.
if (makerPacks.schemaVersion === 1 && makerPacks.scope === 'package_identification_only') {
  for (const asset of makerPacks.entries) {
    const row = atlasBrowsablePackageEntries.find(item => item.key === asset.key);
    if (!row || row.photo || !products.has(row.key) || photos.has(row.key) ||
        row.nameFa !== asset.nameFa || row.nameEn !== asset.nameEn || row.group !== asset.group ||
        row.form !== asset.form || row.brand !== asset.brand || row.pack !== asset.pack ||
        asset.rights !== 'owner_attested_republication' || asset.imageOrigin !== 'manufacturer_pack_render' ||
        asset.clinicalApprovalGranted !== false || asset.labelTextVerified !== false ||
        !/^[a-f0-9]{64}$/.test(asset.sha256) || asset.path !== '/assets/images/manufacturer-references/' + asset.sha256 + '.webp') continue;
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.nameFa,
      category:row.group, path:asset.path, sha256:asset.sha256, imageOrigin:asset.imageOrigin,
      visualKind:'manufacturer_pack_render', clinicalApprovalGranted:false, labelTextVerified:false}});
  }
}

// Reuse the already approved Alborz syrup reference. Its source is explicitly
// pinned; it is displayed as a visual reference, never as label verification.
const alborzReference = representatives.entries.find(visual =>
  visual.sourceProductKey === 'unassigned:salbutamol-alborz-120'
  && visual.sha256 === '3611c30b2183cf39e454d70c0d9dca6dfce5908bc19a406d20d1e0b7c492f5f8');
const alborzKey = 'pack:salbutamol-alborz-120';
if (alborzReference && products.has(alborzKey)) {
  photos.set(alborzKey, { representative: true, visual: {
    ...alborzReference, productKey: alborzKey, sourceProductKey: alborzKey,
    limitation: 'تصویر نماینده شربت البرز دارو؛ متن برچسب و اطلاعات بالینی جداگانه بررسی شوند.',
  } });
}

// Article-number references are searchable for package identification only.
if (babylandGuide.schemaVersion === 1 && babylandGuide.scope === 'package_identification_only' &&
    babylandGuide.clinicalApprovalGranted === false && babylandGuide.labelTextVerified === false) {
  for (const row of babylandGuide.entries) {
    if (products.has(row.key) || excluded.has(row.key) || !row.visualReviewed ||
        row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        !/^[0-9]{3}$/.test(row.code) || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.photoPath !== '/assets/images/products/babyland-guide-' + row.code + '.webp') continue;
    const faCode = row.code.replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
    const name = row.nameFa + ' بیبی‌لند (Babyland) — کد ' + faCode + ' / ' + row.code;
    products.set(row.key, {key:row.key, name, group:row.group, company:row.brand,
      sourceStatus:row.sourceKind, packageIdentificationOnly:true,
      reportedIdentity:{form:row.form, pack:'کد ' + row.code, strength:null}});
    photos.set(row.key, {representative:true, visual:{productKey:row.key, name, category:row.group,
      path:row.photoPath, sha256:row.sha256, visualKind:'photographic_reference',
      clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:('visualLimitation' in row && typeof row.visualLimitation === 'string') ? row.visualLimitation : 'تصویر مرجع همین کد از کاتالوگ یا داروخانه است. تطابق بسته موجود در بازار ایران و تأیید بالینی مستقل بررسی نشده است.'}});
  }
}

// The supplied 50 µg package is independent of the 125 µg regional reference.
if (ownerFlixotide.schemaVersion === 1 && ownerFlixotide.ownerVisualApproved &&
    ownerFlixotide.clinicalApprovalGranted === false && ownerFlixotide.labelTextVerified === false &&
    ownerFlixotide.iranianRetailPackVerified === false &&
    ownerFlixotide.path === '/assets/images/regional-pack-references/' + ownerFlixotide.sha256 + '.webp' &&
    /^[a-f0-9]{64}$/.test(ownerFlixotide.sha256) && !products.has(ownerFlixotide.key) && !excluded.has(ownerFlixotide.key)) {
  products.set(ownerFlixotide.key, {key:ownerFlixotide.key, name:ownerFlixotide.name, group:'medicine',
    company:ownerFlixotide.company, sourceStatus:'owner_supplied_photograph',
    packageIdentificationOnly:true, reportedIdentity:ownerFlixotide.identity});
  photos.set(ownerFlixotide.key, {representative:false, visual:{productKey:ownerFlixotide.key,
    name:ownerFlixotide.name, path:ownerFlixotide.path, sha256:ownerFlixotide.sha256,
    visualKind:'photographic_reference', regionalPhotographicReference:true,
    clinicalApprovalGranted:false, labelTextVerified:false, limitation:ownerFlixotide.limitation}});
}

// Owner-supplied ophthalmic packaging, for visual identification only.
if (ownerEye.schemaVersion === 1 && ownerEye.scope === 'owner_package_visual_only' &&
    ownerEye.clinicalApprovalGranted === false) {
  for (const row of ownerEye.entries) {
    if (!row.visualReviewed || row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^pack:owner-eye-[a-z0-9-]+$/.test(row.key) ||
        !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
        products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key)) continue;
    products.set(row.key, {key:row.key, name:row.name, group:'medicine', company:row.company,
      sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.name,
      path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:row.limitation}});
  }
}

// Ophthalmic package photographs, for visual identification only.
if (ownerEye.schemaVersion === 1 && ownerEye.scope === 'ophthalmic_package_visual_only' &&
    ownerEye.clinicalApprovalGranted === false) {
  for (const row of ownerEye.entries) {
    if (!row.visualReviewed || row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^pack:owner-eye-[a-z0-9-]+$/.test(row.key) ||
        !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
        products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key)) continue;
    products.set(row.key, {key:row.key, name:row.name, group:'medicine', company:row.company,
      sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.name,
      path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:row.limitation}});
  }
}

// Owner-supplied photographs for visual package identification only.
if (ownerEyeSupplement.schemaVersion === 1 && ownerEyeSupplement.scope === 'owner_package_visual_only' &&
    ownerEyeSupplement.clinicalApprovalGranted === false && ownerEyeSupplement.labelTextVerified === false) {
  for (const row of ownerEyeSupplement.entries) {
    if (!row.visualReviewed || row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^pack:owner-photo-[a-z0-9-]+$/.test(row.key) ||
        !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
        products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key)) continue;
    products.set(row.key, {key:row.key, name:row.name, group:row.group, company:row.company,
      sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.name,
      path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:row.limitation}});
  }
}

// Retail product photographs are retained as identification references only.
if (shelfFollowup.schemaVersion === 1 && shelfFollowup.scope === 'package_identification_only' &&
    shelfFollowup.clinicalApprovalGranted === false && shelfFollowup.labelTextVerified === false &&
    shelfFollowup.items.every(isAtlasOwnerPackageEntry)) {
  for (const row of shelfFollowup.items) {
    if (products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key)) continue;
    const name = row.nameFa + ' (' + row.nameEn + ') — ' + row.form + '، ' + row.pack;
    products.set(row.key, {key:row.key, name, group:row.group, company:row.brand,
      sourceStatus:row.evidenceType, packageIdentificationOnly:true,
      reportedIdentity:{active:row.ingredients, form:row.form, pack:row.pack,
        strength:'strengthReferenceFa' in row ? row.strengthReferenceFa : null}});
    const visual = shelfFollowup.visuals.find(v => v.productKey === row.key);
    if (!row.photo || !visual || visual.clinicalApprovalGranted !== false || visual.labelTextVerified !== false ||
        visual.sourcePage !== row.sourceUrl || visual.sourceImageUrl !== row.photo.sourceImageUrl ||
        visual.displayPath !== row.photo.path || visual.displaySha256 !== row.photo.sha256 ||
        visual.originalSha256 !== row.photo.originalSha256) continue;
    photos.set(row.key, {representative: /نمای بطری/.test(visual.limitation), visual:{
      productKey:row.key, name, category:row.group, path:row.photo.path, sha256:row.photo.sha256,
      visualKind:'photographic_reference', clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:visual.limitation + ' متن برچسب و مصرف بالینی مستقلاً تأیید نشده است.'
    }});
  }
}

// Shelf-derived reconstructions are visual references only. Never treat them as verified labels.
if (shelfReconstructions.schemaVersion === 1 && shelfReconstructions.scope === 'shelf_reference_reconstruction_only') {
  for (const row of shelfReconstructions.items) {
    if (products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key) ||
        !/^pack:shelf-[a-z0-9-]+$/.test(row.key) || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/shelf-reference-reconstructions/' + row.sha256 + '.webp' ||
        row.visualKind !== 'reference_reconstruction' || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false || row.evidenceScope !== 'visual_identification_only') continue;
    const name = row.nameFa + ' (' + row.nameEn + ') — ' + row.form + '، ' + row.pack + ' (بازسازی تصویری)';
    products.set(row.key, {key:row.key, name, group:row.group, company:row.brand,
      sourceStatus:'reference_reconstruction', packageIdentificationOnly:true,
      reportedIdentity:{form:row.form, pack:row.pack}});
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name, category:row.group,
      path:row.path, sha256:row.sha256, visualKind:'reference_reconstruction',
      clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:'بازسازی تصویری از عکس قفسه؛ برای تأیید متن برچسب یا مصرف بالینی معتبر نیست.'}});
  }
}

// Owner-supplied eye-drop packages are visual identification references only.
if (ownerEyePacks.schemaVersion === 1 && ownerEyePacks.scope === 'package_identification_only' &&
    ownerEyePacks.clinicalApprovalGranted === false && ownerEyePacks.labelTextVerified === false) {
  for (const row of ownerEyePacks.entries) {
    if (products.has(row.key) || excluded.has(row.key) || retiredFromPublicAtlas.has(row.key) ||
        !/^pack:owner-(ortelag|sinalone)(-[a-z0-9]+)*$/.test(row.key) ||
        !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
        row.ownerVisualApproved !== true || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false) continue;
    products.set(row.key, {key:row.key, name:row.name, company:row.company, group:'medicine',
      sourceStatus:'owner_supplied_image', packageIdentificationOnly:true, reportedIdentity:row.identity});
    photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.name,
      category:'medicine', path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      clinicalApprovalGranted:false, labelTextVerified:false, limitation:row.limitation}});
  }
}

const directKeys = new Set(published.entries.map(v=>v.productKey));
// Mirrors the reviewed, explicit brand-alias allowlist in build-complete-image-queue.py.
// Never infer an image from a similar product name or strength.
const familyPins: Record<string,string> = {
  "family:betamethasone-behsa-oint-15": "family:betazone-caspian-oint-15",
  "family:albendazole-cipla-400": "family:alenda-sina-400",
  "family:kingazole-rayan-400": "family:alenda-sina-400",
  "family:clotrimazole-parsdaru-cream-15": "family:clotrimazole-tehranchemie-cream-15",
  "family:hydrocortisone-toliddaru-cream-15": "family:hydrocortisone-irandarou-cream-15",
  "family:dermid-pouber-cream-15": "family:hydrocortisone-irandarou-cream-15",
  "family:phenolglycerin-kimiagar-10": "family:phenolglycerin-hannan-10",
  "family:dimetin-toliddaru": "family:simethicone-amin",
  "family:dimetimax-shahrdaru": "family:simethicone-amin",
  "family:dicolic-kharazmi": "family:simethicone-amin",
  "family:dicolic-gut-kharazmi": "family:simethicone-amin",
  "family:salinal-sehat": "family:simethicone-amin",
  "family:acetaminophen-daroupakhsh-rectal-325": "family:acetaminophen-pharmachemi-rectal-125",
  "family:cephalexin-jaber-125": "family:cephalexin-dana-125",
  "family:cephalexin-jaber-250": "family:cephalexin-dana-125",
  "family:cephalexin-loghman-125": "family:cephalexin-dana-125",
  "family:cephalexin-loghman-250": "family:cephalexin-dana-125",
  "family:cephalexin-kowsar-125": "family:cephalexin-dana-125",
  "family:cephalexin-kowsar-250": "family:cephalexin-dana-125",
  "family:azithromycin-toliddaru": "family:zimexir-exir",
  "family:azithromycin-farabi": "family:zimexir-exir",
  "family:domperidone-nona-100": "family:domperidone-sinapishgam-120",
  "family:domperidone-ofogh-200": "family:domperidone-sinapishgam-120",
  "family:mebendazole-mehr-100": "family:mebendazole-nikan-100",
  "family:mebendazole-rouz-100": "family:mebendazole-nikan-100",
  "family:mebendazole-modava-100": "family:mebendazole-nikan-100",
  "family:seroflo-koushan-mdi-25-125": "family:catosin-plus-sina-mdi-25-125",
  "family:ondansetron-asa": "family:ondansetron-exir",
  "family:ondansetron-daroupakhsh": "family:ondansetron-exir",
  "family:pulmicort-cobel-neb-025": "family:pulmicort-cobel-neb-05",
  "family:loratadine-nixada-60": "family:loratadine-tehranchemie-60",
  "family:flixotide-armad-mdi-125": "family:flutizox-jaber-mdi-50"
};
for (const visual of published.entries as Visual[]) {
  if (products.has(visual.productKey) && visual.clinicalApprovalGranted === false) photos.set(visual.productKey,{visual:visual.productKey === NAN_LF_KEY ? {...visual, name: atlasVisibleProductName(visual.productKey,visual.name)} : visual,representative:false});
}
// Owner-attested references remain separate from the exact-package registry.
for (const visual of ownerVisual.entries as Visual[]) {
  if (products.has(visual.productKey) && !photos.has(visual.productKey) &&
      visual.visualKind === 'family_representative' && visual.ownerVisualApproved === true && visual.clinicalApprovalGranted === false &&
      visual.labelTextVerified === false) photos.set(visual.productKey, {visual, representative: true});
}
for (const visual of representatives.entries as Visual[]) {
  if (visual.displayScope === 'general_reference' || visual.clinicalApprovalGranted !== false || visual.labelTextVerified !== false) continue;
  if (products.has(visual.productKey) && !photos.has(visual.productKey)) photos.set(visual.productKey,{visual,representative:true});
  const source = products.get(visual.productKey);
  for (const key of visual.representedProductKeys ?? []) {
    const target = products.get(key);
    const a = source?.reportedIdentity;
    const b = target?.reportedIdentity;
    if (familyPins[key] !== visual.productKey || !target || directKeys.has(key) || photos.has(key) || source?.group !== 'medicine' || target.group !== 'medicine' || !a?.active || !a.form || a.active !== b?.active || a.form !== b?.form) continue;
    photos.set(key,{visual,representative:true});
  }
}
for (const [key,product] of products) {
  if (photos.has(key)) continue;
  const [origin,...parts] = key.split(':');
  if (origin !== 'base' && origin !== 'family') continue;
  const visual = publishedPackageVisualFor(origin,parts.join(':'));
  if (visual) photos.set(key,{visual:{...visual,category:product.group},representative:visual.productKey !== key});
}

// Regional photos are explicitly representative. Never promote them to exact
// Iranian-market package or clinical approval.
if (regionalPhotos.schemaVersion === 1 && regionalPhotos.scope === 'regional_photographic_representative_only') {
  for (const row of regionalPhotos.entries) {
    const product = products.get(row.productKey);
    const identity = product?.reportedIdentity;
    if (!product || (photos.has(row.productKey) && !photos.get(row.productKey)?.representative) || row.visualReviewed !== true ||
        row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
        !(['active','form','strength','pack'] as const).every(field => identity?.[field] === row.expectedIdentity[field])) continue;
    photos.set(row.productKey, {representative:true, visual:{
      productKey:row.productKey, sourceProductKey:row.productKey, name:row.sourceName,
      sourceName:row.sourceName, path:row.path, visualKind:'photographic_reference', regionalPhotographicReference:true,
      clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:('limitation' in row && typeof row.limitation==='string') ? row.limitation : 'عکس مرجع شناسایی؛ تطابق دقیق بسته بازار ایران و متن برچسب مستقل تأیید نشده است.'
    }});
  }
}

// Manufacturer artwork is a family reference with its own provenance. It never
// establishes an exact local package, verified label or clinical equivalence.
if (manufacturerRenders.schemaVersion === 1 &&
    manufacturerRenders.scope === 'manufacturer_pack_render_family_reference_only') {
  for (const row of manufacturerRenders.entries) {
    const product = products.get(row.productKey);
    const identity = product?.reportedIdentity;
    if (!product || product.group !== 'medicine' || photos.has(row.productKey) ||
        row.imageOrigin !== 'manufacturer_pack_render' || row.visualReviewed !== true ||
        row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/manufacturer-pack-renders/' + row.sha256 + '.webp' ||
        !(['active','form','strength','pack'] as const).every(field => identity?.[field] === row.expectedIdentity[field])) continue;
    photos.set(row.productKey, {representative:true, visual:{
      productKey:row.productKey, name:row.sourceName, sourceName:row.sourceName,
      path:row.path, sha256:row.sha256, visualKind:'package_reference',
      imageOrigin:'manufacturer_pack_render', clinicalApprovalGranted:false,
      labelTextVerified:false, limitation:row.limitation
    }});
  }
}

// The 30 mL package has its own visual-identification record. The 15 mL
// medicine remains unchanged and the shared photograph is only representative there.
products.set('pack:picodrop-nona-30', {
  key:'pack:picodrop-nona-30', name:'قطره پیکودراپ نونا دارو پارس ۷٫۵ میلی‌گرم در میلی‌لیتر، ۳۰ میلی‌لیتر',
  group:'medicine', company:'نونا دارو پارس', sourceStatus:'retail_reference', packageIdentificationOnly:true,
  reportedIdentity:{active:'سدیم پیکوسولفات', form:'قطره خوراکی', strength:null, pack:'۳۰ میلی‌لیتر'},
});
// Explicitly reviewed replacement photographs take precedence over older pins.
for (const key of ['family:nystatin-emad', 'base:alhavi-vitokid', 'pack:velotyl-kharazmi-15', 'pack:picodrop-nona-30']) {
  const product = products.get(key);
  const visual = correctedPackageVisualFor(key);
  if (!product || !visual) continue;
  photos.set(key, {representative:false, visual:{...visual, category:product.group,
    limitation:'عکس مرجع بسته؛ متن برچسب و مصرف بالینی مستقلاً تأیید نشده است.'}});
}

// Prefer the explicitly approved photo for this exact 15 mL package.
const biliProduct = products.get(ownerBiliStop.productKey);
if (ownerBiliStop.schemaVersion === 1 && ownerBiliStop.ownerVisualApproved &&
    ownerBiliStop.clinicalApprovalGranted === false && ownerBiliStop.labelTextVerified === false &&
    biliProduct?.reportedIdentity?.pack === '۱۵ میلی‌لیتر' &&
    ownerBiliStop.path === '/assets/images/products/mano-intake-shelf-bili-stop-jahan-15-owner.webp' &&
    /^[a-f0-9]{64}$/.test(ownerBiliStop.sha256)) {
  photos.set(ownerBiliStop.productKey, {representative:false, visual:{
    productKey:ownerBiliStop.productKey, name:ownerBiliStop.name, path:ownerBiliStop.path,
    sha256:ownerBiliStop.sha256, category:biliProduct.group, visualKind:'photographic_reference',
    clinicalApprovalGranted:false, labelTextVerified:false, limitation:ownerBiliStop.limitation,
  }});
}

// Owner-approved package visuals remain identification-only. Foreign packages
// retain separate identities and never replace Iranian brand photographs.
if (ownerDec23.schemaVersion === 1 && ownerDec23.scope === 'owner_package_visual_only' &&
    ownerDec23.clinicalApprovalGranted === false && ownerDec23.labelTextVerified === false) {
  for (const row of ownerDec23.entries) {
    if (!row.ownerVisualApproved || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false || row.iranianRetailPackVerified !== false ||
        row.watermarkOnLabel || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp') continue;
    const key = row.catalogKey ?? row.key;
    if (excluded.has(key) || retiredFromPublicAtlas.has(key)) continue;
    if (row.catalogKey) {
      const existing = products.get(key);
      if (existing && (key === 'family:flixotide-armad-mdi-125' || key === 'family:pulmicort-cobel-neb-025')) {
        if (existing.reportedIdentity?.strength !== row.identity.strength) continue;
        photos.set(key, {representative:true, visual:{productKey:key, name:row.name,
          sourceName:key === 'family:pulmicort-cobel-neb-025' ? 'Pulmicort 0.25 mg/mL · بسته مرجع خارجی' : row.name, category:row.group, path:row.path, sha256:row.sha256,
          visualKind:'photographic_reference', regionalPhotographicReference:true,
          clinicalApprovalGranted:false, labelTextVerified:false, limitation:row.limitation+' تطابق دقیق بسته بازار ایران و متن برچسب مستقل تأیید نشده است.'}});
        continue;
      }
      if (!existing || key !== 'family:acetaminophen-emad' ||
          existing.reportedIdentity?.strength !== '120 mg/5mL' ||
          existing.reportedIdentity?.pack !== '120 میلی‌لیتر') continue;
    } else {
      if (products.has(key) || !/^pack:owner-dec23-[a-z0-9-]+$/.test(key)) continue;
      products.set(key, {key, name:row.name, group:row.group, company:row.company,
        sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
    }
    photos.set(key, {representative:false, visual:{productKey:key, name:row.name,
      category:row.group, path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:row.limitation}});
  }
}

// Owner package intake. Existing catalog identities retain their clinical data.
if (owner6755.schemaVersion === 1 && owner6755.scope === 'owner_package_visual_only' &&
    owner6755.clinicalApprovalGranted === false && owner6755.labelTextVerified === false) {
  const existingKeys = new Set(['family:simethicone-amin', 'family:dimetin-toliddaru', 'family:respovit-vitane']);
  for (const row of owner6755.entries) {
    const key = row.catalogKey ?? row.key;
    if (excluded.has(key) || retiredFromPublicAtlas.has(key) || !row.ownerVisualApproved ||
        row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
        row.iranianRetailPackVerified !== false || !/^[a-f0-9]{64}$/.test(row.sourceSha256)) continue;
    if (row.catalogKey) {
      if (!existingKeys.has(key) || !products.has(key)) continue;
    } else {
      if (products.has(key) || !/^pack:owner-dec23-[a-z0-9-]+$/.test(key)) continue;
      products.set(key, {key, name:row.name + ' (' + row.nameEn + ')', company:row.company, group:row.group,
        sourceStatus:'owner_supplied_image', packageIdentificationOnly:true, reportedIdentity:row.identity});
    }
    if (!row.path || !row.sha256 || row.watermarkOnLabel || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp') continue;
    photos.set(key, {representative:false, visual:{productKey:key, name:row.name, category:row.group,
      path:row.path, sha256:row.sha256, visualKind:row.origin === 'owner_authorized_reference_reconstruction' ? 'reference_reconstruction' : 'photographic_reference',
      imageOrigin:row.origin, ...(row.origin !== 'owner_authorized_reference_reconstruction' ? {regionalPhotographicReference:true as const} : {}),
      clinicalApprovalGranted:false, labelTextVerified:false, limitation:row.limitation}});
  }
}

// Owner-authorized package photographs. Existing identities are reused explicitly.
const owner6736Existing = new Set(['family:aras-co-night-60', 'family:bsk-liposofer-forte-30', 'pack:shelf-attentin-3-jahan-24']);
for (const row of owner6736.entries) {
  if (!row.ownerVisualApproved || row.clinicalApprovalGranted !== false ||
      row.labelTextVerified !== false || row.watermarkOnLabel ||
      !/^[a-f0-9]{64}$/.test(row.sha256) ||
      row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp' ||
      excluded.has(row.key) || retiredFromPublicAtlas.has(row.key)) continue;
  if (row.existing) {
    if (!owner6736Existing.has(row.key) || !products.has(row.key)) continue;
  } else {
    if (!/^pack:owner-dec23b-[a-z0-9-]+$/.test(row.key) || products.has(row.key)) continue;
    products.set(row.key, {key:row.key, name:row.name + ' (' + row.nameEn + ')', group:row.group,
      sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
  }
  photos.set(row.key, {representative:false, visual:{productKey:row.key, name:row.name,
    category:row.group, path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
    imageOrigin:row.origin, ownerVisualApproved:true, clinicalApprovalGranted:false,
    labelTextVerified:false, limitation:row.limitation}});
}

// Owner-supplied package visuals for identification only.
if (owner6755Extra.schemaVersion === 1 && owner6755Extra.scope === 'owner_package_visual_only' &&
    owner6755Extra.clinicalApprovalGranted === false && owner6755Extra.labelTextVerified === false) {
  for (const row of owner6755Extra.entries) {
    if (!row.ownerVisualApproved || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false || row.iranianRetailPackVerified !== false ||
        row.watermarkOnLabel || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        row.path !== '/assets/images/regional-pack-references/' + row.sha256 + '.webp') continue;
    const key = row.catalogKey ?? row.key;
    if (excluded.has(key) || retiredFromPublicAtlas.has(key)) continue;
    if (row.catalogKey) {
      if (!products.has(key)) continue;
    } else {
      if (products.has(key) || !/^pack:owner-dec23c-[a-z0-9-]+$/.test(key)) continue;
      products.set(key, {key, name:row.name, group:row.group, company:row.company,
        sourceStatus:row.origin, packageIdentificationOnly:true, reportedIdentity:row.identity});
    }
    photos.set(key, {representative:false, visual:{productKey:key, name:row.name,
      category:row.group, path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false,
      labelTextVerified:false, limitation:row.limitation}});
  }
}

// Owner-supplied photographs: visual identification only.
if (ownerEternivitZitoVitapedia.schemaVersion === 1 &&
    ownerEternivitZitoVitapedia.scope === 'visual_identification_only' &&
    ownerEternivitZitoVitapedia.clinicalApprovalGranted === false &&
    ownerEternivitZitoVitapedia.labelTextVerified === false) {
  for (const row of ownerEternivitZitoVitapedia.entries) {
    if (!row.ownerVisualApproved || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        !/^pack:owner-(eternivit|alhavi-zitokid|vitapedia)-[a-z0-9-]+$/.test(row.productKey) ||
        !/^\/assets\/images\/products\/mano-owner-[a-z0-9-]+\.webp$/.test(row.path) ||
        products.has(row.productKey) || excluded.has(row.productKey) || retiredFromPublicAtlas.has(row.productKey)) continue;
    const key = row.productKey;
    products.set(key, {key, name:row.name, group:'supplement', company:row.brand,
      sourceStatus:'owner_supplied_image', packageIdentificationOnly:true,
      reportedIdentity:{form:row.form, pack:row.pack, strength:null}});
    photos.set(key, {representative:false, visual:{productKey:key, name:row.name,
      category:'supplement', path:row.path, sha256:row.sha256, visualKind:'photographic_reference',
      regionalPhotographicReference:true, clinicalApprovalGranted:false, labelTextVerified:false,
      limitation:'عکس ارسالی برای شناسایی ظاهری بسته؛ متن برچسب و تأیید بالینی مستقلاً بررسی نشده‌اند.'}});
  }
}

export function findPublicAtlasProduct(key: string) {
  const visual = photos.get(key);
  const product = products.get(key);
  if (!visual || !product) return undefined;
  const replacement = clomazolDisplay(key, visual.visual);
  if (replacement) return {...visual, visual: {...visual.visual, ...replacement}, product, key};
  return {...visual, product, key};
}
// A known different strength must never appear as the selected product photo.
export const ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE = 'عکس دقیق این غلظت ثبت نشده است؛ تصویر غلظت دیگری نمایش داده نمی‌شود.';
// Match only recorded commercial names and manufacturers; unknown values fail closed.
function sameMedicineBrand(a: AtlasProduct | undefined, b: AtlasProduct | undefined) {
  if (!a || !b) return false;
  const makerMatches = compareAtlasField(a.reportedIdentity?.manufacturer || a.company, b.reportedIdentity?.manufacturer || b.company) === 'same_text';
  const brandMatches = compareAtlasField(a.name.split(' — ')[0], b.name.split(' — ')[0]) === 'same_text';
  const identityMatches = (['active', 'form', 'strength'] as const).every(field =>
    compareAtlasField(a.reportedIdentity?.[field], b.reportedIdentity?.[field]) === 'same_text');
  return makerMatches && brandMatches && identityMatches;
}
// A separately reviewed display relation. It never changes exact-package or clinical identity.
function familyVisualReference(key: string) {
  if (familyVisualCrosswalk.schemaVersion !== 1 || familyVisualCrosswalk.scope !== 'family_visual_reference_only' ||
      familyVisualCrosswalk.clinicalApprovalGranted !== false || familyVisualCrosswalk.labelTextVerified !== false) return undefined;
  const row = familyVisualCrosswalk.entries.find(item => item.targetKey === key);
  const target = products.get(key);
  const source = row ? products.get(row.sourceKey) : undefined;
  const sourceEntry = row ? photos.get(row.sourceKey) : undefined;
  if (!row || !target || !source || !sourceEntry || target.group !== 'medicine' || source.group !== 'medicine' ||
      target.packageIdentificationOnly || source.packageIdentificationOnly || (sourceEntry.representative && !sourceEntry.visual.regionalPhotographicReference) ||
      sourceEntry.visual.identityConflictReferenceOnly || sourceEntry.visual.clinicalApprovalGranted !== false ||
      sourceEntry.visual.path !== row.sourcePath || !/^[a-f0-9]{64}$/.test(row.sourceSha256) ||
      !row.sourcePath.endsWith('/' + row.sourceSha256 + '.webp') && !row.sourcePath.endsWith('/' + row.sourceSha256 + '.png') &&
      !row.sourcePath.endsWith('/' + row.sourceSha256 + '.jpg')) return undefined;
  const fields = ['active','form','strength'] as const;
  if (row.identity.length !== fields.length || !fields.every((field,i) => {
    const expected = row.identity[i];
    const identity = atlasVisualIdentityText(expected);
    return !!identity && atlasVisualIdentityText(target.reportedIdentity?.[field]) === identity &&
      atlasVisualIdentityText(source.reportedIdentity?.[field]) === identity;
  })) return undefined;
  return {key, product:target, representative:true as const, familyIdentityReference:true as const,
    visual:{...sourceEntry.visual, sourceProductKey:source.key, sourceName:sourceEntry.visual.name,
      limitation:sourceEntry.visual.regionalPhotographicReference ? 'تصویر نماینده خانواده محصول از برند مرجع؛ بسته بازار ایران و معادل‌بودن بالینی تأیید نشده است.' : 'تصویر نماینده از بستهٔ مرجع با ماده، شکل و غلظت ثبت‌شده یکسان؛ اصالت بسته و معادل‌بودن بالینی تأیید نشده است.'}};
}
// Additional reviewed source assets for matching family identities only.
const additionalFamilySources: Record<string, string> = {
  'family:motilomid-omid-100': 'family:domperidone-sinapishgam-120',
  'family:astalin-rayan-neb-2p5': 'family:salbutamol-ghazi-neb-2p5',
  'family:betamethasone-behsa-cream-15': 'family:betamethasone-aburaihan-cream-15',
  'family:pimoderm-tehranchemie-cream-15': 'family:exidel-aburaihan-cream-30',
  'family:pimoderm-tehranchemie-cream-30': 'family:exidel-aburaihan-cream-30',
};
// Owner-approved family mappings remain separate from exact-package validation.
function approvedFamilyReference(key: string) {
  const target = products.get(key);
  if (!target || target.group !== 'medicine' || target.packageIdentificationOnly) return undefined;
  for (const visual of resolvedFamilyVisuals as Visual[]) {
    if ((!visual.representedProductKeys?.includes(key) && additionalFamilySources[key] !== visual.productKey) || visual.visualKind !== 'family_representative' ||
        visual.ownerVisualApproved !== true || visual.clinicalApprovalGranted !== false ||
        visual.labelTextVerified !== false || visual.identityConflictReferenceOnly || !visual.sourceName || /جویدنی بودن.*تأیید نشده/.test(visual.limitation ?? '') ||
        !visual.sha256 || !/^[a-f0-9]{64}$/.test(visual.sha256) ||
        visual.path !== '/assets/images/family-representatives/' + visual.sha256 + '.webp') continue;
    const source = products.get(visual.sourceProductKey ?? visual.productKey) ?? products.get(visual.productKey);
    if (!source || source.group !== 'medicine' || source.packageIdentificationOnly) continue;
    const fields = ['active', 'form', 'strength'] as const;
    if (!fields.every(field => {
      const expected = atlasVisualIdentityText(target.reportedIdentity?.[field]);
      return !!expected && expected === atlasVisualIdentityText(source.reportedIdentity?.[field]);
    })) continue;
    return {key, product:target, representative:true as const, familyIdentityReference:true as const,
      visual:{...visual, sourceProductKey:visual.sourceProductKey ?? source.key,
        limitation:'تصویر نماینده از برند مرجع است؛ عکس دقیق این فرآورده نیست. ' + (visual.limitation ?? 'تأیید بالینی نشده است.')}};
  }
  return undefined;
}
export function atlasProductPhotoState(key: string) {
  const entry = findPublicAtlasProduct(key);
  // #1147 resolved #1146 for this exact front only. Never promote it to an exact profile photo.
  if (key === 'family:asmavit-vitabiotics' && (!entry?.representative ||
      entry.product.company !== 'دکتر مایر' ||
      entry.product.reportedIdentity?.manufacturer !== 'داروسازی بهامین فرابر پارس' ||
      entry.visual.name !== entry.product.name ||
      entry.visual.sha256 !== 'c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4' ||
      entry.visual.path !== '/assets/images/published-products/' + entry.visual.sha256 + '.jpg' ||
      entry.visual.clinicalApprovalGranted !== false || entry.visual.labelTextVerified !== false)) return {kind:'missing'} as const;
  // A validated same-identity reference takes precedence over a legacy family pin.
  if (!entry || (entry.representative && !entry.visual.regionalPhotographicReference && entry.visual.imageOrigin !== 'manufacturer_pack_render')) {
    const family = familyVisualReference(key) ?? approvedFamilyReference(key);
    if (family) return {kind:'available', entry:family} as const;
  }
  if (!entry) return {kind:'missing'} as const;
  if (entry.representative && entry.product.group === 'medicine') {
    const target = normalizePackageSearch(entry.product.reportedIdentity?.strength ?? '').replace(/\s/g, '');
    const sourceKey = entry.visual.sourceProductKey ?? entry.visual.productKey;
    const sourceProduct = products.get(sourceKey);
    const source = normalizePackageSearch(sourceProduct?.reportedIdentity?.strength ?? products.get(entry.visual.productKey)?.reportedIdentity?.strength ?? '').replace(/\s/g, '');
    // This is a conservative presentation check, not a clinical comparison or conversion.
    if (/\d/.test(target) && /\d/.test(source) && target !== source) return { kind: 'different-strength' } as const;
    if (sourceKey !== key && !sameMedicineBrand(entry.product, sourceProduct)) return { kind: 'missing' } as const;
  }
  return { kind: 'available', entry } as const;
}
export const publicAtlasProducts = [...products.values()];
export function findActiveAtlasProduct(key: string) { return products.get(key); }
const LEGACY_NAN_KEY = 'base:nan-al110';
const NAN_LF_SEARCH_ALIASES = 'نان ال اف NAN LF';
export function isExactNanLfSearch(query: string): boolean {
  const compact = normalizePackageSearch(query).replace(/[\s\-‐‑–]/g, '');
  return /^(?:nan(?:expertpro)?lf|نان(?:اکسپرتپرو)?(?:lf|الاف))$/.test(compact);
}
export function isRetiredAtlasPackageSearch(query: string): boolean {
  const compact = normalizePackageSearch(query).replace(/[\s\-‐‑–]/g, '');
  return excluded.has(LEGACY_NAN_KEY) &&
    /^(?:(?:شیرخشک)?(?:نان|nan))?(?:al|ال)110(?:نستله|nestle)?$/.test(compact);
}

// Search on the active product name only; the excluded SKU is never an alias.
export function atlasSearchableName(key: string, name: string): string {
  // Written Latin names identify specific formula stages, never equivalents.
  if (key === 'base:nan-ha-1') return name+' NAN HA1 NAN HA 1 NAN-HA1';
  if (key === 'family:nan-ha-2') return name+' NAN HA2 NAN HA 2 NAN-HA2';
  // A transliteration of this exact written brand variant, not a supplement equivalence.
  if (key === 'family:vitabiotics-feroglobin-plus-liquid-200') return name+' Feroglobin Plus فروگلوبین پلاس فروگلوبین لیکوئید پلاس فروگلوبین لیکویید پلاس';
  const intake = atlasOwnerPackageEntry(key) ?? zilineWeeCare.items.find(row => row.key === key && isAtlasOwnerPackageEntry(row));
  if (intake) return [name, intake.nameEn, intake.brand].join(' ');
  if (key !== NAN_LF_KEY) return name;
  return [atlasVisibleProductName(key,name), NAN_LF_SEARCH_ALIASES].join(' ');
}
// Alternate Persian spellings used for package-name lookup only.
const packageSearchAliases: Record<string, string> = {
  'pack:colda-maris-pro-20': 'کولدا ماریس کولداماریس کلدا ماریس',
  'pack:colda-maris-plus-20': 'کولدا ماریس کولداماریس کلدا ماریس',
  'pack:eviderm-evikids-head-body-200': 'ایویکیدز ایوی کیدز اوی کیدز',
  'pack:saponine-sapo-zinc-200': 'ساپو زینک ساپوزینک',
};
export function searchPublicAtlasProducts(query: string, category?: string) {
  if (isRetiredAtlasPackageSearch(query)) return [];
  if (!query.trim()) return publicAtlasProducts.filter(product => !category || product.group === category);
  const matches = createPackageSearchMatcher(query);
  const exactNanLf = isExactNanLfSearch(query);
  return publicAtlasProducts.filter(product => {
    if (category && product.group !== category) return false;
    if (exactNanLf) return product.key === NAN_LF_KEY;
    const identity = product.reportedIdentity;
    // Keep typed quantities on this catalog record, never on a family photo alias.
    const fields = [identity?.strength, identity?.pack, ...(product.packageIdentificationOnly ? [product.name] : [])].filter((value): value is string => !!value?.trim());
    const searchText = [atlasSearchableName(product.key, product.name), packageSearchAliases[product.key] ?? '', product.key.replace(/[:_0-9-]/g, ' '),
      ...Object.values(identity ?? {}).filter(Boolean)].join(' ');
    return matches(searchText, fields.length ? fields : [product.name]);
  });
}
export function atlasQuestionDraft(topic?: string): string {
  if (!topic?.startsWith('atlas:')) return '';
  const product = products.get(topic.slice(6));
  if (!product) return '';
  return ('پرسش درباره محصول اطلس: '+product.name+'\nغلظت و شکل روی بسته واقعی: \nپرسش من: ').slice(0,350);
}

// Search written catalog identity only; do not infer a match from any package image.
const lensConflicts=readIdentityConflictKeys(catalog.items);
export function findLensLabelCandidates(nameOrBrand:string,observed:AtlasIdentity={}){
 if(isRetiredAtlasPackageSearch(nameOrBrand))return {total:0,candidates:[]};
 const query=normalizePackageSearch(nameOrBrand);
 if(query.length<2||query.length>160||!/[\p{L}]/u.test(query))return {total:0,candidates:[]};
 const matches=createPackageSearchMatcher(query);
 const exactNanLf=isExactNanLfSearch(query);
 const matched=publicAtlasProducts.filter(product=>{
   if (product.packageIdentificationOnly) return false;
   if (exactNanLf) return product.key===NAN_LF_KEY;
   const strength=product.reportedIdentity?.strength?.trim();
   const pack=product.reportedIdentity?.pack?.trim();
   const writtenLabel=[strength,pack].filter((value): value is string=>!!value);
   // A transliteration for these two exact active presentations only.
   const alias=product.key==='family:pulmicort-cobel-neb-025'||product.key==='family:pulmicort-cobel-neb-05'?'Pulmicort':'';
   return matches([atlasSearchableName(product.key,product.name),product.company??'',alias,...writtenLabel].join(' '),
     writtenLabel.length?writtenLabel:[product.name]);
 });
 return {total:matched.length,candidates:matched.slice(0,20).map(product=>{
   const photo=atlasProductPhotoState(product.key);
   const visual=photo.kind==='available'?photo.entry:undefined;
   const conflict=!lensConflicts||lensConflicts.has(product.key)||product.sourceStatus==='conflict'||visual?.visual.identityConflictReferenceOnly===true;
   const rows=compareAtlasIdentities(product.reportedIdentity??{},observed);
   const referenceKind=photo.kind==='different-strength'?'different_strength':!visual?'none':conflict?'conflict_reference':visual.representative?'representative':visual.visual.visualKind==='reference_reconstruction'?'reconstruction':'appearance_reference';
   return {product,rows,conflict,referenceKind} as const;
 })};
}





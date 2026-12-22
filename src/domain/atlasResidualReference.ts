import tamavirReference from '../data/catalog-review/tamavir-60-archived-reference.json';
import ownerDecisions from '../data/catalog-review/owner-product-reference-decisions-20261221.json';
import aspiratorDevice from '../data/catalog-review/20261221-fteco-aspirator-device-reference.json';
import flixotideTurkey from '../data/catalog-review/20261220-flixotide-turkey-reference.json';
import adultPack from '../data/catalog-review/20261220-owner-authorized-daroupakhsh-acetaminophen-325-photo.json';
import iramox from '../data/catalog-review/20261220-iramox-250-export-reference.json';
import regional from '../data/catalog-review/atlas-regional-pack-references.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import { atlasProductPhotoState, findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';

type ResidualReference = {kind:'related_form'|'related_strength'|'same_form_strength_other_brand'|'unavailable'|'recall_only'|'general_only'|'regional_pack'|'adult_pack'|'reviewed_alternate'|'device_only';path:string;title:string;warning:string;noticeUrl?:string;iranNoticeUrl?:string;caption?:string;sourceUrl?:string};
const triamcinolone: ResidualReference = {
  kind:'same_form_strength_other_brand',
  path:'/assets/images/related-form-references/007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86.webp',
  title:'تصویر نماینده: پماد تریلوتاپ سبحان دارو ۰٫۱٪، ۱۵ گرم',
  warning:'بسته تریلوتاپ سبحان دارو، پماد تریامسینولون استوناید ۰٫۱٪ است؛ تصویر دقیق ایران دارو یا تریمیزان بهوزان نیست. برای جایگزینی یا تعیین مصرف استفاده نشود.',
};
const special:Record<string,ResidualReference>={
  'family:triamcinolone-irandarou-oint-15':triamcinolone,
  'family:trimizan-behvazan-oint-15':triamcinolone,
  'family:oseltamivir-mahhakim-60':{
    kind:'unavailable',
    path:'',
    title:'غلظت ثبت‌شده اوسلتامیویر: ۳۰ mg/5 mL؛ عکس دقیق در دسترس نیست',
    warning:'محصول ثبت‌شده ماه داروی حکیم: ۳۰ mg/5 mL، حجم نهایی ۶۰ mL. تصویر تاماویر ۶۰ mg/5 mL و ۷۵ mL به علت غلظت متفاوت نمایش داده نمی‌شود؛ برای تعیین دوز یا جایگزینی استفاده نشود. بسته واقعی را با داروساز بررسی کنید.',
  },
  'family:alfamino-400-recall-review':{
    kind:'recall_only',
    path:'/assets/images/recall-identification/98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae.png',
    title:'تصویر شناسایی بسته برای بررسی فراخوان',
    warning:'تطابق بسته بازار ایران و سری ساخت تأیید نشده است. شماره سری ساخت و اطلاعیه جاری را بررسی کنید؛ سری‌های فراخوان‌شده را عرضه یا مصرف نکنید. این تصویر مجوز مصرف نیست.',
    noticeUrl:'https://www.nestle-mena.com/en/media/pressreleases/allpressreleases/voluntary-recall-notice-limited-infant-formula-batches',
    iranNoticeUrl:'https://www.nestle.ir/fa/media/pressreleases/allpressreleases/%D8%A8%DB%8C%D8%A7%D9%86%DB%8C%D9%87-%D8%AC%D8%AF%DB%8C%D8%AF-%D8%B4%D8%B1%DA%A9%D8%AA-%D9%86%D8%B3%D8%AA%D9%84%D9%87-%D8%A7%DB%8C%D8%B1%D8%A7%D9%86-0',
  },
};
// Detail-only links to already published packages. Different strengths never become
// the selected product photo or a clinical/label approval.
const sameBrandOtherStrength: Record<string, {sourceKey:string; path:string; targetStrength:string; sourceStrength:string; manufacturer:string; title:string}> = {
  'family:amorax-dana': {
    sourceKey:'family:amorax-dana-125',
    path:'/assets/images/published-products/5cd2ea5051f0acbd8ac8b752fda0839a90ebe245d8403bd01713dfd2509728a0.webp',
    targetStrength:'250 mg/5 mL', sourceStrength:'125 mg/5 mL', manufacturer:'داروسازی دانا', title:'آموراکس دانا ۱۲۵ mg/5 mL'
  },
  'family:cephalexin-jaber-125': {
    sourceKey:'family:cephalexin-jaber-250',
    path:'/assets/images/published-products/80a6e229c39f9ee73788420147fc62836d36d873a56aa99a5d11cc04d6d46c8e.webp',
    targetStrength:'125 mg/5 mL', sourceStrength:'250 mg/5 mL', manufacturer:'جابر ابن حیان', title:'کفالکس جابر ابن حیان ۲۵۰ mg/5 mL'
  },
  'family:cephalexin-loghman-125': {
    sourceKey:'family:cephalexin-loghman-250',
    path:'/assets/images/published-products/0de46c123e9c2dd511ca6b70e35f7f4dcff09f0f112bad4972bde17de2ea8263.webp',
    targetStrength:'125 mg/5 mL', sourceStrength:'250 mg/5 mL', manufacturer:'لقمان', title:'سفالکسین لقمان ۲۵۰ mg/5 mL'
  },
  'family:cephalexin-kowsar-125': {
    sourceKey:'family:cephalexin-kowsar-250',
    path:'/assets/images/published-products/18dc5371f089302811057f778c4fac8c28efee7011ea3ef249ac719b910eeedf.webp',
    targetStrength:'125 mg/5 mL', sourceStrength:'250 mg/5 mL', manufacturer:'کوثر', title:'سفالکسین کوثر ۲۵۰ mg/5 mL'
  },
};
const generalKeys=new Set(['family:alltone-folimax-30','family:vitabiotics-feroglobin-plus-liquid-200']);
// Separate gallery-only references never enter the exact-public resolver or care-card matching.
// These owner-reviewed images show another package. Keep them outside the
// selected-product photo resolver and all clinical or label verification paths.
const reviewedAlternateKeys = new Set([
  'family:flutizox-jaber-mdi-50', 'family:loratadine-tehranchemie-60',
  'family:salbutamol-daroupakhsh-120', 'family:carbomer-sina-gel-10',
  'family:picolaxin-behsa-15', 'family:dextromethorphan-exir-60',
  'family:famotidine-shayegan', 'family:minophen-minoo',
]);
export function atlasResidualReference(key:string):ResidualReference|undefined {
  const product=findActiveAtlasProduct(key);
  if(!product)return undefined;
  // The retired image was unsafe for the 30 mg/5 mL target. It is now a
  // detail-only reference for the separately confirmed 60 mg/5 mL identity.
  if(key===tamavirReference.productKey && tamavirReference.scope==='atlas_detail_identification_only' &&
    tamavirReference.clinicalApprovalGranted===false && tamavirReference.labelTextVerified===false &&
    tamavirReference.exactPackageVerified===false &&
    product.reportedIdentity?.strength===tamavirReference.reportedStrength &&
    product.reportedIdentity?.pack===tamavirReference.reportedPack &&
    ownerDecisions.decisions.some(d=>d.productKey===key && d.decision===tamavirReference.ownerDecision &&
      'strength' in d && d.strength===tamavirReference.reportedStrength &&
      'pack' in d && d.pack==='75 mL')) {
    return {kind:'reviewed_alternate',path:tamavirReference.displayPath,title:'مرجع آرشیوی تاماویر ۶۰',
      warning:tamavirReference.limitation+' برای تعیین دوز یا جایگزینی استفاده نشود.'};
  }
  if(key==='pack:fteco-nasal-aspirator' && key===aspiratorDevice.productKey &&
    product.packageIdentificationOnly===true && !findPublicAtlasProduct(key) &&
    aspiratorDevice.displayScope==='atlas_detail_device_only' &&
    aspiratorDevice.ownerReuseAttestedForExactOriginalOnly===true &&
    aspiratorDevice.photoShowsModelNumber===false && aspiratorDevice.exactPackagingVerified===false &&
    aspiratorDevice.labelTextVerified===false && aspiratorDevice.clinicalApprovalGranted===false) {
    return {kind:'device_only',path:aspiratorDevice.displayPath,
      title:'پوآر بینی FTECO · نمای دستگاه',
      warning:'فروشنده این مورد را مدل ۱۲۰۰ معرفی کرده؛ جعبه و شمارهٔ مدل در عکس دیده نمی‌شوند.',
      caption:aspiratorDevice.captionFa,sourceUrl:aspiratorDevice.sourceListingUrl};
  }
  const state=atlasProductPhotoState(key);
  if(state.kind==='available' && state.entry.familyIdentityReference)return undefined;
  if(findPublicAtlasProduct(key)?.visual.regionalPhotographicReference || findPublicAtlasProduct(key)?.visual.imageOrigin==='manufacturer_pack_render')return undefined;
  if(key===adultPack.productKey&&adultPack.publicationScope==='atlas_detail_identification_only'&&
    adultPack.identityConflictRetained===true&&adultPack.clinicalApprovalGranted===false&&adultPack.labelTextVerified===false&&
    product.reportedIdentity?.strength===adultPack.sourceStrength&&product.reportedIdentity?.form==='شیاف مقعدی'&&
    product.reportedIdentity?.pack==='5 عدد'&&product.reportedIdentity?.manufacturer==='کارخانجات دارو پخش'){
    return {kind:'adult_pack',path:adultPack.displayPath,title:'عکس بستهٔ بزرگسالان داروپخش، فقط برای شناسایی',
      warning:'روی این بسته «بزرگسالان» درج شده است. این عکس راهنمای مصرف کودک نیست و برای تعیین دوز یا جایگزینی استفاده نمی‌شود.'};
  }
  if(key===iramox.productKey&&iramox.displayScope==='atlas_detail_regional_reference_only'&&
    iramox.iranianRetailPackVerified===false&&iramox.clinicalApprovalGranted===false&&
    product.reportedIdentity?.active==='آموکسی‌سیلین'&&product.reportedIdentity?.strength==='250 mg/5 mL'){
    return {kind:'regional_pack',path:iramox.displayPath,
      title:'ایراموکس کوثر ۲۵۰ mg/5 mL · عکس بستهٔ صادراتی',
      warning:'عکس واقعی ایراموکس ساخت کوثر با همان ماده، شکل و غلظت است؛ بستهٔ صادراتی است و ظاهر بستهٔ عرضه‌شده در ایران تأیید نشده. عکس دقیق محصول کوثر در ایران یا راهنمای تعیین دوز نیست.'};
  }
  if(key===flixotideTurkey.productKey && flixotideTurkey.displayScope==='atlas_detail_regional_reference_only' &&
    flixotideTurkey.ownerApprovedReconstruction===true && flixotideTurkey.iranianRetailPackVerified===false &&
    flixotideTurkey.labelTextVerified===false && flixotideTurkey.clinicalApprovalGranted===false &&
    product.reportedIdentity?.active===flixotideTurkey.expectedIdentity.active &&
    product.reportedIdentity?.form===flixotideTurkey.expectedIdentity.form &&
    product.reportedIdentity?.strength===flixotideTurkey.expectedIdentity.strength &&
    product.reportedIdentity?.pack===flixotideTurkey.expectedIdentity.pack &&
    (!findPublicAtlasProduct(key) || findPublicAtlasProduct(key)?.representative===true ||
      findPublicAtlasProduct(key)?.visual.identityConflictReferenceOnly===true)){
    return {kind:'regional_pack',path:flixotideTurkey.displayPath,
      title:'فلیکسوتاید ۱۲۵ میکروگرم در هر پاف، ۱۲۰ پاف · بستهٔ ترکیه',
      warning:'نمونهٔ خارجی تأییدشده برای شناسایی بصری؛ بستهٔ بازار ایران تأیید نشده. واترمارک در بازسازی حذف شده و اصل عکس با منبع حفظ شده است. نوشته‌های ریز بازسازی‌شده تأیید مستقل برچسب نیستند.'};
  }
  const regionalPack=regional.entries.find(row=>row.productKey===key&&row.strength===product.reportedIdentity?.strength);
  if(regionalPack&&regional.displayScope==='atlas_detail_regional_reference_only'&&!regional.iranianPackVerified&&!regional.clinicalApprovalGranted){
    return {
      kind:'regional_pack',
      path:regionalPack.displayPath,
      title:'پالمیکورت '+regionalPack.strengthFa+' · تصویر مرجع',
      warning:'تصویر مرجع؛ بسته‌بندی ایران تأیید نشده. غلظت را از روی بستهٔ خودتان بررسی کنید.',
    };
  }
  const otherStrength=sameBrandOtherStrength[key];
  if(otherStrength){
    const source=findActiveAtlasProduct(otherStrength.sourceKey);
    const photo=findPublicAtlasProduct(otherStrength.sourceKey);
    const a=product.reportedIdentity, b=source?.reportedIdentity;
    if(source?.group==='medicine' && product.group==='medicine' && photo && !photo.representative &&
      photo.visual.path===otherStrength.path && !photo.visual.identityConflictReferenceOnly &&
      a?.strength===otherStrength.targetStrength && b?.strength===otherStrength.sourceStrength &&
      a.manufacturer===otherStrength.manufacturer && b.manufacturer===otherStrength.manufacturer &&
      a.active && a.active===b.active && a.form && a.form===b.form){
      return {kind:'related_strength',path:otherStrength.path,title:'بسته با غلظت متفاوت: '+otherStrength.title,
        warning:'این تصویر فقط برای شناخت بسته با غلظت متفاوت است. عکس دقیق محصول انتخابی نیست و برای تعیین دوز یا جایگزینی استفاده نشود.'};
    }
  }
  if(reviewedAlternateKeys.has(key)){
    const row=representatives.entries.find(v=>v.productKey===key);
    if(row?.ownerVisualApproved===true && row.clinicalApprovalGranted===false &&
      row.labelTextVerified===false && row.sourceName && row.path.startsWith('/assets/images/')){
      return {kind:'reviewed_alternate',path:row.path,title:'مرجع تصویری بررسی‌شده: '+row.sourceName,
        warning:'این تصویر بستهٔ مرجع متفاوت است. '+row.limitation+' غلظت محصول انتخابی را از روی این تصویر تغییر ندهید.'};
    }
  }
  if(findPublicAtlasProduct(key))return undefined;
  if(Object.hasOwn(special,key))return special[key];
  if(!generalKeys.has(key))return undefined;
  const row=representatives.entries.find(v=>v.productKey===key&&v.displayScope==='general_reference'&&v.clinicalApprovalGranted===false&&v.labelTextVerified===false&&v.ownerGeneralGalleryAuthorized===true);
  if(!row)return undefined;
  return {kind:'general_only',path:row.path,title:row.sourceName,warning:row.limitation};
}

/** A detail-only reference must never be reported as a missing public reference. */
export function atlasResidualSearchNotice(key:string):string|undefined {
  const reference=atlasResidualReference(key);
  if(key===tamavirReference.productKey && reference) return 'مرجع آرشیوی کم‌وضوح تاماویر ۶۰ در صفحه اختصاصی؛ حجم بسته از تصویر تأیید نشده است.';
  switch(reference?.kind){
    case 'device_only':return 'نمای دستگاه در صفحه اختصاصی؛ شمارهٔ مدل در عکس قابل تأیید نیست.';
    case 'reviewed_alternate':return 'مرجع تصویری بستهٔ متفاوت در صفحه اختصاصی؛ مشخصات محصول انتخابی را جداگانه بررسی کنید.';
    case 'general_only':return 'مرجع تصویری عمومی در صفحه اختصاصی؛ توصیه مصرف کودک نیست.';
    case 'same_form_strength_other_brand':return 'تصویر نماینده هم‌شکل و هم‌غلظت از برند دیگر؛ عکس دقیق این فرآورده نیست.';
    case 'unavailable':return 'عکس دقیق این فرآورده در دسترس نیست.';
    case 'recall_only':return 'تصویر شناسایی برای بررسی فراخوان؛ تأیید ایمنی یا مصرف نیست.';
    case 'regional_pack':return 'تصویر مرجع منطقه‌ای در صفحه اختصاصی؛ بسته‌بندی ایران تأیید نشده.';
    case 'adult_pack':return 'تصویر بسته بزرگسالان فقط برای شناسایی؛ راهنمای مصرف کودک نیست.';
    case 'related_form':return 'تصویر مرجع شکل دارویی متفاوت؛ عکس دقیق این فرآورده نیست.';
    case 'related_strength':return 'تصویر مرجع غلظت متفاوت؛ عکس دقیق این فرآورده نیست.';
    default:return undefined;
  }
}

// These are identification aids only. Recall and general references stay on their dedicated pages.
export function atlasDisplayableIdentificationReference(key:string) {
  const reference=atlasResidualReference(key);
  return reference && reference.path &&
    (reference.kind==='regional_pack' || reference.kind==='adult_pack' || reference.kind==='same_form_strength_other_brand' || reference.kind==='reviewed_alternate')
    ? reference : undefined;
}

import adultPack from '../data/catalog-review/20261220-owner-authorized-daroupakhsh-acetaminophen-325-photo.json';
import regional from '../data/catalog-review/atlas-regional-pack-references.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import { findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';

type ResidualReference = {kind:'related_form'|'related_strength'|'recall_only'|'general_only'|'regional_pack'|'adult_pack';path:string;title:string;warning:string;noticeUrl?:string};
const triamcinolone: ResidualReference = {
  kind:'related_form',
  path:'/assets/images/related-form-references/0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8.webp',
  title:'مرجع مرتبط: کرم تریامسینولون عماد، نه پماد',
  warning:'تصویر متعلق به کرم است. فرآورده ثبت‌شده پماد ۰٫۱٪ است؛ شکل دارویی را مستقل بررسی کنید. تصویر مجوز جایگزینی نیست.',
};
const special:Record<string,ResidualReference>={
  'family:triamcinolone-irandarou-oint-15':triamcinolone,
  'family:trimizan-behvazan-oint-15':triamcinolone,
  'family:oseltamivir-mahhakim-60':{
    kind:'related_strength',
    path:'/assets/images/related-form-references/77b4be483e9ce3f8efaefe38ac4ef098c7c18b573debc9d1e56aa71aab383ad7.webp',
    title:'غلظت ثبت‌شده اوسلتامیویر: ۳۰ mg/5 mL؛ تصویر مرجع متفاوت (تاماویر ۶۰ mg/5 mL)',
    warning:'محصول ثبت‌شده ماه داروی حکیم: ۳۰ mg/5 mL، حجم نهایی ۶۰ mL. عکس مربوط به تاماویر ۶۰ mg/5 mL، ۷۵ mL است؛ دو برابر غلظت ثبت‌شده و خارج از فهرست فعال. برای تعیین دوز، حجم مصرف، مقدار آب آماده‌سازی یا جایگزینی از این عکس استفاده نشود. بسته واقعی را با داروساز بررسی کنید.',
  },
  'family:alfamino-400-recall-review':{
    kind:'recall_only',
    path:'/assets/images/recall-identification/98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae.png',
    title:'تصویر شناسایی بسته برای بررسی فراخوان',
    warning:'تطابق بسته بازار ایران و سری ساخت تأیید نشده است. شماره سری ساخت و اطلاعیه جاری را بررسی کنید؛ سری‌های فراخوان‌شده را عرضه یا مصرف نکنید. این تصویر مجوز مصرف نیست.',
    noticeUrl:'https://www.nestle-mena.com/en/media/pressreleases/allpressreleases/voluntary-recall-notice-limited-infant-formula-batches',
  },
};
const generalKeys=new Set(['family:alltone-folimax-30','family:vitabiotics-feroglobin-plus-liquid-200']);
// Separate gallery-only references never enter the exact-public resolver or care-card matching.
export function atlasResidualReference(key:string):ResidualReference|undefined {
  const product=findActiveAtlasProduct(key);
  if(!product)return undefined;
  if(key===adultPack.productKey&&adultPack.publicationScope==='atlas_detail_identification_only'&&
    adultPack.identityConflictRetained===true&&adultPack.clinicalApprovalGranted===false&&adultPack.labelTextVerified===false&&
    product.reportedIdentity?.strength===adultPack.sourceStrength&&product.reportedIdentity?.form==='شیاف مقعدی'&&
    product.reportedIdentity?.pack==='5 عدد'&&product.reportedIdentity?.manufacturer==='کارخانجات دارو پخش'){
    return {kind:'adult_pack',path:adultPack.displayPath,title:'عکس بستهٔ بزرگسالان داروپخش، فقط برای شناسایی',
      warning:'روی این بسته «بزرگسالان» درج شده است. این عکس راهنمای مصرف کودک نیست و برای تعیین دوز یا جایگزینی استفاده نمی‌شود.'};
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
  if(findPublicAtlasProduct(key))return undefined;
  if(Object.hasOwn(special,key))return special[key];
  if(!generalKeys.has(key))return undefined;
  const row=representatives.entries.find(v=>v.productKey===key&&v.displayScope==='general_reference'&&v.clinicalApprovalGranted===false&&v.labelTextVerified===false&&v.ownerGeneralGalleryAuthorized===true);
  if(!row)return undefined;
  return {kind:'general_only',path:row.path,title:row.sourceName,warning:row.limitation};
}

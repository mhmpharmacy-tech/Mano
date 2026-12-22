import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const read = p => JSON.parse(readFileSync(resolve(root,p),'utf8'));
const write = (p,v) => writeFileSync(resolve(root,p),JSON.stringify(v,null,2)+'\n');
const sha = p => createHash('sha256').update(readFileSync(resolve(root,p))).digest('hex');
const manifestName = '20261220-owner-four-packshots.json';
const folder = 'docs/review/assets/20261220-owner-four-packshots/';
const defs = [
  ['tehranchemie','family:coamoxiclav-tehranchemie-125','نمای بازسازی‌شده از تصویر بستهٔ تهران‌شیمی ۱۲۵/۳۱٫۲۵؛ نوشته‌های ریز و قسمت‌های بازسازی‌شده مستقلاً تأیید نشده‌اند. برای تعیین دوز استفاده نشود.'],
  ['kowsar','family:cephalexin-kowsar-250','بازسازی از تصویر واقعی بطری کوثر ۲۵۰ با حذف واترمارک؛ نوشته‌های پوشیده‌شدهٔ برچسب مستقلاً تأیید نشده‌اند. برای تعیین دوز استفاده نشود.'],
  ['loghman','family:cephalexin-loghman-250','بازسازی از تصویر واقعی بسته و بطری لقمان ۲۵۰ با حذف واترمارک؛ نوشته‌های پوشیده‌شدهٔ برچسب مستقلاً تأیید نشده‌اند. برای تعیین دوز استفاده نشود.']
];
const sourceNames = {tehranchemie:'tehranchemie-source.png',kowsar:'kowsar-source.jpeg',loghman:'loghman-source.webp','flixotide-turkish':'flixotide-turkish-source.jpeg'};
const registry = read('src/data/catalog-review/published-product-photos.json');
const aliases = read('src/data/catalog-review/family-representative-visuals.json');
const catalog = read('src/data/clinical-rules/unified-product-review.json');
const entries=[];
for (const [slug,key,limitation] of defs) {
  if(registry.entries.some(e=>e.productKey===key)) throw new Error('Already published '+key);
  const c=catalog.items.find(e=>e.key===key);
  if(!c||c.sourceStatus==='conflict') throw new Error('Catalog mismatch '+key);
  const normalized=folder+slug+'-normalized.webp', digest=sha(normalized);
  const path='/assets/images/published-products/'+digest+'.webp';
  mkdirSync(resolve(root,'public/assets/images/published-products'),{recursive:true});
  copyFileSync(resolve(root,normalized),resolve(root,'public'+path));
  registry.entries.push({productKey:key,name:c.name,category:c.group,path,sha256:digest,visualKind:'reference_reconstruction',sourcePage:null,sourceManifest:manifestName,publicationAuthorizedOn:'2026-12-20',clinicalApprovalGranted:false,labelTextVerified:false,limitation});
  entries.push({slug,productKey:key,sourceOriginal:folder+sourceNames[slug],sourceSha256:sha(folder+sourceNames[slug]),generatedOriginal:folder+slug+'-generated.png',generatedSha256:sha(folder+slug+'-generated.png'),normalized,normalizedSha256:digest,publishedPath:path});
}
aliases.entries=aliases.entries.filter(e=>e.productKey!=='family:coamoxiclav-tehranchemie-125');
for(const a of aliases.entries){
  if(Array.isArray(a.representedProductKeys)) a.representedProductKeys=a.representedProductKeys.filter(k=>!defs.some(d=>d[1]===k));
  if(a.productKey==='family:cephalexin-dana-125') {
    a.otherBrandNames=['سفال-ایکس دانا ۱۲۵','کفالکس جابر ۱۲۵؛ بستهٔ ۲۵۰ جابر جداگانه با برچسب بازسازی منتشر شده است','سفالکسین لقمان ۱۲۵؛ بستهٔ ۲۵۰ لقمان جداگانه منتشر شده است','سفالکسین کوثر ۱۲۵؛ بستهٔ ۲۵۰ کوثر جداگانه منتشر شده است'];
  }
}
write('src/data/catalog-review/published-product-photos.json',registry);
write('src/data/catalog-review/family-representative-visuals.json',aliases);
write('docs/review/catalog-photo-discovery/'+manifestName,{schemaVersion:1,publicationAuthorizedBy:'owner',reconstructionDisclosed:true,clinicalApprovalGranted:false,labelTextVerified:false,normalization:'1600x1600 lossless WebP, pure white, longest side approximately 82%',entries,foreignReference:{market:'Turkey',product:'GSK Flixotide 125 mcg, 120 doses',sourceOriginal:folder+sourceNames['flixotide-turkish'],sourceSha256:sha(folder+sourceNames['flixotide-turkish']),generatedOriginal:folder+'flixotide-turkish-generated.png',generatedSha256:sha(folder+'flixotide-turkish-generated.png'),normalized:folder+'flixotide-turkish-normalized.webp',normalizedSha256:sha(folder+'flixotide-turkish-normalized.webp'),publishedForIranianPack:false,reason:'Turkish language and market packaging; cannot substantiate Iranian Armad pack identity.'}});

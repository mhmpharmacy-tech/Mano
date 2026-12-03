import ledger from '../data/clinical-rules/iran-product-evidence.json';
import { normalizePersian } from './persianNormalizer.ts';

export type EvidenceProduct = typeof ledger.products[number];
export const evidenceStatus: Record<string,string> = {
 pending:'بررسی نشده', manufacturer_reference:'مرجع سازنده؛ اولیه', retail_reference:'مرجع فروشگاهی؛ اولیه', conflict:'تعارض اطلاعات'
};
const text = (x:unknown): x is string => typeof x==='string' && x.trim().length>0;
const optional = (x:unknown) => x===null || text(x);
const list = (x:unknown): x is string[] => Array.isArray(x) && x.every(text);
const link = (x:unknown) => text(x) && /^https:\/\/[^\s/]+/u.test(x);
export function validReviewGroup(category: string, group: unknown): boolean {
 return group===undefined || (category==='calcium_growth' && group==='supplement') ||
  (category==='infant_formula' && group==='special_formula');
}
export function readProductEvidence(input:unknown=ledger):typeof ledger|null {
 if(!input||typeof input!=='object')return null;
 const d=input as typeof ledger;
 if(d.schemaVersion!==1||d.mode!=='review_only'||!text(d.revision)||!Array.isArray(d.products)||d.products.length!==97)return null;
 const ids=new Set<string>();
 for(const p of d.products){
  if(!p||!text(p.id)||ids.has(p.id)||!text(p.nameFa)||!text(p.categoryId)||!Object.hasOwn(evidenceStatus,p.status)||!text(p.note))return null;
  if(!optional(p.manufacturer)||!optional(p.manufacturerSku)||!optional(p.pack)||!list(p.ingredients)||!list(p.sources)||!p.sources.every(link))return null;
  if(p.clinicalApproval!==null||p.irc!==null||p.gtin!==null||p.photoRights!=='not_cleared'||p.stock!=='unknown')return null;
  if(p.status==='pending'&&p.sources.length!==0)return null;
  if(p.status!=='pending'&&p.sources.length===0)return null;
  if(!validReviewGroup(p.categoryId,p.reviewGroup))return null;
  if(!baseReportedIdentity(p).valid)return null;
  if(p.photoStatus==='not_matched'&&p.photoReference!==null)return null;
  if(p.photoStatus!=='not_matched'&&(p.photoStatus!=='front_match_candidate'||!link(p.photoReference)))return null;
  ids.add(p.id);
 }
 return d;
}
export function filterProductEvidence(products:EvidenceProduct[],query:string,status:string){
 const q=normalizePersian(query).toLowerCase();
 return products.filter(p=>(status==='ALL'||(status==='RESEARCHED'?p.status!=='pending':p.status===status))&&(!q||normalizePersian(p.nameFa).toLowerCase().includes(q)||p.id.includes(q)));
}

export function buildProductCounselingWorksheet(id:string,input:unknown=ledger):string|null {
 const d=readProductEvidence(input),p=d?.products.find(x=>x.id===id);
 if(!d||!p)return null;
 const category=p.categoryId==='infant_formula'?['نوع و ترکیب دقیق شیرخشک','نسبت آماده‌سازی و پیمانه دقیق سازنده','بهداشت، نگهداری و شرایط نیازمند بررسی پزشک']:p.categoryId==='baby_care'?['نوع کالا و محل مصرف','ترکیبات، حساسیت و تحریک','روش استفاده و معیار مراجعه']:['مقدار ماده مؤثره در واحد مصرف برچسب','وسیله اندازه‌گیری و محدودیت سن','هم‌پوشانی با سایر مکمل‌ها و داروها'];
 return [
 'MANO • پیش‌نویس مستندسازی فرآورده؛ نه توصیه مصرف',
 'نسخه رجیستر: '+d.revision+' | شناسه: '+p.id,
 'نام ورودی: '+p.nameFa,'وضعیت: '+evidenceStatus[p.status],
 'سازنده گزارش‌شده: '+(p.manufacturer??'نامعلوم'),
 'بسته گزارش‌شده: '+(p.pack??'نامعلوم'),
 'ترکیبات اولیه (ناقص): '+(p.ingredients.join('، ')||'نامعلوم'),
 'یادداشت: '+p.note,'منابع اولیه (نه تأیید):',...(p.sources.length?p.sources:['نامعلوم']),
 ...['نام دقیق، نوع فرآورده و شکل عرضه','شناسه IRC/GTIN و بسته واقعی','مرجع برچسب ایران، نسخه، تاریخ و بخش دقیق','ترکیبات و واحدهای برچسب','محدودیت سنی و کاربرد','احتیاط‌ها و معیار ارجاع','نگهداری قبل و بعد از بازکردن',...category,'تطبیق عکس و مجوز مستقل انتشار','تعارض منابع و نتیجه بررسی','بازبین اول و تاریخ','بازبین مستقل و تاریخ','تاریخ بازبینی بعدی'].map(x=>'□ '+x+': …'),
 'NEEDS_CLINICAL_REVIEW — انتشار ممنوع',
 'بدون اطلاعات بیمار؛ هیچ امضا یا تأیید رسمی ثبت نمی‌شود.'
 ].join('\n');
}


type BaseReportedIdentity = {
 active:string; form:string; strength:string|null; pack:string|null;
 manufacturer:string|null; authorizationHolder:string|null;
};
type BaseIdentityResult = {valid:true;identity:BaseReportedIdentity|null}|{valid:false;identity:null};
const identityFields=['active','form','strength','pack','manufacturer','authorizationHolder'] as const;

/** Optional manufacturer-reported identity on a legacy source row.
 * It is not a verified label, a dose, or clinical approval. Missing evidence
 * keeps the original null identity; malformed evidence fails closed.
 */
export function baseReportedIdentity(input:unknown):BaseIdentityResult {
 const bad={valid:false,identity:null} as const;
 if(!input||typeof input!=='object'||Array.isArray(input))return bad;
 const p=input as Record<string,unknown>;
 if(!Object.hasOwn(p,'reportedIdentityEvidence'))return {valid:true,identity:null};
 if(p.status!=='manufacturer_reference'||!['iron','multivitamin','zinc','vitamin_ad','probiotics','omega3','calcium_growth'].includes(String(p.categoryId)))return bad;
 const raw=p.reportedIdentityEvidence;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return bad;
 const e=raw as Record<string,unknown>;
 if(Object.keys(e).length!==4||e.status!=='REPORTED_NOT_VERIFIED'||typeof e.accessed!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.accessed)||typeof e.source!=='string'||!Array.isArray(p.sources)||!p.sources.includes(e.source))return bad;
 try{const u=new URL(e.source);if(u.protocol!=='https:'||!u.hostname||u.username||u.password)return bad;}catch{return bad;}
 if(!e.identity||typeof e.identity!=='object'||Array.isArray(e.identity))return bad;
 const i=e.identity as Record<string,unknown>;
 if(Object.keys(i).length!==identityFields.length||!identityFields.every(k=>Object.hasOwn(i,k)&&optional(i[k]))||!text(i.active)||!text(i.form))return bad;
 return {valid:true,identity:{active:i.active,form:i.form,strength:i.strength as string|null,pack:i.pack as string|null,manufacturer:i.manufacturer as string|null,authorizationHolder:i.authorizationHolder as string|null}};
}

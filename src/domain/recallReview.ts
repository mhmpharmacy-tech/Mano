import registry from '../data/clinical-rules/recall-review.json';
export type RecallResult='invalid'|'reported_match'|'additional_report'|'not_listed'|'unavailable';

export const recallLabels:Record<RecallResult,string>={
 invalid:'شماره سری ساخت را دقیقاً مطابق بسته وارد کنید.',
 reported_match:'مطابق سری ساخت گزارش‌شده در فراخوان تاریخی؛ عرضه را متوقف و با ابلاغیه جاری تطبیق دهید.',
 additional_report:'در گزارش‌های دیگر فراخوان ذکر شده؛ عرضه را تا تطبیق اصل ابلاغیه متوقف کنید.',
 not_listed:'در فهرست تاریخی موجود یافت نشد؛ این نتیجه مجوز عرضه یا تأیید ایمنی نیست.',
 unavailable:'داده فراخوان قابل بررسی نیست؛ وضعیت نامشخص است.'
};
export function normalizeRecallLot(raw:string):string|null{
 if(raw.length>64)return null;
 const s=raw.trim().replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
 return /^[A-Za-z0-9]{1,32}$/.test(s)?s.toUpperCase():null;
}
type RecallNotice={productKey:string;noticeDate:string;market:string;confirmedInMultipleReports:string[];additionalReported:string[];sources:string[]};
type RecallRegistry={schemaVersion:1;mode:'historical_review_only';checkedDate:string;notices:RecallNotice[]};
const isRecord=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const date=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const lotArray=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&/^[A-Z0-9]{1,32}$/.test(x));
const sourceArray=(v:unknown):v is string[]=>Array.isArray(v)&&v.length>=2&&v.every(x=>{if(typeof x!=='string')return false;try{const u=new URL(x);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}})&&new Set(v).size===v.length;
export function validateRecallRegistry(v:unknown):v is RecallRegistry{
 if(!isRecord(v)||v.schemaVersion!==1||v.mode!=='historical_review_only'||!date(v.checkedDate)||!Array.isArray(v.notices)||!v.notices.length)return false;
 const keys=new Set<string>();
 for(const n of v.notices){
  if(!isRecord(n)||typeof n.productKey!=='string'||!/^(base|family):[a-z0-9][a-z0-9-]*$/.test(n.productKey)||keys.has(n.productKey)||n.market!=='IR'||!date(n.noticeDate)||n.noticeDate>v.checkedDate||!lotArray(n.confirmedInMultipleReports)||!n.confirmedInMultipleReports.length||!lotArray(n.additionalReported)||!sourceArray(n.sources))return false;
  const lots=[...n.confirmedInMultipleReports,...n.additionalReported];
  if(new Set(lots).size!==lots.length)return false;
  keys.add(n.productKey);
 }
 return true;
}
export const recallNotices:RecallNotice[]=validateRecallRegistry(registry)?registry.notices:[];
export function checkHistoricalRecall(productKey:string,raw:string,input:unknown=registry):RecallResult{
 if(!validateRecallRegistry(input))return 'unavailable';
 const notices=input.notices.filter(n=>n.productKey===productKey);
 if(notices.length!==1)return 'unavailable';
 const lot=normalizeRecallLot(raw);if(!lot)return 'invalid';
 const n=notices[0];
 if(n.confirmedInMultipleReports.includes(lot))return 'reported_match';
 if(n.additionalReported.includes(lot))return 'additional_report';
 return 'not_listed';
}

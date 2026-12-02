import registry from '../data/clinical-rules/recall-review.json';
export type RecallResult='invalid'|'reported_match'|'additional_report'|'not_listed'|'unavailable';
export const recallNotices=registry.notices;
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
export function checkHistoricalRecall(productKey:string,raw:string):RecallResult{
 if(registry.schemaVersion!==1||registry.mode!=='historical_review_only')return 'unavailable';
 const notices=recallNotices.filter(n=>n.productKey===productKey);
 if(notices.length!==1)return 'unavailable';
 const lot=normalizeRecallLot(raw);if(!lot)return 'invalid';
 const n=notices[0];
 if(n.confirmedInMultipleReports.includes(lot))return 'reported_match';
 if(n.additionalReported.includes(lot))return 'additional_report';
 return 'not_listed';
}

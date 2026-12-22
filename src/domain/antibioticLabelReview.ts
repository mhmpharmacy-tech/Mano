import registry from '../data/clinical-rules/antibiotic-label-review.json';
import {toAsciiDigits} from './persianNormalizer.ts';

export const antibioticLabelRegistry=registry;
export type AntibioticLabelDraft=Record<string,string>;
export function parseLabelPositive(raw:string):number|null{
 const s=toAsciiDigits(raw).replace(/٫/g,'.').trim();
 if(!/^\d+(?:\.\d+)?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER?n:null;
}
export function buildAntibioticLabelDraft(id:string,values:AntibioticLabelDraft,confirmed:boolean):string|null{
 const drug=registry.drugs.find(d=>d.id===id);
 if(!drug||!confirmed)return null;
 const fields=registry.fields.filter(f=>f.id!=='strength2'||drug.ingredients.length===2);
 if(fields.some(f=>f.id!=='waterMl'&&(!values[f.id]?.trim()||values[f.id].length>1000)))return null;
 if(drug.ingredients.length===1&&values.strength2?.trim())return null;
 const numeric=['strength1','basisMl','finalMl',...(drug.ingredients.length===2?['strength2']:[])];
 if(numeric.some(k=>parseLabelPositive(values[k]??'')===null))return null;
 if(values.waterMl?.trim()&&parseLabelPositive(values.waterMl)===null)return null;
 return ['MANO • پیش‌نویس رونویسی برچسب آنتی‌بیوتیک؛ نه دستور مصرف یا آماده‌سازی',
 'نسخه: '+registry.revision+' | '+drug.title+' | '+drug.id,
 'مواد مؤثره مورد انتظار در این گروه: '+drug.ingredients.join('، '),
 ...fields.map(f=>f.label+': '+(values[f.id]?.trim()||'نامعلوم؛ از حجم نهایی استنباط نشود')),
 'منابع خارجی نمونه (نه برچسب ایران):',...drug.sources,
 'نیازمند تطبیق مستقل بسته، ترکیبات، غلظت، حلال، پایداری و نسخه واقعی توسط داروساز.',
 'NEEDS_CLINICAL_REVIEW — انتقال به کارت مراقبت و انتشار ممنوع',
 'بدون اطلاعات بیمار؛ رونویسی خوداظهاری است و امضای رسمی ثبت نشده است.'].join('\n');
}

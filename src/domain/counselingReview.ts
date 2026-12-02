import registry from '../data/clinical-rules/counseling-review.json';
export const counselingRegistry=registry;
export type CounselingSection={status:'unknown'|'documented'|'not_applicable';note:string;source:string};
export type CounselingDraft={product:string;identity:string;label:string;sections:Record<string,CounselingSection>};
export const emptySection=():CounselingSection=>({status:'unknown',note:'',source:''});
export const emptyCounselingDraft=():CounselingDraft=>({product:'',identity:'',label:'',sections:{}});
const validText=(s:string)=>typeof s==='string'&&s.trim().length>0&&s.length<=1000&&!/[\r\n]/.test(s);
export function buildCounselingDraft(d:CounselingDraft,confirmed:boolean):string|null{
 if(!confirmed||![d.product,d.identity,d.label].every(validText))return null;
 const lines:string[]=[];
 let documented=0,unknown=0,notApplicable=0;
 for(const f of registry.fields){
  const s=d.sections[f.id]??emptySection();
  if(s.status==='unknown'){
   if(s.note.trim()||s.source.trim())return null;
   unknown++;lines.push(f.title+': نامعلوم؛ نیازمند بررسی');continue;
  }
  if(!['documented','not_applicable'].includes(s.status)||!validText(s.note)||!validText(s.source))return null;
  if(s.status==='documented')documented++;else notApplicable++;
  lines.push(f.title+' — '+(s.status==='documented'?'رونویسی اولیه':'عدم کاربرد گزارش‌شده؛ نیازمند تأیید')+': '+s.note.trim()+' | مرجع: '+s.source.trim());
 }
 if(Object.keys(d.sections).some(k=>!registry.fields.some(f=>f.id===k)))return null;
 return ['MANO • پیش‌نویس مشاوره اختصاصی فرآورده؛ نه دستور درمان',
 'نسخه قالب: '+registry.revision,'نام دقیق: '+d.product.trim(),'شناسه و شکل/غلظت بسته: '+d.identity.trim(),'مرجع برچسب: '+d.label.trim(),
 'مستند اولیه: '+documented+' | نامعلوم: '+unknown+' | عدم کاربرد گزارش‌شده: '+notApplicable,
 ...lines,'تطبیق نسخه واقعی، شرایط کودک و بررسی مستقل هنوز لازم است.',
 'NEEDS_CLINICAL_REVIEW — انتقال خودکار به کارت مراقبت و انتشار ممنوع',
 'بدون اطلاعات بیمار؛ امضا یا تأیید رسمی ثبت نشده است.'].join('\n');
}

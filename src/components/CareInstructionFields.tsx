import React from 'react';

const options = {
  form: ['شربت','سوسپانسیون','قطره','قرص','کپسول','شیاف','اسپری','کرم یا پماد','ساشه','سایر (در دستور اختصاصی مشخص شود)'],
  route: ['خوراکی','موضعی','چشمی','گوشی','بینی','استنشاقی','مقعدی','سایر (در دستور اختصاصی مشخص شود)'],
  frequency: ['روزی یک بار','روزی دو بار','روزی سه بار','روزی چهار بار','هر ۶ ساعت','هر ۸ ساعت','هر ۱۲ ساعت','در صورت نیاز، با شرایط و حداکثر مصرف مشخص در دستور اختصاصی','طبق برنامه اختصاصی'],
  food: ['پیش از غذا','همراه غذا','پس از غذا','با معده خالی','بدون محدودیت نسبت به غذا','دستور اختصاصی','نامرتبط با شکل مصرف'],
};
const flags = [
  ['shake','پیش از مصرف تکان دهید.'],
  ['syringe','از سرنگ مدرج خوراکی استفاده کنید.'],
  ['noCrush','دارو را خرد نکنید و نجوید.'],
  ['rinse','پس از مصرف، دهان را طبق دستور داروساز بشویید.'],
  ['antibiotic','آنتی‌بیوتیک را صرفاً به دلیل بهبود علائم خودسرانه قطع نکنید؛ مدت تجویزشده را رعایت کنید و در صورت عارضه یا نیاز به تغییر درمان با داروساز یا پزشک مشورت کنید.'],
  ['missed','دوز فراموش‌شده را خودسرانه دو برابر نکنید.'],
  ['allergy','در صورت تنگی نفس یا تورم صورت، لب یا زبان فوراً با اورژانس ۱۱۵ تماس بگیرید.'],
  ['children','دارو را دور از دسترس کودکان نگهداری کنید.'],
] as const;
const field = 'mano-input mt-1';
export function CareInstructionFields() {
  return <div className="space-y-3" data-testid="care-instruction-fields">
    <p className="text-xs leading-6">همه گزینه‌ها باید برای همین فرآورده و کودک بررسی شوند. هیچ گزینه بالینی از پیش انتخاب نشده است.</p>
    {([['form','شکل دارویی'],['route','مسیر مصرف'],['frequency','فاصله یا دفعات مصرف'],['food','ارتباط با غذا']] as const).map(([key,label])=><label key={key} className="block text-sm font-bold">{label}
      <select className={field} name={'care_'+key} required defaultValue=""><option value="">انتخاب کنید</option>{options[key].map(v=><option key={v} value={v}>{v}</option>)}</select>
    </label>)}
    <label className="block text-sm font-bold">مقدار هر نوبت و واحد دقیق<input className={field} name="care_dose" required maxLength={100} /></label>
    <label className="block text-sm font-bold">مدت مصرف / تاریخ پایان / برنامه بازبینی<input className={field} name="care_duration" required maxLength={100} /></label>
    <label className="block text-sm font-bold">فاصله با لبنیات، مکمل‌ها و داروها (در صورت نیاز، فاصله دقیق)<input className={field} name="care_interaction" maxLength={160} /></label>
    <label className="block text-sm font-bold">روش تهیه (مقدار و نوع آب، مراحل تهیه در صورت نیاز)<textarea className={field} name="care_preparation" maxLength={200} /></label>
    <label className="block text-sm font-bold">نگهداری و اعتبار پس از باز کردن یا تهیه<textarea className={field} name="care_storage" maxLength={160} /></label>
    <fieldset className="space-y-2"><legend className="font-bold">توصیه‌ها و هشدارهای مرتبط با همین دارو</legend>
      {flags.map(([key,label])=><label key={key} className="flex items-start gap-2 text-sm"><input type="checkbox" name={'care_flag_'+key} value="on"/><span>{label}</span></label>)}
    </fieldset>
    <label className="block text-sm font-bold">دستور اختصاصی (زمان دقیق، شرایط مصرف در صورت نیاز، هشدارها و سایر نکات)<textarea className={field} name="care_extra" maxLength={400}/></label>
  </div>;
}

// Preserve the existing signed-card API and its immutable instruction text.
// This is not a machine-readable dosage schedule or an automatic clinical rule.
export function composeCareInstructions(body: Record<string,unknown>, pharmacist: string) {
  const value=(key:string)=>String(body['care_'+key]??'').trim();
  for(const key of Object.keys(options) as (keyof typeof options)[]) {
    if(!options[key].includes(value(key))) throw Error('گزینه‌های دستور مصرف را کامل کنید.');
  }
  if(!value('dose')||!value('duration'))throw Error('مقدار هر نوبت و مدت درمان را مشخص کنید.');
  if([value('form'),value('route'),value('frequency'),value('food')].some(v=>/اختصاصی|در صورت نیاز/.test(v))&&!value('extra'))throw Error('جزئیات دستور اختصاصی را وارد کنید.');
  const lines=[
    'شکل دارویی: '+value('form'),'مسیر مصرف: '+value('route'),'مقدار هر نوبت: '+value('dose'),
    'دفعات مصرف: '+value('frequency'),'مدت مصرف: '+value('duration'),'ارتباط با غذا: '+value('food'),
    ...([['interaction','فاصله با لبنیات و سایر داروها'],['preparation','روش تهیه'],['storage','شرایط نگهداری'],['extra','دستور اختصاصی']] as const).flatMap(([k,label])=>value(k)?[label+': '+value(k)]:[]),
    ...flags.filter(([k])=>value('flag_'+k)==='on').map(([,label])=>'• '+label),
    'صادرکننده (نام حساب داروساز): '+pharmacist,
  ];
  const instructions=lines.join('\n');
  if(instructions.length>1500)throw Error('مجموع دستورها از ۱۵۰۰ نویسه بیشتر است؛ بدون حذف نکات ضروری، متن را کوتاه کنید.');
  return instructions;
}

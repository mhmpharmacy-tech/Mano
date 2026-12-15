import {useState} from 'react';
import {careInstructionOptions,careInstructionLabels,careInstructionNotes} from '../domain/structuredCareDirections.ts';
export function CareInstructionFields(){
  const [enabled,setEnabled]=useState(false);
  return <fieldset className="space-y-2 rounded-xl border p-3" data-testid="structured-care-instructions">
    <legend className="font-bold">دستورهای ساختارمند (اختیاری)</legend>
    <label className="block text-sm"><input type="checkbox" name="structuredCareEnabled" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> ثبت انتخابی جزئیات مصرف</label>
    {enabled&&<>
      <p className="text-xs">همه گزینه‌ها را برای همین دارو و کودک بررسی کنید. مقدار دقیق هر نوبت و شرایط اختصاصی مصرف را در دستور اصلی بنویسید. در داروی مایع از بخش بازبینی مقدار استفاده کنید.</p>
      {(Object.keys(careInstructionOptions) as (keyof typeof careInstructionOptions)[]).map(key=><label key={key} className="block text-sm">{careInstructionLabels[key]}
        <select className="mano-input" name={'structuredCare_'+key} required defaultValue=""><option value="">انتخاب کنید</option>{careInstructionOptions[key].map(value=><option key={value} value={value}>{value}</option>)}</select>
      </label>)}
      {careInstructionNotes.map(([key,label,max])=><label className="block text-sm" key={key}>{label}<input className="mano-input" name={'structuredCare_'+key} maxLength={max}/></label>)}
      <p className="text-xs">در صورت مصرف در صورت نیاز یا دستور اختصاصی، شرایط، فاصله و حداکثر مصرف را در دستور اصلی مشخص کنید. عناوین انتخاب‌شده را در متن تکرار نکنید.</p>
    </>}
  </fieldset>;
}

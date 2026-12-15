import {useState} from 'react';

const checks=[
  ['patientReviewed','سن فعلی، وزن مرتبط و وضعیت کودک را بررسی کردم.'],
  ['productReviewed','نام ماده، شکل، قدرت و برچسب فرآورده را تطبیق دادم.'],
  ['regimenReviewed','اندیکاسیون، مقدار هر نوبت، فاصله، سقف و مدت مصرف را بررسی کردم.'],
  ['riskReviewed','حساسیت‌ها، تداخل‌ها، منع مصرف و نیاز به ارجاع را بررسی کردم.'],
] as const;
const liquid=[
  ['weightKg','وزن اندازه‌گیری‌شده (kg)'],['labelMg','مقدار روی برچسب (mg)'],
  ['labelMl','حجم متناظر روی برچسب (mL)'],['enteredMg','مقدار هر نوبت (mg)'],['enteredMl','حجم همان نوبت (mL)'],
] as const;

export function PrivateCardReview() {
  const [mode,setMode]=useState('');
  return <fieldset className="space-y-3 rounded-xl border p-3">
    <legend className="font-bold">بازبینی پیش از صدور</legend>
    <p className="text-sm">ثبت بازبینی داروساز؛ مانو صحت بالینی دوز یا اعتبار منبع را تأیید نمی‌کند.</p>
    <label className="block text-sm">شکل دارو
      <select required name="reviewMode" value={mode} onChange={e=>setMode(e.target.value)} className="block w-full rounded-lg border bg-transparent p-2">
        <option value="">انتخاب کنید</option><option value="liquid">داروی مایع با غلظت mg/mL</option><option value="other">سایر اشکال یا واحدها (بررسی دستی)</option>
      </select>
    </label>
    {mode==='liquid' && <div className="space-y-2">
      <p className="text-sm">مقدار هر نوبت از همین ورودی‌ها در متن کارت و برچسب نمایش داده می‌شود. سامانه فقط سازگاری عددی mg و mL را می‌سنجد.</p>
      {liquid.map(([name,label])=><label key={name} className="block text-sm">{label}
        <input required name={'review_'+name} type="text" inputMode="decimal" maxLength={10} dir="ltr" className="block w-full rounded-lg border bg-transparent p-2"/>
      </label>)}
    </div>}
    <label className="block text-sm">مرجع بررسی (عنوان و نسخه/تاریخ یا شناسه)
      <input name="reviewSource" required minLength={3} maxLength={300} className="block w-full rounded-lg border bg-transparent p-2"/>
    </label>
    {checks.map(([name,label])=><label key={name} className="block text-sm"><input required name={name} type="checkbox"/> {label}</label>)}
  </fieldset>;
}

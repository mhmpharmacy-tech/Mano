import {coughVolumeHolds} from '../domain/coughVolumeSafety.ts';
import { useState } from 'react';
import { publicAtlasProducts } from '../domain/publicAtlasProduct.ts';
import { oralSyringeScaleLayout } from '../domain/oralSyringe.ts';
import { SyringeScale } from './OralSyringeGuide.tsx';

const syrups = publicAtlasProducts.filter(product =>
  product.group === 'cough' && !product.packageIdentificationOnly &&
  ['شربت', 'شربت خوراکی'].includes(product.reportedIdentity?.form ?? '')
);
const devices = [
  {capacityUl:1000, stepUl:50},
  {capacityUl:1000, stepUl:100},
  {capacityUl:3000, stepUl:100},
  {capacityUl:5000, stepUl:100},
  {capacityUl:5000, stepUl:200},
  {capacityUl:5000, stepUl:500},
  {capacityUl:10000, stepUl:200},
  {capacityUl:10000, stepUl:500},
];
const control = 'block mt-1 w-full min-w-0 min-h-11 rounded-xl border bg-[var(--mano-surface)] px-3';

export default function CoughSyrupGuide({ageMonths,locked,blocked,rawAge,updateAge}:{ageMonths:number|null;locked:boolean;blocked:boolean;rawAge:string;updateAge:(raw:string)=>void}) {
  const [key, select] = useState('');
  const product = syrups.find(item => item.key === key);
  const active=product?.reportedIdentity?.active;
  const holds=blocked?['ابتدا مغایرت سن پرونده را برطرف کنید.']:coughVolumeHolds(active,ageMonths);
  return <section className="mano-sheet-section min-w-0 space-y-3 text-sm leading-7">
    <h2 className="font-bold">سرنگ شربت سرفه</h2>
    <p>این بخش فقط محل حجم تجویزشده را نشان می‌دهد. سن مجاز، مقدار و فاصله مصرف را تعیین نمی‌کند. عدد حجم کل بطری را وارد نکنید.</p>
    <label className="block">شربت روی نسخه
      <select className={control} value={key} onChange={event => select(event.target.value)}>
        <option value="">انتخاب شربت</option>
        {syrups.map(item => <option key={item.key} value={item.key}>{item.name}</option>)}
      </select>
    </label>
    <label className="block">سن کودک به ماه کامل
      <input className={control} inputMode="numeric" value={locked?String(ageMonths??''):rawAge} readOnly={locked} onChange={e=>updateAge(e.target.value)}/>
    </label>
    {product && <>
      <p>ترکیب ثبت‌شده برای تطبیق با بطری · {active||'نامشخص'}</p>
      {holds.length ? <div role="alert" className="rounded-xl border p-3 text-[var(--mano-danger-ink)]">{holds.map(message=><p key={message}>{message}</p>)}</div>
        : <><p>کنترل سنی محدود است. نبود هشدار به معنی تأیید مصرف نیست.</p>
          <VolumeCheck key={product.key+':'+rawAge} name={product.name}/></>}
    </>}
  </section>;
}

function VolumeCheck({name}:{name:string}) {
  const [raw, setRaw] = useState('');
  const [device, setDevice] = useState('');
  const [confirmed, confirm] = useState(false);
  const layout = device ? oralSyringeScaleLayout({...devices[Number(device)], confirmed:true}, raw) : null;
  return <>
    <p className="font-bold">{name}</p>
    <label className="block">حجم تجویزشده برای یک نوبت (میلی‌لیتر)
      <input dir="ltr" inputMode="decimal" autoComplete="off" className={control} value={raw}
        onChange={event => {setRaw(event.target.value); confirm(false);}}/>
    </label>
    <label className="block">ظرفیت سرنگ خوراکی و فاصله دو خط کوچک (میلی‌لیتر)
      <select className={control} value={device} onChange={event => {setDevice(event.target.value); confirm(false);}}>
        <option value="">انتخاب سرنگ مطابق وسیله در دسترس</option>
        {devices.map((item,i) => <option key={i} value={i}>ظرفیت {item.capacityUl/1000} · هر خط {item.stepUl/1000}</option>)}
      </select>
    </label>
    {device && raw && !layout && <p role="alert">حجم نامعتبر است یا با ظرفیت و درجه‌بندی پشتیبانی‌شده سازگار نیست. مقدار را گرد نکنید و با داروساز بررسی کنید.</p>}
    {layout && <label className="flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={confirmed} onChange={event => confirm(event.target.checked)}/>
      پزشک یا داروساز این شربت و حجم هر نوبت را برای سن کودک تأیید کرده و نام، غلظت و سرنگ را تطبیق داده‌ام.
    </label>}
    {confirmed && layout && <SyringeScale layout={layout} volume={(layout.ticks.find(tick => tick.selected)!.volumeUl / 1000).toLocaleString('fa-IR')}/>}
  </>;
}

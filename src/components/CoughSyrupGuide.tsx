import { useState } from 'react';
import { atlasProductPhotoState, publicAtlasProducts, type AtlasProduct } from '../domain/publicAtlasProduct.ts';
import { normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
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

export default function CoughSyrupGuide() {
  const [key, select] = useState('');
  const product = syrups.find(item => item.key === key);
  return <section className="mano-sheet-section min-w-0 space-y-3 text-sm leading-7">
    <h2 className="font-bold">سرنگ شربت سرفه</h2>
    <p>این بخش فقط محل حجم تجویزشده را نشان می‌دهد. سن مجاز، مقدار و فاصله مصرف را تعیین نمی‌کند. عدد حجم کل بطری را وارد نکنید.</p>
    <label className="block">شربت روی نسخه
      <select className={control} value={key} onChange={event => select(event.target.value)}>
        <option value="">انتخاب شربت</option>
        {syrups.map(item => <option key={item.key} value={item.key}>{item.name}</option>)}
      </select>
    </label>
    {product && <VolumeCheck key={product.key} product={product}/>}
  </section>;
}

function VolumeCheck({product}:{product:AtlasProduct}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = atlasProductPhotoState(product.key);
  const entry = photo.kind === 'available' ? photo.entry : undefined;
  const approvedPeliomReference = product.key === 'family:peliom-plus-behshad-120' &&
    entry?.visual.ownerVisualApproved === true &&
    entry.visual.sourceProductKey === product.key &&
    entry.visual.sha256 === '0b6282cc5cf767ca625bdc3dedf8bc90fcf4e230abb79fc760412a4e7a8b3ad4';
  // Manufacturer carton, confirmed by its exact Plus SKU and the 140 mL pack.
  const thymexPlusReference = product.key === 'family:thymex-plus-irandarouk-140' &&
    entry?.visual.sourceProductKey === product.key &&
    entry.visual.sha256 === '902a18e46c22e76ab75469521040eec03280f20ffa46eac3f8fcc4267c9cc310';
  // The existing owner-approved front-panel artwork is a family reference only.
  const thymexFamilyReference = product.key === 'family:thymex-irandarouk' &&
    entry?.visual.ownerVisualApproved === true &&
    entry.visual.sourceProductKey === product.key &&
    entry.visual.sha256 === '7adb895772969b8c7143136f83f90fcc7dfd63c06cd3c7d306c83018e0d63b5c';
  const referenceOnly = approvedPeliomReference || thymexPlusReference || thymexFamilyReference;
  const visual = entry && (!entry.representative || referenceOnly) &&
    !entry.visual.identityConflictReferenceOnly && entry.visual.productKey === product.key
    ? entry.visual : undefined;
  const [raw, setRaw] = useState('');
  const [device, setDevice] = useState('');
  const [confirmed, confirm] = useState(false);
  const layout = device ? oralSyringeScaleLayout({...devices[Number(device)], confirmed:true}, raw) : null;
  return <>
    <div className="flex items-start gap-3 rounded-xl border border-[var(--mano-border)] p-3">
      {visual && !photoFailed && <img
        src={normalizedPackshotPath(visual.path, visual.sha256)}
        alt={(referenceOnly ? 'مرجع ظاهر بستهٔ ' : 'تصویر بستهٔ ') + product.name}
        className="aspect-square size-20 shrink-0 rounded-lg bg-white object-contain"
        onError={event => {
          if (!recoverPackshotImage(event.currentTarget, visual.path, visual.sha256)) setPhotoFailed(true);
        }}
      />}
      <div className="min-w-0 break-words">
        <p className="font-bold">{product.name}</p>
        <a className="inline-flex min-h-11 items-center underline"
          href={'#/product-atlas/' + encodeURIComponent(product.key)}>مشخصات همین شربت در اطلس</a>
        {approvedPeliomReference && visual && !photoFailed && <p className="text-xs">مرجع ظاهر بستهٔ ۱۲۰ میلی‌لیتری. غلظت و فرمول را با برچسب بطری تطبیق دهید و مقدار مصرف را از تصویر تعیین نکنید.</p>}
        {thymexPlusReference && visual && !photoFailed && <p className="text-xs">تصویر سازنده برای تیمکس پلاس ۱۴۰ میلی‌لیتری. نام و غلظت را از برچسب همین بطری تطبیق دهید و مقدار مصرف را از تصویر تعیین نکنید.</p>}
        {thymexFamilyReference && visual && !photoFailed && <p className="text-xs">تصویر نمایندهٔ ظاهر تیمکس ساده است. نام، غلظت و حجم کل را با برچسب همین بطری تطبیق دهید. مقدار هر نوبت را از تصویر تعیین نکنید.</p>}
        {product.key === 'family:thymex-irandarouk' && <p className="text-xs">برای تیمکس ساده، بسته‌های ۱۲۰ و ۱۴۰ میلی‌لیتری ثبت شده‌اند. حجم کل بطری را از روی همان بسته تطبیق دهید و در کادر حجم هر نوبت وارد نکنید.</p>}
        {(!visual || photoFailed) && <p className="text-xs">تصویر دقیق این بسته در دسترس نیست.</p>}
      </div>
    </div>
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
    {confirmed && layout && <SyringeScale highlight layout={layout} volume={(layout.ticks.find(tick => tick.selected)!.volumeUl / 1000).toLocaleString('fa-IR')}/>}
  </>;
}

import { useState } from 'react';
import published from '../data/catalog-review/published-product-photos.json';
import catalog from '../data/clinical-rules/unified-product-review.json';
import scope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import review from '../data/clinical-rules/catalog-storage-brand-review.json';
import { buildCarePhotoOptions,filterCarePhotoOptions,findCarePhoto,type CarePhotoBinding } from '../domain/careCardPhotoOptions.ts';

const options=buildCarePhotoOptions(published,catalog,scope,review);
export type {CarePhotoBinding};
export type CarePhotoSelection=CarePhotoBinding & {confirmed:true};
export function selectedCareCardPhoto(body:Record<string,unknown>):CarePhotoSelection|undefined{
  const key=String(body.care_photoKey??'');
  if(!key)return undefined;
  const option=options.find(x=>x.key===key&&x.sha256===body.care_photoHash);
  if(!option||body.care_photoConfirmed!=='on'||String(body.medicine??'').trim()!==option.name||String(body.strength??'').trim()!==option.identity.strength)
    throw Error('نام، غلظت و تطبیق تصویر با بسته واقعی را دوباره بررسی کنید.');
  return {key,sha256:option.sha256,confirmed:true};
}
export function CareCardPhotoSelect(){
  const [key,setKey]=useState('');
  const [query,setQuery]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const [failed,setFailed]=useState('');
  const option=options.find(x=>x.key===key);
  const matches=filterCarePhotoOptions(options,query);
  const visible=option&&!matches.some(x=>x.key===key)?[option,...matches]:matches;
  return <fieldset className="space-y-2 rounded-xl border p-3" data-testid="care-card-photo-select">
    <legend className="font-bold">تصویر بسته دارو (اختیاری)</legend>
    <p className="text-xs">فقط فرآورده‌های دارای مرجع تصویری و اطلاعات هویتی کافی در این فهرست هستند. نبود تصویر مانع صدور کارت نیست.</p>
    <label className="block text-sm">جست‌وجوی نام، ماده مؤثره، شرکت، شکل یا غلظت
      <input type="search" className="mano-input" value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} autoComplete="off" data-testid="care-photo-search"/>
    </label>
    <p role="status" className="text-xs" data-testid="care-photo-result-count">{matches.length.toLocaleString('fa-IR')} نتیجه{option&&!matches.some(x=>x.key===key)?' · انتخاب قبلی حفظ شده است':''}</p>
    {matches.length===0&&<p className="text-xs">مرجع تصویری واجد شرایط مطابق جست‌وجو یافت نشد. می‌توانید بدون عکس ادامه دهید.</p>}
    <label className="block text-sm">انتخاب فرآورده<select className="mano-input" name="care_photoKey" value={key} onChange={e=>{setKey(e.target.value);setConfirmed(false);setFailed('');}}>
      <option value="">بدون عکس</option>{visible.map(x=><option key={x.key} value={x.key}>{x.name} · {x.identity.strength} · {x.identity.form}</option>)}
    </select></label>
    {option&&<>
      <input type="hidden" name="care_photoHash" value={option.sha256}/>
      {failed===option.sha256?<p role="status">تصویر در دسترس نیست؛ گزینه بدون عکس را انتخاب کنید.</p>:<img src={option.path} alt={option.name} width={96} height={96} className="h-24 w-24 object-contain bg-white" referrerPolicy="no-referrer" onError={()=>{setFailed(option.sha256);setConfirmed(false);}}/>}
      <p className="text-xs">{option.identity.manufacturer} · {option.identity.form} · {option.identity.strength} · {option.identity.pack}</p>
      <button type="button" className="mano-btn-outline" disabled={failed===option.sha256} onClick={e=>{
        const form=e.currentTarget.form;
        for(const [name,value] of [['medicine',option.name],['strength',option.identity.strength]]){
          const field=form?.elements.namedItem(name);
          if(field instanceof HTMLInputElement){const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;setter?.call(field,value);field.dispatchEvent(new Event('input',{bubbles:true}));}
        }
        setConfirmed(false);
        for(const name of ['attested','patientReviewed','productReviewed','regimenReviewed','riskReviewed']){
          const field=form?.elements.namedItem(name);if(field instanceof HTMLInputElement)field.checked=false;
        }
      }}>انتقال نام و غلظت به فرم</button>
      <label className="flex items-start gap-2 text-sm"><input name="care_photoConfirmed" type="checkbox" required disabled={failed===option.sha256} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> نام، شکل، غلظت، شرکت و بسته واقعی تحویل‌شده را با این مرجع تطبیق دادم.</label>
      <p className="text-xs">تصویر فقط راهنمای شناخت بسته است؛ مبنای دوز یا تأیید بالینی نیست.</p>
    </>}
  </fieldset>;
}
export function CareCardPackagePhoto({photo,medicine,strength}:{photo?:CarePhotoBinding;medicine:string;strength:string}){
  const [failed,setFailed]=useState('');
  const option=findCarePhoto(options,photo,medicine,strength);
  if(!option||failed===option.sha256)return null;
  return <figure className="m-0 rounded-xl border bg-white p-3" data-testid="care-card-package-photo">
    <img src={option.path} alt={option.name} width={160} height={160} className="mx-auto h-36 w-full object-contain" referrerPolicy="no-referrer" onError={()=>setFailed(option.sha256)}/>
    <figcaption className="text-xs leading-6 text-slate-700">مرجع تصویری بسته · {option.name}. نام و غلظت روی بسته واقعی را پیش از مصرف بررسی کنید؛ تصویر مبنای دستور مصرف نیست.</figcaption>
  </figure>;
}

import { useState } from 'react';
import registry from '../data/catalog-review/care-card-photo-options.json';
import { CareCardPhotoCoverage } from './CareCardPhotoCoverage.tsx';
type PhotoBinding={key:string;sha256:string};
export function CareCardPhotoSelect(){
  const [key,setKey]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const option=registry.entries.find(e=>e.key===key);
  return <fieldset className="space-y-2 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="care-card-photo-select">
    <legend className="font-bold">تصویر بسته دارو (اختیاری)</legend>
    <CareCardPhotoCoverage/>
    <label className="block text-sm">انتخاب دقیق فرآورده<select className="mano-input mt-1" name="care_photoKey" value={key} onChange={e=>{setKey(e.target.value);setConfirmed(false);}}>
      <option value="">بدون عکس</option>{registry.entries.map(e=><option key={e.key} value={e.key}>{e.name}</option>)}
    </select></label>
    {option&&<><img key={option.key} src={option.path} alt={option.name} width={96} height={96} className="h-24 w-24 object-contain" referrerPolicy="no-referrer"/>
    <p className="text-xs leading-6">{option.identity.manufacturer} · {option.identity.form} · {option.identity.strength} · {option.identity.pack}</p>
    <button type="button" className="mano-btn-outline" onClick={e=>{
      const form=e.currentTarget.form;
      for(const [name,value] of [['medicine',option.name],['strength',option.identity.strength]]){
        const input=form?.elements.namedItem(name);
        if(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}
      }
      setConfirmed(false);
      for(const name of ['attested','patientReviewed','productReviewed','regimenReviewed','riskReviewed']){
        const input=form?.elements.namedItem(name);if(input instanceof HTMLInputElement)input.checked=false;
      }
    }}>انتقال نام و غلظت به کارت</button>
    <label className="flex items-start gap-2 text-sm"><input name="care_photoConfirmed" type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>بسته واقعی تحویل‌شده، شکل، غلظت، شرکت و حجم را با این تصویر تطبیق دادم.</label>
    <p className="text-xs">تصویر صرفاً مرجع بصری است و تأیید علمی دارو محسوب نمی‌شود.</p></>}
  </fieldset>;
}
export function selectedCareCardPhoto(body:Record<string,unknown>){
  const key=String(body.care_photoKey??'');
  if(!key)return undefined;
  const option=registry.entries.find(e=>e.key===key);
  if(!option||body.care_photoConfirmed!=='on'||String(body.medicine??'').trim()!==option.name||String(body.strength??'').trim()!==option.identity.strength)
    throw Error('نام، غلظت و تطبیق تصویر با بسته واقعی را بررسی کنید.');
  return {key,confirmed:true};
}
export function CareCardPackagePhoto({photo,medicine,strength}:{photo?:PhotoBinding;medicine:string;strength:string}){
  const [failed,setFailed]=useState('');
  const option=registry.entries.find(e=>e.key===photo?.key&&e.sha256===photo.sha256&&e.name===medicine&&e.identity.strength===strength);
  if(!option||failed===option.sha256)return null;
  return <figure className="m-0 rounded-xl border border-[var(--mano-hairline)] bg-white p-3" data-testid="care-card-package-photo">
    <img src={option.path} alt={option.name} width={160} height={160} className="mx-auto h-36 w-full object-contain" referrerPolicy="no-referrer" onError={()=>setFailed(option.sha256)}/>
    <figcaption className="text-xs leading-6 text-slate-700">{option.kind==='photographic_reference'?'عکس بسته‌بندی':option.kind==='manufacturer_visual'?'تصویر رسمی سازنده':'مرجع تصویری بسته'} · {option.name}. قبل از مصرف نام و غلظت روی بسته خود را بررسی کنید.</figcaption>
  </figure>;
}

import {exactVolumeUl,validateOralSyringe,type OralSyringe} from '../domain/oralSyringe.ts';
import {issuedLiquidDoseDisplay,type IssuedLiquidDose} from '../domain/issuedLiquidDose.ts';

export function OralSyringeGuide({device,dose,instructions}:{device?:OralSyringe;dose?:IssuedLiquidDose;instructions:string}){
  const displayed=issuedLiquidDoseDisplay(dose,instructions);
  const scale=displayed?validateOralSyringe(device,dose?.ml):null;
  const volume=exactVolumeUl(dose?.ml);
  if(!scale||!displayed||volume===null)return null;
  const n=scale.capacityUl/scale.stepUl, target=volume/scale.stepUl;
  const x=(i:number)=>36+248*i/n;
  const number=(ul:number)=>(ul/1000).toLocaleString('fa-IR',{maximumFractionDigits:3,useGrouping:false});
  return <figure className="rounded-xl border bg-white p-3 text-slate-900" data-testid="oral-syringe-guide">
    <figcaption className="font-bold">راهنمای شماتیک سرنگ خوراکی</figcaption>
    <p className="text-sm">ظرفیت: {number(scale.capacityUl)} mL · هر فاصله: {number(scale.stepUl)} mL</p>
    <svg viewBox="0 0 320 118" className="h-auto w-full" role="img" aria-label={'خط حجم تأییدشده '+displayed.ml+' میلی‌لیتر روی درجه‌بندی سرنگ خوراکی'} direction="ltr">
      <path d="M36 40H24V48H8V62H24V70H36" fill="none" stroke="#334155" strokeWidth="2"/>
      <rect x="36" y="31" width="248" height="48" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="2"/>
      <path d="M284 25V85M284 55H306M306 43V67" fill="none" stroke="#334155" strokeWidth="3"/>
      {Array.from({length:n+1},(_,i)=><line key={i} x1={x(i)} x2={x(i)} y1="31" y2={i===target?69:i===0||i===n?51:43} stroke={i===target?'#087f5b':'#475569'} strokeWidth={i===target?3:1.2}/>)}
      <path d={'M'+x(target)+' 9V25'} stroke="#087f5b" strokeWidth="2"/>
      <path d={'M'+(x(target)-4)+' 20L'+x(target)+' 26L'+(x(target)+4)+' 20'} fill="none" stroke="#087f5b" strokeWidth="2"/>
      <text x="36" y="99" textAnchor="start" fontSize="11" fill="#334155">0</text>
      <text x="284" y="99" textAnchor="end" fontSize="11" fill="#334155">{scale.capacityUl/1000} mL</text>
      <text x="160" y="16" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#087f5b">{volume/1000} mL</text>
    </svg>
    <p className="text-xs leading-6">خط سبز فقط درجه متناظر با حجم ثبت‌شده است؛ تصویر اندازه واقعی یا آموزش موقعیت پیستون نیست. شیوه خواندن وسیله واقعی را از داروساز بپرسید. اگر وسیله یا درجات متفاوت است، از این تصویر استفاده نکنید.</p>
  </figure>;
}

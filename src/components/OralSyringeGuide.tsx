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
    <p className="font-bold">حجم ثبت‌شده هر نوبت: <bdi>{displayed.ml} mL</bdi></p>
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
    </svg>
    <p className="text-xs leading-6">خط سبز فقط درجه متناظر با حجم ثبت‌شده است؛ تصویر اندازه واقعی یا آموزش موقعیت پیستون نیست. شیوه خواندن وسیله واقعی را از داروساز بپرسید. اگر وسیله یا درجات متفاوت است، از این تصویر استفاده نکنید.</p>
  </figure>;
}

/** Educational unit explanation only: never suggest a new dose or a household spoon. */
export function OralVolumeUnitsGuide(){
  return <details className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-7" data-testid="oral-volume-units-guide">
    <summary className="cursor-pointer font-bold">راهنمای قاشق مدرج، قطره و واحد حجم</summary>
    <p className="mt-2">واحد اصلی دستور دارو میلی‌لیتر (mL) است. یک سی‌سی (cc) همان یک میلی‌لیتر است.</p>
    <p className="text-xs">اعداد زیر فقط نمونه درجه‌های حک‌شده روی ابزار مدرج دارویی هستند، نه مقدار پیشنهادی برای این دارو.</p>
    <div className="mt-2 grid grid-cols-3 gap-2">
      {['۲٫۵','۵','۷٫۵'].map(value=><div key={value} className="min-w-0 rounded-lg border p-2 text-center" data-testid="volume-unit-example">
        <svg viewBox="0 0 64 36" className="mx-auto h-9 w-16 max-w-full" aria-hidden="true" focusable="false">
          <path d="M5 18C5 5 26 5 30 18C26 31 5 31 5 18ZM30 18H59" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          <path d="M10 18H25" stroke="currentColor" strokeWidth="2" strokeDasharray="2 2"/>
        </svg>
        <p className="font-bold"><bdi>{value} mL</bdi></p>
        <p className="text-xs"><bdi>{value} cc</bdi></p>
      </div>)}
    </div>
    <p className="mt-2 font-semibold">قاشق خانگی چای‌خوری، مرباخوری و غذاخوری حجم ثابتی ندارد؛ با آن دارو اندازه نگیرید.</p>
    <p>برای حجم ثبت‌شده فقط از سرنگ خوراکی یا ابزار مدرج متناسب با همان دارو که داروساز تأیید کرده است استفاده کنید.</p>
    <p className="mt-2" data-testid="product-specific-drop-note"><strong>قطره:</strong> تعداد قطره در هر میلی‌لیتر ثابت نیست و به فرآورده و قطره‌چکان آن بستگی دارد. اگر دستور برحسب قطره است، فقط تعداد تأییدشده برای همان فرآورده و وسیله را به کار ببرید؛ مانو تبدیل خودکار انجام نمی‌دهد.</p>
  </details>;
}

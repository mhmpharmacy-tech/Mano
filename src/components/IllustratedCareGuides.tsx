import { useState } from 'react';

type Motif = 'wash'|'check'|'inhaler'|'breath'|'puff'|'spacer'|'mask'|'maskedPuff'|'rinse'|'dropper'|'nose'|'wipe'|'spray'|'diaper'|'water'|'dry'|'barrier'|'warning'|'eyeDrops'|'eyeClose'|'eyeOintment';
type Step = { title: string; text: string; art: Motif };
type Guide = { id: string; title: string; note: string; steps: Step[]; sources: {title:string; url:string}[] };

export const ILLUSTRATED_CARE_GUIDES: Guide[] = [
  {
    id:'inhaler', title:'اسپری استنشاقی', note:'این مراحل برای اسپری فشاری دهانی است. اسپری پودری و دستگاه‌های دیگر روش متفاوتی دارند. برای کودک خردسال درباره دمیار با داروساز مشورت کنید.',
    steps:[
      {title:'بررسی وسیله',text:'نام دارو و دستور نسخه را بررسی کنید. درپوش را بردارید و دهانه را نگاه کنید. آماده‌سازی و تکان‌دادن را طبق بروشور انجام دهید.',art:'inhaler'},
      {title:'بازدم',text:'اگر کودک توانایی دارد، پیش از پاف به‌آرامی و دور از دهانه بازدم کند.',art:'breath'},
      {title:'دم و پاف',text:'لب‌ها دور دهانه بسته شوند. هم‌زمان با یک پاف، کودک به‌آرامی و عمیق نفس بکشد.',art:'puff'},
      {title:'پس از مصرف',text:'اگر توانایی دارد، نفس را تا حد راحت نگه دارد. پس از کورتون استنشاقی دهان را آبکشی کند و آب را بیرون بریزد.',art:'rinse'},
    ], sources:[{title:'MedlinePlus · اسپری فشاری',url:'https://www.medlineplus.gov/druginfo/meds/a601172.html'}],
  },
  {
    id:'spacer', title:'دمیار و ماسک کودک', note:'دمیار باید با اسپری سازگار باشد. کودک را تا حد امکان راست بنشانید. تعداد نفس‌ها و آماده‌سازی دستگاه را از دستور همان وسیله و داروساز بگیرید. برای پاف بعدی مراحل را جداگانه تکرار کنید.',
    steps:[
      {title:'اتصال',text:'درپوش‌ها را بررسی کنید و اسپری سازگار را به دمیار وصل کنید.',art:'spacer'},
      {title:'قرار دادن ماسک',text:'ماسک مناسب سن را بدون فشار آزاردهنده روی بینی و دهان بگذارید تا هوا نشت نکند.',art:'mask'},
      {title:'یک پاف',text:'یک پاف تجویزشده داخل محفظه بزنید و اجازه دهید کودک مطابق دستور دمیار آرام نفس بکشد. هر پاف جداگانه است.',art:'maskedPuff'},
      {title:'پایان',text:'ماسک را بردارید. پس از کورتون، در صورت توانایی دهان را آبکشی و آب را بیرون بریزید و پوست صورت را پاک کنید.',art:'rinse'},
    ], sources:[{title:'CHOP · دمیار و ماسک',url:'https://www.chop.edu/health-resources/how-use-metered-dose-inhaler-spacer-and-mask'}],
  },
  {
    id:'eye-care', title:'قطره و پماد چشم', note:'فقط فرآورده مخصوص چشم را مطابق نسخه استفاده کنید. تاریخ انقضا، مدت مصرف پس از باز شدن و شرایط نگهداری را روی بسته بررسی کنید.',
    steps:[
      {title:'آماده‌سازی',text:'دست‌ها را بشویید. نام دارو و چشم مورد نظر را بررسی کنید. اگر کودک لنز دارد، درباره خارج کردن آن از پزشک یا داروساز بپرسید.',art:'wash'},
      {title:'چکاندن قطره',text:'سر کودک را راحت به عقب متمایل کنید. پلک پایین را آرام پایین بکشید و مقدار تجویزشده را در فضای داخل پلک بچکانید. نوک قطره‌چکان به چشم، مژه یا پوست نخورد.',art:'eyeDrops'},
      {title:'بستن چشم',text:'کودک چشم را آرام ببندد و نمالد. در صورت توصیه پزشک، کنار داخلی چشم نزدیک بینی را به‌آرامی و طبق دستور فشار دهید.',art:'eyeClose'},
      {title:'اگر پماد هم تجویز شده',text:'در مصرف هم‌زمان، ابتدا قطره را بچکانید و دست‌کم ۵ دقیقه صبر کنید. سپس مقدار تجویزشده پماد چشمی را در فضای پلک پایین بگذارید، بدون تماس نوک تیوپ. تاری دید کوتاه‌مدت ممکن است رخ دهد.',art:'eyeOintment'},
    ], sources:[{title:'Moorfields · قطره چشم',url:'https://www.moorfields.nhs.uk/for-patients/information-hub/how-to-use-your-eye-drops'},{title:'CUH · مراقبت چشم کودک',url:'https://www.cuh.nhs.uk/patient-information/eye-care-for-your-child/'}],
  },
  {
    id:'nasal-drops', title:'قطره بینی', note:'سالین استریل با قطره دارویی فرق دارد. در شیرخوار فقط فرآورده و مقدار مناسب سن را به کار ببرید.',
    steps:[
      {title:'آماده‌سازی',text:'دست‌ها را بشویید و نام و تاریخ فرآورده مخصوص بینی را بررسی کنید.',art:'wash'},
      {title:'وضعیت کودک',text:'برای شیرخوار بیدار، سر و گردن را در وضعیت راحت و ایمن حمایت کنید. دستور فرآورده را دنبال کنید.',art:'nose'},
      {title:'چکاندن',text:'قطره را طبق دستور در ورودی سوراخ بینی بچکانید. نوک ظرف را داخل بینی نبرید و به پوست نزنید.',art:'dropper'},
      {title:'پاک کردن',text:'ترشحات بیرونی را آرام پاک کنید. در صورت نیاز درباره مکش ملایم با پزشک یا داروساز مشورت کنید.',art:'wipe'},
    ], sources:[{title:'HealthyChildren · گرفتگی بینی شیرخوار',url:'https://www.healthychildren.org/English/tips-tools/ask-the-pediatrician/Pages/my-baby-has-a-stuffy-nose-how-can-i-help-them-sleep-safely.aspx'}],
  },
  {
    id:'nasal-spray', title:'اسپری بینی', note:'اسپری دارویی و سالین کاربرد یکسان ندارند. اسپری ضداحتقان را بدون نظر پزشک برای کودک خردسال استفاده نکنید.',
    steps:[
      {title:'آماده‌سازی',text:'دست‌ها را بشویید. در صورت توانایی، کودک بینی را ملایم تمیز کند. افشانه را طبق بروشور آماده کنید.',art:'wash'},
      {title:'وضعیت سر',text:'کودک بنشیند و سر را کمی رو به جلو نگه دارد.',art:'nose'},
      {title:'پاشش',text:'نازل را اندکی وارد ورودی بینی کنید و به سمت گوش همان طرف، دور از تیغه وسط، بگیرید. دست مخالف کمک می‌کند. هنگام پاشش آرام نفس بکشید و محکم بالا نکشید.',art:'spray'},
      {title:'تمیز کردن',text:'نازل را طبق دستور پاک کنید، درپوش را بگذارید و بطری را مشترک استفاده نکنید.',art:'wipe'},
    ], sources:[{title:'NHS · روش اسپری بینی',url:'https://northkerriereastpcn.nhs.uk/pcn-services/pcn-service-information/pharmacy-team/how-to-use-nasal-sprays'}],
  },
  {
    id:'diaper', title:'تعویض پوشک و مراقبت پوست', note:'در محل تعویض همیشه یک دست روی کودک نگه دارید. پوشک را زود عوض کنید و پوست را نسایید.',
    steps:[
      {title:'آماده کردن',text:'پوشک تمیز، آب ولرم و پارچه نرم را پیش از شروع آماده کنید. کودک را روی سطح امن بگذارید.',art:'diaper'},
      {title:'پاک‌سازی',text:'پوشک را باز کنید و پوست را با آب ولرم آرام تمیز کنید. در نوزاد دختر از جلو به عقب پاک کنید.',art:'water'},
      {title:'خشک کردن',text:'با ضربه‌های آرام خشک کنید و اگر محیط امن است، کمی هوا بخورد. پوست ملتهب را نسایید.',art:'dry'},
      {title:'محافظت',text:'در صورت التهاب خفیف، کرم محافظ ساده مانند زینک اکساید یا وازلین را روی پوست بیرونی بزنید و پوشک تمیز ببندید.',art:'barrier'},
    ], sources:[{title:'NHS · التهاب پوشک',url:'https://www.nhs.uk/baby/caring-for-a-newborn/nappy-rash/'}],
  },
];

export const DIAPER_SITUATIONS = [
  ['فقط ادرار','پوشک خیس را تعویض کنید. اگر پوست تمیز است، پاک‌سازی شدید لازم نیست.'],
  ['مدفوع یا اسهال','سریع تعویض کنید و آلودگی را با آب ولرم آرام پاک کنید. به تعداد پوشک خیس و نشانه‌های کم‌آبی توجه کنید.'],
  ['قرمزی خفیف','تعویض مکرر، خشک‌کردن ملایم و کرم محافظ ساده کمک می‌کند. از محصولات عطردار و پودر تالک پرهیز کنید.'],
  ['قرمزی در چین‌ها یا دانه‌های اطراف','ممکن است عفونت قارچی مطرح باشد. برای تشخیص و انتخاب درمان با پزشک یا داروساز مشورت کنید. خودسرانه کرم کورتونی نزنید.'],
  ['قرمزی شدید یا زخم','در صورت تب، تاول، ترشح، گسترش قرمزی یا بدحالی سریع با پزشک تماس بگیرید. تب ۳۸ درجه یا بالاتر در شیرخوار زیر ۳ ماه نیازمند ارزیابی فوری است. اگر طی ۲ تا ۳ روز بهتر نشد نیز پیگیری کنید.'],
];

function SituationIllustration({situation}:{situation:number}) {
  return <svg viewBox="0 0 140 88" aria-hidden="true" className="w-full rounded-xl" stroke="#205b5b" strokeWidth="2.5" strokeLinejoin="round">
    <rect width="140" height="88" rx="12" fill="#eff8f5" stroke="none"/>
    <path d="M26 23q42 12 82 0l-7 32Q86 76 67 76 45 75 32 55z" fill="#d1eee5"/>
    <path d="M29 35l20 5m56-5-20 5" fill="none"/>
    {situation===0&&<path d="M68 34q-13 17 0 20 13-3 0-20z" fill="#69bed7" stroke="#267f9b"/>}
    {situation===1&&<g fill="#b89564" stroke="#86683e"><circle cx="56" cy="49" r="5"/><circle cx="69" cy="55" r="6"/><circle cx="82" cy="47" r="4"/></g>}
    {situation===2&&<g fill="#ed927e" stroke="none"><ellipse cx="62" cy="51" rx="10" ry="6"/><ellipse cx="82" cy="49" rx="7" ry="5"/></g>}
    {situation===3&&<g fill="#ed927e" stroke="#b35d4c"><ellipse cx="68" cy="51" rx="14" ry="8"/><circle cx="48" cy="42" r="3"/><circle cx="87" cy="44" r="3"/><circle cx="88" cy="61" r="3"/></g>}
    {situation===4&&<g><path d="M104 9l17 29H88z" fill="#ffe2bf" stroke="#ad5529"/><path d="M104 18v10m0 4v2" stroke="#ad5529" strokeWidth="3"/></g>}
  </svg>;
}

function Illustration({art}:{art:Motif}) {
  const inhaler=<g><path d="M28 22h23v44h21v18H25V38h3z" fill="#6bc3b4"/><rect x="32" y="10" width="15" height="13" rx="3" fill="#d9e8ed"/></g>;
  const chamber=<g><rect x="70" y="43" width="75" height="33" rx="12" fill="#c5e7eb"/><path d="M145 49q12-2 23-14v50q-11-12-23-14z" fill="#f7dfc7"/></g>;
  const nose=<g><path d="M94 17q-6 25-19 41q-4 9 10 11l15 1q9-1 11-8" fill="#f7dfc7"/><path d="M90 67q6-7 13-2" fill="none"/></g>;
  const drop=<g><path d="M0-10Q-10 3 0 8Q10 3 0-10" fill="#58b8ce"/></g>;
  const spray=<g><rect x="24" y="48" width="33" height="35" rx="6" fill="#b4e1d8"/><path d="M34 48V30h13v18M27 32h28M38 30V17h5v13" fill="white"/></g>;
  const diaper=<path d="M20 27q29 11 58 0l-5 34q-12 24-24 25Q35 83 25 61z" fill="#e1f2ed"/>;
  return <svg viewBox="0 0 180 100" aria-hidden="true" className="w-full rounded-xl" fill="none" stroke="#205b5b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="180" height="100" rx="12" fill="#eff8f5" stroke="none"/>
    {art==='inhaler'&&<g transform="translate(39 0)">{inhaler}<path d="M118 38l5 5 10-12" stroke="#087d70"/></g>}
    {art==='breath'&&<g><path d="M76 15q-18 8-16 22l-7 11 11 4q-1 16 15 22l8 10" fill="#f7dfc7"/><path d="M55 50H25m0 0 7-6m-7 6 7 6" stroke="#178d99"/></g>}
    {art==='puff'&&<><path d="M129 12q-20 5-21 22l-11 14 13 5-3 8 2 6-3 4q1 15 19 20l6 7" fill="#f7dfc7"/><path d="M113 39q6-4 11-1" fill="none"/><path d="M35 23h25v39h25v12h24v15H33V37h2z" fill="#6bc3b4"/><rect x="40" y="12" width="16" height="13" rx="3" fill="#d9e8ed"/><path d="M48 5v5m-4-4 4 4 4-4" stroke="#168479"/></>}
    {art==='spacer'&&<g transform="translate(4 0)">{inhaler}{chamber}</g>}
    {(art==='mask'||art==='maskedPuff')&&<g>{inhaler}{chamber}<path d="M170 12q-8 5-9 18l-2 8 5 4q-4 8-3 14l4 9q-1 14 12 22" fill="#f7dfc7"/><path d="M166 34q-9 13-3 31" stroke="#168479" strokeWidth="3"/></g>}
    {art==='maskedPuff'&&<g stroke="#168479" strokeWidth="3"><path d="M76 58h53" strokeDasharray="3 5"/><path d="M40 8v8m-5-4 5 4 5-4"/></g>}
    {art==='rinse'&&<g><path d="M29 35h36l-4 46H34z" fill="white"/><path d="M33 55h29l-2 23H35z" fill="#9bd4e6"/><path d="M107 25q-14 6-14 20l-6 10 11 4q0 14 15 20" fill="#f7dfc7"/></g>}
    {art==='wash'&&<g><path d="M28 23h40v10H43v11H32V29H28z" fill="#bedbdc"/><path d="M35 50v9m8-9v9m8-9v9" stroke="#1596b0"/><path d="M23 71q25-13 43-6l22 10q-15 12-37 9z" fill="#f7dfc7"/></g>}
    {art==='nose'&&<g transform="translate(13 5)">{nose}</g>}
    {art==='dropper'&&<g>
      {/* Reclined profile with the nostril facing upward. */}
      <path d="M22 84Q15 54 41 36Q57 25 75 32L88 37Q95 34 100 40Q104 45 96 49L88 52Q92 56 88 60Q87 67 79 71L65 84Z" fill="#f7dfc7"/>
      <path d="M68 41q5-4 10 0M84 60q3 1 5-1" fill="none"/>
      <ellipse cx="95" cy="43" rx="3.5" ry="2.5" fill="#a77766"/>
      <rect x="83" y="2" width="24" height="13" rx="5" fill="#b4e1d8"/>
      <path d="M86 15h18l-7 5-2 2-2-2z" fill="white"/>
      <g transform="translate(95 29) scale(.45)">{drop}</g>
    </g>}
    {art==='spray'&&<g>
      <path d="M93 16q-5 22-16 40q-6 15 10 19l16-5 17 5q16-4 10-19-10-18-15-40" fill="#f7dfc7"/>
      <path d="M103 34v36" stroke="#a77766"/>
      <ellipse cx="88" cy="64" rx="6" ry="4" fill="#b98977"/>
      <ellipse cx="119" cy="64" rx="6" ry="4" fill="#b98977"/>
      <g transform="translate(75 71) rotate(38) scale(.55) translate(-38 -48)">{spray}</g>
      <path d="M83 59l-7-13m0 0 0 6m0-6 6 3" stroke="#168479"/>
    </g>}
    {(art==='eyeDrops'||art==='eyeClose'||art==='eyeOintment')&&<g>
      <path d="M38 58Q62 34 91 35Q120 34 145 58Q120 81 91 81Q62 81 38 58Z" fill="white"/>
      {art!=='eyeClose'&&<><circle cx="91" cy="58" r="13" fill="#b4e1d8"/><circle cx="91" cy="58" r="5" fill="#205b5b"/></>}
      {art==='eyeClose'&&<path d="M44 58Q91 73 140 58" stroke="#205b5b" strokeWidth="3"/>}
      {art==='eyeDrops'&&<g><path d="M81 3h20v14l-10 9-10-9z" fill="#b4e1d8"/><g transform="translate(91 29) scale(.45)">{drop}</g></g>}
      {art==='eyeOintment'&&<g><path d="M29 19l26-8 14 19-25 11z" fill="#b4e1d8"/><path d="M64 28l9 5-6 3-5-3z" fill="white"/><path d="M75 70q17 8 32 0" stroke="#dda655" strokeWidth="4"/></g>}
      {art==='eyeClose'&&<path d="M145 51l-7 5m0 0 2-5m-2 5 5 1" stroke="#168479"/>}
    </g>}
    {art==='wipe'&&<g><g transform="translate(10 4)">{nose}</g><path d="M103 65l26-22 22 24-27 18z" fill="white"/></g>}
    {art==='diaper'&&<g transform="translate(45 0)">{diaper}<path d="M26 39l15 5m32-5-15 5" stroke="#168479"/></g>}
    {art==='water'&&<g transform="translate(45 7)"><g transform="translate(30 35)">{drop}</g><g transform="translate(49 44) scale(.75)">{drop}</g><path d="M0 65q28-13 58 0" stroke="#1596b0"/></g>}
    {art==='dry'&&<g><path d="M42 35l55-11 29 39-53 18z" fill="white"/><path d="M53 42l30 28 31-9" stroke="#82bfb1"/></g>}
    {art==='barrier'&&<><g transform="translate(8 0)">{diaper}</g><path d="M112 26h32l-4 44h-24z" fill="#b4e1d8"/><rect x="116" y="70" width="24" height="9" rx="3" fill="white"/></>}
  </svg>;
}

export function IllustratedCareGuides({onlyDiaper=false}:{onlyDiaper?:boolean}) {
  const [selected,setSelected]=useState(onlyDiaper?'diaper':'inhaler');
  const guide=ILLUSTRATED_CARE_GUIDES.find(g=>g.id===selected) ?? ILLUSTRATED_CARE_GUIDES[0];
  return <section dir="rtl" className="mano-sheet-section space-y-4" aria-label="راهنمای تصویری مراقبت">
    <h2 className="font-display-fa text-lg font-extrabold text-[var(--mano-ink)]">آموزش تصویری برای والدین</h2>
    {!onlyDiaper&&<div className="flex flex-wrap gap-2" aria-label="انتخاب راهنما">{ILLUSTRATED_CARE_GUIDES.map(g=><button key={g.id} type="button" aria-pressed={selected===g.id} className={selected===g.id?'mano-btn-primary min-h-11':'mano-btn-outline min-h-11'} onClick={()=>setSelected(g.id)}>{g.title}</button>)}</div>}
    <h3 className="font-bold text-[var(--mano-ink)]">{guide.title}</h3>
    <p className="rounded-xl bg-[var(--mano-primary-soft)] p-3 text-sm leading-7">{guide.note}</p>
    <ol className="grid gap-3 sm:grid-cols-2">{guide.steps.map((step,i)=><li key={step.title} className="space-y-2 rounded-2xl border border-[var(--mano-border)] p-3">
      <Illustration art={step.art}/><h4 className="font-bold text-[var(--mano-primary)]">{(i+1).toLocaleString('fa-IR')}. {step.title}</h4><p className="text-sm leading-7">{step.text}</p>
    </li>)}</ol>
    {guide.id==='diaper'&&<div className="space-y-2">{DIAPER_SITUATIONS.map(([title,text],i)=><details key={title} className="rounded-xl border border-[var(--mano-border)] p-3"><summary className="cursor-pointer font-bold">{title}</summary><div className="mt-3 grid items-center gap-3 sm:grid-cols-[120px_1fr]"><SituationIllustration situation={i}/><p className="text-sm leading-7">{text}</p></div></details>)}</div>}
    <p className="text-xs text-[var(--mano-muted)]">تصاویر شماتیک‌اند و جای آموزش حضوری یا دستور اختصاصی فرآورده را نمی‌گیرند.</p>
    <div className="flex flex-wrap gap-3">{guide.sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-sm text-[var(--mano-primary)] underline">{s.title}</a>)}</div>
  </section>;
}

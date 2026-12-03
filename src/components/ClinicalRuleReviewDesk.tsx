import {pharmacotherapyKbData, searchPharmacotherapyKb, buildPharmacotherapyReviewSheetText, PHARMACOTHERAPY_UNKNOWN_FA} from '../domain/pharmacotherapyKb.ts';
import {UnifiedProductReviewDesk} from './UnifiedProductReviewDesk.tsx';
import {FamilyCareProductIntake} from './FamilyCareIntake.tsx';
import {IranProductEvidenceDesk} from './IranProductEvidenceDesk.tsx';
import {useState} from 'react';
import {CounselingReviewDesk} from './CounselingReviewDesk.tsx';
import {AntibioticLabelDesk} from './AntibioticLabelDesk.tsx';
import {G6pdReviewDesk} from './G6pdReviewDesk.tsx';
import {CoughReviewDesk} from './CoughReviewDesk.tsx';
import {NeonatalDropsReviewDesk} from './NeonatalDropsReviewDesk.tsx';
import {SupplementCompareDesk} from './SupplementCompareDesk.tsx';
import {clinicalReviewWorksheet, buildClinicalReviewWorksheetText} from '../domain/clinicalRuleReview.ts';

export function ClinicalRuleReviewDesk() {
  const desk = clinicalReviewWorksheet();
  const [selected,setSelected] = useState('');
  const [notice,setNotice] = useState('');
  const rule = desk?.rules.find(r=>r.id===selected);
  const worksheet = rule ? buildClinicalReviewWorksheetText(rule.id) : null;
  return <section aria-labelledby="clinical-desk-heading" data-testid="clinical-rule-review-desk" className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 id="clinical-desk-heading" className="font-display-fa text-base font-extrabold">میز بازبینی علمی قواعد</h3>
      <span className="text-xs text-[#476260] dark:text-[#A4BEB9]">فقط آماده‌سازی مستندات</span>
    </div>
    {!desk ? <p role="alert" className="text-sm">رجیستر معتبر نیست؛ بازبینی متوقف است.</p> : <>
      <p className="text-xs leading-6">نسخه <span dir="ltr">{desk.revision}</span> · {desk.rules.length} قاعده در انتظار بررسی · صفر قاعده جدید فعال</p>
      <p className="text-xs leading-6">این پرونده‌ها برای بررسی منابع هستند، نه تأیید درمان یا ارسال پاسخ به خانواده. هیچ اطلاعات بیمار یا امضای رسمی ثبت نمی‌شود.</p>
      <label className="block text-xs font-bold">قاعده مورد بررسی
        <select value={selected} onChange={e=>{setSelected(e.target.value);setNotice('');}} className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white p-2 text-sm dark:border-[#264148] dark:bg-[#192F34]">
          <option value="">انتخاب قاعده</option>{desk.rules.map(r=><option key={r.id} value={r.id}>{r.titleFa}</option>)}
        </select>
      </label>
      {rule && <div className="space-y-3 rounded-xl bg-[#F1F7F5] p-3 text-xs leading-6 dark:bg-[#192F34]">
        <h4 className="font-bold">{rule.titleFa}</h4>
        <p className="font-bold">اطلاعات لازم</p>
        <p>{rule.inputsFa.join('، ')}</p>
        <p className="font-bold">منابع پیشنهادی (نیازمند تطبیق نسخه)</p>
        {rule.sources.map(s=><p key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words underline" dir="ltr">{s.publisher}</a><span dir="ltr"> — {s.locator}</span></p>)}
        <p className="font-bold">شروط باقی‌مانده</p>
        <ul className="list-disc space-y-1 pr-4">{rule.gapsFa.map(g=><li key={g}>{g}</li>)}</ul>
        <details><summary className="min-h-[44px] cursor-pointer font-bold">مشاهده برگه بازبینی قابل کپی</summary>
          <pre className="whitespace-pre-wrap break-words font-sans text-xs" dir="rtl">{worksheet}</pre>
        </details>
        <button type="button" className="min-h-[44px] rounded-lg border border-[#E5E0D5] px-3 font-bold dark:border-[#264148]" onClick={async()=>{try{if(!worksheet) return;await navigator.clipboard.writeText(worksheet);setNotice('پیش‌نویس کپی شد؛ هیچ تأییدی ثبت نشده است.');}catch{setNotice('کپی خودکار ممکن نیست؛ متن برگه را دستی انتخاب کنید.');}}}>کپی پیش‌نویس بازبینی</button>
        <p role="status">{notice}</p>
      </div>}
    </>}
    <G6pdReviewDesk />
    <CoughReviewDesk />
    <NeonatalDropsReviewDesk />
    <SupplementCompareDesk />
    <AntibioticLabelDesk />
    <CounselingReviewDesk />
    <UnifiedProductReviewDesk />
    <IranProductEvidenceDesk />
    <FamilyCareProductIntake />
    <PharmacotherapyReferenceReview />
  </section>;
}

function PharmacotherapyReferenceReview(){
  const data=pharmacotherapyKbData();
  const [query,setQuery]=useState('');
  const [selectedId,setSelectedId]=useState('');
  if(!data)return <p role="alert">بانک فارماکوتراپی معتبر نیست؛ بازبینی متوقف شد.</p>;
  const entries=searchPharmacotherapyKb(query,data);
  const selected=entries.find(e=>e.id===selectedId);
  const sheet=selected?buildPharmacotherapyReviewSheetText(selected.id,data):null;
  return <section className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]" aria-label="بازبینی فارماکوتراپی اطفال" data-testid="pharmacotherapy-reference-review">
    <h4 className="font-bold">بانک فارماکوتراپی اطفال — پیش‌نویس تخصصی</h4>
    <p className="text-xs font-bold">فقط بازبینی داروساز؛ تأیید بالینی مستقل نشده است. نه دستور درمان، نه محاسبه دوز بیمار و نه انتشار برای خانواده.</p>
    <p className="text-xs">نسخه <bdi>{data.revision}</bdi> · {data.entries.length} رکورد در انتظار بازبینی</p>
    {data.limitationsFa.map((note,i)=><p key={i} className="text-xs">{note}</p>)}
    <label className="block text-xs font-bold">جستجوی ژنریک یا دسته دارویی
      <input value={query} onChange={e=>{setQuery(e.target.value);setSelectedId('');}} className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E0D5] bg-transparent p-2" />
    </label>
    {!entries.length?<p role="status">{PHARMACOTHERAPY_UNKNOWN_FA}</p>:<label className="block text-xs font-bold">انتخاب پرونده علمی
      <select value={selected?.id??''} onChange={e=>setSelectedId(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E0D5] bg-transparent p-2">
        <option value="">انتخاب کنید</option>{entries.map(e=><option key={e.id} value={e.id}>{e.genericNameFa} — {e.genericName}</option>)}
      </select>
    </label>}
    {selected&&sheet&&<article className="space-y-2" data-testid="pharmacotherapy-draft-sheet">
      <p className="text-xs font-bold">نیازمند بازبینی بالینی — انتشار غیرمجاز</p>
      <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-6" dir="rtl">{sheet}</pre>
      <p className="text-xs">ارجاع ثبت‌شده در پیش‌نویس؛ اعتبارسنجی مستقل نشده است.</p>
      <a href={selected.evidenceSource.url} target="_blank" rel="noopener noreferrer" className="break-all text-xs underline" dir="ltr">{selected.evidenceSource.publisher} — {selected.evidenceSource.section}</a>
    </article>}
    <p className="text-xs">ثبت امضا، خروجی برای خانواده و بررسی اجرایی نسخه در این مرحله فعال نیست.</p>
  </section>;
}

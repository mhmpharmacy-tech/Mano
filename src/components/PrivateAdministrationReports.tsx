import type { FormEvent } from 'react';

export type AdministrationReport = { id:string; kind:'reported'|'correction'; at:string };
type Props = { reports: AdministrationReport[]; historical:boolean; onSubmit?:(event:FormEvent<HTMLFormElement>)=>void };
const iranTime=new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'medium',timeZone:'Asia/Tehran'});

export function PrivateAdministrationReports({reports,historical,onSubmit}:Props){
  const latest=reports[0];
  const format=(at:string)=><time dateTime={at}>{iranTime.format(new Date(at))} (به وقت ایران)</time>;
  return <section dir="rtl" aria-label="سابقه گزارش مصرف" data-testid="private-administration-reports"
    className="min-w-0 space-y-3 rounded-xl border border-[#DCE7E1] p-4 text-sm leading-7 dark:border-[#23344D]">
    <h5 className="text-base font-bold">آخرین گزارش خانواده برای این کارت</h5>
    {historical && <p className="font-medium">سابقه قبلی؛ ثبت جدید در این کارت فعال نیست.</p>}
    <div className="space-y-1 border-s-2 border-[#518773] ps-3">
      {latest ? <>
        <p data-testid="latest-administration" className="font-bold">{latest.kind==='reported'?'خانواده مصرف را گزارش کرده است':'آخرین گزارش با ثبت اصلاحی مشخص شده است'}</p>
        <p>زمان ثبت گزارش: {format(latest.at)}</p>
      </> : <p data-testid="latest-administration">هنوز گزارشی برای این کارت ثبت نشده است.</p>}
      <p>این زمان، زمان دریافت گزارش است و مصرف واقعی را تأیید نمی‌کند. نبود گزارش به معنی داده نشدن دارو نیست.</p>
    </div>
    {onSubmit && <>
      <details className="space-y-2">
        <summary className="min-h-11 cursor-pointer rounded-xl border border-current px-3 py-2 font-bold">ثبت گزارشی از مصرف انجام‌شده</summary>
        <form onSubmit={onSubmit} className="space-y-3">
          <p>فقط اگر داروی همین کارت را همین حالا داده‌اید و مطمئن هستید، گزارش را ثبت کنید. اگر کارت چند دارو دارد یا مطمئن نیستید، ابتدا با مراقب دیگر یا داروساز هماهنگ شوید.</p>
          <input type="hidden" name="previousId" value={latest?.id??''}/>
          <input type="hidden" name="kind" value="reported"/>
          <label className="flex min-h-11 items-start gap-2"><input className="mt-2 size-5 shrink-0" type="checkbox" name="confirmed" required/> مصرف انجام شده و این ثبت مربوط به همین کارت است.</label>
          <button className="min-h-11 w-full rounded-xl border border-current px-3 font-bold">ثبت گزارش مصرف انجام‌شده</button>
        </form>
      </details>
      {latest?.kind==='reported' && <details className="space-y-2">
        <summary className="min-h-11 cursor-pointer py-2 underline">آخرین ثبت اشتباه بود</summary>
        <form onSubmit={onSubmit} className="space-y-3">
          <p>اصلاح گزارش به معنی برگرداندن مصرف دارو یا مجوز مصرف دوباره نیست. اگر درباره مقدار واقعی شک دارید، با داروساز تماس بگیرید.</p>
          <input type="hidden" name="previousId" value={latest.id}/>
          <input type="hidden" name="kind" value="correction"/>
          <label className="flex min-h-11 items-start gap-2"><input className="mt-2 size-5 shrink-0" type="checkbox" name="confirmed" required/> فقط ثبت گزارش قبلی را اصلاح می‌کنم.</label>
          <button className="min-h-11 w-full rounded-xl border border-current px-3 font-bold">ثبت اصلاح گزارش</button>
        </form>
      </details>}
    </>}
    {reports.length>0 && <details className="space-y-2">
      <summary className="min-h-11 cursor-pointer py-2">مشاهده حداکثر ۸ ثبت اخیر همین کارت</summary>
      <ol className="space-y-2">{reports.map(r=><li className="break-words border-b pb-2" key={r.id}>
        {r.kind==='reported'?'گزارش مصرف':'ثبت اصلاحی'} · {format(r.at)}
      </li>)}</ol>
    </details>}
    <p>مانو زمان نوبت بعدی یا مجاز بودن مصرف را از این گزارش‌ها تعیین نمی‌کند. گزارش‌های کارت‌های دیگر در این بخش محاسبه نمی‌شوند.</p>
  </section>;
}

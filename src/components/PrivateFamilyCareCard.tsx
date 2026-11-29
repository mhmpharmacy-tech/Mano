type Props = {
  card: { medicine: string; strength: string; instructions: string; followUp: string; issuedAt: string };
  pharmacy: string;
  sharingEnded: boolean;
  onQuestion?: () => void;
};

const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'short' });

// Render the pharmacist's original instructions, not a generated or inferred regimen.
export function PrivateFamilyCareCard({ card, pharmacy, sharingEnded, onQuestion }: Props) {
  return <section dir="rtl" aria-label="راهنمای مصرف خانواده" data-testid="private-family-care-card"
    className="min-w-0 space-y-4 rounded-xl border border-[#DCE7E1] bg-[#F7FAF7] p-4 text-sm leading-7 dark:border-[#23344D] dark:bg-[#111C2E]">
    <header className="space-y-1">
      <h5 className="text-base font-bold">راهنمای مراقبت کودک شما</h5>
      <p className="text-xs">ثبت‌شده توسط داروساز · <span className="break-words">{pharmacy}</span></p>
      <p className="text-xs">زمان صدور: <time dateTime={card.issuedAt}>{dateFormat.format(new Date(card.issuedAt))}</time></p>
    </header>
    {sharingEnded && <p className="rounded-lg border p-2 text-sm leading-7">این کارت قبلاً صادر شده است، اما دسترسی داروخانه به پرونده پایان یافته و پیگیری از این مسیر فعال نیست. برای سؤال یا تغییر درمان، تماس مستقیم بگیرید.</p>}
    <dl className="min-w-0 space-y-4">
      <div><dt className="font-bold">کدام دارو؟</dt>
        <dd data-testid="family-medicine" className="break-words whitespace-pre-wrap" dir="auto">{card.medicine}</dd>
        <dt className="mt-1 text-xs">قدرت یا غلظت روی بسته</dt>
        <dd data-testid="family-strength" className="break-words whitespace-pre-wrap" dir="auto">{card.strength}</dd>
      </div>
      <div className="border-t border-[#DCE7E1] pt-3 dark:border-[#23344D]">
        <dt className="font-bold">چقدر و چگونه بدهم؟</dt>
        <dd data-testid="family-instructions" className="mt-1 break-words whitespace-pre-wrap text-base leading-8" dir="auto">{card.instructions}</dd>
        <dd className="mt-2 text-sm">مقدار و واحد نوشته‌شده را تغییر ندهید. اگر مقدار، زمان یا روش مصرف روشن نیست، از داروساز بپرسید.</dd>
      </div>
      <div className="border-t border-[#DCE7E1] pt-3 dark:border-[#23344D]">
        <dt className="font-bold">چه زمانی پیگیری کنیم؟</dt>
        <dd data-testid="family-follow-up" className="mt-1 break-words whitespace-pre-wrap" dir="auto">{card.followUp}</dd>
      </div>
    </dl>
    <p className="text-xs">اگر این کارت با بسته دارو یا دستور دریافتی شما متفاوت است، قبل از تغییر مصرف، با داروساز یا پزشک تماس بگیرید.</p>
    {onQuestion && <button type="button" onClick={onQuestion} className="min-h-11 w-full rounded-xl border border-current px-3 font-bold">دستور برایم روشن نیست؛ سؤال دارم</button>}
    <p className="text-xs">برای وضعیت فوری منتظر پاسخ پیام نمانید و با خدمات درمانی یا اورژانس تماس بگیرید.</p>
  </section>;
}

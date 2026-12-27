import React, { useState } from 'react';

export interface ParentFaqItem {
  id: string;
  topic: 'vit_ad_d3' | 'iron' | 'storage' | 'iran_vs_imported';
  questionFa: string;
  answerFa: string;
  redFlagFa?: string;
}

export const PARENT_CONCERNS_FAQ: readonly ParentFaqItem[] = [
  {
    id: 'faq_vit_ad_start',
    topic: 'vit_ad_d3',
    questionFa: 'قطره A+D یا D3 را از کی شروع کنیم و خطر مصرف بیش‌ازحد چیست؟',
    answerFa:
      'در برنامه رایج ایران، قطره A+D معمولاً از ۱۵ روزگی تا ۲ سالگی تجویز می‌شود؛ نیاز روزانه رایج ویتامین D در زیر ۱۲ ماه ۴۰۰ واحد (IU) و ۱ تا ۱۳ سال ۶۰۰ واحد است. به‌دلیل محلول‌درچربی بودن، از هم‌زمانی دو مکمل حاوی ویتامین A یا D بدون نظر پزشک خودداری کنید.',
    redFlagFa:
      'علائم هشدار مسمومیت: بی‌اشتهایی، تهوع/استفراغ، یبوست مداوم، تشنگی زیاد یا بی‌حالی غیرعادی — فوراً با پزشک مشورت کنید.',
  },
  {
    id: 'faq_iron_teeth',
    topic: 'iron',
    questionFa: 'چرا قطره آهن دندان را سیاه می‌کند و چطور از آن پیشگیری کنیم؟',
    answerFa:
      'تماس مستقیم نمک‌های آهن با سطح دندان می‌تواند لکه تیره ایجاد کند. قطره را با سرنگ/قطره‌چکان در عقب دهان بچکانید و بلافاصله مقدار کمی آب بدهید یا دندان/لثه کودک را با گاز مرطوب پاک کنید. تیره‌شدن مدفوع در مصرف آهن معمولاً طبیعی است.',
    redFlagFa:
      'خطر مسمومیت حاد: مصرف اتفاقی بیش‌ازحد قطره آهن توسط کودک یک اورژانس پزشکی است؛ دارو را دور از دسترس نگه دارید.',
  },
  {
    id: 'faq_iron_spacing',
    topic: 'iron',
    questionFa: 'قطره آهن با شیر یا آنتی‌بیوتیک فاصله می‌خواهد؟ در سرماخوردگی قطع شود؟',
    answerFa:
      'شیر و لبنیات جذب آهن را کاهش می‌دهند؛ بهتر است با شیر و همچنین داروهایی مانند سیپروفلوکساسین یا تتراسایکلین فاصله داشته باشد. ویتامین C جذب آهن را افزایش می‌دهد. در عفونت/سرماخوردگی خفیف به‌صورت خودسرانه تصمیم نگیرید و در صورت تب بالا یا تردید، با پزشک کودک هماهنگ کنید.',
  },
  {
    id: 'faq_antibiotic_bud',
    topic: 'storage',
    questionFa: 'سوسپانسیون آنتی‌بیوتیک بازسازی‌شده چقدر دوام دارد و چرا نباید باقی‌مانده را دوباره استفاده کرد؟',
    answerFa:
      'مدت و دمای نگهداری به نوع دارو و برچسب همان بطری بستگی دارد (مثلاً کوآموکسی‌کلاو و اریترومایسین پس از آماده‌سازی باید در یخچال بمانند). تاریخ دورریزی را روی بطری بنویسید. باقی‌مانده آنتی‌بیوتیک هم ممکن است قدرت خود را از دست داده باشد و هم برای عفونت دیگر یا کودک دیگر نامناسب و خطرناک است.',
  },
  {
    id: 'faq_drops_bud',
    topic: 'storage',
    questionFa: 'قطره چشمی و خوراکی پس از باز شدن تا چند روز قابل مصرف است؟',
    answerFa:
      'برای قطره‌های چشمی چنددوز بازشده، استاندارد رایج حداکثر ۲۸ روز پس از باز شدن است (مگر برچسب سازنده مدت کوتاه‌تری بگوید)؛ قطره کلرامفنیکل ۰٫۵٪ در طول مصرف نیز باید در یخچال (۲–۸°C) بماند. برای قطره‌های خوراکی نیز همیشه دستور برچسب همان فرآورده را ملاک قرار دهید.',
  },
  {
    id: 'faq_iran_vs_imported',
    topic: 'iran_vs_imported',
    questionFa: 'مکمل ایرانی بهتر است یا وارداتی؟',
    answerFa:
      'هیچ برتری مطلقی فقط بر اساس ایرانی یا وارداتی بودن وجود ندارد. معیار مقایسه واقعی مقدار المنتال ماده مؤثره در واحد هم‌ارز (مثلاً mg/5 mL یا IU/قطره)، نوع نمک، تحمل گوارشی، طعم، دسترس‌پذیری و قیمت است. همیشه برچسب واقعی قوطی و شماره مجوز/IRC را بررسی کنید.',
  },
];

export const ParentConcernsFAQ: React.FC<{ topic?: ParentFaqItem['topic'] }> = ({ topic }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const filtered = topic ? PARENT_CONCERNS_FAQ.filter((f) => f.topic === topic) : PARENT_CONCERNS_FAQ;

  return (
    <section dir="rtl" className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900">پاسخ سریع به دغدغه‌های رایج والدین</h3>
      <div className="divide-y divide-slate-100">
        {filtered.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="py-2">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="w-full flex items-center justify-between gap-2 text-right text-xs font-semibold text-slate-800 hover:text-teal-800"
              >
                <span>{item.questionFa}</span>
                <span className="text-teal-700 shrink-0">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="mt-2 space-y-1.5 text-xs leading-6 text-slate-700">
                  <p>{item.answerFa}</p>
                  {item.redFlagFa && (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-900 font-medium">
                      {item.redFlagFa}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

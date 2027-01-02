import React, { useState } from 'react';
import { BrandSourceBadge } from './BrandSourceBadge';

export const PharmacistQuickRefPanel: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <aside dir="rtl" className="rounded-xl border border-slate-300 bg-slate-50 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between p-3 text-right hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-600"
      >
        <span className="text-sm font-semibold text-slate-900">
          پنل مرجع سریع داروساز (نگهداری، BUD، G6PD و تداخلات)
        </span>
        <span className="text-xs text-slate-700">{open ? 'بستن' : 'نمایش فنی'}</span>
      </button>

      {open && (
        <div className="border-t border-slate-200 p-3 space-y-3 text-xs text-slate-800 leading-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-slate-900">سوسپانسیون ساختنی اسلتامیویر ۶ mg/mL</strong>
              <BrandSourceBadge
                status="verified_international"
                sourceUrl="https://www.accessdata.fda.gov/drugsatfda_docs/label/2011/021087s056_021246s039lbl.pdf"
              />
            </div>
            <p>
              تهیه از کپسول ۷۵ mg (حجم نهایی n × 12.5 mL) فقط توسط داروساز. بطری کهربایی: حداکثر
              <strong> ۵ هفته در یخچال (۲–۸°C)</strong> یا <strong>۵ روز در ۲۵°C تاریک</strong>.
              هشدار سندرم تنفسی (gasping syndrome) برای حامل حاوی سدیم بنزوات در نوزادان زیر ۱ سال.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-slate-900">قطره‌ها و پمادهای چشمی چنددوز</strong>
              <BrandSourceBadge
                status="verified_international"
                sourceUrl="https://www.medicines.org.uk/emc/product/427/smpc"
              />
            </div>
            <p>
              مهلت استاندارد پس از باز شدن: <strong>۲۸ روز</strong> (USP &lt;797&gt; / فارماکوپه اروپا، جایگزین عدد ۳۰ روز قدیمی).
              کلرامفنیکل ۰٫۵٪ در طول مصرف نیز در یخچال <strong>۲–۸°C</strong> بماند. فاصله بین قطره‌ها ۵ دقیقه،
              پانکتال اکلوژن ۱–۳ دقیقه، فاصله دو پماد ≥۱۰ دقیقه. احتیاط BAK و بورات در کودکان زیر ۳ سال.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-slate-900">بازنگری G6PD (مقایسه CPIC 2022 با MIMS 2006)</strong>
              <BrandSourceBadge status="pending_pharmacist" />
            </div>
            <p>
              بدون امضای مستقل داروساز بالینی سطوح خطر PR #1112 تغییر نمی‌کند. طبق CPIC 2022،
              داپسون، متیلن بلو، پگلوتیکاز، پریماکوئین دوز استاندارد، راسبوریکاز، تافنوکوئین و تولوئیدین بلو
              <strong> پرخطر</strong>، نیتروفورانتوئین <strong>متوسط</strong>، و سیپروفلوکساسین،
              کوتریموکسازول، کلرامفنیکل، آسپرین ≤۱ g/day و ویتامین C/K در دسته <strong>Low-to-no risk</strong> هستند.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
};

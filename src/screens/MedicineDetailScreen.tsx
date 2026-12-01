import React from 'react';
import { ArrowRight, Calculator, Bookmark, BookmarkCheck } from 'lucide-react';
import { getMedicationBySlug } from '../data/contentRepository.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

export const MedicineDetailScreen: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, bookmarkedSlugs, toggleBookmark } = useMano();
  const med = getMedicationBySlug(slug);

  if (!med) {
    return (
      <div className="space-y-4">
        <SeverityAlert severity="caution" title="دارو پیدا نشد" body="لطفاً به فهرست دارونامه برگردید." />
        <button
          type="button"
          onClick={() => navigate({ name: 'medicines' })}
          className="min-h-[44px] rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
        >
          بازگشت به دارونامه
        </button>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(med.slug);

  return (
    <div className="space-y-6" data-testid="medicine-detail-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#BCE2DC]/75 bg-gradient-to-l from-[#E1F3F0]/80 via-white to-white p-4 dark:border-[#264148] dark:from-[#192F34]/80 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <div className="text-xs font-semibold text-[#0F5C58] dark:text-[#66DFD1]">
            {med.categoryFa} · {med.genericNameEn}
          </div>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{med.nameFa}</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(med.slug)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-[#0F5C58] dark:text-[#66DFD1]" /> : <Bookmark className="h-4 w-4" />}
            <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'medicines' })}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>دارونامه</span>
          </button>
        </div>
      </div>

      {med.photoPath ? (
        <section className="grid grid-cols-1 items-center gap-4 rounded-[20px] border border-[#E5E0D5] bg-white p-4 shadow-xs sm:grid-cols-12 dark:border-[#264148] dark:bg-[#122226]">
          <div className="overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#F1F7F5] sm:col-span-5 dark:border-[#264148] dark:bg-[#192F34]">
            <img
              src={med.photoPath}
              alt={`تصویر داروی ${med.nameFa} در داروخانه‌های ایران`}
              data-testid={`med-detail-photo-${med.slug}`}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="space-y-2 sm:col-span-7">
            <span className="inline-flex items-center rounded-full bg-[#E1F3F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0F5C58] dark:bg-[#143232] dark:text-[#66DFD1]">
              نمونه بسته‌بندی رایج در داروخانه‌های ایران
            </span>
            <p className="text-sm leading-6 text-[#122B2A] dark:text-[#F6F4EE]">{med.shortSummaryFa}</p>
            <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
              ظاهر جعبه میان برندهای ایرانی ممکن است متفاوت باشد؛ همیشه پیش از مصرف، نام ژنریک انگلیسی و غلظت میلی‌گرم بر میلی‌لیتر (mg/mL) روی شیشه واقعی خود را با داروساز تطبیق دهید.
            </p>
          </div>
        </section>
      ) : null}

      <SeverityAlert severity="danger" title="هشدار حیاتی شکل دارویی و غلظت" body={med.dosageFormAlertFa} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2.5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <h2 className="font-display-fa text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">کاربرد و رده سنی مجاز</h2>
          <p className="text-sm leading-6">{med.treatsFa}</p>
          <p className="text-xs font-bold text-[#74450A] dark:text-[#F0C674]">{med.ageMinimumNoteFa}</p>
          <div className="pt-2 text-xs text-[#476260] dark:text-[#A4BEB9]">
            <span className="font-bold">شرایط نگهداری: </span>
            {med.storageAndShelfLifeFa}
          </div>
        </section>

        <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2.5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <h2 className="font-display-fa text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">اشکال دارویی و روش اندازه‌گیری</h2>
          <ul className="list-disc space-y-1 pr-5 text-xs leading-6">
            {med.dosageFormsFa.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          <p className="rounded-xl bg-[#F1F7F5] p-3 text-xs leading-5 dark:bg-[#192F34]">
            {med.measurementGuidanceFa}
          </p>
        </section>

        <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <h2 className="font-display-fa text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">نکات ایمنی کلیدی</h2>
          <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
            {med.keyPrecautionsFa.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-2 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <h2 className="font-display-fa text-sm font-extrabold text-[#B84231] dark:text-[#F49586]">موارد پرهیز و تداخل</h2>
          <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
            {[...med.avoidWithFa, ...med.whatNotToGiveFa].map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      </div>

      {med.slug === 'acetaminophen-pediatric' || med.slug === 'ibuprofen-pediatric' ? (
        <button
          type="button"
          onClick={() => navigate({ name: 'fever-dose' })}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F5C58] px-5 text-sm font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
        >
          <Calculator className="h-4 w-4" />
          <span>محاسبه حجم ایمن با وزن کودک</span>
        </button>
      ) : null}

      <SourceBadge sourceIds={med.sourceIds} />
    </div>
  );
};

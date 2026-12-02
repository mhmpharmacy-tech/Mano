import React, { useMemo, useState } from 'react';
import { Clock, FlaskConical, Search, ShieldAlert, X } from 'lucide-react';
import { PEDIATRIC_SUSPENSION_GUIDES, SUSPENSION_REFERENCE_LABELS } from '../data/pediatricSuspensionsAndFormulas.ts';
import { scoreMatch } from '../domain/persianNormalizer.ts';

export const PediatricSuspensionReferenceCard: React.FC = () => {
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    if (!query.trim()) return PEDIATRIC_SUSPENSION_GUIDES;
    return PEDIATRIC_SUSPENSION_GUIDES.filter(
      (item) =>
        scoreMatch(query, [
          item.nameFa,
          item.genericNameEn,
          item.categoryFa,
          ...item.concentrationsFa,
          item.searchAliases,
        ]) > 0,
    );
  }, [query]);

  return (
    <section
      data-testid="pediatric-suspension-reference-card"
      className="space-y-4 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#D5CBEA] bg-[#EFEBF8] text-[#5B458B] dark:border-[#4B3F6E] dark:bg-[#27213B] dark:text-[#C4B3F0]">
            <FlaskConical className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              مرجع سوسپانسیون‌های رایج اطفال و عمر یخچالی
            </h2>
            <p className="mt-0.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
              نمونه غلظت و برچسب مرجع؛ دستور فرآورده ایرانی باید جداگانه بررسی شود.
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-[#476260]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="suspension-reference-search"
          placeholder="جست‌وجو: آموکسی‌سیلین، کوآموکسی‌کلاو، آزیترومایسین، سفیکسیم، ستیریزین..."
          className="min-h-[44px] w-full rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] pr-10 pl-9 text-xs text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="پاک کردن جست‌وجو"
            className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg text-[#476260] hover:bg-[#E1F3F0] dark:text-[#A4BEB9]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visible.map((item) => (
          <article
            key={item.id}
            data-testid={`suspension-guide-${item.id}`}
            className="flex flex-col justify-between space-y-3 rounded-[16px] border border-[#E5E0D5] bg-[#FBF9F4]/65 p-4 dark:border-[#264148] dark:bg-[#192F34]/50"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                    {item.nameFa}
                  </h3>
                  <div dir="ltr" className="text-left text-[11px] font-medium text-[#476260] dark:text-[#A4BEB9]">
                    {item.genericNameEn}
                  </div>
                </div>
                {item.requiresPrescription ? (
                  <span className="shrink-0 rounded-[8px] bg-[#EFEBF8] px-2 py-0.5 text-[11px] font-bold text-[#483572] dark:bg-[#27213B] dark:text-[#C4B3F0]">
                    نیازمند نسخه
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.concentrationsFa.map((conc, idx) => (
                  <span
                    key={idx}
                    className="rounded-[8px] bg-[#E1F1F7] px-2.5 py-1 text-[11px] font-bold text-[#124C66] dark:bg-[#142E3D] dark:text-[#75C9EE]"
                  >
                    {conc}
                  </span>
                ))}
              </div>

              <div
                data-testid={`suspension-shelf-life-${item.id}`}
                className="flex items-center gap-2 rounded-[10px] border border-[#EAD19E] bg-[#FBF1DC] px-3 py-1.5 text-[11px] font-extrabold text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{item.openedShelfLifeFa}</span>
              </div>

              <div className="flex items-start gap-2 rounded-[10px] border border-[#F2C9BE] bg-[#FCECE7] px-3 py-2 text-[11px] font-semibold leading-5 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{item.concentrationAlertFa}</span>
              </div>
            </div>

            <div className="space-y-1 border-t border-[#E5E0D5]/80 pt-2.5 text-xs leading-6 text-[#122B2A] dark:border-[#264148] dark:text-[#F6F4EE]">
              <p>
                <strong className="font-bold">آماده‌سازی و مصرف: </strong>
                {item.reconstitutionFa} ({item.measurementGuidanceFa})
              </p>
              <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
                <strong className="font-bold">هشدار نگهداری: </strong>
                {item.criticalDonTsFa}
              </p>
              {(SUSPENSION_REFERENCE_LABELS[item.id] ?? []).map((url,index)=><p key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="underline">برچسب مرجع خارجی {index+1} (نه تأیید فرآورده ایران)</a></p>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

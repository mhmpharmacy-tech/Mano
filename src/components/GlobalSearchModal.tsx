import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Pill, Search, Stethoscope, HelpCircle, Sparkles, X } from 'lucide-react';
import { runGlobalSearch } from '../data/contentRepository.ts';
import { useMano } from '../state/ManoStore.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, navigate, onboardingSeen, activeHighFeverAlert } = useMano();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (e.defaultPrevented || !onboardingSeen || activeHighFeverAlert) return;
        const otherModal = Array.from(document.querySelectorAll('[aria-modal="true"]')).some(
          (element) => !['mano-search-dialog', 'mano-tools-dialog'].includes(element.id),
        );
        if (otherModal) return;
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen, onboardingSeen, activeHighFeverAlert]);

  const results = useMemo(() => {
    if (!query.trim()) return null;
    return runGlobalSearch(query);
  }, [query]);

  if (!searchOpen || !onboardingSeen || activeHighFeverAlert) return null;

  const totalHits = results
    ? results.symptomFlows.length +
      results.medications.length +
      results.articles.length +
      results.faqs.length +
      results.supplements.length
    : 0;

  return (
    <AccessibleDialog
      id="mano-search-dialog"
      label="جست‌وجوی سریع در دانش بالینی مانو کید"
      describedBy="mano-search-description"
      initialFocusRef={inputRef}
      onClose={() => setSearchOpen(false)}
      closeOnBackdrop
      backdropClassName="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F1B1C]/70 p-4 pt-8 backdrop-blur-sm sm:pt-12"
      panelClassName="flex max-h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[18px] border border-[#E3DFD3] bg-[#FFFFFF] shadow-2xl outline-none dark:border-[#2A4244] dark:bg-[#172728]"
    >
        <p id="mano-search-description" className="sr-only">جست‌وجو در مطالب آموزشی ذخیره‌شده این پیش‌نمایش. برای بستن، کلید Escape را بزنید.</p>
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {results ? `${totalHits.toLocaleString('fa-IR')} نتیجه برای ${query}` : 'برای جست‌وجو، یک عبارت وارد کنید.'}
        </p>
        <div className="flex items-center gap-3 border-b border-[#E3DFD3] px-4 py-3 dark:border-[#2A4244]">
          <Search className="h-5 w-5 shrink-0 text-[#426B59] dark:text-[#A7E1DF]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی علامت، دارو (استامینوفن، ایبوپروفن)، سرفه، واکسن..."
            aria-label="عبارت جست‌وجو"
            className="min-h-[44px] w-full rounded-lg bg-transparent text-sm text-[#243D35] placeholder-[#52675D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#426B59] dark:text-[#F8F7F2] dark:placeholder-[#B2C2BC] dark:focus-visible:ring-[#A7E1DF]"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="بستن جست‌وجو"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#52675D] hover:bg-[#EDF4EF] dark:text-[#B2C2BC] dark:hover:bg-[#1F3436]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {!results ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#52675D] dark:text-[#B2C2BC]">
                پیشنهادهای جست‌وجو:
              </p>
              <div className="flex flex-wrap gap-2">
                {['تب نوزاد', 'استامینوفن', 'سرفه', 'اسهال ORS', 'واکسن', 'قطره آهن'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="min-h-[40px] rounded-xl border border-[#E3DFD3] bg-[#EDF4EF] px-3 text-xs font-semibold text-[#243D35] hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : totalHits === 0 ? (
            <div className="py-8 text-center text-sm text-[#52675D] dark:text-[#B2C2BC]">
              نتیجه‌ای برای «{query}» پیدا نشد. عبارت ساده‌تری مثل «تب»، «شربت»، «سرفه» یا «پوشک» را امتحان کنید.
            </div>
          ) : (
            <div className="space-y-4">
              {results.symptomFlows.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    <Stethoscope className="h-4 w-4" />
                    <span>مسیرهای بررسی علائم</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.symptomFlows.slice(0, 4).map(({ item }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate({ name: 'symptoms', initialFlowId: item.id });
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#E3DFD3] p-3 text-right hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:hover:bg-[#1F3436]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">{item.titleFa}</div>
                          <div className="text-xs text-[#52675D] dark:text-[#B2C2BC]">{item.shortDescFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.medications.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    <Pill className="h-4 w-4" />
                    <span>راهنمای داروها</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.medications.slice(0, 4).map(({ item }) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate({ name: 'medicine-detail', slug: item.slug });
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#E3DFD3] p-3 text-right hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:hover:bg-[#1F3436]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">{item.nameFa}</div>
                          <div className="text-xs text-[#52675D] dark:text-[#B2C2BC]">{item.shortSummaryFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.articles.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    <BookOpen className="h-4 w-4" />
                    <span>مقالات علمی</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.articles.slice(0, 4).map(({ item }) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate({ name: 'topic-detail', slug: item.slug });
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#E3DFD3] p-3 text-right hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:hover:bg-[#1F3436]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">{item.titleFa}</div>
                          <div className="text-xs text-[#52675D] dark:text-[#B2C2BC]">{item.categoryFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.faqs.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    <HelpCircle className="h-4 w-4" />
                    <span>پرسش‌های متداول ({results.faqs.length})</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.faqs.slice(0, 4).map(({ item }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate({ name: 'faq' });
                        }}
                        className="w-full rounded-xl border border-[#E3DFD3] p-3 text-right hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:hover:bg-[#1F3436]"
                      >
                        <div className="text-sm font-semibold text-[#243D35] dark:text-[#F8F7F2]">{item.questionFa}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.supplements.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
                    <Sparkles className="h-4 w-4" />
                    <span>مکمل‌ها و بهداشت کودک</span>
                  </h3>
                  <div className="space-y-1.5">
                    {results.supplements.slice(0, 3).map(({ item }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate({ name: 'supplements-hygiene', initialTab: item.tab });
                        }}
                        className="w-full rounded-xl border border-[#E3DFD3] p-3 text-right hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:hover:bg-[#1F3436]"
                      >
                        <div className="text-sm font-semibold text-[#243D35] dark:text-[#F8F7F2]">{item.titleFa}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
    </AccessibleDialog>
  );
};

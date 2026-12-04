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
      backdropClassName="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[var(--mano-overlay)]/70 p-4 pt-8 backdrop-blur-sm sm:pt-12"
      panelClassName="flex max-h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] shadow-[var(--mano-shadow-elevated)] outline-none"
    >
        <p id="mano-search-description" className="sr-only">جست‌وجو در مطالب آموزشی ذخیره‌شده این پیش‌نمایش. برای بستن، کلید Escape را بزنید.</p>
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {results ? `${totalHits.toLocaleString('fa-IR')} نتیجه برای ${query}` : 'برای جست‌وجو، یک عبارت وارد کنید.'}
        </p>
        <div className="flex items-center gap-3 border-b border-[var(--mano-border)] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--mano-primary)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی علامت، دارو (استامینوفن، ایبوپروفن)، سرفه، واکسن..."
            aria-label="عبارت جست‌وجو"
            className="min-h-[44px] w-full rounded-lg bg-transparent text-sm text-[var(--mano-ink)] placeholder-[var(--mano-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="بستن جست‌وجو"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {!results ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--mano-muted)]">
                پیشنهادهای جست‌وجو:
              </p>
              <div className="flex flex-wrap gap-2">
                {['تب نوزاد', 'استامینوفن', 'سرفه', 'اسهال ORS', 'واکسن', 'قطره آهن'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="min-h-[44px] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-xs font-semibold text-[var(--mano-ink)] hover:border-[var(--mano-primary)]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : totalHits === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--mano-muted)]">
              نتیجه‌ای برای «{query}» پیدا نشد. عبارت ساده‌تری مثل «تب»، «شربت»، «سرفه» یا «پوشک» را امتحان کنید.
            </div>
          ) : (
            <div className="space-y-4">
              {results.symptomFlows.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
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
                        className="flex w-full items-center justify-between rounded-xl border border-[var(--mano-border)] p-3 text-right hover:bg-[var(--mano-surface-soft)]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
                          <div className="text-xs text-[var(--mano-muted)]">{item.shortDescFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.medications.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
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
                        className="flex w-full items-center justify-between rounded-xl border border-[var(--mano-border)] p-3 text-right hover:bg-[var(--mano-surface-soft)]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[var(--mano-ink)]">{item.nameFa}</div>
                          <div className="text-xs text-[var(--mano-muted)]">{item.shortSummaryFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.articles.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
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
                        className="flex w-full items-center justify-between rounded-xl border border-[var(--mano-border)] p-3 text-right hover:bg-[var(--mano-surface-soft)]"
                      >
                        <div>
                          <div className="text-sm font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
                          <div className="text-xs text-[var(--mano-muted)]">{item.categoryFa}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.faqs.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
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
                        className="w-full rounded-xl border border-[var(--mano-border)] p-3 text-right hover:bg-[var(--mano-surface-soft)]"
                      >
                        <div className="text-sm font-semibold text-[var(--mano-ink)]">{item.questionFa}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.supplements.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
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
                        className="w-full rounded-xl border border-[var(--mano-border)] p-3 text-right hover:bg-[var(--mano-surface-soft)]"
                      >
                        <div className="text-sm font-semibold text-[var(--mano-ink)]">{item.titleFa}</div>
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

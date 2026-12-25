import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  Compass,
  HelpCircle,
  Pill,
  Search,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
type RunGlobalSearch = typeof import('../data/contentRepository.ts').runGlobalSearch;
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES, type FeatureId } from '../navigation/featureCatalog.ts';
import { useMano } from '../state/ManoStore.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { ManoFeatureGlyph } from './ManoFeatureGlyph.tsx';
import { getFeatureTheme } from './featureTheme.ts';

const SEARCHABLE_TOOL_IDS = Object.keys(FEATURES) as FeatureId[];

const SUGGESTED_CHIPS = [
  'تب نوزاد',
  'استامینوفن',
  'سرفه',
  'اسهال ORS',
  'واکسن',
  'قطره آهن',
  'پدی‌لاکت',
  'سوختگی پوشک',
];

const QUICK_LAUNCH_IDS: readonly FeatureId[] = [
  'symptoms',
  'fever-dose',
  'supplements-hygiene',
  'vaccines',
];

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, navigate, onboardingSeen, activeHighFeverAlert } = useMano();
  const [query, setQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState<RunGlobalSearch | null>(null);
  const [searchLoadFailed, setSearchLoadFailed] = useState(false);
  const [searchAttempt, setSearchAttempt] = useState(0);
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

  // Keep the search form and keyboard shortcut ready; download the index only
  // when the user opens search, not on initial home or catalog navigation.
  useEffect(() => {
    if (!searchOpen || !onboardingSeen || activeHighFeverAlert || searchEngine) return;
    let active = true;
    void import('../data/contentRepository.ts').then(
      module => {
        if (active) {
          setSearchEngine(() => module.runGlobalSearch);
          setSearchLoadFailed(false);
        }
      },
      () => {
        if (active) setSearchLoadFailed(true);
      },
    );
    return () => { active = false; };
  }, [searchOpen, onboardingSeen, activeHighFeverAlert, searchEngine, searchAttempt]);

  const trimmedQuery = query.trim();

  const matchedTools = useMemo(() => {
    if (!trimmedQuery) return [];
    return SEARCHABLE_TOOL_IDS
      .map((id) => {
        const feature = FEATURES[id];
        const score = scoreMatch(trimmedQuery, [feature.labelFa, feature.descriptionFa]);
        return { id, feature, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [trimmedQuery]);

  const results = useMemo(() => {
    if (!trimmedQuery || !searchEngine) return null;
    return searchEngine(trimmedQuery);
  }, [trimmedQuery, searchEngine]);

  if (!searchOpen || !onboardingSeen || activeHighFeverAlert) return null;

  const totalHits = results
    ? matchedTools.length +
      results.symptomFlows.length +
      results.medications.length +
      results.articles.length +
      results.faqs.length +
      results.supplements.length
    : 0;

  const closeAndNavigate = (target: Parameters<typeof navigate>[0]) => {
    setSearchOpen(false);
    navigate(target);
  };

  return (
    <AccessibleDialog
      id="mano-search-dialog"
      label="جست‌وجوی سریع در دانش بالینی مانو کید"
      describedBy="mano-search-description"
      initialFocusRef={inputRef}
      onClose={() => setSearchOpen(false)}
      closeOnBackdrop
      backdropClassName="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[var(--mano-overlay)]/70 p-4 pt-8 backdrop-blur-sm sm:pt-12"
      panelClassName="flex max-h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[22px] border border-[var(--mano-border)] bg-[var(--mano-surface)] shadow-[var(--mano-shadow-elevated)] outline-none"
    >
      <p id="mano-search-description" className="sr-only">
        جست‌وجو در ابزارها، علائم، داروها، مکمل‌ها و پرسش‌های متداول مانو کید. برای بستن، کلید Escape را بزنید.
      </p>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {results ? `${toPersianDigits(totalHits)} نتیجه برای ${trimmedQuery}` : trimmedQuery ? (searchLoadFailed ? 'جست‌وجو بارگیری نشد.' : 'جست‌وجو در حال آماده‌شدن است.') : 'برای جست‌وجو، یک عبارت وارد کنید.'}
      </p>

      <div className="flex items-center gap-2.5 border-b border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/55 px-4 py-3">
        <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--mano-primary)]" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جست‌وجوی علامت، دارو (استامینوفن، ایبوپروفن)، مکمل، واکسن یا ابزار..."
          aria-label="عبارت جست‌وجو"
          className="min-h-[44px] w-full rounded-lg bg-transparent text-sm text-[var(--mano-ink)] placeholder-[var(--mano-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
        />
        {trimmedQuery ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="پاک کردن عبارت جست‌وجو"
            className="inline-flex min-h-[36px] shrink-0 items-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2.5 text-xs font-bold text-[var(--mano-muted)] transition-colors hover:border-[var(--mano-primary-border)] hover:text-[var(--mano-ink)]"
          >
            پاک کردن
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setSearchOpen(false)}
          aria-label="بستن جست‌وجو"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--mano-muted)] transition-colors hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-ink)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {trimmedQuery && !results ? (
          <div className="space-y-3 py-6 text-center">
            <p className="text-sm">{searchLoadFailed ? 'جست‌وجو بارگیری نشد.' : 'در حال آماده‌کردن جست‌وجو…'}</p>
            {searchLoadFailed && <button type="button" className="mano-btn-outline rounded-full text-xs" onClick={() => { setSearchLoadFailed(false); setSearchAttempt(value => value + 1); inputRef.current?.focus(); }}>دوباره تلاش کنید</button>}
          </div>
        ) : !results ? (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[var(--mano-muted)]">پیشنهادهای پرتکرار والدین</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="min-h-[40px] rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)] hover:bg-[var(--mano-primary-soft)] hover:text-[var(--mano-primary)]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[var(--mano-hairline)] pt-4">
              <p className="text-xs font-bold text-[var(--mano-muted)]">ورود سریع به بخش‌های اصلی</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK_LAUNCH_IDS.map((id) => {
                  const feature = FEATURES[id];
                  const family = getFeatureTheme(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => closeAndNavigate(feature.route)}
                      className="group flex min-h-[54px] items-center gap-3 rounded-[16px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/70 p-2.5 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-primary-soft)]/50 dark:bg-[var(--mano-surface-soft)]"
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${family.iconTileClass}`}>
                        <ManoFeatureGlyph iconKey={feature.iconKey} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-[var(--mano-ink)]">{feature.labelFa}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-[var(--mano-muted)]">{feature.descriptionFa}</span>
                      </span>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : totalHits === 0 ? (
          <div className="space-y-3 py-8 text-center">
            <p className="text-sm font-bold text-[var(--mano-ink)]">
              نتیجه‌ای برای «{trimmedQuery}» پیدا نشد.
            </p>
            <p className="text-xs leading-6 text-[var(--mano-muted)]">
              عبارت ساده‌تری مثل «تب»، «شربت»، «سرفه»، «واکسن» یا «آهن» را امتحان کنید.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="mano-btn-outline rounded-full text-xs"
            >
              نمایش پیشنهادهای جست‌وجو
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[var(--mano-muted)]">
              <span className="font-bold text-[var(--mano-primary)]">
                {toPersianDigits(totalHits)} نتیجه مرتبط
              </span>
              <span>برای باز شدن مستقیم روی هر مورد بزنید</span>
            </div>

            {matchedTools.length > 0 ? (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
                  <Compass className="h-4 w-4" />
                  <span>ابزارها و بخش‌های سایت</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {matchedTools.map(({ id, feature }) => {
                    const family = getFeatureTheme(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => closeAndNavigate(feature.route)}
                        className="group flex w-full items-center gap-2.5 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                      >
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${family.iconTileClass}`}>
                          <ManoFeatureGlyph iconKey={feature.iconKey} className="h-[18px] w-[18px]" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--mano-ink)]">{feature.labelFa}</div>
                          <div className="mt-0.5 truncate text-[11px] text-[var(--mano-muted)]">{feature.descriptionFa}</div>
                        </div>
                        <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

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
                      onClick={() => closeAndNavigate({ name: 'symptoms', initialFlowId: item.id })}
                      className="group flex w-full items-center justify-between gap-2 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">{item.shortDescFa}</div>
                      </div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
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
                      onClick={() => closeAndNavigate({ name: 'medicine-detail', slug: item.slug })}
                      className="group flex w-full items-center justify-between gap-2 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--mano-ink)]">{item.nameFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">{item.shortSummaryFa}</div>
                      </div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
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
                  {results.supplements.slice(0, 4).map(({ item }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        closeAndNavigate({
                          name: 'supplements-hygiene',
                          initialTab: item.tab,
                          initialGuideId: item.id,
                        })
                      }
                      className="group flex w-full items-center justify-between gap-2 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">{item.categoryFa} · {item.ageGroupFa}</div>
                      </div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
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
                      onClick={() => closeAndNavigate({ name: 'topic-detail', slug: item.slug })}
                      className="group flex w-full items-center justify-between gap-2 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--mano-ink)]">{item.titleFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">{item.categoryFa}</div>
                      </div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {results.faqs.length > 0 ? (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
                  <HelpCircle className="h-4 w-4" />
                  <span>پرسش‌های متداول ({toPersianDigits(results.faqs.length)})</span>
                </h3>
                <div className="space-y-1.5">
                  {results.faqs.slice(0, 4).map(({ item }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => closeAndNavigate({ name: 'faq', initialQuery: trimmedQuery })}
                      className="group flex w-full items-center justify-between gap-2 rounded-[14px] border border-[var(--mano-border)] p-3 text-right transition-colors hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-surface-soft)]"
                    >
                      <div className="min-w-0 text-sm font-semibold text-[var(--mano-ink)]">{item.questionFa}</div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="hidden items-center justify-between border-t border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)]/45 px-4 py-2 text-[11px] text-[var(--mano-muted)] sm:flex">
        <span>جست‌وجوی یکپارچه در کل دانشنامه و ابزارهای مانو کید</span>
        <span className="inline-flex items-center gap-2">
          <kbd className="rounded-md border border-[var(--mano-border)] bg-[var(--mano-surface)] px-1.5 py-0.5 font-semibold text-[var(--mano-ink)]" dir="ltr">Esc</kbd>
          <span>بستن</span>
        </span>
      </div>
    </AccessibleDialog>
  );
};

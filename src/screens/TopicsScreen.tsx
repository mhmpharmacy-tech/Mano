import React, { useMemo, useState } from 'react';
import { BookOpen, Bookmark, ChevronLeft, Clock, Search } from 'lucide-react';
import { ALL_ARTICLES } from '../data/contentRepository.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { selectMagazineSpotlight } from '../domain/magazineEditorial.ts';
import { EditorialArt, MagazineGuide, MagazineLead } from '../components/MagazineEditorial.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { ageBandFromExactMonths } from '../domain/homePriority.ts';

export const TopicsScreen: React.FC = () => {
  const { navigate, childProfile, vaccineBirthDateEpochMs, bookmarkedSlugs } = useMano();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('همه');
  const [matchChildAge, setMatchChildAge] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const spotlight = selectMagazineSpotlight(ALL_ARTICLES);

  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const childAgeMonths = profileAge.status === 'known' ? profileAge.ageMonths : null;
  const childAgeBand = childAgeMonths !== null ? ageBandFromExactMonths(childAgeMonths) : null;

  const categories = useMemo(
    () => ['همه', ...Array.from(new Set(ALL_ARTICLES.map((a) => a.categoryFa)))],
    [],
  );

  const visible = useMemo(() => {
    return ALL_ARTICLES.filter((a) => {
      const catOk = selectedCategory === 'همه' || a.categoryFa === selectedCategory;
      const ageOk = !matchChildAge || childAgeBand === null || a.ageBands.includes(childAgeBand);
      const queryOk =
        !query.trim() ||
        scoreMatch(query, [a.titleFa, a.subtitleFa, a.categoryFa, ...a.keyTakeawaysFa]) > 0;
      return catOk && ageOk && queryOk && (!savedOnly || bookmarkedSlugs.includes(a.slug));
    });
  }, [query, selectedCategory, matchChildAge, childAgeBand, savedOnly, bookmarkedSlugs]);

  return (
    <div className="mano-sheet" data-testid="topics-screen">
      <ManoPageHeader
        eyebrowFa="مجله مانو کید"
        titleFa="مجله و دانستنی‌های والدین"
        descriptionFa="راهنماهای کوتاه و تصویری برای پرسش‌های روزمره سلامت کودک"
        accentTone="gold"
        variant="sheet"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {!query && selectedCategory === 'همه' && !matchChildAge && !savedOnly && spotlight && (
        <MagazineLead title={spotlight.titleFa} category={spotlight.categoryFa}
          onOpen={() => navigate({ name: 'topic-detail', slug: spotlight.slug })} />
      )}
      {!query && selectedCategory === 'همه' && !matchChildAge && !savedOnly && spotlight?.keyTakeawaysFa[1] && (
        <aside className="flex items-start gap-3 rounded-[18px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-4 text-[var(--mano-ink)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-surface)] text-[var(--mano-gold)]">
            <BookOpen size={20} aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h2 className="text-sm font-extrabold">دانستنی کوتاه والدین</h2>
            <p className="text-sm leading-7">{spotlight.keyTakeawaysFa[1]}</p>
            <button type="button" onClick={() => navigate({ name: 'topic-detail', slug: spotlight.slug })}
              className="min-h-[44px] text-xs font-bold text-[var(--mano-primary)] underline">
              ادامه مطلب و منابع
            </button>
          </div>
        </aside>
      )}
      <div className="mano-sheet-section space-y-2"><MagazineGuide /></div>

      <div className="mano-sheet-section mano-sheet-band-warm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? 'border-[var(--mano-gold)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-primary-border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-4 h-4 w-4 text-[var(--mano-muted)]" />
          <input
            type="search"
            aria-label="جست‌وجو در کتابخانه مقالات"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در مقالات..."
            className="mano-input pr-9 pl-3 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(v => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-primary)] aria-pressed:bg-[var(--mano-primary-soft)]">
            <Bookmark size={16} aria-hidden="true" /> ذخیره‌شده‌ها
          </button>
          <button
            type="button"
            data-testid="topics-match-child-age-chip"
            aria-pressed={matchChildAge}
            onClick={() => setMatchChildAge((v) => !v)}
            className={`min-h-[44px] rounded-full border px-3.5 text-xs font-extrabold transition-colors ${
              matchChildAge
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                : 'border-[var(--mano-primary-border)] bg-[var(--mano-surface)] text-[var(--mano-primary)]'
            }`}
          >
            متناسب با سن کودک من
            {childAgeMonths !== null ? ` (${toPersianDigits(String(childAgeMonths))} ماه)` : ''}
          </button>
          {matchChildAge && childAgeBand === null ? (
            <button
              type="button"
              onClick={() => navigate({ name: 'my-child' })}
              className="min-h-[44px] text-xs font-bold text-[var(--mano-primary)] underline"
            >
              برای فیلتر دقیق، سن کودک را در پرونده ثبت کنید
            </button>
          ) : null}
        </div>
      </div>

      <p role="status" className="mano-sheet-section text-xs text-[var(--mano-muted)]">{toPersianDigits(visible.length)} مقاله یافت شد.{visible.length === 0 ? ' عبارت جست‌وجو یا دسته را تغییر دهید.' : ''}</p>
      <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] md:grid-cols-2 md:divide-y-0">
        {visible.map((article, idx) => (
          <button
            key={article.slug}
            type="button"
            onClick={() => navigate({ name: 'topic-detail', slug: article.slug })}
            className={`mano-subrow group flex flex-col justify-between rounded-none p-5 text-right ${
              idx % 2 === 1 ? 'md:border-s md:border-[var(--mano-hairline)]' : ''
            } ${idx >= 2 ? 'md:border-t md:border-[var(--mano-hairline)]' : ''}`}
          >
            <div className="space-y-3">
              <EditorialArt kind={article.categoryFa.includes('تغذیه') ? 'food' : article.categoryFa.includes('دارو') ? 'medicine' : 'care'} />
              <div className="flex items-center gap-2 text-xs text-[var(--mano-muted)]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]">
                  <BookOpen className="h-4 w-4 shrink-0" />
                </span>
                <span className="font-semibold">{article.categoryFa}</span>
                <span>·</span>
                <Clock className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">{toPersianDigits(article.readingTimeMin)} دقیقه مطالعه</span>
              </div>
              <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                {article.titleFa}
              </h2>
              <p className="text-xs leading-5 text-[var(--mano-muted)]">{article.subtitleFa}</p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--mano-primary)]">
              <span>{article.ageRelevanceFa}</span>
              <ChevronLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

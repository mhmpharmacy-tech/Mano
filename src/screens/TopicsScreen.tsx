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

// Parent-facing navigation labels; source article metadata stays unchanged.
const TOPIC_BY_SLUG: Record<string, string> = {
  'fever-in-children': 'تب و درد',
  'when-to-see-doctor': 'علائم خطر و مراجعه',
  'prolonged-cough': 'سرفه و تنفس',
  'constipation-in-children': 'گوارش',
  'diaper-rash-care': 'پوست و پوشک',
  'safe-liquid-medicine': 'ایمنی دارو',
  'formula-selection-guide': 'رشد و تغذیه',
  'growth-and-development': 'رشد و تغذیه',
  'safe-sleep-and-routine': 'خواب و روتین',
};
const parentTopic = (article: typeof ALL_ARTICLES[number]) => TOPIC_BY_SLUG[article.slug] ?? article.categoryFa;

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
    () => ['همه', ...Array.from(new Set(ALL_ARTICLES.map(parentTopic)))],
    [],
  );

  const visible = useMemo(() => {
    return ALL_ARTICLES.filter((a) => {
      const catOk = selectedCategory === 'همه' || parentTopic(a) === selectedCategory;
      const ageOk = !matchChildAge || (childAgeBand !== null && a.ageBands.includes(childAgeBand));
      const queryOk =
        !query.trim() ||
        scoreMatch(query, [a.titleFa, a.subtitleFa, a.categoryFa, parentTopic(a), ...a.keyTakeawaysFa]) > 0;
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

      <div className="mano-sheet-section mano-sheet-band-warm flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="دسته‌بندی مطالب" className="flex w-full flex-wrap gap-2 px-1 py-2" data-testid="topics-category-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[44px] max-w-full rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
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
          <Search className="pointer-events-none absolute start-3 top-4 h-4 w-4 text-[var(--mano-muted)]" />
          <input
            type="search"
            aria-label="جست‌وجو در کتابخانه مقالات"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در مقالات..."
            className="mano-input pe-3 ps-9 text-sm"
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

      {!query && selectedCategory === 'همه' && !matchChildAge && !savedOnly && spotlight && (
        <MagazineLead slug={spotlight.slug} title={spotlight.titleFa} category={parentTopic(spotlight)}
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
      <div className="mano-sheet-section"><a className="text-sm font-bold underline" href="/magazine/">فهرست وب مجله والدین</a></div>

      <p role="status" className="mano-sheet-section text-xs text-[var(--mano-muted)]">{toPersianDigits(visible.length)} مقاله یافت شد.{visible.length === 0 ? (matchChildAge && childAgeBand === null ? ' ابتدا سن کودک را در پرونده ثبت کنید.' : ' عبارت جست‌وجو یا دسته را تغییر دهید.') : ''}</p>
      {visible.length === 0 && (
        <div className="space-y-3 p-4">
          <p className="text-sm text-[var(--mano-muted)]">مطلبی با این انتخاب‌ها پیدا نشد.</p>
          <button type="button" className="mano-btn-outline" onClick={() => {
            setQuery(''); setSelectedCategory('همه'); setMatchChildAge(false); setSavedOnly(false);
          }}>پاک کردن فیلترها</button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((article) => (
          <button
            key={article.slug}
            type="button"
            onClick={() => navigate({ name: 'topic-detail', slug: article.slug })}
            className="group flex min-w-0 flex-col justify-between gap-3 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-right shadow-[var(--mano-shadow-card)] transition-colors hover:border-[var(--mano-primary)] focus-visible:outline-offset-2"
          >
            <div className="space-y-3">
              <EditorialArt kind={article.categoryFa.includes('تغذیه') ? 'food' : article.categoryFa.includes('دارو') ? 'medicine' : 'care'} />
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--mano-muted)]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]">
                  <BookOpen className="h-4 w-4 shrink-0" />
                </span>
                <span className="font-semibold">{parentTopic(article)}</span>
                <span>·</span>
                <Clock className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">{toPersianDigits(article.readingTimeMin)} دقیقه مطالعه</span>
              </div>
              <span className="inline-flex rounded-full bg-[var(--mano-surface-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--mano-muted)]">
                {article.reviewStatus === 'VERIFIED' ? 'بازبینی‌شده' : 'در انتظار بازبینی'}
              </span>
              <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                {article.titleFa}
              </h2>
              <p className="line-clamp-3 text-sm leading-6 text-[var(--mano-muted)]">{article.subtitleFa}</p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--mano-primary)]">
              <span>مشاهده مطلب</span>
              <ChevronLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

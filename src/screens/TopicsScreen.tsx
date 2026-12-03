import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, Clock, Search } from 'lucide-react';
import { ALL_ARTICLES } from '../data/contentRepository.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';

export const TopicsScreen: React.FC = () => {
  const { navigate } = useMano();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('همه');

  const categories = useMemo(
    () => ['همه', ...Array.from(new Set(ALL_ARTICLES.map((a) => a.categoryFa)))],
    [],
  );

  const visible = useMemo(() => {
    return ALL_ARTICLES.filter((a) => {
      const catOk = selectedCategory === 'همه' || a.categoryFa === selectedCategory;
      const queryOk =
        !query.trim() ||
        scoreMatch(query, [a.titleFa, a.subtitleFa, a.categoryFa, ...a.keyTakeawaysFa]) > 0;
      return catOk && queryOk;
    });
  }, [query, selectedCategory]);

  return (
    <div className="space-y-6" data-testid="topics-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--mano-gold-border)]/80 bg-gradient-to-l from-[var(--mano-gold-soft)] via-[var(--mano-bg)] to-[var(--mano-surface)] p-4 shadow-xs dark:border-[var(--mano-gold-border)]/80 dark:from-[var(--mano-gold-soft)]/70 dark:via-[var(--mano-surface)] dark:to-[var(--mano-surface)]">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-gold-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            کتابخانه علمی مانو کید
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[var(--mano-ink)]">
            کتابخانه مقالات و راهنماهای علمی کودک
          </h1>
          <p className="mt-1 text-xs text-[var(--mano-muted)]">
            مطالب مستند با خلاصه نکات کلیدی، اشتباهات رایج والدین و نشانه‌های مراجعه به پزشک
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors ${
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
          <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[var(--mano-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در مقالات..."
            className="min-h-[42px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] pr-9 pl-3 text-xs text-[var(--mano-ink)] focus:border-[var(--mano-primary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((article) => (
          <button
            key={article.slug}
            type="button"
            onClick={() => navigate({ name: 'topic-detail', slug: article.slug })}
            className="group flex flex-col justify-between rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--mano-gold)]"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[var(--mano-muted)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]">
                  <BookOpen className="h-3.5 w-3.5" />
                </span>
                <span className="font-semibold">{article.categoryFa}</span>
                <span>·</span>
                <Clock className="h-3.5 w-3.5" />
                <span className="tabular-nums">{toPersianDigits(article.readingTimeMin)} دقیقه مطالعه</span>
              </div>
              <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                {article.titleFa}
              </h2>
              <p className="text-xs leading-5 text-[var(--mano-muted)]">{article.subtitleFa}</p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--mano-primary)]">
              <span>{article.ageRelevanceFa}</span>
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

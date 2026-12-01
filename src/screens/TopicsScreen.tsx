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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#EAD19E]/80 bg-gradient-to-l from-[#FBF1DC] via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#5C4624]/80 dark:from-[#332714]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1DC] px-2.5 py-0.5 text-[11px] font-bold text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]">
            کتابخانه علمی مانو کید
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            کتابخانه مقالات و راهنماهای علمی کودک
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            مطالب مستند با خلاصه نکات کلیدی، اشتباهات رایج والدین و نشانه‌های مراجعه به پزشک
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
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
                  ? 'border-[#945B10] bg-[#FBF1DC] text-[#74450A] dark:border-[#F0C674] dark:bg-[#332714] dark:text-[#F0C674]'
                  : 'border-[#E5E0D5] bg-white text-[#476260] hover:border-[#BCE2DC] dark:border-[#264148] dark:bg-[#122226] dark:text-[#A4BEB9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#476260] dark:text-[#A4BEB9]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در مقالات..."
            className="min-h-[42px] w-full rounded-xl border border-[#E5E0D5] bg-white pr-9 pl-3 text-xs text-[#122B2A] focus:border-[#0F5C58] focus:outline-none dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((article) => (
          <button
            key={article.slug}
            type="button"
            onClick={() => navigate({ name: 'topic-detail', slug: article.slug })}
            className="group flex flex-col justify-between rounded-[20px] border border-[#E5E0D5] bg-white p-5 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#945B10] dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#F0C674]"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#476260] dark:text-[#A4BEB9]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FBF1DC] text-[#945B10] dark:bg-[#332714] dark:text-[#F0C674]">
                  <BookOpen className="h-3.5 w-3.5" />
                </span>
                <span className="font-semibold">{article.categoryFa}</span>
                <span>·</span>
                <Clock className="h-3.5 w-3.5" />
                <span className="tabular-nums">{toPersianDigits(article.readingTimeMin)} دقیقه مطالعه</span>
              </div>
              <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                {article.titleFa}
              </h2>
              <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{article.subtitleFa}</p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
              <span>{article.ageRelevanceFa}</span>
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

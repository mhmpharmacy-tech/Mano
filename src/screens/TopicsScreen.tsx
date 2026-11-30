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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
            کتابخانه مقالات و راهنماهای علمی کودک
          </h1>
          <p className="mt-1 text-xs text-[#52675D] dark:text-[#B2C2BC]">
            مطالب مستند با خلاصه نکات کلیدی، اشتباهات رایج والدین و نشانه‌های مراجعه به پزشک
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3DFD3] px-3 text-xs font-bold dark:border-[#2A4244]"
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
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold ${
                selectedCategory === cat
                  ? 'border-[#426B59] bg-[#DCE8DF] text-[#426B59] dark:border-[#A7E1DF] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                  : 'border-[#E3DFD3] bg-white text-[#52675D] dark:border-[#2A4244] dark:bg-[#172728]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#52675D]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در مقالات..."
            className="min-h-[40px] w-full rounded-xl border border-[#E3DFD3] bg-white pr-9 pl-3 text-xs dark:border-[#2A4244] dark:bg-[#172728]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((article) => (
          <button
            key={article.slug}
            type="button"
            onClick={() => navigate({ name: 'topic-detail', slug: article.slug })}
            className="flex flex-col justify-between rounded-[18px] border border-[#E3DFD3] bg-white p-5 text-right transition-colors hover:border-[#426B59] dark:border-[#2A4244] dark:bg-[#172728] dark:hover:border-[#A7E1DF]"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#52675D] dark:text-[#B2C2BC]">
                <BookOpen className="h-3.5 w-3.5 text-[#426B59] dark:text-[#A7E1DF]" />
                <span>{article.categoryFa}</span>
                <span>·</span>
                <Clock className="h-3.5 w-3.5" />
                <span className="tabular-nums">{toPersianDigits(article.readingTimeMin)} دقیقه مطالعه</span>
              </div>
              <h2 className="text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
                {article.titleFa}
              </h2>
              <p className="text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">{article.subtitleFa}</p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#426B59] dark:text-[#A7E1DF]">
              <span>{article.ageRelevanceFa}</span>
              <ChevronLeft className="h-4 w-4" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

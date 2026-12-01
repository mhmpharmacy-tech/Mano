import React from 'react';
import { ArrowRight, Bookmark, BookmarkCheck } from 'lucide-react';
import { getArticleBySlug } from '../data/contentRepository.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

export const TopicDetailScreen: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, bookmarkedSlugs, toggleBookmark } = useMano();
  const article = getArticleBySlug(slug);

  if (!article) {
    return (
      <div className="space-y-4">
        <SeverityAlert severity="caution" title="مقاله یافت نشد" body="لطفاً از فهرست کتابخانه مطلب دیگری را باز کنید." />
        <button
          type="button"
          onClick={() => navigate({ name: 'topics' })}
          className="min-h-[44px] rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white dark:bg-[#4CC9B8] dark:text-[#0B1618]"
        >
          بازگشت به کتابخانه
        </button>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(article.slug);

  return (
    <article className="space-y-6" data-testid="topic-detail-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#EAD19E]/80 bg-gradient-to-l from-[#FBF1DC] via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#5C4624]/80 dark:from-[#332714]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <div className="text-xs font-semibold text-[#74450A] dark:text-[#F0C674]">
            {article.categoryFa} · {article.ageRelevanceFa} · {toPersianDigits(article.readingTimeMin)} دقیقه
          </div>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            {article.titleFa}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(article.slug)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
              bookmarked
                ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]'
                : 'border-[#E5E0D5] bg-white text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]'
            }`}
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-[#0F5C58] dark:text-[#66DFD1]" /> : <Bookmark className="h-4 w-4" />}
            <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'topics' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>مقالات</span>
          </button>
        </div>
      </div>

      <SeverityAlert
        severity="success"
        title="نکات کلیدی مقاله در یک نگاه"
        bullets={article.keyTakeawaysFa}
      />

      <div className="space-y-4">
        {article.sections.map((sec, idx) => (
          <section
            key={idx}
            className="space-y-2.5 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]"
          >
            <h2 className="font-display-fa text-base font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
              {sec.headingFa}
            </h2>
            <p className="text-sm leading-7 text-[#122B2A] dark:text-[#F6F4EE]">{sec.bodyFa}</p>
            {sec.bulletsFa && sec.bulletsFa.length > 0 ? (
              <ul className="list-disc space-y-1.5 pr-5 text-sm leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                {sec.bulletsFa.map((b, bIdx) => (
                  <li key={bIdx}>{b}</li>
                ))}
              </ul>
            ) : null}
            {sec.warningBoxFa ? (
              <SeverityAlert severity="caution" title="هشدار ایمنی" body={sec.warningBoxFa} />
            ) : null}
          </section>
        ))}
      </div>

      {article.caregiverMistakesFa.length > 0 ? (
        <SeverityAlert
          severity="caution"
          title="اشتباهات رایج که باید از آن‌ها پرهیز کرد"
          bullets={article.caregiverMistakesFa}
        />
      ) : null}

      <SeverityAlert
        severity="danger"
        title="پرچم‌های قرمز نیازمند ویزیت فوری پزشک"
        bullets={article.redFlagsBoxFa}
      />

      <SourceBadge sourceIds={article.sourceIds} reviewStatus={article.reviewStatus} />
    </article>
  );
};

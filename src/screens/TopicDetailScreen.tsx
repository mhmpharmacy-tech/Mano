import React from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen } from 'lucide-react';
import { getArticleBySlug } from '../data/contentRepository.ts';
import type { Article } from '../domain/models.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import type { AppRoute } from '../navigation/routes.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

function resolveNextStepRoute(routeKey?: string): AppRoute | null {
  if (!routeKey) return null;
  if (routeKey.startsWith('symptoms:')) {
    return { name: 'symptoms', initialFlowId: routeKey.slice('symptoms:'.length) };
  }
  if (routeKey.startsWith('faq:')) {
    return { name: 'faq', initialQuery: routeKey.slice('faq:'.length) };
  }
  switch (routeKey) {
    case 'skin':
      return { name: 'skin' };
    case 'medicines':
      return { name: 'medicines' };
    case 'growth':
      return { name: 'growth' };
    case 'faq':
      return { name: 'faq' };
    case 'supplements-hygiene':
      return { name: 'supplements-hygiene' };
    case 'nutrition':
      return { name: 'nutrition' };
    default:
      return null;
  }
}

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
          className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          بازگشت به کتابخانه
        </button>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(article.slug);
  const nextStepRoute = resolveNextStepRoute(article.nextStepRouteKey);
  const relatedArticles = article.relatedSlugs
    .map((relSlug) => getArticleBySlug(relSlug))
    .filter((rel): rel is Article => Boolean(rel));

  return (
    <article className="space-y-6" data-testid="topic-detail-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--mano-gold-border)]/80 bg-gradient-to-l from-[var(--mano-gold-soft)] via-[var(--mano-bg)] to-[var(--mano-surface)] p-4 shadow-xs dark:border-[var(--mano-gold-border)]/80 dark:from-[var(--mano-gold-soft)]/70 dark:via-[var(--mano-surface)] dark:to-[var(--mano-surface)]">
        <div>
          <div className="text-xs font-semibold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            {article.categoryFa} · {article.ageRelevanceFa} · {toPersianDigits(article.readingTimeMin)} دقیقه
          </div>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[var(--mano-ink)]">
            {article.titleFa}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(article.slug)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
              bookmarked
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]'
            }`}
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-[var(--mano-primary)]" /> : <Bookmark className="h-4 w-4" />}
            <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'topics' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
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
            className="space-y-2.5 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
          >
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-primary)]">
              {sec.headingFa}
            </h2>
            <p className="text-sm leading-7 text-[var(--mano-ink)]">{sec.bodyFa}</p>
            {sec.bulletsFa && sec.bulletsFa.length > 0 ? (
              <ul className="list-disc space-y-1.5 pr-5 text-sm leading-6 text-[var(--mano-ink)]">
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

      {nextStepRoute && article.nextStepCtaLabelFa ? (
        <button
          type="button"
          onClick={() => navigate(nextStepRoute)}
          data-testid="topic-detail-next-cta"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] bg-[var(--mano-primary)] px-5 text-sm font-extrabold text-[var(--mano-on-primary)] shadow-xs transition-colors hover:bg-[var(--mano-primary-hover)]"
        >
          <span>{article.nextStepCtaLabelFa}</span>
          <ArrowLeft className="h-4 w-4 shrink-0" />
        </button>
      ) : null}

      {relatedArticles.length > 0 ? (
        <section
          aria-labelledby="topic-related-heading"
          data-testid="topic-detail-related"
          className="space-y-3 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
        >
          <h2 id="topic-related-heading" className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
            مطالب مرتبط
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {relatedArticles.map((rel) => (
              <button
                key={rel.slug}
                type="button"
                onClick={() => navigate({ name: 'topic-detail', slug: rel.slug })}
                data-testid={`topic-related-${rel.slug}`}
                className="flex flex-col items-start justify-between gap-2 rounded-[16px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-4 text-right transition-colors hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mano-primary)]">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>{rel.categoryFa}</span>
                </div>
                <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)]">
                  {rel.titleFa}
                </div>
                <p className="line-clamp-2 text-[11px] leading-5 text-[var(--mano-muted)]">
                  {rel.subtitleFa}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
};

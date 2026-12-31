import React from 'react';
import { IllustratedCareGuides } from '../components/IllustratedCareGuides.tsx';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen } from 'lucide-react';
import { articleSeo } from '../domain/articleSeo.ts';
import { getArticleBySlug } from '../data/contentRepository.ts';
import type { Article } from '../domain/models.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import type { AppRoute } from '../navigation/routes.ts';
import { useMano } from '../state/ManoStore.tsx';
import { EditorialArt } from '../components/MagazineEditorial.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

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

  React.useEffect(() => {
    if (!article) return;
    const metadata = articleSeo(article);
    const previousTitle = document.title;
    document.title = metadata.title;
    const restore: Array<() => void> = [];
    for (const [name, value] of [['description', metadata.description], ['robots', metadata.robots]] as const) {
      if (value === null) continue;
      const existing = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      const element = existing ?? document.createElement('meta');
      const previous = element.getAttribute('content');
      element.name = name;
      element.content = value;
      if (!existing) document.head.appendChild(element);
      restore.push(() => {
        if (!existing) element.remove();
        else if (previous === null) element.removeAttribute('content');
        else element.content = previous;
      });
    }
    return () => {
      document.title = previousTitle;
      restore.forEach(reset => reset());
    };
  }, [article]);

  if (!article) {
    return (
      <div className="mano-sheet" data-testid="topic-detail-screen">
        <div className="mano-sheet-section space-y-4">
          <SeverityAlert severity="caution" title="مقاله یافت نشد" body="لطفاً از فهرست کتابخانه مطلب دیگری را باز کنید." />
          <button
            type="button"
            onClick={() => navigate({ name: 'topics' })}
            className="mano-btn-primary"
          >
            بازگشت به کتابخانه
          </button>
        </div>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(article.slug);
  const nextStepRoute = resolveNextStepRoute(article.nextStepRouteKey);
  const relatedArticles = article.relatedSlugs
    .map((relSlug) => getArticleBySlug(relSlug))
    .filter((rel): rel is Article => Boolean(rel));

  return (
    <article className="mano-sheet" data-testid="topic-detail-screen">
      <header className="mano-sheet-section mano-sheet-band-warm space-y-4">
        <EditorialArt kind={article.categoryFa.includes('تغذیه') ? 'food' : article.categoryFa.includes('دارو') ? 'medicine' : 'care'} />
        <div className="min-w-0 space-y-2">
          <div className="text-xs font-semibold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            {article.categoryFa} · {article.ageRelevanceFa} · {toPersianDigits(article.readingTimeMin)} دقیقه
          </div>
          <h1 className="font-display-fa mt-1 text-lg font-extrabold text-[var(--mano-ink)] sm:text-xl">
            {article.titleFa}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={bookmarked}
            onClick={() => toggleBookmark(article.slug)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors ${
              bookmarked
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]'
            }`}
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" /> : <Bookmark className="h-4 w-4 shrink-0" />}
            <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'topics' })}
            className="mano-btn-outline rounded-full text-xs"
          >
            <ArrowRight className="h-4 w-4 shrink-0" />
            <span>مقالات</span>
          </button>
        </div>
      </header>

      {article.reviewStatus !== 'VERIFIED' && (
        <div className="mano-sheet-section"><SeverityAlert severity="caution" title="در انتظار بازبینی بالینی" body="این مطلب هنوز تأیید نهایی بالینی ندارد. برای تصمیم درمانی با پزشک یا داروساز مشورت کنید." /></div>
      )}
      <div className="mano-sheet-section">
        <SeverityAlert
          severity="success"
          title="نکات کلیدی مقاله در یک نگاه"
          bullets={article.keyTakeawaysFa}
        />
      </div>

      {article.illustrationGuideId ? <IllustratedCareGuides guideId={article.illustrationGuideId} /> : <div className="mano-sheet-section">
        <div className="grid gap-3 md:grid-cols-2" aria-label="بخش‌های مطلب">
          {article.sections.map((sec, idx) => (
            <div key={idx} className="min-w-0 space-y-2">
              <DisclosureSection
                titleFa={sec.headingFa}
                badgeFa={toPersianDigits(idx + 1)}
                tone={(['sage', 'info', 'plum', 'warm'] as const)[idx % 4]}
                defaultOpen={idx === 0}
                variant="standalone"
              >
                <p className="text-sm leading-7 text-[var(--mano-ink)]">{sec.bodyFa}</p>
                {sec.bulletsFa?.length ? (
                  <ul className="list-disc space-y-1.5 ps-5 text-sm leading-6 text-[var(--mano-ink)]">
                    {sec.bulletsFa.map((b, bIdx) => <li key={bIdx}>{b}</li>)}
                  </ul>
                ) : null}
              </DisclosureSection>
              {sec.warningBoxFa ? <SeverityAlert severity="caution" title="هشدار ایمنی" body={sec.warningBoxFa} /> : null}
            </div>
          ))}
        </div>
      </div>}

      <div className="mano-sheet-section space-y-4">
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
      </div>

      <SourceBadge sourceIds={article.sourceIds} reviewStatus={article.reviewStatus} embedded />

      {nextStepRoute && article.nextStepCtaLabelFa ? (
        <div className="mano-sheet-section">
          <button
            type="button"
            onClick={() => navigate(nextStepRoute)}
            data-testid="topic-detail-next-cta"
            className="mano-btn-primary min-h-[48px] w-full text-sm font-extrabold"
          >
            <span>{article.nextStepCtaLabelFa}</span>
            <ArrowLeft className="h-4 w-4 shrink-0" />
          </button>
        </div>
      ) : null}

      {relatedArticles.length > 0 ? (
        <DisclosureSection
          testId="topic-detail-related"
          titleFa="مطالب مرتبط برای مطالعه بیشتر"
          badgeFa={toPersianDigits(relatedArticles.length)}
          tone="warm"
          icon={<BookOpen className="h-4 w-4 shrink-0" />}
          defaultOpen
          bodyClassName="!p-0"
        >
          <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] sm:grid-cols-2 sm:divide-y-0">
            {relatedArticles.map((rel, idx) => (
              <button
                key={rel.slug}
                type="button"
                onClick={() => navigate({ name: 'topic-detail', slug: rel.slug })}
                data-testid={`topic-related-${rel.slug}`}
                className={`mano-subrow flex flex-col items-start justify-between gap-2 rounded-none p-4 text-right ${
                  idx % 2 === 1 ? 'sm:border-s sm:border-[var(--mano-hairline)]' : ''
                } ${idx >= 2 ? 'sm:border-t sm:border-[var(--mano-hairline)]' : ''}`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--mano-primary)]">
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>{rel.categoryFa}</span>
                </div>
                <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)]">
                  {rel.titleFa}
                </div>
                <p className="break-words text-xs leading-6 text-[var(--mano-muted)]">
                  {rel.subtitleFa}
                </p>
              </button>
            ))}
          </div>
        </DisclosureSection>
      ) : null}
    </article>
  );
};

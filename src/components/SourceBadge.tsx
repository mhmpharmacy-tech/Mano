import React from 'react';
import { BookOpenCheck, ExternalLink } from 'lucide-react';
import type { ReviewStatus } from '../domain/models.ts';
import { CLINICAL_REVIEWER_IDENTITY_FA, getSourceById } from '../data/contentRepository.ts';

interface SourceBadgeProps {
  sourceIds?: string[];
  reviewStatus?: ReviewStatus;
  reviewAttributionFa?: string;
  compact?: boolean;
  embedded?: boolean;
  className?: string;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({
  sourceIds = [],
  reviewStatus = 'NEEDS_CLINICAL_REVIEW',
  reviewAttributionFa,
  compact = false,
  embedded = false,
  className = '',
}) => {
  const sources = sourceIds.map((id) => getSourceById(id)).filter((s): s is NonNullable<typeof s> => Boolean(s));

  const statusText = reviewAttributionFa ?? (
    reviewStatus === 'VERIFIED'
      ? `تأیید بالینی: ${CLINICAL_REVIEWER_IDENTITY_FA}`
      : 'محتوای آموزشی مستند (نیازمند تأیید موردی پزشک/داروساز برای شرایط خاص کودک)');

  if (compact) {
    return (
      <div className={`flex flex-wrap items-center gap-2 text-xs text-[var(--mano-muted)] ${className}`}>
        <BookOpenCheck className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
        <span>{sources.length > 0 ? sources.map((s) => s.organization).join(' · ') : 'منابع استاندارد اطفال'}</span>
        <span aria-hidden="true">·</span>
        <span>{statusText}</span>
      </div>
    );
  }

  return (
    <section
      aria-label="منابع علمی و وضعیت بررسی"
      className={`${
        embedded
          ? 'bg-[var(--mano-surface-soft)]/55 px-4 py-4 sm:px-6'
          : 'rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-4'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--mano-hairline)] pb-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-primary)]">
          <BookOpenCheck className="h-4 w-4 shrink-0" />
          <span>منابع علمی و شفافیت بالینی</span>
        </div>
        <span className="text-xs text-[var(--mano-muted)]">{statusText}</span>
      </div>

      {sources.length > 0 ? (
        <ul className="mt-2.5 space-y-2">
          {sources.map((src) => (
            <li
              key={src.id}
              className="flex flex-wrap items-center justify-between gap-2 text-xs leading-5 text-[var(--mano-ink)]"
            >
              <div>
                <span className="font-semibold">{src.titleFa}</span>
                <span className="mx-1.5 text-[var(--mano-muted)]">·</span>
                <span className="text-[var(--mano-muted)]">
                  {src.organization} ({src.year})
                </span>
              </div>
              {src.url ? (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[var(--mano-primary)] underline-offset-4 hover:underline"
                >
                  <span>مشاهده مرجع</span>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-[var(--mano-muted)]">
          بر پایه دستورالعمل‌های بالینی AAP، WHO، NICE و کتب مرجع Nelson / Applied Therapeutics.
        </p>
      )}
    </section>
  );
};

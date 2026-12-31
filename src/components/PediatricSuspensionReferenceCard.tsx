import React, { useMemo, useState } from 'react';
import { Clock, FlaskConical, Search, ShieldAlert, X } from 'lucide-react';
import { PEDIATRIC_SUSPENSION_GUIDES, SUSPENSION_REFERENCE_LABELS } from '../data/pediatricSuspensionsAndFormulas.ts';
import { scoreMatch } from '../domain/persianNormalizer.ts';
import { SuspensionDiscardTrackerCard } from './SuspensionDiscardTrackerCard.tsx';

export const PediatricSuspensionReferenceCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    if (!query.trim()) return PEDIATRIC_SUSPENSION_GUIDES;
    return PEDIATRIC_SUSPENSION_GUIDES.filter(
      (item) =>
        scoreMatch(query, [
          item.nameFa,
          item.genericNameEn,
          item.categoryFa,
          ...item.concentrationsFa,
          item.searchAliases,
        ]) > 0,
    );
  }, [query]);

  return (
    <section
      data-testid="pediatric-suspension-reference-card"
      className={embedded ? 'space-y-4' : 'mano-card space-y-4 p-5'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
            <FlaskConical className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              مرجع سوسپانسیون‌های رایج اطفال و عمر یخچالی
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              نمونه غلظت و برچسب مرجع؛ دستور فرآورده ایرانی باید جداگانه بررسی شود.
            </p>
          </div>
        </div>
      </div>

      <SuspensionDiscardTrackerCard embedded={embedded} />

      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-[var(--mano-muted)]" />
        <input
          type="search"
          aria-label="جست‌وجوی نام دارو در راهنمای آماده‌سازی سوسپانسیون"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="suspension-reference-search"
          placeholder="جست‌وجو: آموکسی‌سیلین، کوآموکسی‌کلاو، آزیترومایسین، سفیکسیم، ستیریزین..."
          className="min-h-[44px] w-full rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] pr-10 pl-9 text-xs text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="پاک کردن جست‌وجو"
            className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-primary-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className={embedded ? 'mano-list-divided' : 'grid grid-cols-1 gap-3 lg:grid-cols-2'}>
        {visible.map((item) => (
          <article
            key={item.id}
            data-testid={`suspension-guide-${item.id}`}
            className={
              embedded
                ? 'flex flex-col justify-between space-y-3 py-4 first:pt-1 last:pb-0'
                : 'flex flex-col justify-between space-y-3 rounded-[16px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/65 p-4 dark:bg-[var(--mano-surface-soft)]/50'
            }
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                    {item.nameFa}
                  </h3>
                  <div dir="ltr" className="text-left text-xs font-medium text-[var(--mano-muted)]">
                    {item.genericNameEn}
                  </div>
                </div>
                {item.requiresPrescription ? (
                  <span className="shrink-0 rounded-[8px] bg-[var(--mano-plum-soft)] px-2 py-0.5 text-xs font-bold text-[var(--mano-plum-ink)]">
                    نیازمند نسخه
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.concentrationsFa.map((conc, idx) => (
                  <span
                    key={idx}
                    className="rounded-[8px] bg-[var(--mano-info-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-info-ink)]"
                  >
                    {conc}
                  </span>
                ))}
              </div>

              <div
                data-testid={`suspension-shelf-life-${item.id}`}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-1.5 text-xs font-extrabold text-[var(--mano-gold-ink)]"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{item.openedShelfLifeFa}</span>
              </div>

              <div className="flex items-start gap-2 rounded-[10px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3 py-2 text-xs font-semibold leading-5 text-[var(--mano-danger)]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{item.concentrationAlertFa}</span>
              </div>
            </div>

            <div className="space-y-1 border-t border-[var(--mano-border)]/80 pt-2.5 text-xs leading-6 text-[var(--mano-ink)]">
              <p>
                <strong className="font-bold">آماده‌سازی و مصرف: </strong>
                {item.reconstitutionFa} ({item.measurementGuidanceFa})
              </p>
              <p className="text-xs text-[var(--mano-muted)]">
                <strong className="font-bold">هشدار نگهداری: </strong>
                {item.criticalDonTsFa}
              </p>
              {(SUSPENSION_REFERENCE_LABELS[item.id] ?? []).map((url,index)=><p key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="underline">برچسب مرجع خارجی {index+1} (نه تأیید فرآورده ایران)</a></p>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

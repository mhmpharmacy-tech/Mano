import React from 'react';
import { ArrowRight, Calculator, Bookmark, BookmarkCheck } from 'lucide-react';
import { getMedicationBySlug } from '../data/contentRepository.ts';
import { resolveAssetProvenance } from '../domain/productDisambiguation.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

export const MedicineDetailScreen: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, bookmarkedSlugs, toggleBookmark } = useMano();
  const med = getMedicationBySlug(slug);

  if (!med) {
    return (
      <div className="space-y-4">
        <SeverityAlert severity="caution" title="دارو پیدا نشد" body="لطفاً به فهرست دارونامه برگردید." />
        <button
          type="button"
          onClick={() => navigate({ name: 'medicines' })}
          className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          بازگشت به دارونامه
        </button>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(med.slug);
  const provenance = resolveAssetProvenance(med.slug, med.photoPath);
  const provenanceClass =
    provenance.kind === 'VERIFIED_PACKAGING'
      ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
      : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
        ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
        : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';

  return (
    <div className="space-y-6" data-testid="medicine-detail-screen">
      <div className="mano-page-intro flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-[var(--mano-primary-soft)]/80 via-transparent to-transparent p-4 dark:from-[var(--mano-surface-soft)]/80 dark:via-transparent dark:to-transparent">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--mano-primary)]">
            <span>{med.categoryFa} · {med.genericNameEn}</span>
            <span
              data-testid={`med-detail-rx-badge-${med.slug}`}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                med.prescriptionClass === 'RX_REQUIRED'
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                  : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
              }`}
            >
              {med.prescriptionClass === 'RX_REQUIRED'
                ? 'نیازمند نسخه پزشک'
                : 'حمایتی / مشورت با داروساز'}
            </span>
          </div>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[var(--mano-ink)]">{med.nameFa}</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(med.slug)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-[var(--mano-primary)]" /> : <Bookmark className="h-4 w-4" />}
            <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'medicines' })}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>دارونامه</span>
          </button>
        </div>
      </div>

      {med.photoPath ? (
        <section className="grid grid-cols-1 items-center gap-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 shadow-xs sm:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] sm:col-span-5">
            <img
              src={med.photoPath}
              alt={`${provenance.labelFa} برای ${med.nameFa}`}
              data-testid={`med-detail-photo-${med.slug}`}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="space-y-2 sm:col-span-7">
            <span
              data-testid={`med-detail-provenance-${med.slug}`}
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${provenanceClass}`}
            >
              {provenance.labelFa}
            </span>
            <p className="text-sm leading-6 text-[var(--mano-ink)]">{med.shortSummaryFa}</p>
            <p className="text-xs leading-5 text-[var(--mano-muted)]">
              {provenance.detailFa} همیشه پیش از مصرف، نام ژنریک انگلیسی و غلظت میلی‌گرم بر میلی‌لیتر (mg/mL) روی شیشه واقعی خود را با داروساز تطبیق دهید.
            </p>
          </div>
        </section>
      ) : null}

      {med.parentPracticalTipFa ? (
        <section
          data-testid="med-detail-practical-tip"
          className="rounded-[20px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/50 p-4 text-xs leading-6 text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]"
        >
          <div className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
            خلاصه ساده و کاربردی برای والدین
          </div>
          <p className="mt-1">{med.parentPracticalTipFa}</p>
          <p className="mt-1.5 text-[11px] text-[var(--mano-muted)]">
            {med.prescriptionClass === 'RX_REQUIRED'
              ? 'مصرف این گروه بدون نسخه پزشک مجاز نیست؛ بخش تخصصی فارماکولوژی فقط در میز داروساز قابل مرور است.'
              : 'برای انتخاب برند مناسب سن و محاسبه دقیق حجم، نام دارو روی بطری را با داروساز مطابقت دهید.'}
          </p>
        </section>
      ) : null}

      <SeverityAlert severity="danger" title="هشدار حیاتی شکل دارویی و غلظت" body={med.dosageFormAlertFa} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-2.5 shadow-xs">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">کاربرد و رده سنی مجاز</h2>
          <p className="text-sm leading-6">{med.treatsFa}</p>
          <p className="text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{med.ageMinimumNoteFa}</p>
          <div className="pt-2 text-xs text-[var(--mano-muted)]">
            <span className="font-bold">شرایط نگهداری: </span>
            {med.storageAndShelfLifeFa}
          </div>
        </section>

        <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-2.5 shadow-xs">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">اشکال دارویی و روش اندازه‌گیری</h2>
          <ul className="list-disc space-y-1 pr-5 text-xs leading-6">
            {med.dosageFormsFa.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          <p className="rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs leading-5">
            {med.measurementGuidanceFa}
          </p>
        </section>

        <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-2 shadow-xs">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">نکات ایمنی کلیدی</h2>
          <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
            {med.keyPrecautionsFa.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-2 shadow-xs">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-danger)]">موارد پرهیز و تداخل</h2>
          <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
            {[...med.avoidWithFa, ...med.whatNotToGiveFa].map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      </div>

      {med.slug === 'acetaminophen-pediatric' || med.slug === 'ibuprofen-pediatric' ? (
        <button
          type="button"
          onClick={() => navigate({ name: 'fever-dose' })}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          <Calculator className="h-4 w-4" />
          <span>محاسبه حجم ایمن با وزن کودک</span>
        </button>
      ) : null}

      <SourceBadge sourceIds={med.sourceIds} />
    </div>
  );
};

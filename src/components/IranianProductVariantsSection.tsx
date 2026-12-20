import { ownerSupplementCardPackshotsFor } from '../domain/ownerSupplementCardPackshots.ts';
import { supplementPublishedVisualFor } from '../domain/supplementPublishedVisual.ts';
import { SupplementPackageFlavorGallery, VerifiedProductPhoto } from './VerifiedProductPhoto.tsx';
import React from 'react';
import { DisclosureSection } from './DisclosureSection.tsx';
import {
  ArrowLeftRight,
  ChevronLeft,
  Clock,
  FlaskConical,
  Pill,
  ShieldAlert,
  Verified,
} from 'lucide-react';
import {
  findCompareCategoryByVariantId,
  type IranianGuideProductCatalog,
  type IranianPharmacyProductVariant,
} from '../data/iranianPediatricCatalog.ts';

import {
  evaluateVariantAgeSuitability,
} from '../domain/supplementAgeContext.ts';
import {
  extractVariantDifferentiators,
  resolveAssetProvenance,
} from '../domain/productDisambiguation.ts';

interface IranianProductVariantsSectionProps {
  catalog: IranianGuideProductCatalog;
  onCompareVariant?: (variant: IranianPharmacyProductVariant) => void;
  childAgeMonths?: number | null;
  onOpenVariant?: (variant: IranianPharmacyProductVariant) => void;
  onlyVariantId?: string;
  compactDetailKind?: 'iron' | 'formula' | 'food';
  detailSummary?: React.ReactNode;
}

export const IranianProductVariantsSection: React.FC<IranianProductVariantsSectionProps> = ({
  catalog,
  onCompareVariant,
  childAgeMonths = null,
  onOpenVariant,
  onlyVariantId,
  compactDetailKind,
  detailSummary,
}) => {
  const compactDetail = compactDetailKind != null;
  const formulaDetail = compactDetailKind === 'formula';
  const foodDetail = compactDetailKind === 'food';
  const variants = onlyVariantId ? catalog.variants.filter(variant => variant.id === onlyVariantId) : catalog.variants;
  if (!variants.length) return null;
  const detailSection = (titleFa: string, testId: string, body: React.ReactNode) =>
    compactDetail
      ? <DisclosureSection titleFa={titleFa} summaryTestId={testId}>{body}</DisclosureSection>
      : body;

  if (onOpenVariant && !onlyVariantId) return (
    <section data-testid="compact-supplement-products" className="space-y-2">
      <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">محصولات این دسته</h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {variants.map(variant => {
          const age = evaluateVariantAgeSuitability(variant.id, childAgeMonths);
          return <article key={variant.id} className="flex min-w-0 items-center gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2">
            <VerifiedProductPhoto variant={variant} />
            <button type="button" data-testid={`open-supplement-variant-${variant.id}`} onClick={() => onOpenVariant(variant)} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-2 rounded-xl text-right focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block break-words text-sm font-extrabold text-[var(--mano-ink)]">{variant.nameFa}</span>
                <span className="block break-words text-xs text-[var(--mano-muted)]">{variant.dosageFormFa} · {variant.brandMakerFa}</span>
                {age && (age.status === 'avoid_under_12m' || age.status === 'caution') ? <span className="block text-xs font-bold text-[var(--mano-danger)]">{age.badgeFa}</span> : null}
              </span>
              <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
            </button>
          </article>;
        })}
      </div>
      <p className="text-xs leading-5 text-[var(--mano-muted)]">برای ترکیبات، مقدار مصرف آموزشی و نکات ایمنی، محصول موردنظر را باز کنید.</p>
    </section>
  );

  return (
    <div className="space-y-3" data-testid="iranian-product-variants-section">
      {/* Category guidance belongs on the hub, not the concise detail. */}
      {!compactDetail ? <div className="rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/80 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
          <Clock className="h-4 w-4 shrink-0" />
          <span>زمان و روتین بهینه مصرف</span>
        </div>
        <p className="mt-1 text-xs font-bold leading-5 text-[var(--mano-ink)]">
          {catalog.timingHeadlineFa}
        </p>
        <p className="mt-1 text-xs leading-6 text-[var(--mano-muted)]">
          {catalog.timingDetailsFa}
        </p>
      </div> : null}

      {/* Product Cards with Studio 4:3 Photos & Per-Dose Ingredient Tables */}
      <div className="space-y-3 border-y border-[var(--mano-primary-border)] py-4 dark:border-[var(--mano-border)]">
        {!compactDetail ? <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
            <Pill className="h-4 w-4" />
          </span>
          <div>
            <h4 className="font-display-fa text-xs font-extrabold text-[var(--mano-primary)]">
              محصولات داروخانه‌ای ایران ({catalog.formsBadgeFa})
            </h4>
            <p className="text-xs text-[var(--mano-muted)]">
              عکس بسته‌بندی تأییدشده در صورت وجود، ترکیبات بر اساس واحد درج‌شده و هشدارهای هم‌پوشانی
            </p>
          </div>
        </div> : null}

        <div className="space-y-3">
          {variants.map((variant) => {
            const canCompare =
              onCompareVariant != null &&
              (findCompareCategoryByVariantId(variant.id)?.variants.length ?? 0) >= 2;
            const ageSuitability = evaluateVariantAgeSuitability(variant.id, childAgeMonths);
            // The pinned visual supplies its own caption; the legacy badge describes a different asset.
            const publishedReference = supplementPublishedVisualFor(variant.id);
            const hasOwnerPhoto = ownerSupplementCardPackshotsFor(variant.id).some(photo => photo.primary);
            const provenance = resolveAssetProvenance(variant.id, variant.photoPath);
            const differentiators = extractVariantDifferentiators(
              `${variant.nameFa} ${variant.dosageFormFa} ${variant.elementalPerMlFa ?? ''}`,
            ).slice(0, 3);
            const provenanceClass =
              provenance.kind === 'VERIFIED_PACKAGING'
                ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
                  ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';

            const overlapWarning = variant.overlapWarningFa ? (
              <div data-testid="variant-overlap-warning" className="flex items-start gap-2 rounded-[10px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-2.5 text-xs font-bold leading-5 text-[var(--mano-danger)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{variant.overlapWarningFa}</span>
              </div>
            ) : null;

            const productUsage = (
              <div className="space-y-1.5 border-t border-[var(--mano-border)]/80 pt-2 text-xs leading-6">
                <p className="text-[var(--mano-ink)]">
                  <strong className="font-bold">نحوه مصرف: </strong>
                  {variant.howToUseFa}
                </p>
                <p className="font-semibold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                  <strong className="font-extrabold">زمان مصرف: </strong>
                  {variant.timingFa}
                </p>
                {!compactDetail ? <p className="text-xs text-[var(--mano-muted)]">
                  <strong className="font-bold">نگهداری و احتیاط: </strong>
                  {variant.storageOrSafetyNoteFa}
                </p> : null}
              </div>
            );

            return (
              <article
                key={variant.id}
                data-testid={`iranian-variant-${variant.id}`}
                className="space-y-3 border-b border-[var(--mano-primary-border)] px-1 pb-5 pt-3 last:border-b-0 sm:px-3 dark:border-[var(--mano-border)]"
              >
                <div className="flex items-start gap-3">
                  <VerifiedProductPhoto variant={variant} />
                  <div className="min-w-0 flex-1 space-y-1">
                    {!compactDetail ? <h5 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                      {variant.nameFa}
                    </h5> : null}
                    <div className="text-xs font-medium text-[var(--mano-muted)]">
                      {variant.brandMakerFa} · <span className="font-bold text-[var(--mano-primary)]">{variant.dosageFormFa}</span> · {variant.ageRangeFa}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {!publishedReference && !hasOwnerPhoto && <span
                        data-testid={`variant-provenance-${variant.id}`}
                        className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${provenanceClass}`}
                      >
                        {provenance.labelFa}
                      </span>}
                      {differentiators.map((diff) => (
                        <span
                          key={diff.code}
                          className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                            diff.caution
                              ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                              : 'bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                          }`}
                        >
                          {diff.labelFa}
                        </span>
                      ))}
                      {variant.elementalPerMlFa ? (
                        <span className="rounded-lg bg-[var(--mano-info-soft)] px-2 py-0.5 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                          مؤثره در واحد پایه: {variant.elementalPerMlFa}
                        </span>
                      ) : null}
                      {variant.openedShelfLifeFa ? (
                        <span
                          data-testid={`variant-shelf-life-${variant.id}`}
                          className="rounded-lg border border-[var(--mano-gold-border)]/80 bg-[var(--mano-gold-soft)] px-2 py-0.5 text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]"
                        >
                          {variant.openedShelfLifeFa}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {ageSuitability && ageSuitability.status !== 'suitable' ? (
                  <div
                    data-testid={`variant-age-badge-${variant.id}`}
                    className={`flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-xs font-bold ${
                      ageSuitability.status === 'avoid_under_12m'
                        ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                        : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                    }`}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{ageSuitability.badgeFa}</span>
                  </div>
                ) : null}

                {/* Safety & Feature Badges */}
                {variant.highlightsFa.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {variant.highlightsFa.map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-[var(--mano-surface-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--mano-success)] dark:bg-[var(--mano-success-soft)]/75"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                {!foodDetail ? detailSummary : null}
                {compactDetail ? overlapWarning : null}
                {foodDetail && <SupplementPackageFlavorGallery variantId={variant.id} />}

                {compactDetail ? <div className="rounded-xl border border-[var(--mano-border)] p-3 leading-6">
                  <p className="text-xs text-[var(--mano-muted)]">
                      <strong className="font-bold">نگهداری و احتیاط: </strong>
                      {variant.storageOrSafetyNoteFa}
                    </p>
                  {(formulaDetail || foodDetail) && <>
                    <p className="mt-1 text-xs font-bold text-[var(--mano-ink)]">{catalog.timingHeadlineFa}</p>
                    <p className="text-xs text-[var(--mano-muted)]">{catalog.timingDetailsFa}</p>
                  </>}
                </div> : null}

                {/* Food preparation and timing contain safety restrictions, so they cannot be collapsed. */}
                {foodDetail ? <>{detailSummary}{productUsage}</> : null}

                {/* Per-Dose Supplement Facts / Hygiene Active Ingredients Table */}
                {variant.ingredients.length > 0 ? detailSection('ترکیبات', `${compactDetailKind}-product-ingredients`, (
                  <div
                    data-testid={`variant-ingredients-table-${variant.id}`}
                    className="overflow-hidden rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-bg)] dark:bg-[var(--mano-surface-soft)]"
                  >
                    <div className="flex items-center gap-1.5 border-b border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 py-2 text-xs font-extrabold text-[var(--mano-primary)]">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                      <span>جدول ترکیبات ({variant.servingUnitFa})</span>
                    </div>
                    <div className="divide-y divide-[var(--mano-border)]/70">
                      {variant.ingredients.map((ing, ingIdx) => (
                        <div key={ingIdx} className="px-3 py-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--mano-ink)]">
                              {ing.nameFa}
                            </span>
                            <span className="max-w-full break-words rounded-md bg-[var(--mano-info-soft)] px-2 py-0.5 text-xs font-extrabold tabular-nums text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                              {ing.amountPerDoseFa}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">
                            {ing.roleOrNoteFa}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )) : null}

                {!foodDetail ? detailSection(formulaDetail ? 'آماده‌سازی و زمان‌بندی' : 'نحوه مصرف و زمان‌بندی', `${compactDetailKind}-product-use`, productUsage) : null}

                {!compactDetail ? overlapWarning : null}

                {canCompare ? (
                  <button
                    type="button"
                    onClick={() => onCompareVariant?.(variant)}
                    data-testid={`compare-trigger-${variant.id}`}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[var(--mano-primary)]/30 bg-[var(--mano-primary-soft)] px-3 text-xs font-extrabold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-primary-soft-hover)]"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>مقایسه با سایر برندهای ایرانی این دسته</span>
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>

        <div className="flex items-start gap-1.5 pt-1 text-xs leading-5 text-[var(--mano-muted)]">
          <Verified className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--mano-primary)]" />
          <span>
            نام و جدول ترکیبات صرفاً جهت آموزش و مقایسه علمی است؛ برچسب سری ساخت روی جعبه و نظر پزشک یا داروساز ملاک نهایی مصرف است.
          </span>
        </div>
      </div>
    </div>
  );
};

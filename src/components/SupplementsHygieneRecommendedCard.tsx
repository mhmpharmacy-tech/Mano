import React, { useRef, useState } from 'react';
import { ManoSupplementGlyph, hasManoSupplementGlyph } from './ManoSupplementGlyph.tsx';
import {
  AlertTriangle,
  Baby,
  Bath,
  ChevronLeft,
  Clock,
  Droplets,
  Info,
  Shield,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import {
  RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS,
  type RecommendedChildCareProduct,
} from '../data/supplementsHygiene.ts';
import { getIranianCatalogForGuideId } from '../data/iranianPediatricCatalog.ts';
import { IranianProductVariantsSection } from './IranianProductVariantsSection.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

interface SupplementsHygieneRecommendedCardProps {
  onAskPharmacist: (categoryId: string) => void;
  onOpenAllGuides?: () => void;
  embedded?: boolean;
  groupScope?: 'supplements' | 'hygiene';
}

function ProductIcon({ kind }: { kind: RecommendedChildCareProduct['iconKind'] }) {
  switch (kind) {
    case 'sun':
      return <Sun className="h-5 w-5" />;
    case 'drop':
      return <Droplets className="h-5 w-5" />;
    case 'child':
      return <Baby className="h-5 w-5" />;
    case 'shield':
      return <Shield className="h-5 w-5" />;
    case 'sparkles':
      return <Sparkles className="h-5 w-5" />;
    default:
      return <Sparkles className="h-5 w-5" />;
  }
}

export const SupplementsHygieneRecommendedCard: React.FC<SupplementsHygieneRecommendedCardProps> = ({
  onAskPharmacist,
  onOpenAllGuides,
  embedded = false,
  groupScope,
}) => {
  const [activeGroup, setActiveGroup] = useState<'supplements' | 'hygiene'>('supplements');
  const [selectedProduct, setSelectedProduct] = useState<RecommendedChildCareProduct | null>(null);
  const productTitleRef = useRef<HTMLHeadingElement>(null);

  const visibleProducts = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter((p) => p.group === (groupScope ?? activeGroup));

  return (
    <section
      data-testid="supplements-hygiene-recommended-card"
      className={embedded ? 'overflow-hidden' : 'mano-flow-section overflow-hidden'}
    >
      <div className={embedded ? 'flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mano-hairline)] pb-3' : 'flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mano-border)] px-3 py-4 sm:px-5'}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--mano-primary)]/15 text-[var(--mano-primary)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-[var(--mano-ink)]">
                {groupScope === 'supplements' ? 'مکمل‌های داروخانه‌ای کودک' : groupScope === 'hygiene' ? 'محصولات بهداشتی کودک' : 'مکمل‌ها و محصولات بهداشتی داروخانه‌ای ایران'}
              </h3>
            </div>
            <p className="text-xs text-[var(--mano-muted)]">
              تصویر محصول، جدول ترکیبات هر دوز، سقف ایمنی و تداخل‌های مهم (آموزشی و غیرتجاری)
            </p>
          </div>
        </div>

        {onOpenAllGuides ? (
          <button
            type="button"
            onClick={onOpenAllGuides}
            className="min-h-[44px] rounded-[14px] px-3 text-xs font-bold text-[var(--mano-primary)] hover:underline"
          >
            مقایسه و همه راهنماها
          </button>
        ) : null}
      </div>

      {!groupScope && <div className="grid grid-cols-2 gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={() => setActiveGroup('supplements')}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-2 text-xs font-extrabold transition-colors ${
            activeGroup === 'supplements'
              ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-muted)] dark:bg-[var(--mano-surface-soft)]'
          }`}
        >
          <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>مکمل‌های کودک (۵ دسته)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveGroup('hygiene')}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-2 text-xs font-extrabold transition-colors ${
            activeGroup === 'hygiene'
              ? 'border-[var(--mano-success)] bg-[var(--mano-success)] text-[var(--mano-on-primary)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-muted)] dark:bg-[var(--mano-surface-soft)]'
          }`}
        >
          <Bath className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>بهداشت کودک (۵ دسته)</span>
        </button>
      </div>}

      <div className="divide-y divide-[var(--mano-border)]/70 px-4 pt-2">
        {visibleProducts.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => setSelectedProduct(product)}
            data-testid={`supplement-product-${product.id}`}
            aria-haspopup="dialog"
            className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[14px] px-2 py-3 text-right transition-colors hover:bg-[var(--mano-surface-soft)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              {hasManoSupplementGlyph(product.id) ? (
                <ManoSupplementGlyph productId={product.id} />
              ) : product.photoPath ? (
                <img
                  src={product.photoPath}
                  alt={product.titleFa}
                  className="mano-product-photo aspect-square w-16 shrink-0 object-contain"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-surface-soft)] text-[var(--mano-primary)]">
                  <ProductIcon kind={product.iconKind} />
                </span>
              )}
              <div className="min-w-0">
                <div className="break-words text-sm font-bold text-[var(--mano-ink)]">
                  {product.titleFa}
                </div>
                <div className="break-words text-xs leading-5 text-[var(--mano-muted)]">
                  {product.subtitleFa} · {product.ageHintFa}
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--mano-primary-soft)]/80 px-2.5 py-1 text-xs font-bold text-[var(--mano-primary)]">
              <span>جدول ترکیبات</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </span>
          </button>
        ))}
      </div>

      <div className="p-4 pt-2">
        <button
          type="button"
          onClick={() => onAskPharmacist('supplement')}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          <Stethoscope className="h-4 w-4" />
          <span>نوشتن پرسش درباره مکمل و بهداشت</span>
        </button>
      </div>

      {selectedProduct ? (
        <AccessibleDialog
          id="mano-supplement-product-dialog"
          label={selectedProduct.titleFa}
          describedBy="mano-supplement-product-description"
          initialFocusRef={productTitleRef}
          fallbackFocusId="mano-main-content"
          onClose={() => setSelectedProduct(null)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3.5 overflow-y-auto overscroll-contain rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 outline-none sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <div className="text-xs font-semibold text-[var(--mano-primary)]">
                  {selectedProduct.categoryTagFa} · {selectedProduct.ageHintFa}
                </div>
                <h4 id="mano-supplement-product-title" ref={productTitleRef} tabIndex={-1} className="mt-1 text-base font-extrabold text-[var(--mano-ink)] outline-none">
                  {selectedProduct.titleFa}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedProduct.photoPath ? (
              <img
                src={selectedProduct.photoPath}
                alt={selectedProduct.titleFa}
                className="mano-product-photo h-36 w-full object-contain"
              />
            ) : null}

            <p id="mano-supplement-product-description" className="text-xs leading-5 text-[var(--mano-muted)]">
              {selectedProduct.subtitleFa}
            </p>

            {/* کاربرد مکمل / مراقبتی */}
            <div className="rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-primary)]">
                <Info className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.indicationTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[var(--mano-ink)]">
                {selectedProduct.indicationFa}
              </p>
            </div>

            {getIranianCatalogForGuideId(selectedProduct.id) ? (
              <IranianProductVariantsSection
                catalog={getIranianCatalogForGuideId(selectedProduct.id)!}
              />
            ) : null}

            {/* دوز پیشنهادی */}
            <div className="rounded-[14px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/65 p-3.5 dark:border-[var(--mano-border)]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                <Clock className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.recommendedDosageTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[var(--mano-ink)] dark:text-[var(--mano-info-ink)]">
                {selectedProduct.recommendedDosageFa}
              </p>
              <p className="mt-1 text-xs font-semibold text-[var(--mano-muted)]">
                زمان‌بندی: {selectedProduct.dosageTimingFa}
              </p>
            </div>

            {/* دوز ماکسیمم مجاز روزانه */}
            <div className="rounded-[14px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.maxDoseTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[var(--mano-banner-ink)]">
                {selectedProduct.maxDoseFa}
              </p>
            </div>

            {/* تداخل رایج دارویی و غذایی */}
            <div className="rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-danger)]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.commonInteractionsTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[var(--mano-danger-ink)]">
                {selectedProduct.commonInteractionsFa}
              </p>
            </div>

            <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
              {selectedProduct.selectionTipsFa.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>

            <p className="text-xs text-[var(--mano-muted)]">
              منبع علمی: {selectedProduct.sourceLabelFa}
            </p>

            <button
              type="button"
              onClick={() => {
                const cat = selectedProduct.pharmacistCategoryId;
                setSelectedProduct(null);
                onAskPharmacist(cat);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              <span>پرسش درباره این محصول</span>
            </button>
        </AccessibleDialog>
      ) : null}
    </section>
  );
};

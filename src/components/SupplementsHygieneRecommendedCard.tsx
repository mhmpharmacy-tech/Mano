import React, { useRef, useState } from 'react';
import { ManoSupplementGlyph, hasManoSupplementGlyph } from './ManoSupplementGlyph.tsx';
import {
  AlertTriangle,
  Baby,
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
}) => {
  const [activeGroup, setActiveGroup] = useState<'supplements' | 'hygiene'>('supplements');
  const [selectedProduct, setSelectedProduct] = useState<RecommendedChildCareProduct | null>(null);
  const productTitleRef = useRef<HTMLHeadingElement>(null);

  const visibleProducts = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter((p) => p.group === activeGroup);

  return (
    <section
      data-testid="supplements-hygiene-recommended-card"
      className="overflow-hidden rounded-[18px] border border-[#E5E0D5] bg-white dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D5] bg-[#E1F3F0]/70 px-5 py-4 dark:border-[#264148] dark:bg-[#192F34]/80">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#0F5C58]/15 text-[#0F5C58] dark:bg-[#66DFD1]/15 dark:text-[#66DFD1]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                مکمل‌ها و محصولات بهداشتی داروخانه‌ای ایران
              </h3>
            </div>
            <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
              تصویر محصول، جدول ترکیبات هر دوز، سقف ایمنی و تداخل‌های مهم (آموزشی و غیرتجاری)
            </p>
          </div>
        </div>

        {onOpenAllGuides ? (
          <button
            type="button"
            onClick={onOpenAllGuides}
            className="min-h-[44px] rounded-[14px] px-3 text-xs font-bold text-[#0F5C58] hover:underline dark:text-[#66DFD1]"
          >
            مقایسه و همه راهنماها
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={() => setActiveGroup('supplements')}
          className={`min-h-[42px] rounded-[12px] border text-xs font-extrabold transition-colors ${
            activeGroup === 'supplements'
              ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
              : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
          }`}
        >
          مکمل‌های کودک (۵ دسته)
        </button>
        <button
          type="button"
          onClick={() => setActiveGroup('hygiene')}
          className={`min-h-[42px] rounded-[12px] border text-xs font-extrabold transition-colors ${
            activeGroup === 'hygiene'
              ? 'border-[#266B45] bg-[#266B45] text-white dark:border-[#7ED4A3] dark:bg-[#7ED4A3] dark:text-[#0B1618]'
              : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
          }`}
        >
          بهداشت کودک (۵ دسته)
        </button>
      </div>

      <div className="divide-y divide-[#E5E0D5]/70 px-4 pt-2 dark:divide-[#264148]/70">
        {visibleProducts.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => setSelectedProduct(product)}
            data-testid={`supplement-product-${product.id}`}
            aria-haspopup="dialog"
            className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[14px] px-2 py-3 text-right transition-colors hover:bg-[#F1F7F5] dark:hover:bg-[#192F34]"
          >
            <div className="flex min-w-0 items-center gap-3">
              {hasManoSupplementGlyph(product.id) ? (
                <ManoSupplementGlyph productId={product.id} />
              ) : product.photoPath ? (
                <img
                  src={product.photoPath}
                  alt={product.titleFa}
                  className="mano-product-photo aspect-[4/3] w-16 shrink-0 rounded-[12px] border border-[#E5E0D5] object-contain dark:border-[#264148]"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F1F7F5] text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
                  <ProductIcon kind={product.iconKind} />
                </span>
              )}
              <div className="min-w-0">
                <div className="break-words text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                  {product.titleFa}
                </div>
                <div className="break-words text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
                  {product.subtitleFa} · {product.ageHintFa}
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E1F3F0]/80 px-2.5 py-1 text-[11px] font-bold text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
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
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#0F5C58] px-4 text-sm font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3.5 overflow-y-auto overscroll-contain rounded-[18px] border border-[#E5E0D5] bg-white p-5 outline-none dark:border-[#264148] dark:bg-[#122226] sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <div className="text-xs font-semibold text-[#0F5C58] dark:text-[#66DFD1]">
                  {selectedProduct.categoryTagFa} · {selectedProduct.ageHintFa}
                </div>
                <h4 id="mano-supplement-product-title" ref={productTitleRef} tabIndex={-1} className="mt-1 text-base font-extrabold text-[#122B2A] outline-none dark:text-[#F6F4EE]">
                  {selectedProduct.titleFa}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#476260] hover:bg-[#F1F7F5] dark:hover:bg-[#192F34]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedProduct.photoPath ? (
              <img
                src={selectedProduct.photoPath}
                alt={selectedProduct.titleFa}
                className="mano-product-photo h-32 w-full rounded-[16px] border border-[#E5E0D5] object-contain dark:border-[#264148]"
              />
            ) : null}

            <p id="mano-supplement-product-description" className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
              {selectedProduct.subtitleFa}
            </p>

            {/* کاربرد مکمل / مراقبتی */}
            <div className="rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] p-3.5 dark:border-[#264148] dark:bg-[#192F34]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
                <Info className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.indicationTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                {selectedProduct.indicationFa}
              </p>
            </div>

            {getIranianCatalogForGuideId(selectedProduct.id) ? (
              <IranianProductVariantsSection
                catalog={getIranianCatalogForGuideId(selectedProduct.id)!}
              />
            ) : null}

            {/* دوز پیشنهادی */}
            <div className="rounded-[14px] border border-[#BCDCE9] bg-[#E1F1F7]/65 p-3.5 dark:border-[#264148] dark:bg-[#142E3D]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#124C66] dark:text-[#75C9EE]">
                <Clock className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.recommendedDosageTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#D8F1FC]">
                {selectedProduct.recommendedDosageFa}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#476260] dark:text-[#A4BEB9]">
                زمان‌بندی: {selectedProduct.dosageTimingFa}
              </p>
            </div>

            {/* دوز ماکسیمم مجاز روزانه */}
            <div className="rounded-[14px] border border-[#EAD19E] bg-[#FBF1DC] p-3.5 dark:border-[#5C4624] dark:bg-[#332714]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#74450A] dark:text-[#F0C674]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.maxDoseTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#6B410B] dark:text-[#F8E3B8]">
                {selectedProduct.maxDoseFa}
              </p>
            </div>

            {/* تداخل رایج دارویی و غذایی */}
            <div className="rounded-[14px] border border-[#F2C9BE] bg-[#FCECE7] p-3.5 dark:border-[#6B3934] dark:bg-[#3A201E]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#B84231] dark:text-[#F49586]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.commonInteractionsTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#8E2B1E] dark:text-[#FCECE7]">
                {selectedProduct.commonInteractionsFa}
              </p>
            </div>

            <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
              {selectedProduct.selectionTipsFa.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>

            <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
              منبع علمی: {selectedProduct.sourceLabelFa}
            </p>

            <button
              type="button"
              onClick={() => {
                const cat = selectedProduct.pharmacistCategoryId;
                setSelectedProduct(null);
                onAskPharmacist(cat);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#0F5C58] px-4 text-sm font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
            >
              <span>پرسش درباره این محصول</span>
            </button>
        </AccessibleDialog>
      ) : null}
    </section>
  );
};

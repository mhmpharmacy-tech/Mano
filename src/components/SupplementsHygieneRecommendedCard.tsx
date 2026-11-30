import React, { useRef, useState } from 'react';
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
  const [selectedProduct, setSelectedProduct] = useState<RecommendedChildCareProduct | null>(null);
  const productTitleRef = useRef<HTMLHeadingElement>(null);

  return (
    <section
      data-testid="supplements-hygiene-recommended-card"
      className="overflow-hidden rounded-[18px] border border-[#E3DFD3] bg-white dark:border-[#2A4244] dark:bg-[#172728]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3DFD3] bg-[#DCE8DF]/70 px-5 py-4 dark:border-[#2A4244] dark:bg-[#1F3436]/80">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#426B59]/15 text-[#426B59] dark:bg-[#A7E1DF]/15 dark:text-[#A7E1DF]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
                آشنایی با دسته‌های مکمل و بهداشت کودک
              </h3>
            </div>
            <p className="text-xs text-[#52675D] dark:text-[#B2C2BC]">
              راهنمای آموزشی بدون معرفی برند تجاری؛ کاربرد، دوز مرجع، سقف ایمنی و تداخل‌ها
            </p>
          </div>
        </div>

        {onOpenAllGuides ? (
          <button
            type="button"
            onClick={onOpenAllGuides}
            className="min-h-[44px] rounded-[14px] px-3 text-xs font-bold text-[#426B59] hover:underline dark:text-[#A7E1DF]"
          >
            همه راهنماها
          </button>
        ) : null}
      </div>

      <div className="divide-y divide-[#E3DFD3]/70 px-4 dark:divide-[#2A4244]/70">
        {RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => setSelectedProduct(product)}
            data-testid={`supplement-product-${product.id}`}
            aria-haspopup="dialog"
            className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[14px] px-2 py-3 text-right transition-colors hover:bg-[#EDF4EF] dark:hover:bg-[#1F3436]"
          >
            <div className="flex min-w-0 items-center gap-3">
              {product.photoPath ? (
                <img
                  src={product.photoPath}
                  alt={product.titleFa}
                  className="h-12 w-12 shrink-0 rounded-[12px] border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#EDF4EF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
                  <ProductIcon kind={product.iconKind} />
                </span>
              )}
              <div className="min-w-0">
                <div className="break-words text-sm font-bold text-[#243D35] dark:text-[#F8F7F2]">
                  {product.titleFa}
                </div>
                <div className="break-words text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">
                  {product.subtitleFa} · {product.ageHintFa}
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DCE8DF]/80 px-2.5 py-1 text-[11px] font-bold text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]">
              <span>اطلاعات بیشتر</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </span>
          </button>
        ))}
      </div>

      <div className="p-4 pt-2">
        <button
          type="button"
          onClick={() => onAskPharmacist('supplement')}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#426B59] px-4 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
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
          backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/70 p-4 backdrop-blur-sm"
          panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3.5 overflow-y-auto overscroll-contain rounded-[18px] border border-[#E3DFD3] bg-white p-5 outline-none dark:border-[#2A4244] dark:bg-[#172728] sm:p-6"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 break-words">
                <div className="text-xs font-semibold text-[#426B59] dark:text-[#A7E1DF]">
                  {selectedProduct.categoryTagFa} · {selectedProduct.ageHintFa}
                </div>
                <h4 ref={productTitleRef} tabIndex={-1} className="mt-1 text-base font-extrabold text-[#243D35] outline-none dark:text-[#F8F7F2]">
                  {selectedProduct.titleFa}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="بستن"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] text-[#52675D] hover:bg-[#EDF4EF] dark:hover:bg-[#1F3436]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedProduct.photoPath ? (
              <img
                src={selectedProduct.photoPath}
                alt={selectedProduct.titleFa}
                className="h-32 w-full rounded-[16px] border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
              />
            ) : null}

            <p id="mano-supplement-product-description" className="text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">
              {selectedProduct.subtitleFa}
            </p>

            {/* کاربرد مکمل / مراقبتی */}
            <div className="rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] p-3.5 dark:border-[#2A4244] dark:bg-[#1F3436]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
                <Info className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.indicationTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#243D35] dark:text-[#F8F7F2]">
                {selectedProduct.indicationFa}
              </p>
            </div>

            {/* دوز پیشنهادی */}
            <div className="rounded-[14px] border border-[#B8D2E3] bg-[#DCEFF0]/65 p-3.5 dark:border-[#2A4244] dark:bg-[#1A3142]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2A587D] dark:text-[#7CC6EE]">
                <Clock className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.recommendedDosageTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#243D35] dark:text-[#D8EEFA]">
                {selectedProduct.recommendedDosageFa}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#52675D] dark:text-[#B2C2BC]">
                زمان‌بندی: {selectedProduct.dosageTimingFa}
              </p>
            </div>

            {/* دوز ماکسیمم مجاز روزانه */}
            <div className="rounded-[14px] border border-[#EEDBBE] bg-[#FDF5E6] p-3.5 dark:border-[#5A4929] dark:bg-[#332917]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#8A530B] dark:text-[#E0C997]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.maxDoseTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#6A4008] dark:text-[#F4DFB8]">
                {selectedProduct.maxDoseFa}
              </p>
            </div>

            {/* تداخل رایج دارویی و غذایی */}
            <div className="rounded-[14px] border border-[#EABAC0] bg-[#FDECEE] p-3.5 dark:border-[#72443B] dark:bg-[#4A1D22]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#B93838] dark:text-[#F28B95]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{selectedProduct.commonInteractionsTitleFa}</span>
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[#6B1D1D] dark:text-[#FDECEE]">
                {selectedProduct.commonInteractionsFa}
              </p>
            </div>

            <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6 text-[#243D35] dark:text-[#F8F7F2]">
              {selectedProduct.selectionTipsFa.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>

            <p className="text-[11px] text-[#52675D] dark:text-[#B2C2BC]">
              منبع علمی: {selectedProduct.sourceLabelFa}
            </p>

            <button
              type="button"
              onClick={() => {
                const cat = selectedProduct.pharmacistCategoryId;
                setSelectedProduct(null);
                onAskPharmacist(cat);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#426B59] px-4 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
            >
              <span>پرسش درباره این محصول</span>
            </button>
        </AccessibleDialog>
      ) : null}
    </section>
  );
};

import React, { useState } from 'react';

export type PackImageRelation = 'exact_verified' | 'representative_family' | 'missing_placeholder';

export interface ProductImageFrameProps {
  src?: string;
  alt: string;
  categoryLabelFa: string;
  categoryToneClass?: string;
  strengthOrVolumeBadgeFa?: string;
  imageRelation: PackImageRelation;
  fallbackIconLabelFa?: string;
}

export const ProductImageFrame: React.FC<ProductImageFrameProps> = ({
  src,
  alt,
  categoryLabelFa,
  categoryToneClass = 'bg-slate-50 text-slate-700 border-slate-200',
  strengthOrVolumeBadgeFa,
  imageRelation,
  fallbackIconLabelFa = 'در انتظار عکس بسته واقعی',
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && src.trim()) && !failed;
  const effectiveRelation: PackImageRelation = showImage ? imageRelation : 'missing_placeholder';

  return (
    <div
      dir="rtl"
      className="relative flex flex-col items-center justify-center aspect-square w-full rounded-2xl border border-slate-200/80 bg-[#FFFFFF] shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden p-3"
    >
      <span
        className={`absolute top-2 right-2 z-10 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${categoryToneClass}`}
      >
        {categoryLabelFa}
      </span>

      {strengthOrVolumeBadgeFa && (
        <span className="absolute top-2 left-2 z-10 inline-flex items-center rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-medium text-white tabular-nums">
          {strengthOrVolumeBadgeFa}
        </span>
      )}

      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-[82%] w-[82%] object-contain select-none transition-transform duration-200"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center gap-1.5 px-3">
          <div className="w-12 h-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-lg">
            Rx
          </div>
          <span className="text-[11px] font-medium text-slate-600">{fallbackIconLabelFa}</span>
        </div>
      )}

      <span className="mt-1.5 inline-flex items-center rounded-md bg-slate-100/90 px-2 py-0.5 text-[10px] text-slate-700">
        {effectiveRelation === 'exact_verified'
          ? 'تصویر بسته‌بندی دقیق'
          : effectiveRelation === 'representative_family'
            ? 'تصویر نماینده خانواده محصول'
            : 'تصویر بسته‌بندی در حال تکمیل'}
      </span>
    </div>
  );
};

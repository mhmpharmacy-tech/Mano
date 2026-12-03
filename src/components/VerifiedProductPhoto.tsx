import { useState } from 'react';
import { Droplets, FlaskConical, Package, Sparkles, ZoomIn } from 'lucide-react';
import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';
import photoReview from '../../docs/product-photo-review.json';

function getDosageVisualStyle(dosageFormFa: string) {
  const normalized = dosageFormFa.trim();
  if (normalized.includes('قطره')) {
    return {
      Icon: Droplets,
      shortForm: 'قطره خوراکی',
      containerClass:
        'border-[#BCDCE9] bg-gradient-to-b from-[#E1F1F7] to-white text-[#124C66] dark:border-[#28536B] dark:from-[#142E3D] dark:to-[#122226] dark:text-[#75C9EE]',
      chipClass: 'bg-[#124C66]/10 text-[#124C66] dark:bg-[#75C9EE]/15 dark:text-[#75C9EE]',
    };
  }
  if (normalized.includes('شربت') || normalized.includes('سوسپانسیون') || normalized.includes('محلول')) {
    return {
      Icon: FlaskConical,
      shortForm: 'شربت / سوسپانسیون',
      containerClass:
        'border-[#BCE2DC] bg-gradient-to-b from-[#E1F3F0] to-white text-[#0F5C58] dark:border-[#265553] dark:from-[#143232] dark:to-[#122226] dark:text-[#66DFD1]',
      chipClass: 'bg-[#0F5C58]/10 text-[#0F5C58] dark:bg-[#66DFD1]/15 dark:text-[#66DFD1]',
    };
  }
  if (normalized.includes('ساشه') || normalized.includes('پودر') || normalized.includes('قوطی')) {
    return {
      Icon: Package,
      shortForm: 'پودر / ساشه',
      containerClass:
        'border-[#EAD19E] bg-gradient-to-b from-[#FBF1DC] to-white text-[#74450A] dark:border-[#5C4624] dark:from-[#332714] dark:to-[#122226] dark:text-[#F0C674]',
      chipClass: 'bg-[#945B10]/10 text-[#74450A] dark:bg-[#F0C674]/15 dark:text-[#F0C674]',
    };
  }
  return {
    Icon: Sparkles,
    shortForm: normalized || 'فرآورده مراقبتی',
    containerClass:
      'border-[#D5CBEA] bg-gradient-to-b from-[#EFEBF8] to-white text-[#5B458B] dark:border-[#4B3F6E] dark:from-[#27213B] dark:to-[#122226] dark:text-[#C4B3F0]',
    chipClass: 'bg-[#5B458B]/10 text-[#5B458B] dark:bg-[#C4B3F0]/15 dark:text-[#C4B3F0]',
  };
}

export function VerifiedProductPhoto({ variant }: { variant: IranianPharmacyProductVariant }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const review = photoReview.records.find((record) => record.id === variant.id);
  const dedicated = /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(variant.photoPath);
  const approved =
    review?.status === 'approved' &&
    review.localPath === variant.photoPath &&
    typeof review.approvedSha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(review.approvedSha256);

  if (!dedicated || !approved || failedPath === variant.photoPath) {
    const visual = getDosageVisualStyle(variant.dosageFormFa);
    const Icon = visual.Icon;
    return (
      <div
        className={`mano-product-photo flex min-h-24 w-28 max-w-[36%] shrink-0 flex-col items-center justify-between gap-1.5 rounded-[18px] border p-2.5 text-center shadow-2xs ${visual.containerClass}`}
        data-testid="product-photo-unavailable"
      >
        <span className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[10px] font-extrabold ${visual.chipClass}`}>
          {variant.brandMakerFa}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 shadow-2xs dark:bg-[#0B1618]/50">
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </span>
        <span className="text-[10px] font-bold leading-4 opacity-90">
          {review?.status === 'requires-exact-variant'
            ? 'بسته‌بندی وابسته به برند • در انتظار تایید'
            : 'نشان برند • در انتظار تایید عکس'}
        </span>
      </div>
    );
  }

  return (
    <a
      href={variant.photoPath}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`مشاهده تصویر بزرگ ${variant.nameFa} (پنجره جدید)`}
      className="relative block w-28 max-w-[36%] shrink-0 rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C58]"
      data-testid="product-photo-approved"
    >
      <img
        src={variant.photoPath}
        alt={variant.nameFa}
        loading="lazy"
        decoding="async"
        width={640}
        height={480}
        onError={() => setFailedPath(variant.photoPath)}
        className="mano-product-photo aspect-[4/3] w-full object-contain"
      />
      <span aria-hidden="true" className="absolute bottom-1 end-1 rounded-full bg-white/90 p-1 text-[#0F5C58]">
        <ZoomIn className="h-4 w-4" />
      </span>
    </a>
  );
}

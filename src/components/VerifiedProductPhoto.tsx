import { useState } from 'react';
import { ImageOff, ZoomIn } from 'lucide-react';
import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';
import photoReview from '../../docs/product-photo-review.json';

export function VerifiedProductPhoto({ variant }: { variant: IranianPharmacyProductVariant }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const review = photoReview.records.find((record) => record.id === variant.id);
  const dedicated = /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(variant.photoPath);
  const approved = review?.status === 'approved' && review.localPath === variant.photoPath &&
    typeof review.approvedSha256 === 'string' && /^[a-f0-9]{64}$/.test(review.approvedSha256);
  if (!dedicated || !approved || failedPath === variant.photoPath) {
    return <div className="mano-product-photo flex min-h-24 w-24 shrink-0 flex-col items-center justify-center gap-1 p-2 text-center text-[#476260] dark:text-[#A4BEB9]" data-testid="product-photo-unavailable">
      <ImageOff aria-hidden="true" className="h-5 w-5"/>
      <span className="text-[11px] leading-5">{review?.status === 'requires-exact-variant' ? 'بسته‌بندی وابسته به برند' : 'عکس اختصاصی در انتظار تأیید'}</span>
    </div>;
  }
  return <a href={variant.photoPath} target="_blank" rel="noopener noreferrer" aria-label={`مشاهده تصویر بزرگ ${variant.nameFa} (پنجره جدید)`} className="relative block w-28 max-w-[36%] shrink-0 rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C58]" data-testid="product-photo-approved">
    <img src={variant.photoPath} alt={variant.nameFa} loading="lazy" decoding="async" width={640} height={480} onError={() => setFailedPath(variant.photoPath)} className="mano-product-photo aspect-[4/3] w-full object-contain"/>
    <span aria-hidden="true" className="absolute bottom-1 end-1 rounded-full bg-white/90 p-1 text-[#0F5C58]"><ZoomIn className="h-4 w-4"/></span>
  </a>;
}

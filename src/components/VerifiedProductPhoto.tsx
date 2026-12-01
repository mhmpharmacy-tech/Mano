import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';

// A category illustration is not evidence of a particular branded package.
export function VerifiedProductPhoto({ variant }: { variant: IranianPharmacyProductVariant }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const dedicated = /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(variant.photoPath);
  if (!dedicated || failedPath === variant.photoPath) {
    return <div className="mano-product-photo flex min-h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 p-2 text-center text-[#476260] dark:text-[#A4BEB9]" data-testid="product-photo-unavailable"><ImageOff aria-hidden="true" className="h-5 w-5"/><span className="text-[10px] leading-4">عکس اختصاصی در انتظار تأیید</span></div>;
  }
  return <img src={variant.photoPath} alt={variant.nameFa} loading="lazy" onError={() => setFailedPath(variant.photoPath)} className="mano-product-photo aspect-[4/3] w-24 shrink-0 object-contain"/>;
}

import ownerShelfVariantVisuals from '../data/catalog-review/owner-shelf-variant-visuals.json';
import { ownerSupplementCardPackshotsFor } from '../domain/ownerSupplementCardPackshots.ts';
import { supplementPublishedVisualFor } from '../domain/supplementPublishedVisual.ts';
import { normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
import publishedPhotos from '../data/catalog-review/published-product-photos.json';
import { publishedPackageVisualCaption, type PublishedPackageVisual } from '../domain/publishedPackageVisual.ts';
import { useState } from 'react';
import { Droplets, FlaskConical, Package, Sparkles, ZoomIn } from 'lucide-react';
import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';
import photoReview from '../../docs/product-photo-review.json';
import centralAssetRegistry from '../data/catalog-review/central-asset-registry.json';

interface CentralRegistryAsset {
  productId: string;
  webPath?: string | null;
  sha256?: string | null;
  imageOrigin?: string;
  confidenceTier?: string;
  displayAllowed?: boolean;
}

const REGISTRY_ASSETS: readonly CentralRegistryAsset[] =
  (centralAssetRegistry as { assets?: CentralRegistryAsset[] }).assets ?? [];

function getDosageVisualStyle(dosageFormFa: string) {
  const normalized = dosageFormFa.trim();
  const neutralContainer =
    'border-[var(--mano-border)] bg-white text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]';
  if (normalized.includes('قطره')) {
    return {
      Icon: Droplets,
      shortForm: 'قطره',
      containerClass: neutralContainer,
      chipClass: 'bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
    };
  }
  if (normalized.includes('شربت') || normalized.includes('سوسپانسیون') || normalized.includes('محلول')) {
    return {
      Icon: FlaskConical,
      shortForm: 'شربت / سوسپانسیون',
      containerClass: neutralContainer,
      chipClass: 'bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]',
    };
  }
  if (normalized.includes('ساشه') || normalized.includes('پودر') || normalized.includes('قوطی')) {
    return {
      Icon: Package,
      shortForm: 'پودر / ساشه',
      containerClass: neutralContainer,
      chipClass: 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
    };
  }
  return {
    Icon: Sparkles,
    shortForm: normalized || 'فرآورده مراقبتی',
    containerClass: neutralContainer,
    chipClass: 'bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]',
  };
}

export function VerifiedProductPhoto({ variant }: { variant: IranianPharmacyProductVariant }) {
  // Each candidate is attempted at most once per variant. A failed derivative may
  // retry only its own approved unflagged source, never another package.
  const [failedPaths, setFailedPaths] = useState<ReadonlySet<string>>(() => new Set());
  const candidateKey = (path:string) => variant.id + ':' + path;
  const failed = (path:string) => failedPaths.has(candidateKey(path));
  const markFailed = (path:string) => setFailedPaths(previous => {
    const key = candidateKey(path);
    return previous.has(key) ? previous : new Set([...previous,key]);
  });
  const reconstruction = ownerShelfVariantVisuals.items.find(row =>
    row.variantId === variant.id && row.path === variant.photoPath &&
    (row.visualKind === 'reference_reconstruction' || row.visualKind === 'photographic_reference') && /^[a-f0-9]{64}$/.test(row.sha256));
  if (reconstruction && !failed(reconstruction.path)) {
    return <figure className="w-28 max-w-[36%] shrink-0" data-testid="owner-shelf-reconstruction">
      <a href={reconstruction.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهده تصویر بزرگ ${variant.nameFa}`}>
        <img src={reconstruction.path} alt={variant.nameFa} width={1600} height={1600} loading="lazy" decoding="async" onError={() => markFailed(reconstruction.path)} className="mano-product-photo aspect-square w-full object-contain" />
      </a>
      <figcaption className="mt-1 text-xs leading-5">{reconstruction.visualKind === 'photographic_reference' ? 'عکس بسته‌بندی برای شناخت محصول؛ متن برچسب تأیید نشده است.' : 'بازسازی تصویری برای شناخت بسته؛ متن برچسب تأیید نشده است.'}</figcaption>
    </figure>;
  }
  const ownerPhoto = ownerSupplementCardPackshotsFor(variant.id).find(row => row.primary);
  if (ownerPhoto && !failed(ownerPhoto.path)) {
    return <figure className="w-28 max-w-[36%] shrink-0" data-testid="owner-supplement-card-photo">
      <a href={ownerPhoto.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهدهٔ تصویر بزرگ ${ownerPhoto.name}`}>
        <img src={ownerPhoto.path} alt={ownerPhoto.name} width={1600} height={1600} loading="lazy" decoding="async" onError={() => markFailed(ownerPhoto.path)} className="aspect-square w-full rounded-[18px] bg-white object-contain" />
      </a>
      <figcaption className="mt-1 text-xs leading-5">
        {ownerPhoto.scope === 'family_flavor_reference' ? `${ownerPhoto.name} · نمونهٔ یکی از طعم‌ها` : ownerPhoto.scope === 'foreign_package_reference' ? `${ownerPhoto.name} · نمونهٔ بسته‌بندی خارجی؛ Smart Choice FSMP نیست.` : ownerPhoto.name} · فقط برای شناخت بسته؛ متن برچسب و اطلاعات بالینی از عکس تأیید نشده‌اند.
      </figcaption>
    </figure>;
  }
  const publishedMatches = publishedPhotos.entries.filter(entry => entry.productKey === 'variant:' + variant.id);
  const reference = supplementPublishedVisualFor(variant.id);
  const published = reference?.visual ?? (publishedMatches.length === 1 ? publishedMatches[0] : undefined);
  if (published && published.clinicalApprovalGranted === false &&
      (reference || (published.visualKind === 'photographic_reference' && published.path === variant.photoPath && /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(published.path))) &&
      /^[a-f0-9]{64}$/.test(published.sha256) &&
      !failed(published.path)) {
    return <figure className="w-28 max-w-[36%] shrink-0">
      <a href={published.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهده تصویر بزرگ ${variant.nameFa} (پنجره جدید)`} data-testid="product-photo-published" className="block rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
        <img src={normalizedPackshotPath(published.path,published.sha256)} alt={published.name} width={1600} height={1600} loading="lazy" decoding="async" onError={event=>{if(!recoverPackshotImage(event.currentTarget,published.path,published.sha256))markFailed(published.path);}} className="mano-product-photo aspect-square w-full object-contain" />
      </a>
      <figcaption className="mt-1 text-xs leading-5">{[reference?.caption ?? publishedPackageVisualCaption(published as PublishedPackageVisual), 'تصویر تأیید بالینی نیست.'].filter(Boolean).join(' · ')}</figcaption>
    </figure>;
  }
  const review = photoReview.records.find((record) => record.id === variant.id) as
    | ((typeof photoReview.records)[number] & {
        watermarkAudit?: { status?: string; detectedWatermark?: string };
      })
    | undefined;
  const registryEntry = REGISTRY_ASSETS.find((entry) => entry.productId === variant.id);
  const watermarkFlagged = review?.watermarkAudit?.status === 'retail-watermark-flagged';
  const dedicated = /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(variant.photoPath);
  const approvedByReview =
    review?.status === 'approved' &&
    review.localPath === variant.photoPath &&
    typeof review.approvedSha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(review.approvedSha256);
  const approvedByRegistry =
    registryEntry?.displayAllowed === true &&
    registryEntry.imageOrigin === 'original_packaging' &&
    registryEntry.confidenceTier === 'approved_original' &&
    registryEntry.webPath === variant.photoPath &&
    typeof registryEntry.sha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(registryEntry.sha256);
  const approved = !watermarkFlagged && (approvedByReview || approvedByRegistry);

  if (!dedicated || !approved || failed(variant.photoPath)) {
    const visual = getDosageVisualStyle(variant.dosageFormFa);
    const Icon = visual.Icon;
    return (
      <div
        className={`mano-product-photo flex aspect-square w-28 max-w-[36%] shrink-0 flex-col items-center justify-between gap-1.5 rounded-[16px] border p-2.5 text-center ${visual.containerClass}`}
        data-testid="product-photo-unavailable"
      >
        <span className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-bold ${visual.chipClass}`}>
          {variant.brandMakerFa}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-primary)]">
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </span>
        <span className="text-[11px] font-bold leading-4 text-[var(--mano-muted)]">
          {watermarkFlagged
            ? 'تصویر ثبت نشده'
            : review?.status === 'requires-exact-variant'
              ? 'وابسته به برند'
              : 'نشان راهنما'}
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
      className="relative block w-28 max-w-[36%] shrink-0 rounded-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"
      data-testid="product-photo-approved"
    >
      <img
        src={normalizedPackshotPath(variant.photoPath,registryEntry?.sha256??undefined)}
        alt={variant.nameFa}
        loading="lazy"
        decoding="async"
        width={1600}
        height={1600}
        onError={event => {if(!recoverPackshotImage(event.currentTarget,variant.photoPath,registryEntry?.sha256??undefined))markFailed(variant.photoPath);}}
        className="mano-product-photo aspect-square w-full object-contain"
      />
      <span aria-hidden="true" className="absolute bottom-1.5 end-1.5 rounded-full border border-[var(--mano-border)] bg-white/95 p-1 text-[var(--mano-primary)]">
        <ZoomIn className="h-3.5 w-3.5" />
      </span>
    </a>
  );
}

export function SupplementPackageFlavorGallery({ variantId }: { variantId: string }) {
  const photos = ownerSupplementCardPackshotsFor(variantId).filter(photo => photo.scope === 'family_flavor_reference');
  if (photos.length < 2) return null;
  return <details className="rounded-xl border border-[var(--mano-border)] p-3" data-testid="supplement-pack-flavors">
    <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">عکس بسته‌های پنج طعم گین‌آپ</summary>
    <p className="mb-2 text-xs leading-6 text-[var(--mano-muted)]">عکس‌ها فقط برای تشخیص طعم و ظاهر بسته‌اند؛ ترکیب، آلرژن‌ها و روش آماده‌سازی را از بستهٔ خودتان بررسی کنید.</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map(photo => <figure key={photo.id} className="min-w-0">
        <a href={photo.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهدهٔ تصویر بزرگ ${photo.name}`}>
          <img src={photo.path} alt={photo.name} width={1600} height={1600} loading="lazy" decoding="async" className="aspect-square w-full rounded-lg bg-white object-contain" />
        </a>
        <figcaption className="mt-1 break-words text-xs leading-6">{photo.name}</figcaption>
      </figure>)}
    </div>
  </details>;
}

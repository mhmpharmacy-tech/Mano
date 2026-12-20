import { ownerSupplementCardPackshotsFor } from '../domain/ownerSupplementCardPackshots.ts';
import { supplementPublishedVisualFor } from '../domain/supplementPublishedVisual.ts';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';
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
  if (normalized.includes('قطره')) {
    return {
      Icon: Droplets,
      shortForm: 'قطره خوراکی',
      containerClass:
        'border-[var(--mano-info-border)] bg-gradient-to-b from-[var(--mano-info-soft)] to-[var(--mano-surface)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
      chipClass: 'bg-[var(--mano-info)]/12 text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]',
    };
  }
  if (normalized.includes('شربت') || normalized.includes('سوسپانسیون') || normalized.includes('محلول')) {
    return {
      Icon: FlaskConical,
      shortForm: 'شربت / سوسپانسیون',
      containerClass:
        'border-[var(--mano-primary-border)] bg-gradient-to-b from-[var(--mano-primary-soft)] to-[var(--mano-surface)] text-[var(--mano-primary)]',
      chipClass: 'bg-[var(--mano-primary)]/12 text-[var(--mano-primary)]',
    };
  }
  if (normalized.includes('ساشه') || normalized.includes('پودر') || normalized.includes('قوطی')) {
    return {
      Icon: Package,
      shortForm: 'پودر / ساشه',
      containerClass:
        'border-[var(--mano-gold-border)] bg-gradient-to-b from-[var(--mano-gold-soft)] to-[var(--mano-surface)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
      chipClass: 'bg-[var(--mano-gold)]/12 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]',
    };
  }
  return {
    Icon: Sparkles,
    shortForm: normalized || 'فرآورده مراقبتی',
    containerClass:
      'border-[var(--mano-plum-border)] bg-gradient-to-b from-[var(--mano-plum-soft)] to-[var(--mano-surface)] text-[var(--mano-plum)]',
    chipClass: 'bg-[var(--mano-plum)]/12 text-[var(--mano-plum)]',
  };
}

export function VerifiedProductPhoto({ variant }: { variant: IranianPharmacyProductVariant }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const ownerPhoto = ownerSupplementCardPackshotsFor(variant.id).find(row => row.primary);
  if (ownerPhoto && failedPath !== ownerPhoto.path) {
    return <figure className="w-28 max-w-[36%] shrink-0" data-testid="owner-supplement-card-photo">
      <a href={ownerPhoto.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهدهٔ تصویر بزرگ ${ownerPhoto.name}`}>
        <img src={ownerPhoto.path} alt={ownerPhoto.name} width={1600} height={1600} loading="lazy" decoding="async" onError={() => setFailedPath(ownerPhoto.path)} className="aspect-square w-full rounded-[18px] bg-white object-contain" />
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
      failedPath !== published.path) {
    return <figure className="w-28 max-w-[36%] shrink-0">
      <a href={published.path} target="_blank" rel="noopener noreferrer" aria-label={`مشاهده تصویر بزرگ ${variant.nameFa} (پنجره جدید)`} data-testid="product-photo-published">
        <img src={normalizedPackshotPath(published.path,published.sha256)} alt={published.name} width={1600} height={1600} loading="lazy" decoding="async" onError={()=>setFailedPath(published.path)} className="aspect-square w-full rounded-[18px] bg-white object-contain" />
      </a>
      <figcaption className="mt-1 text-xs leading-5">{reference?.caption ?? publishedPackageVisualCaption(published as PublishedPackageVisual)} · تصویر تأیید بالینی نیست.</figcaption>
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

  if (!dedicated || !approved || failedPath === variant.photoPath) {
    const visual = getDosageVisualStyle(variant.dosageFormFa);
    const Icon = visual.Icon;
    return (
      <div
        className={`mano-product-photo flex min-h-24 w-28 max-w-[36%] shrink-0 flex-col items-center justify-between gap-1.5 rounded-[18px] border p-2.5 text-center ${visual.containerClass}`}
        data-testid="product-photo-unavailable"
      >
        <span className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-xs font-bold ${visual.chipClass}`}>
          {variant.brandMakerFa}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 dark:bg-[var(--mano-overlay)]/50">
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </span>
        <span className="text-xs font-bold leading-4 opacity-90">
          {watermarkFlagged
            ? 'تصویر بسته ثبت نشده — برچسب را بررسی کنید'
            : review?.status === 'requires-exact-variant'
              ? 'ظاهر بسته وابسته به برند است'
              : 'نشان راهنمای محصول'}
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
        width={640}
        height={480}
        onError={() => setFailedPath(variant.photoPath)}
        className="mano-product-photo aspect-[4/3] w-full object-contain"
      />
      <span aria-hidden="true" className="absolute bottom-1 end-1 rounded-full bg-white/90 p-1 text-[var(--mano-primary)]">
        <ZoomIn className="h-4 w-4" />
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

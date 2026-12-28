import photos from '../data/catalog-review/published-product-photos.json';
import { isOwnerCatalogVisible } from '../domain/unifiedProductReview.ts';
import { normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';

export const orbitPackageKeys = [
  'base:alhavi-adokid', 'base:alhavi-neo-zinc', 'base:zisttakhmir-pedilact', 'base:bsk-liposofer',
];
const shelfLabels = ['آدوکید', 'نئوزینک', 'پدی‌لاکت', 'لیپوزوفر'];
const shelfPhotos = orbitPackageKeys.flatMap(key =>
  photos.entries.filter(photo => photo.productKey === key && isOwnerCatalogVisible(key)));

export function OrbitShelf() {
  return <span className="orbit-shelf">{shelfPhotos.map(photo =>
    <span key={photo.productKey}>
    <img src={normalizedPackshotPath(photo.path, photo.sha256)} alt=""
      onError={event => {
        if (!recoverPackshotImage(event.currentTarget, photo.path)) event.currentTarget.hidden = true;
      }} />
    <small>{shelfLabels[orbitPackageKeys.indexOf(photo.productKey)]}</small>
    </span>)}</span>;
}

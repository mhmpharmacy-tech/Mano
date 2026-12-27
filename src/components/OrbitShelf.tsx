import photos from '../data/catalog-review/published-product-photos.json';
import { isOwnerCatalogVisible } from '../domain/unifiedProductReview.ts';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';
const shelfKeys = new Set(['base:alhavi-adokid','base:alhavi-neo-zinc','variant:var_iron_liposofer_forte','variant:var_multi_vivakids_drops']);
const shelfPhotos = photos.entries.filter(p=>shelfKeys.has(p.productKey) && isOwnerCatalogVisible(p.productKey));
export function OrbitShelf() {
  return <span className="orbit-shelf">{shelfPhotos.map(photo =>
    <img key={photo.productKey} src={normalizedPackshotPath(photo.path, photo.sha256)} alt="" />)}</span>;
}

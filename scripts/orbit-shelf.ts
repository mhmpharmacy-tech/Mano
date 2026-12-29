import {orbitPackageKeys} from '../src/domain/orbitShelfKeys.ts';
import published from '../src/data/catalog-review/published-product-photos.json';
import scope from '../src/data/clinical-rules/owner-catalog-scope-v71.json';
import {normalizedPackshotPath,packshotSizes} from '../src/domain/normalizedPackshotPath.ts';

// Resolve only these four display bindings at build time, without shipping the catalog to Home.
export function orbitShelfPhotos() {
  return orbitPackageKeys.flatMap(key=>{
    if(scope.excludedKeys.includes(key)) return [];
    const photos=published.entries.filter(photo=>photo.productKey===key);
    if(photos.length!==1) return [];
    const photo=photos[0];
    const src=normalizedPackshotPath(photo.path,photo.sha256);
    return [{key,src,sizes:src===photo.path?undefined:packshotSizes(photo.path)}];
  });
}

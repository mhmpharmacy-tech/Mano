// Display only. The original Emad source remains available for other brand references.
export const clomazolKey = 'family:clotrimazole-tehranchemie-cream-15';
const original = 'bbc17d5e36e274ee829e5fea6ec7f5c852b6c8c753ebf368708803b36e6694d8';
const digest = 'e25286f35b89dfaf58a924ebcc532fc4b0e5480e5efc73861ce5b6c2fbab779a';
export const clomazolDisplayPath = '/assets/images/packshot-upgrades/' + digest + '.webp';
export function clomazolDisplay(key: string, row: { productKey:string; path:string; sha256?:string; ownerVisualApproved?:boolean; labelTextVerified?:boolean; clinicalApprovalGranted?:boolean }) {
  if (key !== clomazolKey || row.productKey !== key || row.sha256 !== original ||
      row.path !== '/assets/images/family-representatives/' + original + '.webp' ||
      row.ownerVisualApproved !== true || row.labelTextVerified !== false || row.clinicalApprovalGranted !== false) return undefined;
  return {
    path: clomazolDisplayPath, sha256: digest,
    sourceName: 'کلومازول تهران‌شیمی — کرم موضعی کلوتریمازول ۱٪، ۱۵ گرم',
    sourceArchive: 'docs/review/packshot-sources/ec2ccdb473405724c96e53fc280363dc13746df8213db4df74e4c2e2bbb42192.png',
    imageOrigin: 'reference_artwork' as const,
    limitation: 'فقط برای شناسایی ظاهر جعبهٔ کلومازول تهران‌شیمی.',
    representedProductKeys: [] as string[],
    otherBrandNames: [] as string[],
    clinicalApprovalGranted: false as const, labelTextVerified: false as const,
  };
}

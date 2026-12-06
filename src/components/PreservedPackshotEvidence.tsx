import {preservedManifests,preservedFiles} from './reviewPhotoAssets.ts';
import exactRegistry from '../data/catalog-review/family-reference-photos.json';
type Evidence = {productKey:string;file:string;sourceImageUrl?:string;width:number;height:number;photoApproved:boolean;labelVerified:boolean;clinicalApproved:boolean;runtimeImported:boolean};
type Manifest = {schemaVersion:number;mode:string;entries:Evidence[]};
const flags = (r:Evidence) => r.photoApproved===false && r.labelVerified===false && r.clinicalApproved===false && r.runtimeImported===false;
const exactIds = new Set(exactRegistry.entries.map(e=>'family:'+e.id));
export function PreservedPackshotEvidence({productKey}:{productKey:string}){
  if(import.meta.env.VITE_MANO_CATALOG_REVIEW!=='true'||exactIds.has(productKey))return null;
  const rows=Object.entries(preservedManifests).flatMap(([path,value])=>{
    const m=value as Manifest;
    if(m.schemaVersion!==1||!Array.isArray(m.entries))return [];
    return m.entries.filter(r=>r.productKey===productKey&&flags(r)&&/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(r.file)).flatMap(r=>{
      const src=preservedFiles[path.replace(/manifest\.json$/,r.file)];
      return src?[{r,src,mode:m.mode}]:[];
    });
  });
  if(!rows.length)return null;
  return <details key={productKey} className="space-y-2 rounded-[14px] border border-[var(--mano-border)] p-3" data-testid="preserved-packshot-evidence">
    <summary className="cursor-pointer font-bold text-sm">مراجع تصویری برای تطبیق ({rows.length})</summary>
    <p className="text-xs leading-6">فقط بازبینی داخلی داروساز؛ این تصاویر ممکن است تاریخی، کم‌وضوح یا مربوط به نسخه متفاوت بسته باشند. عکس تأییدشده محصول یا مدرک دوز و مصرف نیستند.</p>
    {rows.map(({r,src,mode})=><figure key={src} className="space-y-1 border-t border-[var(--mano-border)] py-2">
      <div className="flex items-center justify-center rounded-xl bg-[var(--mano-packshot-bg)] p-3" data-testid="packshot-neutral-frame">
        <img src={src} alt="مرجع تصویری تأییدنشده برای تطبیق بسته" loading="lazy" decoding="async" className="mx-auto max-h-[360px] max-w-full object-contain"/>
      </div>
      <figcaption className="text-xs">در انتظار تطبیق · {r.width} × {r.height}{mode==='historical_review_only'?' · مرجع تاریخی':mode==='thumbnail_review_only'?' · تصویر کم‌وضوح':mode==='launch_press_review_only'?' · تصویر رونمایی':mode==='identification_only'?' · صرفاً شناسایی':''}</figcaption>
    </figure>)}
  </details>;
}

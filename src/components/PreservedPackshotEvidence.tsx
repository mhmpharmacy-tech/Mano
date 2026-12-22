import ownerScope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import type {UnifiedProduct} from '../domain/unifiedProductReview.ts';
import {preservedManifests,preservedFiles,iranPackshots,v16Packshots} from './reviewPhotoAssets.ts';
import exactRegistry from '../data/catalog-review/family-reference-photos.json';
import {publishedPackageVisualFor} from '../domain/publishedPackageVisual.ts';
import {ApprovedPackagePhoto} from './ApprovedPackagePhoto.tsx';
type Evidence = {visualKind?:string;noteFa?:string;productKey:string|null;sha256?:string;historicalStatus?:string;processingMethod?:string;originalSha256?:string;origin?:string;ownerVisualApproved?:boolean;visualMatchApproved?:boolean;file:string;sourceImageUrl?:string;width:number;height:number;photoApproved:boolean;labelVerified:boolean;clinicalApproved:boolean;runtimeImported:boolean;productionDisplayAllowed?:boolean;representativeFor?:string[];representativeName?:string};
type Manifest = {schemaVersion:number;mode:string;entries:Evidence[];sourceArchiveSha256?:string;installedFromArchiveSha256?:string;catalogBlob?:string;ownerScopeBlob?:string};
const flags = (r:Evidence) => r.photoApproved===false && r.labelVerified===false && r.clinicalApproved===false && r.runtimeImported===false;
const selectedPath='../../docs/review/packshots/20261209-selectedprivate/manifest.json';
const selectedHoldKeys=new Set(['base:biogaia-drops','base:supramil-2','base:nan-ha-1','base:bebelac-3','base:aptamil-pepti-1']);
const selectedManifest=(m:Manifest)=>m.mode==='private_selected_reference_review_only'&&m.installedFromArchiveSha256==='bca5c6c530e370c36905bfc7ae710cbf782849c608a902d2f6967f2a76f02a31'&&m.sourceArchiveSha256==='2a4170b9b763a0ad453bfadc4c738d7e03cbd8df9e2c413c138f4162b6b6afc0'&&m.catalogBlob==='ae9c3ceb611aac14d79939e80cccdf5376fca4c3'&&m.ownerScopeBlob==='6220c216c50ab7848ad97031c3ad12ef84248ad7';
const selectedEligible=(r:Evidence,m:Manifest)=>selectedManifest(m)&&flags(r)&&r.productionDisplayAllowed===false&&typeof r.productKey==='string'&&!selectedHoldKeys.has(r.productKey)&&!ownerScope.excludedKeys.includes(r.productKey)&&!r.productKey.includes('recall')&&!r.representativeFor&&typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&/^[a-f0-9]{64}[.](webp|jpg|jpeg|png)$/.test(r.file)&&r.file.split('.')[0]===r.sha256&&Number.isInteger(r.width)&&Number.isInteger(r.height)&&r.width>=250&&r.height>=250&&r.width<=4096&&r.height<=4096&&((r.origin==='historical_visual_match_private'&&r.historicalStatus==='historical_visual_match')||(r.origin==='owner_approved_processed_preview'&&r.historicalStatus==='owner_preview_only'));
const v83Path='../../docs/review/packshots/20261207-v83private/manifest.json';
const v83Origin=(r:Evidence)=>r.origin==='owner_approved_reconstruction_preview'||r.origin==='processed_source_candidate';
const v83Eligible=(r:Evidence)=>flags(r)&&r.productionDisplayAllowed===false&&r.ownerVisualApproved===true&&v83Origin(r)&&typeof r.productKey==='string'&&/^[a-zA-Z0-9._-]+\.png$/.test(r.file)&&r.width===800&&r.height===800;
const v93Path='../../docs/review/packshots/20261206-v93private/manifest.json';
const v94Path='../../docs/review/packshots/20261206-v94private/manifest.json';
const v95Path='../../docs/review/packshots/20261206-v95private/manifest.json';
const v96Path='../../docs/review/packshots/20261206-v96private/manifest.json';
const v97Path='../../docs/review/packshots/20261206-v97private/manifest.json';
const v102Path='../../docs/review/packshots/20261206-v102private/manifest.json';
const v103Path='../../docs/review/packshots/20261206-v103private/manifest.json';
const v105Path='../../docs/review/packshots/20261206-v105private/manifest.json';
const v109Path='../../docs/review/packshots/20261208-v109private/manifest.json';
const v112Path='../../docs/review/packshots/20261208-v112private/manifest.json';
const v113Path='../../docs/review/packshots/20261208-v113private/manifest.json';
const v115Path='../../docs/review/packshots/20261208-v115private/manifest.json';
const v119Path='../../docs/review/packshots/20261208-v119private/manifest.json';
const v121Path='../../docs/review/packshots/20261208-v121private/manifest.json';
const v93Eligible=(r:Evidence)=>flags(r)&&r.productionDisplayAllowed===false&&r.visualMatchApproved===true&&r.origin==='archived_source_candidate'&&typeof r.productKey==='string'&&/^[a-zA-Z0-9._-]+\.(webp|jpg|jpeg|png)$/.test(r.file)&&Number.isInteger(r.width)&&Number.isInteger(r.height)&&r.width>=250&&r.height>=250&&r.width<=4096&&r.height<=4096;
const v102Eligible=(r:Evidence)=>flags(r)&&r.productionDisplayAllowed===false&&r.visualMatchApproved===true&&r.origin==='processed_source_candidate'&&r.processingMethod==='background_isolation_only'&&typeof r.originalSha256==='string'&&/^[a-f0-9]{64}$/.test(r.originalSha256)&&typeof r.productKey==='string'&&/^[a-zA-Z0-9._-]+\.png$/.test(r.file)&&r.width===600&&r.height===600&&!r.representativeFor;
const v109Eligible=(r:Evidence)=>flags(r)&&r.productionDisplayAllowed===false&&r.visualMatchApproved===true&&r.origin==='processed_source_candidate'&&r.processingMethod==='background_isolation_only'&&typeof r.originalSha256==='string'&&/^[a-f0-9]{64}$/.test(r.originalSha256)&&typeof r.productKey==='string'&&/^[a-zA-Z0-9._-]+\.png$/.test(r.file)&&((r.productKey==='family:farabiotic-ramnoflor-sachet-10'&&r.width===810&&r.height===810)||(r.productKey==='family:farabiotic-atoflor-drops-5'&&r.width===670&&r.height===670))&&!r.representativeFor;
const v112Eligible=(r:Evidence)=>v93Eligible(r)&&["family:vanda-bonizom-plus-150","family:bsk-klevikids-30","family:majan-rice-135","family:majan-wheat-honey-135","family:elvina-kids-sun-spray-150"].includes(r.productKey??'')&&!r.representativeFor;
const v121Eligible=(r:Evidence)=>v93Eligible(r)&&["family:dentikid-barij","family:olantin-sina-5","base:seagull-kids-sunscreen-spf30"].includes(r.productKey??'')&&!r.representativeFor;
const v119Eligible=(r:Evidence)=>v93Eligible(r)&&["base:razak-zinc-sulfate-10","family:pediabest-d3-30","family:bsk-colief-30"].includes(r.productKey??'')&&!r.representativeFor;
const v115Eligible=(r:Evidence)=>v93Eligible(r)&&r.productKey==='base:vitaviva-melatonight'&&!r.representativeFor;
const v113Eligible=(r:Evidence)=>v93Eligible(r)&&r.productKey==='family:farabiotic-sabular-sachet-10'&&!r.representativeFor;
const exactIds = new Set(exactRegistry.entries.map(e=>'family:'+e.id));
const v16Label=(origin:string)=>origin==='v16_owner_approved_illustration'?'بازسازی تصویری تأییدشده؛ عکس واقعی نیست':'مرجع تصویری منتخب؛ اصالت بسته و برچسب تأیید نشده';
function V16Display({photo,compact=false}:{photo:(typeof v16Packshots)[number];compact?:boolean}){
 return <figure className={compact?'flex items-start gap-2':'space-y-2 rounded-[14px] border border-[var(--mano-border)] p-3'} data-testid="v16-private-packshot">
  <img src={photo.src} alt={v16Label(photo.r.origin)} className={compact?'w-20 h-20 object-contain bg-white':'mx-auto max-h-[360px] max-w-full object-contain bg-white'} loading="lazy" decoding="async"/>
  <figcaption className="text-xs">{v16Label(photo.r.origin)} · {photo.r.displayTitle} · فقط برای بازبینی داخلی داروساز، نه تأیید دوز یا مصرف.</figcaption>
 </figure>;
}
export function PreservedPackshotEvidence({productKey}:{productKey:string}){
  if(import.meta.env.VITE_MANO_CATALOG_REVIEW!=='true')return null;
  const v16=v16Packshots.find(({r})=>r.productKey===productKey);
  if(v16)return <V16Display photo={v16}/>;
  if(exactIds.has(productKey))return null;
  const found=Object.entries(preservedManifests).flatMap(([path,value])=>{
    const m=value as Manifest;
    if(m.schemaVersion!==1||!Array.isArray(m.entries)||m.mode==='private_iran_reference_review_only')return [];
    return m.entries.filter(r=>flags(r)&&(path!==selectedPath||(selectedEligible(r,m)&&r.productKey===productKey))&&(path!==v83Path||v83Eligible(r))&&(path!==v121Path||(m.mode==='private_bulk_packshot_review_only'&&v121Eligible(r)&&r.productKey===productKey))&&(path!==v119Path||(m.mode==='private_bulk_packshot_review_only'&&v119Eligible(r)&&r.productKey===productKey))&&(path!==v115Path||(m.mode==='private_bulk_packshot_review_only'&&v115Eligible(r)&&r.productKey===productKey))&&(path!==v113Path||(m.mode==='private_bulk_packshot_review_only'&&v113Eligible(r)&&r.productKey===productKey))&&(path!==v112Path||(m.mode==='private_bulk_packshot_review_only'&&v112Eligible(r)&&r.productKey===productKey))&&(path!==v109Path||(m.mode==='private_bulk_packshot_review_only'&&v109Eligible(r)&&r.productKey===productKey))&&(path!==v102Path||(m.mode==='private_bulk_packshot_review_only'&&v102Eligible(r)&&r.productKey===productKey))&&((path!==v93Path&&path!==v94Path&&path!==v95Path&&path!==v96Path&&path!==v97Path&&path!==v103Path&&path!==v105Path)||v93Eligible(r))&&(r.productKey===productKey||(m.mode==='private_bulk_packshot_review_only'&&r.productionDisplayAllowed===false&&Array.isArray(r.representativeFor)&&r.representativeFor.includes(productKey)&&typeof r.representativeName==='string'&&r.representativeName.length>0))&&/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(r.file)).flatMap(r=>{
      const src=preservedFiles[path.replace(/manifest\.json$/,r.file)];
      return src?[{r,src,mode:m.mode,alias:r.productKey!==productKey}]:[];
    });
  });
  const iran=iranPackshots.find(({r})=>r.productKey===productKey);
  if(iran)found.push({...iran,mode:'private_iran_reference_review_only',alias:false});
  const exact=found.filter(row=>!row.alias);
  const candidates=exact.length?exact:found.filter(row=>row.alias);
  // The same archived bytes may exist in multiple reviewed source manifests.
  // Preserve their evidence in the archive, but render each visual only once.
  const seen=new Set<string>();
  const rows=candidates.filter(row=>{
    const identity=row.r.sha256&&/^[a-f0-9]{64}$/.test(row.r.sha256)?row.r.sha256:row.src;
    if(seen.has(identity))return false;
    seen.add(identity);
    return true;
  });
  if(!rows.length)return null;
  const visualLabel=(r:Evidence)=>r.origin==='iran_package_reference'?(r.visualMatchApproved?'تطبیق بصری تأییدشده · '+(r.visualKind==='manufacturer_visual'?'تصویر سازنده':'عکس بسته‌بندی'):'در انتظار تطبیق'): 'در انتظار تطبیق';
  return <details key={productKey} className="space-y-2 rounded-[14px] border border-[var(--mano-border)] p-3" data-testid="preserved-packshot-evidence">
    <summary className="cursor-pointer font-bold text-sm">مراجع تصویری برای تطبیق ({rows.length})</summary>
    <p className="text-xs leading-6">{iran?'فقط بازبینی داخلی داروساز؛ تطبیق بصری برای شناسایی بسته است. تأیید برچسب، دوز و مصرف نیازمند بررسی جداگانه است.':'فقط بازبینی داخلی داروساز؛ این تصاویر ممکن است تاریخی، کم‌وضوح یا مربوط به نسخه متفاوت بسته باشند. عکس تأییدشده محصول یا مدرک دوز و مصرف نیستند.'}</p>
    {rows.map(({r,src,mode,alias})=><figure key={src} className="space-y-1 border-t border-[var(--mano-border)] py-2">
      <div className="flex items-center justify-center rounded-xl bg-[var(--mano-packshot-bg)] p-3" data-testid="packshot-neutral-frame">
        <img src={src} alt={r.visualMatchApproved?"مرجع با تطبیق بصری تأییدشده":"مرجع تصویری برای تطبیق بسته"} loading="lazy" decoding="async" className="mx-auto max-h-[360px] max-w-full object-contain"/>
      </div>
      {alias&&<p className="text-xs" data-testid="preserved-representative-warning">تصویر نماینده: {r.representativeName}؛ برند و حجم بسته ممکن است متفاوت باشد. به معنی تأیید هم‌ارزی درمانی یا قابلیت جایگزینی نیست.</p>}
      <figcaption className="text-xs" data-testid={r.origin==='iran_package_reference'?'iran-visual-review-status':undefined}>{visualLabel(r)} · {r.width} × {r.height}{r.origin==='iran_package_reference'?' · مرجع بسته‌بندی ایران، بدون تأیید انتشار':r.origin==='historical_visual_match_private'?' · تطبیق بصری تاریخی؛ فقط بازبینی داخلی':r.origin==='owner_approved_processed_preview'?' · پیش‌نمایش پردازش‌شده پذیرفته‌شده قبلی؛ نه تأیید برچسب':r.origin==='owner_approved_reconstruction_preview'?' · بازسازی تصویری؛ عکس واقعی نیست':r.origin==='processed_source_candidate'?' · مرجع پردازش‌شده؛ نیازمند تطبیق':r.origin==='archived_source_candidate'?' · تطبیق بصری داخلی؛ تأیید انتشار ندارد':''}{mode==='historical_review_only'?' · مرجع تاریخی':mode==='thumbnail_review_only'?' · تصویر کم‌وضوح':mode==='launch_press_review_only'?' · تصویر رونمایی':mode==='identification_only'?' · صرفاً شناسایی':''}</figcaption>
      {r.origin==='iran_package_reference'&&r.noteFa&&<p className="text-xs">{r.noteFa}</p>}
    </figure>)}
  </details>;
}

// Local review overlays only. Keep exact identity and origin; never grant product-photo approval.
export function PrivateCompactPackshot({members,quiet=false}:{members:readonly UnifiedProduct[];quiet?:boolean}){
 const empty=quiet?null:<p className="text-xs">تصویر نماینده در انتظار تطبیق</p>;
 const published=import.meta.env.VITE_MANO_CATALOG_REVIEW==='true'?undefined:members.find(p=>(p.origin==='base'||p.origin==='family')&&publishedPackageVisualFor(p.origin,p.id));
 if(published)return <figure className="m-0 flex items-start gap-2" data-testid="public-compact-packshot"><ApprovedPackagePhoto category={published.sourceCategory} productId={published.id} name={published.name} family={published.origin==='family'} identity={published.reportedIdentity}/><figcaption className="min-w-0 text-xs">{published.name}{members.length>1&&' · تصویر همین بسته است؛ تصویر سایر برندها یا قدرت‌ها محسوب نمی‌شود.'}</figcaption></figure>;
 if(import.meta.env.VITE_MANO_CATALOG_REVIEW!=='true')return empty;
 const v16Rows=v16Packshots.filter(({r})=>members.some(p=>p.key===r.productKey));
 const v16=ownerScope.compactCatalogPolicy.preferredRepresentativeKeys.map(k=>v16Rows.find(x=>x.r.productKey===k)).find(Boolean)??v16Rows[0];
 if(v16)return <V16Display photo={v16} compact/>;
 const rows=[selectedPath,v83Path,v93Path,v94Path,v95Path,v96Path,v97Path,v102Path,v103Path,v105Path,v109Path,v112Path,v113Path,v115Path,v119Path,v121Path].flatMap(path=>{
  const m=preservedManifests[path] as Manifest|undefined;
  if(!m||m.schemaVersion!==1||(path===selectedPath?!selectedManifest(m):m.mode!=='private_bulk_packshot_review_only')||!Array.isArray(m.entries))return [];
  return m.entries.filter(r=>(path===selectedPath?selectedEligible(r,m):path===v83Path?v83Eligible(r):path===v102Path?v102Eligible(r):path===v109Path?m.mode==='private_bulk_packshot_review_only'&&v109Eligible(r):path===v112Path?m.mode==='private_bulk_packshot_review_only'&&v112Eligible(r):path===v113Path?m.mode==='private_bulk_packshot_review_only'&&v113Eligible(r):path===v115Path?m.mode==='private_bulk_packshot_review_only'&&v115Eligible(r):path===v119Path?m.mode==='private_bulk_packshot_review_only'&&v119Eligible(r):path===v121Path?m.mode==='private_bulk_packshot_review_only'&&v121Eligible(r):v93Eligible(r))&&members.some(p=>p.key===r.productKey)&&Boolean(preservedFiles[path.replace(/manifest\.json$/,r.file)])).map(r=>({r,src:preservedFiles[path.replace(/manifest\.json$/,r.file)]}));
 });
 for(const photo of iranPackshots){
  if(photo.r.visualMatchApproved&&members.some(p=>p.key===photo.r.productKey))rows.push(photo);
 }
 const chosen=ownerScope.compactCatalogPolicy.preferredRepresentativeKeys.map(k=>rows.find(x=>x.r.productKey===k)).find(Boolean)??rows[0];
 if(!chosen)return empty;
 const p=members.find(p=>p.key===chosen.r.productKey)!;
 const origin=chosen.r.origin==='iran_package_reference'?'تطبیق بصری تأییدشده · '+(chosen.r.visualKind==='manufacturer_visual'?'تصویر سازنده':'عکس بسته‌بندی'):chosen.r.origin==='historical_visual_match_private'?'تطبیق بصری تاریخی؛ فقط بازبینی داخلی':chosen.r.origin==='owner_approved_processed_preview'?'پیش‌نمایش پردازش‌شده پذیرفته‌شده قبلی؛ نه تأیید برچسب':chosen.r.origin==='owner_approved_reconstruction_preview'?'بازسازی تصویری؛ عکس واقعی نیست':chosen.r.origin==='archived_source_candidate'?'تطبیق بصری داخلی؛ تأیید انتشار ندارد':'مرجع پردازش‌شده؛ نیازمند تطبیق';
 return <figure className="flex items-start gap-2" data-testid="private-compact-packshot"><img src={chosen.src} alt="مرجع تصویری برای بازبینی داروساز" className="w-20 h-20 object-contain bg-white" loading="lazy"/><figcaption className="text-xs">{origin} · {p.name} · فقط برای بازبینی، نه تصویر سایر قدرت‌ها یا تأیید مصرف.</figcaption></figure>;
}

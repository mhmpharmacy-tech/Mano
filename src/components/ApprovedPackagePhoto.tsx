import { packshotNotice, isReconstructedPackshot, normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
import { useState, useRef, useId } from 'react';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { publishedPackageVisualFor, publishedPackageVisualCaption } from '../domain/publishedPackageVisual.ts';
import { X } from 'lucide-react';
import raw from '../data/catalog-review/photo-approvals.json?raw';
import candidateRaw from '../data/catalog-review/photo-candidates.json?raw';
import familyRaw from '../data/catalog-review/family-photo-candidates.json?raw';
import familyLibraryRaw from '../data/catalog-review/family-photo-library.json?raw';
import referenceRaw from '../data/catalog-review/family-reference-photos.json?raw';
import atlasRaw from '../data/catalog-review/form-atlas.json?raw';
const atlasUrl = (() => { try { return import.meta.glob<string>('../data/catalog-review/form-atlas.webp', { eager: true, query: '?url', import: 'default' })['../data/catalog-review/form-atlas.webp']; } catch { return undefined; } })();
const atlas = (typeof atlasRaw === 'string' ? JSON.parse(atlasRaw) : atlasRaw) as {schemaVersion:number;kind:string;width:number;height:number;forms:Record<string,string>;regions:Record<string,[number,number,number,number]>};

import { resolveDosageFormIllustration } from '../domain/dosageFormIllustration.ts';
import { approvedFiles as files, candidateFiles, familyApprovedFiles, familyFiles, familyReferenceFiles } from './reviewPhotoAssets.ts';
type Entry = {category: string; id: string; sha256: string; imageOrigin?: 'real_photograph' | 'processed_photograph' | 'reference_reconstruction'};
const registry = (typeof raw === 'string' ? JSON.parse(raw) : raw) as {schemaVersion: number; approved: Entry[]};
const approved = new Set(registry.schemaVersion === 1 ? registry.approved.map(e => e.category + '/' + e.id) : []);

const candidateRegistry = (typeof candidateRaw === 'string' ? JSON.parse(candidateRaw) : candidateRaw) as {schemaVersion: number; status: string; candidates: Entry[]};
const candidates = new Set(candidateRegistry.schemaVersion === 1 && candidateRegistry.status === 'visual_review_only' ? candidateRegistry.candidates.map(e => e.category + '/' + e.id) : []);

const familyRegistry = (typeof familyRaw === 'string' ? JSON.parse(familyRaw) : familyRaw) as typeof candidateRegistry & {representatives?: Record<string,{id:string;name:string}>};
const familyCandidates = new Set(familyRegistry.schemaVersion === 1 && familyRegistry.status === 'visual_review_only' ? familyRegistry.candidates.map(e => e.category + '/' + e.id) : []);

const familyLibrary = (typeof familyLibraryRaw === 'string' ? JSON.parse(familyLibraryRaw) : familyLibraryRaw) as {schemaVersion:number; entries:Entry[]; representatives:Record<string,{id:string;name:string}>};
const familyApproved = new Set(familyLibrary.schemaVersion === 1 ? familyLibrary.entries.map(e => e.category + '/' + e.id) : []);
type ExactReference = Entry & {scope:string;reusePermission:string;photoApproved:boolean;labelVerified:boolean;clinicalApproved:boolean};
const exactReferences = (typeof referenceRaw === 'string' ? JSON.parse(referenceRaw) : referenceRaw) as {schemaVersion:number;status:string;entries:ExactReference[]};
const exactReferenceKeys = new Set(exactReferences.schemaVersion===1 && exactReferences.status==='exact_product_reference_review_only' && Array.isArray(exactReferences.entries) ? exactReferences.entries.filter(e=>e.scope==='exact_product_reference_only'&&e.reusePermission==='owner_attested'&&e.photoApproved===false&&e.labelVerified===false&&e.clinicalApproved===false).map(e=>e.category+'/'+e.id):[]);

type MedicineIdentity = {active?: string | null; form?: string | null; strength?: string | null};
export function ApprovedPackagePhoto({category, productId, name, family = false, identity}: {category: string; productId: string; name: string; family?: boolean; identity?: MedicineIdentity | null}) {
  // Review builds keep their candidate previews; production uses the publication manifest.
  const publishedVisual = import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true' ? undefined : publishedPackageVisualFor(family ? 'family' : 'base', productId);
  const selectedRepresentative = family && category==='medicine' ? (familyLibrary.schemaVersion===1 ? familyLibrary.representatives?.[productId] : undefined) ?? (familyRegistry.schemaVersion===1 && familyRegistry.status==='visual_review_only' && import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true' ? familyRegistry.representatives?.[productId] : undefined) : undefined;
  const key = category + '/' + (selectedRepresentative?.id ?? productId);
  const approvedPath = family ? (import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true' && familyApproved.has(key) ? familyApprovedFiles['../data/catalog-review/family-photos/' + key + '.webp'] : undefined) : (approved.has(key) ? files['../data/catalog-review/photos/' + key + '.webp'] : undefined);
  const candidatePath = import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true' ? (family ? (familyCandidates.has(key) ? familyFiles['../data/catalog-review/family-candidate-photos/' + key + '.webp'] : undefined) : (candidates.has(key) ? candidateFiles['../data/catalog-review/candidate-photos/' + key + '.webp'] : undefined)) : undefined;
  const exactKey = category+'/'+productId;
  const referencePath = family && import.meta.env?.VITE_MANO_CATALOG_REVIEW==='true' && exactReferenceKeys.has(exactKey) ? familyReferenceFiles['../data/catalog-review/family-reference-photos/'+exactKey+'.webp'] : undefined;
  const referenceOnly = Boolean(!publishedVisual && !approvedPath && !candidatePath && referencePath);
  const representative = publishedVisual || referenceOnly ? undefined : selectedRepresentative;
  const path = publishedVisual?.path ?? approvedPath ?? candidatePath ?? referencePath;
  const upgradedArtwork = Boolean(path && isReconstructedPackshot(normalizedPackshotPath(path)));
  const reconstructed = upgradedArtwork || (publishedVisual ? publishedVisual.visualKind === 'reference_reconstruction' : Boolean(!approvedPath && candidatePath && (family ? familyRegistry : candidateRegistry).candidates.find(e => e.category + '/' + e.id === key)?.imageOrigin === 'reference_reconstruction'));
  const processed = Boolean(family && approvedPath && familyLibrary.entries.find(e => e.category + '/' + e.id === key)?.imageOrigin === 'processed_photograph');
  const region = atlasUrl && import.meta.env?.VITE_MANO_CATALOG_REVIEW === 'true' && atlas.schemaVersion===1 && atlas.kind==='generated_dosage_form_illustration' && identity?.form ? atlas.regions[atlas.forms[identity.form]] : undefined;
  const atlasStyle = region ? {width:84*region[2]/region[3],height:84,backgroundImage:'url('+atlasUrl+')',backgroundSize:(atlas.width/region[2]*100)+'% '+(atlas.height/region[3]*100)+'%',backgroundPosition:(region[0]/(atlas.width-region[2])*100)+'% '+(region[1]/(atlas.height-region[3])*100)+'%'} : undefined;
  const formIllustration = resolveDosageFormIllustration(category, name, identity?.form);
  const [failedUrl, setFailedUrl] = useState<string>();
  const [opened, setOpened] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dialogId = 'mano-packshot-' + useId();
  const label = publishedVisual ? 'تصویر بسته‌بندی ' + publishedVisual.name : representative ? 'تصویر نماینده برای بازبینی: '+representative.name : (approvedPath ? 'تصویر بسته‌بندی ' : 'تصویر پیشنهادی برای بازبینی ') + name;
  const frame = "mano-packshot-stage mano-tactile flex h-[84px] w-[84px] shrink-0 items-center justify-center p-1.5";
  // In family-facing builds an absent image is not a clinical warning.
  // Keep the text identity usable; never substitute a fabricated branded package.
  if ((!path || path === failedUrl) && import.meta.env?.VITE_MANO_CATALOG_REVIEW !== 'true') {
    if (family && category === 'medicine' && identity && [identity.active, identity.form, identity.strength].every(v => typeof v === 'string' && v.trim().length > 0)) {
      return <div data-testid={'medicine-identity-' + productId} className="min-w-0 space-y-1 text-sm leading-6 text-[var(--mano-ink)]">
        <p className="font-bold break-words">{identity.active}</p>
        <p>{identity.form} · <bdi className="font-semibold tabular-nums">{identity.strength}</bdi></p>
      </div>;
    }
    return null;
  }
  return path && path !== failedUrl ? (
    <div className="w-[84px] shrink-0">
      <button type="button" className={frame + " focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"} aria-label={'بزرگ‌نمایی ' + label} data-testid={'intake-photo-' + productId} onClick={() => { setZoomed(false); setOpened(true); }}>
        <img src={normalizedPackshotPath(path)} alt="" loading="lazy" decoding="async" className="h-full w-full rounded-[11px] object-contain" onError={event => {if(!recoverPackshotImage(event.currentTarget,path))setFailedUrl(path);}} />
      </button>
      <p className="empty:hidden mt-1 text-center text-xs leading-4 font-normal text-[var(--mano-muted)]">{upgradedArtwork && path ? packshotNotice(normalizedPackshotPath(path)) : publishedVisual ? publishedPackageVisualCaption(publishedVisual) : approvedPath ? (processed ? (representative ? 'عکس پردازش‌شده نماینده · تأییدشده' : 'عکس پردازش‌شده · تأییدشده') : (representative ? 'عکس واقعی نماینده · تأییدشده' : 'عکس واقعی · تأییدشده')) : (referenceOnly ? 'مرجع همین بسته · در انتظار تأیید' : reconstructed ? 'بازسازی تصویری · عکس واقعی نیست · تأیید نشده' : (representative ? 'عکس نماینده · تأیید نشده' : 'تصویر پیشنهادی · تأیید نشده'))}</p>
      {opened && <AccessibleDialog id={dialogId} label={label} describedBy={dialogId + '-note'} initialFocusRef={titleRef}
        fallbackFocusId="mano-main-content" onClose={() => setOpened(false)} closeOnBackdrop
        backdropClassName="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-[12px]"
        panelClassName="flex max-h-[90dvh] w-full max-w-2xl min-w-0 flex-col gap-3 overflow-y-auto rounded-[18px] bg-[var(--mano-surface)] p-[12px] text-[var(--mano-ink)]">
        <div dir="rtl" className="flex items-start gap-2">
          <h2 ref={titleRef} tabIndex={-1} className="min-w-0 flex-1 font-display-fa text-sm font-bold [overflow-wrap:anywhere]">{representative ? representative.name : name}</h2>
          <button type="button" aria-label="بستن تصویر" className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full" onClick={() => setOpened(false)}><X aria-hidden="true" className="h-[22px] w-[22px]"/></button>
        </div>
        <p id={dialogId + '-note'} dir="rtl" className="text-xs leading-6 text-[var(--mano-muted)]">{publishedVisual ? 'راهنمای شناخت ظاهر بسته؛ نام، غلظت و دستور مصرف را با بسته خود و دستور داروساز تطبیق دهید. تصویر نشانه برتری یا توصیه یک برند نیست.' : 'مشاهده بسته‌بندی برای بازبینی؛ غلظت، حجم و هویت فرآورده باید از برچسب و منبع معتبر تأیید شوند. این تصویر مجوز مصرف نیست.'} {publishedVisual?.identityConflictReferenceOnly && 'این مرجع صرفاً برای شناخت ظاهر است. تعارض فرمولاسیون حل نشده؛ از تصویر برای تعیین غلظت، مقدار مصرف یا جایگزینی استفاده نکنید. '} {upgradedArtwork && path ? packshotNotice(normalizedPackshotPath(path)) : reconstructed && 'این تصویر بازسازی شده و برای خواندن اطلاعات برچسب معتبر نیست. '} {representative && 'عکس نماینده است؛ برند و حجم بسته ممکن است با محصول انتخاب‌شده تفاوت داشته باشد.'}</p>
        <button type="button" aria-pressed={zoomed} onClick={() => setZoomed(z => !z)} className="min-h-[44px] rounded-[12px] border border-[var(--mano-border)] px-3 text-xs font-bold">{zoomed ? 'نمایش متناسب با صفحه' : 'بزرگ‌نمایی جزئیات'}</button>
        <div dir="ltr" tabIndex={0} aria-label="ناحیه قابل پیمایش تصویر" className="min-h-[120px] max-h-[60dvh] overflow-auto rounded-[12px] bg-white">
          <img src={path} alt={label} className={zoomed ? 'block h-auto w-[640px] max-w-none' : 'mx-auto block h-auto max-h-[55dvh] max-w-full object-contain'} onError={() => { setOpened(false); setFailedUrl(path); }}/>
        </div>
      </AccessibleDialog>}
    </div>
  ) : (
    family && category === 'medicine' && identity && [identity.active,identity.form,identity.strength].every(v=>typeof v==='string' && v.trim().length>0) ? (
      <figure className="m-0 w-full max-w-[220px] rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3 text-[var(--mano-ink)]" data-testid={'medicine-identity-'+productId}>
        <div className="flex items-center gap-2">
          {atlasStyle ? <div data-testid="generated-form-atlas" aria-hidden="true" className="shrink-0 rounded-lg bg-no-repeat" style={atlasStyle}/> : <div aria-hidden="true" className="h-16 w-10 shrink-0 rounded border border-[var(--mano-primary-border)] bg-[var(--mano-surface)]"/>}
          <div className="min-w-0 flex-1 text-sm leading-5">
            <div className="font-bold break-words">{identity.active}</div>
            <div className="text-xs">{identity.form}</div>
            <bdi className="block font-bold tabular-nums">{identity.strength}</bdi>
          </div>
        </div>
        <figcaption className="mt-2 border-t border-[var(--mano-border)] pt-1 text-xs leading-5">{atlasStyle ? 'تصویر بازسازی‌شدهٔ شکل دارویی' : 'نمای شماتیک'} · عکس واقعی نیست · مشخصات گزارش‌شده، نیازمند تأیید داروساز</figcaption>
      </figure>
    ) : (
      <figure className="m-0 w-[92px] shrink-0" data-testid={'dosage-form-illustration-' + productId}>
        <div className="flex h-[80px] w-[80px] mx-auto items-center justify-center overflow-hidden rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-bg)]">
          <img
            src={formIllustration.src}
            alt={formIllustration.labelFa + ' — ' + formIllustration.captionFa}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
        <figcaption className="mt-1 text-center text-xs leading-4 font-normal text-[var(--mano-muted)]">
          {formIllustration.captionFa}
        </figcaption>
      </figure>
    )
  );
}

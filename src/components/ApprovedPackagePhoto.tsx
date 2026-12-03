import { useState, useRef } from 'react';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { X } from 'lucide-react';
import raw from '../data/catalog-review/photo-approvals.json?raw';
import candidateRaw from '../data/catalog-review/photo-candidates.json?raw';

const files = import.meta.glob<string>('../data/catalog-review/photos/*/*.webp', { eager: true, query: '?url', import: 'default' });
const candidateFiles = import.meta.glob<string>('../data/catalog-review/candidate-photos/*/*.webp', { eager: true, query: '?url', import: 'default' });
type Entry = {category: string; id: string; sha256: string};
const registry = JSON.parse(raw) as {schemaVersion: number; approved: Entry[]};
const approved = new Set(registry.schemaVersion === 1 ? registry.approved.map(e => e.category + '/' + e.id) : []);

const candidateRegistry = JSON.parse(candidateRaw) as {schemaVersion: number; status: string; candidates: Entry[]};
const candidates = new Set(candidateRegistry.schemaVersion === 1 && candidateRegistry.status === 'visual_review_only' ? candidateRegistry.candidates.map(e => e.category + '/' + e.id) : []);

export function ApprovedPackagePhoto({category, productId, name}: {category: string; productId: string; name: string}) {
  const key = category + '/' + productId;
  const approvedPath = approved.has(key) ? files['../data/catalog-review/photos/' + key + '.webp'] : undefined;
  const candidatePath = import.meta.env.VITE_MANO_CATALOG_REVIEW === 'true' && candidates.has(key) ? candidateFiles['../data/catalog-review/candidate-photos/' + key + '.webp'] : undefined;
  const path = approvedPath ?? candidatePath;
  const [failedUrl, setFailedUrl] = useState<string>();
  const [opened, setOpened] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dialogId = 'mano-packshot-' + productId;
  const label = (approvedPath ? 'تصویر بسته‌بندی ' : 'تصویر پیشنهادی برای بازبینی ') + name;
  const frame = "flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-white";
  return path && path !== failedUrl ? (
    <div className="w-[80px] shrink-0">
      <button type="button" className={frame + " focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"} aria-label={'بزرگ‌نمایی ' + label} data-testid={'intake-photo-' + productId} onClick={() => { setZoomed(false); setOpened(true); }}>
        <img src={path} alt="" loading="lazy" decoding="async" className="h-full w-full rounded-[11px] object-contain" onError={() => setFailedUrl(path)} />
      </button>
      {!approvedPath && <p className="mt-1 text-center text-[10px] leading-4 font-normal text-[var(--mano-muted)]">در حال بازبینی</p>}
      {opened && <AccessibleDialog id={dialogId} label={label} describedBy={dialogId + '-note'} initialFocusRef={titleRef}
        fallbackFocusId="mano-main-content" onClose={() => setOpened(false)} closeOnBackdrop
        backdropClassName="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-[12px]"
        panelClassName="flex max-h-[90dvh] w-full max-w-2xl min-w-0 flex-col gap-3 overflow-y-auto rounded-[20px] bg-[var(--mano-surface)] p-[12px] text-[var(--mano-ink)]">
        <div dir="rtl" className="flex items-start gap-2">
          <h2 ref={titleRef} tabIndex={-1} className="min-w-0 flex-1 font-display-fa text-sm font-bold [overflow-wrap:anywhere]">{name}</h2>
          <button type="button" aria-label="بستن تصویر" className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full" onClick={() => setOpened(false)}><X aria-hidden="true" className="h-[22px] w-[22px]"/></button>
        </div>
        <p id={dialogId + '-note'} dir="rtl" className="text-xs leading-6 text-[var(--mano-muted)]">مشاهده بسته‌بندی برای بازبینی؛ غلظت، حجم و هویت فرآورده باید از برچسب و منبع معتبر تأیید شوند. این تصویر مجوز مصرف نیست.</p>
        <button type="button" aria-pressed={zoomed} onClick={() => setZoomed(z => !z)} className="min-h-[44px] rounded-[12px] border border-[var(--mano-border)] px-3 text-xs font-bold">{zoomed ? 'نمایش متناسب با صفحه' : 'بزرگ‌نمایی جزئیات'}</button>
        <div dir="ltr" tabIndex={0} aria-label="ناحیه قابل پیمایش تصویر" className="min-h-[120px] max-h-[60dvh] overflow-auto rounded-[12px] bg-white">
          <img src={path} alt={label} className={zoomed ? 'block h-auto w-[640px] max-w-none' : 'mx-auto block h-auto max-h-[55dvh] max-w-full object-contain'} onError={() => { setOpened(false); setFailedUrl(path); }}/>
        </div>
      </AccessibleDialog>}
    </div>
  ) : (
    <div className="flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-1 text-center text-[10px] font-normal leading-4 text-[var(--mano-muted)]">تصویر تأیید نشده</div>
  );
}

import { useState } from 'react';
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
  const frame = "flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-[12px] border border-[#E5E0D5] bg-white dark:border-[#264148]";
  return path && path !== failedUrl ? (
    <div className="w-[80px] shrink-0">
      <div className={frame}><img src={path} alt={(approvedPath ? 'تصویر بسته‌بندی ' : 'تصویر پیشنهادی برای بازبینی ') + name} loading="lazy" decoding="async" className="h-full w-full rounded-[11px] object-contain" onError={() => setFailedUrl(path)} /></div>
      {!approvedPath && <p className="mt-1 text-center text-[10px] leading-4 font-normal text-[#476260] dark:text-[#A4BEB9]">در حال بازبینی</p>}
    </div>
  ) : (
    <div className={frame + " bg-[#FBF9F4] px-1 text-center text-[10px] font-normal leading-4 text-[#476260] dark:bg-[#192F34] dark:text-[#A4BEB9]"}>تصویر تأیید نشده</div>
  );
}

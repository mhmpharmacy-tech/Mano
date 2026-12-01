import { useState } from 'react';
import raw from '../data/catalog-review/photo-approvals.json?raw';

const files = import.meta.glob<string>('../data/catalog-review/photos/*/*.webp', { eager: true, query: '?url', import: 'default' });
type Entry = {category: string; id: string; sha256: string};
const registry = JSON.parse(raw) as {schemaVersion: number; approved: Entry[]};
const approved = new Set(registry.schemaVersion === 1 ? registry.approved.map(e => e.category + '/' + e.id) : []);

export function ApprovedPackagePhoto({category, productId, name}: {category: string; productId: string; name: string}) {
  const key = category + '/' + productId;
  const path = approved.has(key) ? files['../data/catalog-review/photos/' + key + '.webp'] : undefined;
  const [failedUrl, setFailedUrl] = useState<string>();
  const frame = "flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-[12px] border border-[#E5E0D5] bg-white dark:border-[#264148]";
  return path && path !== failedUrl ? (
    <div className={frame}><img src={path} alt={'تصویر بسته‌بندی ' + name} loading="lazy" decoding="async" className="h-full w-full rounded-[11px] object-contain" onError={() => setFailedUrl(path)} /></div>
  ) : (
    <div className={frame + " bg-[#FBF9F4] px-1 text-center text-[10px] font-normal leading-4 text-[#476260] dark:bg-[#192F34] dark:text-[#A4BEB9]"}>تصویر تأیید نشده</div>
  );
}

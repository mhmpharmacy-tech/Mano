import { useState } from 'react';
import { PackageOpen } from 'lucide-react';
import { guidePacks, type GuideFilter } from '../domain/medicineGuideVisuals.ts';
import { recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';

type GuidePack = ReturnType<typeof guidePacks>[number];

function GuidePackTile({pack, detailed, prioritize}: {pack:GuidePack; detailed:boolean; prioritize:boolean}) {
  const [state, setState] = useState<'loading'|'loaded'|'failed'>('loading');
  const isOrs = pack.key === 'guide:ors-rouzdarou-10';
  return <span className="guide-pack-tile" data-guide-pack={pack.key}>
    <span className="guide-pack-frame" data-image-state={state}>
      {state !== 'failed' && <img src={pack.path} alt={'نمونه بسته‌بندی: ' + pack.name}
        width={1600} height={1600} loading={prioritize ? 'eager' : 'lazy'} fetchPriority={prioritize ? 'high' : 'auto'} decoding="async"
        onLoad={() => setState('loaded')}
        onError={event => {
          if (pack.sourcePath && recoverPackshotImage(event.currentTarget,pack.sourcePath,pack.sourceSha256)) return;
          setState('failed');
        }}/>}
      {state === 'loading' && <span className="guide-pack-status">در حال بارگذاری تصویر</span>}
      {state === 'failed' && <span className="guide-pack-status" role="status">
        {isOrs ? <><svg viewBox="0 0 100 104" role="img" aria-label="طرح آموزشی ساشه او آر اس" className="guide-sachet">
        <rect x="14" y="4" width="72" height="96" rx="4" fill="#fff" stroke="#8dbebc" strokeWidth="2"/>
        <path d="M16 12H84M16 92H84" stroke="#a4cfce" strokeWidth="5" strokeDasharray="2 1"/>
        <path d="M16 72Q40 54 84 68V87H16Z" fill="#abe1e6"/>
        <path d="M16 70Q52 87 84 67V87H16Z" fill="#158681"/>
        <path d="M50 19Q28 44 50 45Q72 44 50 19" fill="#389bcc"/>
        <text x="50" y="61" fontSize="17" fontWeight="bold" fill="#115a62" textAnchor="middle">ORS</text>
      </svg>
          <span>طرح آموزشی؛ عکس باز نشد</span></> : <><PackageOpen aria-hidden="true"/>عکس بسته باز نشد</>}
      </span>}
    </span>
    <span className="guide-pack-caption">{detailed ? pack.name : pack.caption}</span>
    {detailed && pack.caption.includes('هشدار') && <small>{pack.caption}</small>}
  </span>;
}

export function MedicineGuideArt({slug, filter = 'all', detailed = false, prioritize = false}: {
  slug: string; filter?: GuideFilter; detailed?: boolean; prioritize?:boolean;
}) {
  const allPacks = guidePacks(slug, filter);
  const packs = detailed ? allPacks : allPacks.slice(0, 1);
  return <span className="guide-art" data-detailed={detailed} data-count={packs.length} data-testid={'med-guide-art-'+slug}>
    {packs.length > 0 ? packs.map(pack => <GuidePackTile key={pack.key+':'+pack.path}
      pack={pack} detailed={detailed} prioritize={prioritize || detailed} />)
      : <span className="guide-pack-tile"><span className="guide-pack-frame"><span className="guide-pack-status">
          <PackageOpen aria-hidden="true"/>عکس بسته در دسترس نیست
        </span></span></span>}
    {packs.length > 0 && detailed && <small>
      {slug === 'ors-oral-rehydration'
        ? 'نمونه جعبه؛ منبع کم‌وضوح است و نوشته‌ها قابل استناد نیستند.'
        : 'نمونه‌های شناسایی بسته‌بندی؛ نه توصیه مصرف، جایگزینی دارو یا تعیین غلظت.'}
    </small>}
  </span>;
}

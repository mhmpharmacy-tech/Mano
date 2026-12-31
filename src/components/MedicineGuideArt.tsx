import { useState } from 'react';
import { PackageOpen, Pipette } from 'lucide-react';
import { guideForms, guidePacks, type GuideFilter } from '../domain/medicineGuideVisuals.ts';

export function MedicineGuideArt({slug, filter = 'all', detailed = false}: {
  slug: string; filter?: GuideFilter; detailed?: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const packs = guidePacks(slug, filter).filter(p => !failed.includes(p.key));
  const Icon =
    slug === 'simethicone-dimethicone-drops' ? Pipette : PackageOpen;
  return <span className="guide-art" data-detailed={detailed}>
    {packs.length ? packs.map(p => <span key={p.key}>
      <img src={p.path} alt={p.name} loading="lazy" decoding="async"
        onError={() => setFailed(prev => [...prev,p.key])}/>
      <span>{detailed ? p.name : guideForms[p.form]}</span>
    </span>) : slug === 'ors-oral-rehydration' ? <span>
      <svg viewBox="0 0 100 104" role="img" aria-label="طرح آموزشی ساشه او آر اس" className="guide-sachet">
        <rect x="14" y="4" width="72" height="96" rx="4" fill="#fff" stroke="#8dbebc" strokeWidth="2"/>
        <path d="M16 12H84M16 92H84" stroke="#a4cfce" strokeWidth="5" strokeDasharray="2 1"/>
        <path d="M16 72Q40 54 84 68V87H16Z" fill="#abe1e6"/>
        <path d="M16 70Q52 87 84 67V87H16Z" fill="#158681"/>
        <path d="M50 19Q28 44 50 45Q72 44 50 19" fill="#389bcc"/>
        <text x="50" y="61" fontSize="17" fontWeight="bold" fill="#115a62" textAnchor="middle">ORS</text>
      </svg>
      <small>طرح ساشه</small>
    </span> : <span><Icon aria-hidden="true"/>{detailed && 'عکس بسته در دسترس نیست'}</span>}
    {packs.length > 0 && detailed && <small>{slug === 'ors-oral-rehydration' ? 'نمونه جعبه؛ منبع کم‌وضوح است و نوشته‌ها قابل استناد نیستند.' : 'نمونهٔ بسته‌بندی برای شناخت محصول'}</small>}
  </span>;
}

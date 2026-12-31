import { useMemo, useState } from 'react';
import { profileGroups, profilePacks, type ProfileGroup } from '../domain/medicineGuideVisuals.ts';

function PickerPack({ pack, selected, add }: {
  pack: ReturnType<typeof profilePacks>[number]; selected: boolean; add: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return <button type="button" disabled={selected || failed}
    className="flex min-w-0 flex-col items-center gap-2 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 text-xs leading-5 hover:border-[var(--mano-primary)] disabled:bg-[var(--mano-primary-soft)]"
    onClick={add}>
    {failed ? <span className="profile-pack-unavailable">تصویر بارگیری نشد؛ نام را دستی وارد کنید</span> :
      <img className="size-24 max-w-full rounded-lg bg-white object-contain" width={1600} height={1600}
        loading="lazy" decoding="async" src={pack.path} alt="" onError={() => setFailed(true)}/>}
    <bdi className="[overflow-wrap:anywhere]">{pack.name}</bdi>
    {selected && <strong>در فهرست است</strong>}
  </button>;
}

export function ProfilePackPicker({value, onChange}: {value: string; onChange: (next: string) => void}) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<ProfileGroup>('medicine');
  const [query, setQuery] = useState('');
  const results = useMemo(() => open ? profilePacks(group, query) : [], [open, group, query]);
  const selected = new Set(value.split('\n').map(line => line.trim()));
  return <details onToggle={e => setOpen(e.currentTarget.open)} className="mt-3 text-sm" data-testid="profile-pack-picker">
    <summary className="cursor-pointer py-3 font-bold text-[var(--mano-primary)]">افزودن از روی عکس بسته</summary>
    <p>فقط بسته مستقیم ثبت‌شده را پس از تطبیق نام، شکل و غلظت روی بسته انتخاب کنید. اگر عکس دقیق در فهرست نیست، نام محصول را دستی بنویسید.</p>
    <div className="my-3 flex flex-wrap gap-2">
      <select className="mano-btn-outline" aria-label="گروه محصول" value={group}
        onChange={e => { setGroup(e.target.value as ProfileGroup); setQuery(''); }}>
        {Object.entries(profileGroups).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      <input type="search" aria-label="جستجوی نام بسته" placeholder="نام محصول یا غلظت" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3"
        value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}/>
    </div>
    <div key={group + query} className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
      {results.map(p => <PickerPack key={p.key + ':' + p.path} pack={p} selected={selected.has(p.name)}
        add={() => onChange([value.trimEnd(), p.name].filter(Boolean).join('\n'))}/>)}
    </div>
    {open && !results.length && <p role="status">بسته‌ای پیدا نشد. نام را در کادر بالا بنویسید.</p>}
  </details>;
}

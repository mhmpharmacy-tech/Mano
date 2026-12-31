import { useState } from 'react';

export type StorageReference = { row: number; name: string; text: string; sources: string[]; scope: string };
const normalize = (s: string) => s.trim().toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
  .replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).replace(/[\s‌]+/g,'');

export function PharmacistStorageReferences({load}: {load:()=>Promise<StorageReference[]>}) {
  const [rows,setRows]=useState<StorageReference[] | null>(null);
  const [term,setTerm]=useState('');
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function open() {
    if(rows){setRows(null);setTerm('');return;}
    setBusy(true);setFailed(false);
    try {
      const result=(await load()).filter(r=>['foreign','local_manufacturer','secondary_pack_review','pharmacist_label_reading','prepared_suspension_review'].includes(r.scope));
      if(!result.length) throw Error();
      setRows(result);
    } catch {setFailed(true);} finally {setBusy(false);}
  }
  const query=normalize(term);
  const matches=rows?.filter(r=>normalize(r.name).includes(query)||String(r.row)===query);
  return <section className="no-print space-y-3 rounded-xl border p-3" dir="rtl">
    <button type="button" className="mano-btn-outline min-h-11" disabled={busy} aria-expanded={Boolean(rows)}
      onClick={()=>void open()}>{busy?'در حال دریافت…':rows?'بستن منابع نگهداری':'منابع نگهداری'}</button>
    {failed && <p role="alert">دریافت منابع ممکن نشد. دوباره تلاش کنید.</p>}
    {matches && <>
      <p>فقط برای داروساز؛ محدوده و منبع هر رکورد را بررسی کنید.</p>
      <label className="block">نام فرآورده یا شماره ردیف
        <input type="search" className="block w-full rounded-lg border p-2" value={term}
          onChange={e=>setTerm(e.target.value)} maxLength={100} />
      </label>
      <div className="max-h-96 space-y-2 overflow-auto text-sm leading-6">
        {!matches.length && <p role="status">موردی پیدا نشد.</p>}
        {matches.map(r=><details key={r.row} className="rounded-lg border p-2">
          <summary className="cursor-pointer font-bold">{r.row.toLocaleString('fa-IR')} • {r.name}</summary>
          <p>{r.text}</p>
          {r.sources.filter(s=>s.startsWith('https://')).map((s,i)=><a className="me-3 underline" href={s} key={s}
            target="_blank" rel="noopener noreferrer">منبع {(i+1).toLocaleString('fa-IR')}</a>)}
        </details>)}
      </div>
    </>}
  </section>;
}

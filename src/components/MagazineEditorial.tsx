import { ArrowLeft, Sparkles, Stethoscope } from 'lucide-react';

/** Decorative artwork. Product identity and clinical information stay in the article. */
export function EditorialArt({ kind = 'book' }: { kind?: 'book' | 'medicine' | 'food' | 'care' }) {
  const surface = kind === 'medicine' ? 'bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]' :
    kind === 'food' ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]' :
    'bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]';
  return (
    <div aria-hidden="true" className={`relative aspect-[5/3] overflow-hidden rounded-[18px] ${surface}`}>
      <svg className="h-full w-full" viewBox="0 0 300 180" fill="none">
        <circle cx="150" cy="90" r="66" fill="currentColor" opacity=".09" />
        <ellipse cx="150" cy="90" rx="112" ry="36" transform="rotate(-20 150 90)" stroke="currentColor" strokeWidth="1.6" opacity=".3" />
        <circle cx="59" cy="107" r="5" fill="var(--mano-gold)" />
        <circle cx="239" cy="63" r="4" fill="var(--mano-plum)" />
        <path d="M34 42v14m-7-7h14M260 125v12m-6-6h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".5" />
        {kind === 'medicine' ? (
          <g transform="rotate(-12 150 90)">
            <rect x="121" y="39" width="58" height="20" rx="6" fill="currentColor" opacity=".8" />
            <rect x="114" y="56" width="72" height="85" rx="16" fill="var(--mano-surface)" stroke="currentColor" strokeWidth="2" />
            <rect x="115" y="79" width="70" height="39" rx="3" fill="currentColor" opacity=".22" />
            <path d="M150 86v24m-12-12h24" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          </g>
        ) : kind === 'food' ? (
          <g>
            <path d="M103 88q4 51 47 51t47-51Z" fill="var(--mano-surface)" stroke="currentColor" strokeWidth="2" />
            <ellipse cx="150" cy="88" rx="47" ry="13" fill="currentColor" opacity=".3" />
            <path d="m157 86 32-47" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="194" cy="32" rx="8" ry="12" transform="rotate(35 194 32)" fill="currentColor" />
            <path d="M121 111q29 13 58 0" stroke="currentColor" strokeWidth="2" opacity=".55" />
          </g>
        ) : kind === 'care' ? (
          <g>
            <path d="M150 137 111 98C84 68 121 43 150 71c29-28 66-3 39 27Z" fill="var(--mano-surface)" stroke="currentColor" strokeWidth="2.5" />
            <path d="M111 93h24l9-17 12 32 9-15h24" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path d="M96 52q30-9 54 9 24-18 54-9v72q-30-9-54 9-24-18-54-9Z" fill="var(--mano-surface)" stroke="currentColor" strokeWidth="2.5" />
            <path d="M150 61v72m-44-65q17-4 32 5m-32 9q17-4 32 5m24-14q15-9 32-5m-32 19q15-9 32-5" stroke="currentColor" strokeWidth="2" opacity=".65" />
          </g>
        )}
      </svg>
    </div>
  );
}

/** Original decorative illustration for the reviewed sleep feature. */
function SleepCover() {
  return (
    <svg viewBox="0 0 360 240" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="mano-cover-sky" x2="1" y2="1">
          <stop stopColor="#173F52" /><stop offset="1" stopColor="#24695F" />
        </linearGradient>
        <linearGradient id="mano-cover-moon" x2="1" y2="1">
          <stop stopColor="#FFF0BC" /><stop offset="1" stopColor="#E6B968" />
        </linearGradient>
      </defs>
      <rect width="360" height="240" rx="20" fill="url(#mano-cover-sky)" />
      <g fill="none" stroke="#C0E7DB" opacity=".22">
        <ellipse cx="184" cy="119" rx="145" ry="58" transform="rotate(-20 184 119)" />
        <ellipse cx="184" cy="119" rx="130" ry="75" transform="rotate(22 184 119)" />
        <circle cx="184" cy="119" r="82" />
      </g>
      <path d="M211 42a43 43 0 1 0 41 63 46 46 0 0 1-41-63Z" fill="url(#mano-cover-moon)" />
      <g fill="#F9D88F">
        <path d="m83 52 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
        <path d="m282 44 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        <circle cx="117" cy="37" r="2" /><circle cx="302" cy="103" r="3" />
        <circle cx="57" cy="104" r="2" />
      </g>
      <g transform="translate(80 132)">
        <path d="M0 12Q44-4 98 17Q150-4 200 12L200 60Q145 47 98 67Q48 47 0 60Z" fill="#0C393B" />
        <path d="M5 4Q48-10 98 12V58Q48 39 5 53Z" fill="#F5EAD2" />
        <path d="M98 12Q151-10 195 4V53Q149 39 98 58Z" fill="#FFF5DC" />
        <g fill="none" stroke="#BBAB8D" strokeWidth="2" strokeLinecap="round">
          <path d="M18 18q34-8 64 7m-64 4q34-8 64 7m-64 4q34-8 64 7" />
          <path d="M113 25q30-15 64-7m-64 18q30-15 64-7m-64 18q30-15 64-7" />
        </g>
      </g>
    </svg>
  );
}

export function MagazineLead({ title, category, slug, takeaway, onOpen }: { title: string; category: string; slug: string; takeaway?: string; onOpen: () => void }) {
  return (
    <section className="grid gap-4 rounded-[20px] border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4 shadow-[var(--mano-shadow-elevated)] md:grid-cols-[1.15fr_1fr] md:p-6" aria-label="مطلب منتخب مجله">
      <div className="flex flex-col items-start justify-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--mano-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--mano-primary)]"><Sparkles size={16} aria-hidden="true" /> منتخب مانو · بازبینی‌شده</span>
        <p className="text-sm font-bold text-[var(--mano-muted)]">{category}</p>
        <h2 className="font-display-fa text-xl font-extrabold text-[var(--mano-ink)] sm:text-2xl">{title}</h2>
        {takeaway ? <p className="text-sm leading-7 text-[var(--mano-ink)]">{takeaway}</p> : null}
        <button type="button" onClick={onOpen} className="mano-btn-primary inline-flex items-center gap-2">مطالعه مطلب <ArrowLeft size={18} aria-hidden="true" /></button>
      </div>
      <div className="min-w-0 overflow-hidden rounded-[20px]">{slug === 'safe-sleep-and-routine' ? <SleepCover /> : <EditorialArt kind="book" />}</div>
    </section>
  );
}

export function MagazineGuide() {
  return <p className="flex items-start gap-2 text-xs leading-6 text-[var(--mano-muted)]"><Stethoscope size={17} className="mt-1 shrink-0" aria-hidden="true" /> وضعیت بازبینی علمی و منابع هر مطلب را در صفحه آن بررسی کنید.</p>;
}

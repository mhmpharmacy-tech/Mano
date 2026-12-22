import React from 'react';
import { ArrowLeft, BookOpen, HeartPulse, Pill, Sparkles, Stethoscope, Utensils } from 'lucide-react';

/** Decorative artwork. Product identity and clinical information stay in the article. */
export function EditorialArt({ kind = 'book' }: { kind?: 'book' | 'medicine' | 'food' | 'care' }) {
  const Icon = kind === 'medicine' ? Pill : kind === 'food' ? Utensils : kind === 'care' ? HeartPulse : BookOpen;
  const surface = kind === 'medicine' ? 'bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]' :
    kind === 'food' ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]' :
    'bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]';
  return (
    <div aria-hidden="true" className={`relative flex min-h-32 items-center justify-center overflow-hidden rounded-[18px] ${surface}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" fill="none">
        <circle cx="150" cy="90" r="66" fill="currentColor" opacity=".09" />
        <circle cx="150" cy="90" r="49" stroke="currentColor" opacity=".17" />
        <ellipse cx="150" cy="90" rx="112" ry="36" transform="rotate(-20 150 90)" stroke="currentColor" strokeWidth="1.6" opacity=".38" />
        <ellipse cx="150" cy="90" rx="106" ry="40" transform="rotate(23 150 90)" stroke="currentColor" opacity=".2" />
        <circle cx="59" cy="107" r="6" fill="var(--mano-gold)" />
        <circle cx="239" cy="63" r="5" fill="var(--mano-plum)" />
        <path d="M34 42v14m-7-7h14M260 125v12m-6-6h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      </svg>
      <span className="relative flex h-20 w-20 -rotate-6 items-center justify-center rounded-[24px] border border-current/20 bg-[var(--mano-surface)] shadow-[var(--mano-shadow-elevated)]">
        <Icon className="h-10 w-10 rotate-6" strokeWidth={1.6} />
      </span>
    </div>
  );
}

export function MagazineLead({ title, category, onOpen }: { title: string; category: string; onOpen: () => void }) {
  return (
    <section className="grid gap-4 rounded-[20px] border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4 shadow-[var(--mano-shadow-elevated)] sm:grid-cols-[1.2fr_1fr] sm:p-5" aria-label="مطلب منتخب مجله">
      <div className="flex flex-col items-start justify-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--mano-gold-soft)] px-3 py-1 text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]"><Sparkles size={16} aria-hidden="true" /> مطلب منتخب</span>
        <p className="text-xs font-bold text-[var(--mano-primary)]">{category}</p>
        <h2 className="font-display-fa text-xl font-extrabold text-[var(--mano-ink)] sm:text-2xl">{title}</h2>
        <button type="button" onClick={onOpen} className="mano-btn-primary inline-flex items-center gap-2">مطالعه مطلب <ArrowLeft size={18} aria-hidden="true" /></button>
      </div>
      <div className="[&>div]:min-h-44 sm:[&>div]:h-full"><EditorialArt kind="care" /></div>
    </section>
  );
}

export function MagazineGuide() {
  return <p className="flex items-start gap-2 text-xs leading-6 text-[var(--mano-muted)]"><Stethoscope size={17} className="mt-1 shrink-0" aria-hidden="true" /> وضعیت بازبینی علمی و منابع هر مطلب را در صفحه آن بررسی کنید.</p>;
}

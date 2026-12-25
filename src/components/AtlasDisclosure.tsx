import { ChevronDown } from 'lucide-react';
import { type ReactNode } from 'react';

const tones = {
  identity: 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-ink)]',
  composition: 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]',
  guidance: 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]',
  source: 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)]',
} as const;

export function AtlasDisclosure({title,tone,children}:{title:string;tone:keyof typeof tones;children:ReactNode}) {
  return <details className={'group min-w-0 overflow-hidden rounded-xl border '+tones[tone]}>
    <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--mano-primary)] [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 break-words">{title}</span>
      <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 motion-safe:transition-transform group-open:rotate-180"/>
    </summary>
    <div className="min-w-0 space-y-2 border-t border-current/15 px-3 py-3">{children}</div>
  </details>;
}

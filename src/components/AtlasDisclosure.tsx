import { ChevronDown } from 'lucide-react';
import { type ReactNode } from 'react';

const tones = {
  identity: 'border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-100',
  composition: 'border-indigo-200 bg-indigo-50 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100',
  guidance: 'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100',
  source: 'border-slate-300 bg-slate-50 text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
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

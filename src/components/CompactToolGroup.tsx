import { useId, useState, type ReactNode } from 'react';

type Tool = { id: string; label: string; content: ReactNode };

/** Secondary tools keep their input while the user looks at a sibling tool. */
export function CompactToolGroup({ title, tools, initial }: {
  title: string;
  tools: readonly Tool[];
  initial?: string;
}) {
  const [active, setActive] = useState<string | undefined>(initial);
  const id = useId();
  return <section className="mano-sheet-section space-y-3" aria-labelledby={id + '-title'}>
    <h2 id={id + '-title'} className="font-display-fa text-sm font-extrabold">{title}</h2>
    <div role="group" aria-labelledby={id + '-title'} className="flex flex-wrap gap-2">
      {tools.map(tool => <button key={tool.id} type="button" aria-expanded={active === tool.id}
        aria-controls={id + '-' + tool.id} onClick={() => setActive(current => current === tool.id ? undefined : tool.id)}
        className="mano-btn-outline min-h-[44px] aria-expanded:ring-2 aria-expanded:ring-[var(--mano-primary)]">
        {tool.label}
      </button>)}
    </div>
    {tools.map(tool => <div key={tool.id} id={id + '-' + tool.id} hidden={active !== tool.id}>
      {tool.content}
    </div>)}
  </section>;
}

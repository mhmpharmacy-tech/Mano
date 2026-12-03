import { useId } from 'react';
import raw from '../data/feature-glyphs/supplement-glyphs.json?raw';

type ArtworkLayer = { d: string; colors: [string, string] };
const spec = JSON.parse(raw) as { schemaVersion: number; viewBox: number; icons: Record<string, ArtworkLayer[]> };
const tones: Record<string, string> = {
  rec_vit_d3: 'bg-[var(--mano-gold-soft)]',
  rec_iron_drops: 'bg-[var(--mano-danger-soft)]',
  rec_zinc_multi: 'bg-[var(--mano-success-soft)]',
  rec_probiotic: 'bg-[var(--mano-info-soft)]',
  rec_omega3: 'bg-[var(--mano-plum-soft)]',
};
export function hasManoSupplementGlyph(productId: string) {
  return Object.hasOwn(spec.icons, productId);
}
export function ManoSupplementGlyph({ productId }: { productId: string }) {
  const uid = useId();
  const layers = spec.icons[productId];
  if (!layers) return null;
  return <span aria-hidden="true" data-testid={`supplement-glyph-${productId}`} className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full ${tones[productId]}`}>
    <svg focusable="false" className="h-[43px] w-[43px]" viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`}>
      <defs>{layers.map((layer, i) => <linearGradient key={i} id={`${uid}-${i}`} gradientUnits="userSpaceOnUse" x1="6" y1="2" x2="40" y2="44">
        <stop offset="0" stopColor={layer.colors[0]}/><stop offset="1" stopColor={layer.colors[1]}/>
      </linearGradient>)}</defs>
      {layers.map((layer, i) => <path key={i} d={layer.d} fill={`url(#${uid}-${i})`}/>)}
    </svg>
  </span>;
}

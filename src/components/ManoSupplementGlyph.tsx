import { useId } from 'react';
import raw from '../data/feature-glyphs/supplement-glyphs.json?raw';

type ArtworkLayer = { d: string; colors: [string, string] };
const spec = JSON.parse(raw) as { schemaVersion: number; viewBox: number; icons: Record<string, ArtworkLayer[]> };
const tones: Record<string, string> = {
  rec_vit_d3: 'bg-[#F7F2E8] dark:bg-[#302B20]',
  rec_iron_drops: 'bg-[#FAEEEA] dark:bg-[#392726]',
  rec_zinc_multi: 'bg-[#EAF3EB] dark:bg-[#20342E]',
  rec_probiotic: 'bg-[#EAF3F4] dark:bg-[#20333B]',
  rec_omega3: 'bg-[#F2EEF6] dark:bg-[#312A3B]',
};
export function hasManoSupplementGlyph(productId: string) {
  return Object.hasOwn(spec.icons, productId);
}
export function ManoSupplementGlyph({ productId }: { productId: string }) {
  const uid = useId();
  const layers = spec.icons[productId];
  if (!layers) return null;
  return <span aria-hidden="true" data-testid={`supplement-glyph-${productId}`} className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[16px] ${tones[productId]}`}>
    <svg focusable="false" className="h-[43px] w-[43px]" viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`}>
      <defs>{layers.map((layer, i) => <linearGradient key={i} id={`${uid}-${i}`} gradientUnits="userSpaceOnUse" x1="6" y1="2" x2="40" y2="44">
        <stop offset="0" stopColor={layer.colors[0]}/><stop offset="1" stopColor={layer.colors[1]}/>
      </linearGradient>)}</defs>
      {layers.map((layer, i) => <path key={i} d={layer.d} fill={`url(#${uid}-${i})`}/>)}
    </svg>
  </span>;
}

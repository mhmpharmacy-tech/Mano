import raw from '../data/feature-glyphs/supplement-glyphs.json?raw';

const spec = JSON.parse(raw) as { viewBox: number; strokeWidth: number; icons: Record<string, string[]> };
const tones: Record<string, string> = {
  rec_vit_d3: 'bg-[#FBF1DC] text-[#885D1D] border-[#EAD19E] dark:bg-[#332714] dark:text-[#F0C674] dark:border-[#5C4624]',
  rec_iron_drops: 'bg-[#FCECE7] text-[#A13E32] border-[#F2C9BE] dark:bg-[#3A201E] dark:text-[#F49586] dark:border-[#6B3934]',
  rec_zinc_multi: 'bg-[#E1F3F0] text-[#0F5C58] border-[#BCE2DC] dark:bg-[#143232] dark:text-[#66DFD1] dark:border-[#265553]',
  rec_probiotic: 'bg-[#E1F1F7] text-[#124C66] border-[#BCDCE9] dark:bg-[#142E3D] dark:text-[#75C9EE] dark:border-[#28536B]',
  rec_omega3: 'bg-[#F0EAF8] text-[#65528B] border-[#DDD2ED] dark:bg-[#29243D] dark:text-[#D4C2F3] dark:border-[#514366]',
};

export function hasManoSupplementGlyph(productId: string) {
  return Object.hasOwn(spec.icons, productId);
}

export function ManoSupplementGlyph({ productId }: { productId: string }) {
  const paths = spec.icons[productId];
  if (!paths) return null;
  return <span aria-hidden="true" data-testid={`supplement-glyph-${productId}`} className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[16px] border ${tones[productId]}`}>
    <svg focusable="false" className="h-[32px] w-[32px]" viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`} fill="none" stroke="currentColor" strokeWidth={spec.strokeWidth * 0.77} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[0]} fill="currentColor" fillOpacity={0.14} stroke="none"/>
      <path d={paths[1]} fill="currentColor" fillOpacity={0.27} stroke="none"/>
      <path d={paths[0]} />
      {paths.slice(2).map(path => <path key={path} d={path}/>)}
    </svg>
  </span>;
}

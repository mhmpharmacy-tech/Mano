import { useId, useState } from 'react';
import raw from '../data/feature-glyphs/supplement-glyphs.json?raw';

type ArtworkLayer = { d: string; colors: [string, string] };
const spec = JSON.parse(raw) as { schemaVersion: number; viewBox: number; icons: Record<string, ArtworkLayer[]> };

export const SUPPLEMENT_3D_ICON_PATHS: Record<string, string> = {
  rec_vit_d3: '/assets/images/img_supp_3d_vit_d3.jpg',
  supp_vit_ad_d3: '/assets/images/img_supp_3d_vit_d3.jpg',
  rec_iron_drops: '/assets/images/img_supp_3d_iron.jpg',
  supp_iron: '/assets/images/img_supp_3d_iron.jpg',
  rec_zinc_multi: '/assets/images/img_supp_3d_zinc_multi.jpg',
  supp_zinc_multi: '/assets/images/img_supp_3d_zinc_multi.jpg',
  rec_probiotic: '/assets/images/img_supp_3d_probiotic.jpg',
  supp_probiotic: '/assets/images/img_supp_3d_probiotic.jpg',
  rec_omega3: '/assets/images/img_supp_3d_omega3.jpg',
  supp_omega3: '/assets/images/img_supp_3d_omega3.jpg',
  rec_food_cereal: '/assets/images/img_supp_3d_food_cereal.jpg',
  supp_food_cereal: '/assets/images/img_supp_3d_food_cereal.jpg',
  rec_formula: '/assets/images/img_supp_3d_formula.jpg',
  supp_formula: '/assets/images/img_supp_3d_formula.jpg',
};

const tones: Record<string, string> = {
  rec_vit_d3: 'bg-[var(--mano-gold-soft)] ring-[var(--mano-gold-border)]',
  supp_vit_ad_d3: 'bg-[var(--mano-gold-soft)] ring-[var(--mano-gold-border)]',
  rec_iron_drops: 'bg-[var(--mano-danger-soft)] ring-[var(--mano-danger-border)]',
  supp_iron: 'bg-[var(--mano-danger-soft)] ring-[var(--mano-danger-border)]',
  rec_zinc_multi: 'bg-[var(--mano-success-soft)] ring-[var(--mano-success-border)]',
  supp_zinc_multi: 'bg-[var(--mano-success-soft)] ring-[var(--mano-success-border)]',
  rec_probiotic: 'bg-[var(--mano-info-soft)] ring-[var(--mano-info-border)]',
  supp_probiotic: 'bg-[var(--mano-info-soft)] ring-[var(--mano-info-border)]',
  rec_omega3: 'bg-[var(--mano-plum-soft)] ring-[var(--mano-plum-border)]',
  supp_omega3: 'bg-[var(--mano-plum-soft)] ring-[var(--mano-plum-border)]',
  rec_food_cereal: 'bg-[var(--mano-gold-soft)] ring-[var(--mano-gold-border)]',
  supp_food_cereal: 'bg-[var(--mano-gold-soft)] ring-[var(--mano-gold-border)]',
  rec_formula: 'bg-[var(--mano-info-soft)] ring-[var(--mano-info-border)]',
  supp_formula: 'bg-[var(--mano-info-soft)] ring-[var(--mano-info-border)]',
};

// Decorative cells of the supplied 2048px sheet, excluding its text captions.
const orbitCells: Record<string, [number,number]> = {
  rec_vit_d3:[290,330], supp_vit_ad_d3:[290,330],
  rec_iron_drops:[777,330], supp_iron:[777,330],
  rec_zinc_multi:[1758,330], supp_zinc_multi:[1758,330],
  rec_probiotic:[290,975], supp_probiotic:[290,975],
  rec_omega3:[777,975], supp_omega3:[777,975],
};

export function hasManoSupplementGlyph(productId: string) {
  return Object.hasOwn(spec.icons, productId) || Object.hasOwn(SUPPLEMENT_3D_ICON_PATHS, productId);
}

export function ManoSupplementGlyph({
  productId,
  size = 'md',
}: {
  productId: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const uid = useId();
  const [imgFailed, setImgFailed] = useState(false);
  const cell = orbitCells[productId];
  const layers = spec.icons[productId];
  const art3d = SUPPLEMENT_3D_ICON_PATHS[productId];
  if (!layers && !art3d) return null;

  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 rounded-[11px]'
      : size === 'lg'
        ? 'h-[88px] w-[88px] rounded-[22px]'
        : 'h-[54px] w-[54px] rounded-[16px]';

  return (
    <span
      aria-hidden="true"
      data-testid={`supplement-glyph-${productId}`}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ring-1 shadow-[0_6px_14px_-6px_rgba(12,48,46,0.26)] transition-transform duration-150 group-hover:scale-105 ${boxClass} ${tones[productId] ?? 'bg-[var(--mano-surface-soft)] ring-[var(--mano-border)]'}`}
    >
      {cell && !imgFailed ? (
        <img src="/assets/images/orbit-supplement-sprite.webp" alt="" loading="lazy"
          className="absolute max-w-none" onError={()=>setImgFailed(true)}
          style={{width:'445.2174%',height:'445.2174%',left:(230-cell[0])/4.6+'%',top:(230-cell[1])/4.6+'%'}} />
      ) : art3d && !imgFailed ? (
        <img
          src={art3d}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : layers ? (
        <svg focusable="false" className="h-[43px] w-[43px]" viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`}>
          <defs>
            {layers.map((layer, i) => (
              <linearGradient key={i} id={`${uid}-${i}`} gradientUnits="userSpaceOnUse" x1="6" y1="2" x2="40" y2="44">
                <stop offset="0" stopColor={layer.colors[0]} />
                <stop offset="1" stopColor={layer.colors[1]} />
              </linearGradient>
            ))}
          </defs>
          {layers.map((layer, i) => (
            <path key={i} d={layer.d} fill={`url(#${uid}-${i})`} />
          ))}
        </svg>
      ) : null}
    </span>
  );
}

import { useId } from 'react';
import type { FeatureIconKey } from '../navigation/featureCatalog.ts';
import raw from '../data/feature-glyphs/feature-glyphs.json?raw';

const spec = JSON.parse(raw) as {
  schemaVersion: number;
  viewBox: number;
  strokeWidth: number;
  icons: Record<FeatureIconKey, string[]>;
};

export function ManoFeatureGlyph({
  iconKey,
  className,
}: {
  iconKey: FeatureIconKey;
  className?: string;
}) {
  const gradId = useId();
  const paths = spec.icons[iconKey];
  const primaryPath = paths.findIndex(path => /[zZ]\s*$/.test(path));
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={spec.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.24" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.09" />
        </linearGradient>
        <linearGradient id={`${gradId}-secondary`} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      {paths.map((path, index) => {
        const isClosed = /[zZ]\s*$/.test(path);
        const fill = !isClosed ? 'none' : index === primaryPath ? `url(#${gradId})` : `url(#${gradId}-secondary)`;
        const fillOpacity = undefined;
        return (
          <path
            key={path}
            d={path}
            fill={fill}
            fillOpacity={fillOpacity}
          />
        );
      })}
    </svg>
  );
}

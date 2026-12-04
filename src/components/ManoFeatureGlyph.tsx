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
  const paths = spec.icons[iconKey];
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
      {paths.map((path) => {
        const isClosed = /[zZ]\s*$/.test(path);
        return (
          <path
            key={path}
            d={path}
            fill={isClosed ? 'currentColor' : 'none'}
            fillOpacity={isClosed ? 0.14 : undefined}
          />
        );
      })}
    </svg>
  );
}

import React, { useState } from 'react';
import { ArrowLeftRight, FlaskConical, PackageSearch, Sparkles } from 'lucide-react';
import { IranianBrandComparator } from './IranianBrandComparator.tsx';
import { ProductComparisonSection } from './ProductComparisonSection.tsx';
import { AtlasCompare } from './AtlasCompare.tsx';

export type ComparisonHubTab = 'brands' | 'scientific' | 'atlas';

interface UnifiedComparisonHubProps {
  initialTab?: ComparisonHubTab;
  preferredCategoryId?: string | null;
  preferredLeftVariantId?: string | null;
  defaultHygiene?: boolean;
  embedded?: boolean;
  showAtlasTab?: boolean;
}

const HUB_TABS: Array<{
  id: ComparisonHubTab;
  labelFa: string;
  hintFa: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'brands',
    labelFa: 'برندهای ایرانی',
    hintFa: 'ترکیبات و واحد درج‌شده',
    icon: ArrowLeftRight,
  },
  {
    id: 'scientific',
    labelFa: 'مقایسه علمی اشکال',
    hintFa: 'ابزار، تب‌بر و تنفسی',
    icon: FlaskConical,
  },
  {
    id: 'atlas',
    labelFa: 'تطبیق ظاهر بسته‌ها',
    hintFa: 'مقایسه کنارهم مشخصات',
    icon: PackageSearch,
  },
];

export const UnifiedComparisonHub: React.FC<UnifiedComparisonHubProps> = ({
  initialTab = 'brands',
  preferredCategoryId = null,
  preferredLeftVariantId = null,
  defaultHygiene = false,
  embedded = false,
  showAtlasTab = true,
}) => {
  const preferredRoute = JSON.stringify([preferredCategoryId, preferredLeftVariantId]);
  const [previousRoute, setPreviousRoute] = useState(preferredRoute);
  const [activeTab, setActiveTab] = useState<ComparisonHubTab>(() =>
    preferredCategoryId || preferredLeftVariantId ? 'brands' : initialTab,
  );

  // Reset only for a changed external selection, not on normal tab clicks.
  if (previousRoute !== preferredRoute) {
    setPreviousRoute(preferredRoute);
    if (preferredCategoryId || preferredLeftVariantId) {
      setActiveTab('brands');
    }
  }

  const tabs = showAtlasTab ? HUB_TABS : HUB_TABS.filter((tab) => tab.id !== 'atlas');
  const resolvedTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0].id;
  const activeMeta = tabs.find((t) => t.id === resolvedTab) ?? tabs[0];

  return (
    <section
      id="mano-unified-comparison-hub"
      data-testid="unified-comparison-hub"
      className={embedded ? 'space-y-3.5' : 'mano-card space-y-3.5 p-4'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
            <Sparkles className="h-5 w-5" aria-hidden={true} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] sm:text-base">
              مرکز یکپارچه مقایسه محصولات
            </h2>
            <p className="text-xs text-[var(--mano-muted)]">
              {activeMeta.hintFa} · بدون تبلیغ تجاری و با حفظ هشدارهای ایمنی
            </p>
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="ابزارهای مقایسه محصولات"
        className={`grid gap-1.5 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-1.5 ${
          tabs.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {tabs.map((tab) => {
          const selected = tab.id === resolvedTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`comparison-hub-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                selected
                  ? 'bg-[var(--mano-surface)] text-[var(--mano-primary)] shadow-[var(--mano-shadow-xs)] ring-1 ring-[var(--mano-primary-border)]'
                  : 'text-[var(--mano-muted)] hover:bg-[var(--mano-surface)]/60 hover:text-[var(--mano-ink)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
              <span className="whitespace-nowrap">{tab.labelFa}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={activeMeta.labelFa} className="min-w-0">
        {resolvedTab === 'brands' ? (
          <IranianBrandComparator
            embedded
            preferredCategoryId={preferredCategoryId}
            preferredLeftVariantId={preferredLeftVariantId}
            defaultHygiene={defaultHygiene}
          />
        ) : resolvedTab === 'scientific' ? (
          <ProductComparisonSection embedded />
        ) : (
          <AtlasCompare />
        )}
      </div>
    </section>
  );
};

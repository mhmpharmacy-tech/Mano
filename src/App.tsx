import React from 'react';
import { ManoProvider, useMano } from './state/ManoStore.tsx';
import { AppShell } from './components/AppShell.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { OnlineProvider } from './online/OnlineProvider.tsx';
import {isGuestPreviewHash,guestPreviewLocator} from './domain/guestPreviewRoute.ts';
const GuestPreviewScreen = React.lazy(() => import('./screens/GuestPreviewScreen.tsx').then(module=>({default:module.GuestPreviewScreen})));
const SymptomNavigatorScreen = React.lazy(() => import('./screens/SymptomNavigatorScreen.tsx').then((module) => ({ default: module.SymptomNavigatorScreen })));
const FeverDoseCalculatorScreen = React.lazy(() => import('./screens/FeverDoseCalculatorScreen.tsx').then((module) => ({ default: module.FeverDoseCalculatorScreen })));
const SyrupScannerScreen = React.lazy(() => import('./screens/SyrupScannerScreen.tsx').then((module) => ({ default: module.SyrupScannerScreen })));
const VaccinesScreen = React.lazy(() => import('./screens/VaccinesScreen.tsx').then((module) => ({ default: module.VaccinesScreen })));
const GrowthScreen = React.lazy(() => import('./screens/GrowthScreen.tsx').then((module) => ({ default: module.GrowthScreen })));
const NutritionAdvisorScreen = React.lazy(() => import('./screens/NutritionAdvisorScreen.tsx').then((module) => ({ default: module.NutritionAdvisorScreen })));
const TreatmentPlanScreen = React.lazy(() => import('./screens/TreatmentPlanScreen.tsx').then((module) => ({ default: module.TreatmentPlanScreen })));
const MedicinesScreen = React.lazy(() => import('./screens/MedicinesScreen.tsx').then((module) => ({ default: module.MedicinesScreen })));
const MedicineDetailScreen = React.lazy(() => import('./screens/MedicineDetailScreen.tsx').then((module) => ({ default: module.MedicineDetailScreen })));
const TopicsScreen = React.lazy(() => import('./screens/TopicsScreen.tsx').then((module) => ({ default: module.TopicsScreen })));
const TopicDetailScreen = React.lazy(() => import('./screens/TopicDetailScreen.tsx').then((module) => ({ default: module.TopicDetailScreen })));
const FamilyGuideScreen = React.lazy(() => import('./screens/FamilyGuideScreen.tsx').then((module) => ({ default: module.FamilyGuideScreen })));
const FaqScreen = React.lazy(() => import('./screens/FaqScreen.tsx').then((module) => ({ default: module.FaqScreen })));
const SupplementsHygieneScreen = React.lazy(() => import('./screens/SupplementsHygieneScreen.tsx').then((module) => ({ default: module.SupplementsHygieneScreen })));
const SkinScreen = React.lazy(() => import('./screens/SkinScreen.tsx').then((module) => ({ default: module.SkinScreen })));
const DevicesScreen = React.lazy(() => import('./screens/DevicesScreen.tsx').then((module) => ({ default: module.DevicesScreen })));
const AskPharmacistScreen = React.lazy(() => import('./screens/AskPharmacistScreen.tsx').then((module) => ({ default: module.AskPharmacistScreen })));
const PharmacistPortalScreen = React.lazy(() => import('./screens/PharmacistPortalScreen.tsx').then((module) => ({ default: module.PharmacistPortalScreen })));
const CareCardsScreen = React.lazy(() => import('./screens/CareCardsScreen.tsx').then((module) => ({ default: module.CareCardsScreen })));
const ClinicalVisitSheetScreen = React.lazy(() => import('./screens/ClinicalVisitSheetScreen.tsx').then((module) => ({ default: module.ClinicalVisitSheetScreen })));
const LabsScreen = React.lazy(() => import('./screens/LabsScreen.tsx').then((module) => ({ default: module.LabsScreen })));
const MyChildScreen = React.lazy(() => import('./screens/MyChildScreen.tsx').then((module) => ({ default: module.MyChildScreen })));

const ProductAtlasScreen = React.lazy(() => import('./screens/ProductAtlasScreen.tsx').then(module => ({ default: module.ProductAtlasScreen })));

const RouteView: React.FC = () => {
  const { route } = useMano();

  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'product-atlas':
      return <ProductAtlasScreen productKey={route.productKey} />;
    case 'symptoms':
      return <SymptomNavigatorScreen key={route.initialFlowId || 'default'} initialFlowId={route.initialFlowId} />;
    case 'fever-dose':
      return (
        <FeverDoseCalculatorScreen
          key={route.prefillFormulationId || 'default'}
          prefillFormulationId={route.prefillFormulationId}
        />
      );
    case 'syrup-scanner':
      return <SyrupScannerScreen />;
    case 'vaccines':
      return <VaccinesScreen />;
    case 'growth':
      return <GrowthScreen key={route.initialTab || 'chart'} initialTab={route.initialTab} />;
    case 'nutrition':
      return <NutritionAdvisorScreen />;
    case 'treatment-plan':
      return <TreatmentPlanScreen />;
    case 'medicines':
      return <MedicinesScreen />;
    case 'medicine-detail':
      return <MedicineDetailScreen key={route.slug} slug={route.slug} />;
    case 'topics':
      return <TopicsScreen />;
    case 'topic-detail':
      return <TopicDetailScreen key={route.slug} slug={route.slug} />;
    case 'faq':
      if (route.guide) return <FamilyGuideScreen key={route.guide} guide={route.guide} />;
      return <FaqScreen key={route.initialQuery || 'default'} initialQuery={route.initialQuery} />;
    case 'supplements-hygiene':
      return (
        <SupplementsHygieneScreen
          key={`${route.initialTab || 'supplements'}:${route.initialGuideId || 'none'}:${route.showGuides ? 'guides' : 'catalog'}`}
          initialTab={route.initialTab}
          showGuides={route.showGuides}
          initialGuideId={route.initialGuideId}
          initialVariantId={route.initialVariantId}
        />
      );
    case 'skin':
      return <SkinScreen />;
    case 'devices':
      return <DevicesScreen key={route.initialGuideId || 'default'} initialGuideId={route.initialGuideId} />;
    case 'ask-pharmacist':
      return (
        <AskPharmacistScreen
          key={route.initialTopic || 'default'}
          initialTopic={route.initialTopic}
        />
      );
    case 'pharmacist-portal':
      return <PharmacistPortalScreen />;
    case 'care-cards':
      return <CareCardsScreen />;
    case 'visit-sheet':
      return <ClinicalVisitSheetScreen />;
    case 'labs':
      return <LabsScreen />;
    case 'my-child':
      return <MyChildScreen />;
  }
};

const RouteLoadingSkeleton: React.FC = () => (
  <div role="status" aria-live="polite" className="space-y-5 py-2">
    <p className="text-sm font-bold text-[var(--mano-ink)]">در حال بازکردن بخش…</p>
    <div className="mano-skeleton h-28 w-full rounded-[24px]" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="mano-skeleton h-40 w-full rounded-[20px]" />
      <div className="mano-skeleton h-40 w-full rounded-[20px]" />
    </div>
    <div className="mano-skeleton h-24 w-full rounded-[20px]" />
  </div>
);

// A rejected lazy import (for example after a deploy removes an old chunk)
// or a render failure must not unmount the entire MANO interface.
class RouteErrorBoundary extends React.Component<{
  children: React.ReactNode;
  onHome?: () => void;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section data-testid="route-load-error" className="mano-sheet space-y-4 p-5 sm:p-6" aria-labelledby="route-load-error-title">
        <div role="alert" className="space-y-2">
          <h1 id="route-load-error-title" className="text-lg font-extrabold text-[var(--mano-ink)]">این بخش باز نشد</h1>
          <p className="text-sm leading-7 text-[var(--mano-muted)]">ممکن است اتصال اینترنت قطع شده باشد یا نسخه جدید مانو منتشر شده باشد. برای بارگیری مجدد همین صفحه، دوباره تلاش کنید.</p>
          <p className="text-sm font-bold text-[var(--mano-ink)]">در صورت نیاز به ارزیابی فوری کودک، منتظر بارگذاری سایت نمانید.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" data-testid="route-load-retry" onClick={() => window.location.reload()} className="mano-btn-primary">
            بارگذاری مجدد صفحه
          </button>
          {this.props.onHome && (
            <button type="button" data-testid="route-load-home" onClick={this.props.onHome} className="mano-btn-outline">
              بازگشت به خانه
            </button>
          )}
        </div>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">با بارگذاری مجدد، اطلاعات ذخیره‌شده حذف نمی‌شود؛ ممکن است تغییرات ذخیره‌نشده از دست بروند.</p>
      </section>
    );
  }
}

const AppContent: React.FC = () => {
  const { dataGeneration, route, navigate } = useMano();
  const previousGeneration = React.useRef(dataGeneration);
  React.useLayoutEffect(() => {
    if (previousGeneration.current !== dataGeneration) {
      document.getElementById('mano-main-content')?.focus({ preventScroll: true });
      previousGeneration.current = dataGeneration;
    }
  }, [dataGeneration]);
  const routeTransitionKey =
    route.name === 'medicine-detail' || route.name === 'topic-detail'
      ? `${route.name}:${route.slug}`
      : route.name === 'symptoms'
        ? `${route.name}:${route.initialFlowId || 'default'}`
        : ('loginEntry' in route && route.loginEntry ? route.name+':'+route.loginEntry : route.name);
  const screenEnterClass = route.name === 'symptoms' ? 'mano-symptom-screen-enter' : 'mano-screen-enter';
  return (
    <AppShell key={dataGeneration}>
      <RouteErrorBoundary key={routeTransitionKey} onHome={route.name === 'home' ? undefined : () => navigate({ name: 'home' })}>
        <React.Suspense fallback={<RouteLoadingSkeleton />}>
          <div className={screenEnterClass}>
            <RouteView />
          </div>
        </React.Suspense>
      </RouteErrorBoundary>
    </AppShell>
  );
};

const subscribeHash=(callback:()=>void)=>{window.addEventListener('hashchange',callback);return ()=>window.removeEventListener('hashchange',callback);};
export const App: React.FC = () => {
  const hash=React.useSyncExternalStore(subscribeHash,()=>window.location.hash,()=> '');
  // Guest viewing intentionally bypasses the account/app providers and normal navigation.
  if(isGuestPreviewHash(hash))return <RouteErrorBoundary key={guestPreviewLocator(hash)??'invalid'} onHome={()=>{window.location.hash='#/home';}}><React.Suspense fallback={<p role="status">در حال باز کردن کارت…</p>}><GuestPreviewScreen locator={guestPreviewLocator(hash)}/></React.Suspense></RouteErrorBoundary>;
  return (
    <OnlineProvider>
      <ManoProvider>
        <AppContent />
      </ManoProvider>
    </OnlineProvider>
  );
};

export default App;

import React from 'react';
import { ManoProvider, useMano } from './state/ManoStore.tsx';
import { AppShell } from './components/AppShell.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { OnlineProvider } from './online/OnlineProvider.tsx';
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
const FaqScreen = React.lazy(() => import('./screens/FaqScreen.tsx').then((module) => ({ default: module.FaqScreen })));
const SupplementsHygieneScreen = React.lazy(() => import('./screens/SupplementsHygieneScreen.tsx').then((module) => ({ default: module.SupplementsHygieneScreen })));
const SkinScreen = React.lazy(() => import('./screens/SkinScreen.tsx').then((module) => ({ default: module.SkinScreen })));
const DevicesScreen = React.lazy(() => import('./screens/DevicesScreen.tsx').then((module) => ({ default: module.DevicesScreen })));
const AskPharmacistScreen = React.lazy(() => import('./screens/AskPharmacistScreen.tsx').then((module) => ({ default: module.AskPharmacistScreen })));
const PharmacistPortalScreen = React.lazy(() => import('./screens/PharmacistPortalScreen.tsx').then((module) => ({ default: module.PharmacistPortalScreen })));
const CareCardsScreen = React.lazy(() => import('./screens/CareCardsScreen.tsx').then((module) => ({ default: module.CareCardsScreen })));
const LabsScreen = React.lazy(() => import('./screens/LabsScreen.tsx').then((module) => ({ default: module.LabsScreen })));
const MyChildScreen = React.lazy(() => import('./screens/MyChildScreen.tsx').then((module) => ({ default: module.MyChildScreen })));

const ProductAtlasScreen = React.lazy(() => import('./screens/ProductAtlasScreen.tsx').then(module => ({ default: module.ProductAtlasScreen })));

const RouteView: React.FC = () => {
  const { route } = useMano();

  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'product-atlas':
      return <ProductAtlasScreen key={route.productKey || 'index'} productKey={route.productKey} />;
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
      return <FaqScreen key={route.initialQuery || 'default'} initialQuery={route.initialQuery} />;
    case 'supplements-hygiene':
      return (
        <SupplementsHygieneScreen
          key={`${route.initialTab || 'supplements'}:${route.initialGuideId || 'none'}`}
          initialTab={route.initialTab}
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
    case 'labs':
      return <LabsScreen />;
    case 'my-child':
      return <MyChildScreen />;
  }
};

const RouteLoadingSkeleton: React.FC = () => (
  <div role="status" aria-live="polite" className="space-y-5 py-2">
    <span className="sr-only">در حال بازکردن بخش…</span>
    <div className="mano-skeleton h-28 w-full rounded-[24px]" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="mano-skeleton h-40 w-full rounded-[20px]" />
      <div className="mano-skeleton h-40 w-full rounded-[20px]" />
    </div>
    <div className="mano-skeleton h-24 w-full rounded-[20px]" />
  </div>
);

const AppContent: React.FC = () => {
  const { dataGeneration, route } = useMano();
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
      : ('loginEntry' in route && route.loginEntry ? route.name+':'+route.loginEntry : route.name);
  return (
    <AppShell key={dataGeneration}>
      <React.Suspense fallback={<RouteLoadingSkeleton />}>
        <div key={routeTransitionKey} className="mano-screen-enter">
          <RouteView />
        </div>
      </React.Suspense>
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <OnlineProvider>
      <ManoProvider>
        <AppContent />
      </ManoProvider>
    </OnlineProvider>
  );
};

export default App;

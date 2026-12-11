export type AppRoute =
  | { name: 'home' }
  | { name: 'symptoms'; initialFlowId?: string }
  | { name: 'fever-dose'; prefillFormulationId?: string }
  | { name: 'syrup-scanner' }
  | { name: 'vaccines' }
  | { name: 'growth'; initialTab?: 'chart' | 'milestones' }
  | { name: 'nutrition' }
  | { name: 'treatment-plan' }
  | { name: 'medicines' }
  | { name: 'medicine-detail'; slug: string }
  | { name: 'topics' }
  | { name: 'topic-detail'; slug: string }
  | { name: 'faq'; initialQuery?: string }
  | { name: 'supplements-hygiene'; initialTab?: 'supplements' | 'hygiene'; initialGuideId?: string }
  | { name: 'skin' }
  | { name: 'devices' }
  | { name: 'ask-pharmacist'; initialTopic?: string }
  | { name: 'care-cards' }
  | { name: 'labs' }
  | { name: 'my-child' };

export function routeToHash(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '#/home';
    case 'symptoms':
      return route.initialFlowId ? `#/symptoms/${encodeURIComponent(route.initialFlowId)}` : '#/symptoms';
    case 'fever-dose':
      return route.prefillFormulationId
        ? `#/fever-dose?formulation=${encodeURIComponent(route.prefillFormulationId)}`
        : '#/fever-dose';
    case 'medicine-detail':
      return `#/medicines/${encodeURIComponent(route.slug)}`;
    case 'topic-detail':
      return `#/topics/${encodeURIComponent(route.slug)}`;
    case 'growth':
      return route.initialTab === 'milestones' ? '#/growth?tab=milestones' : '#/growth';
    case 'faq':
      return route.initialQuery
        ? `#/faq?q=${encodeURIComponent(route.initialQuery)}`
        : '#/faq';
    case 'supplements-hygiene': {
      const search = new URLSearchParams();
      if (route.initialTab === 'hygiene') search.set('tab', 'hygiene');
      if (route.initialGuideId) search.set('guide', route.initialGuideId);
      const qs = search.toString();
      return qs ? `#/supplements-hygiene?${qs}` : '#/supplements-hygiene';
    }
    case 'ask-pharmacist':
      return route.initialTopic
        ? `#/ask-pharmacist?topic=${encodeURIComponent(route.initialTopic)}`
        : '#/ask-pharmacist';
    default:
      return `#/${route.name}`;
  }
}

export function parseHashToRoute(hash: string): AppRoute {
  try {
    const clean = hash.replace(/^#\/?/, '');
    if (!clean || clean === 'home') return { name: 'home' };
    const [pathPart, queryPart] = clean.split('?');
    const segs = pathPart.split('/').filter(Boolean);
    const query = new URLSearchParams(queryPart || '');
    const head = segs[0];
    switch (head) {
      case 'symptoms':
        return { name: 'symptoms', initialFlowId: segs[1] ? decodeURIComponent(segs[1]) : undefined };
      case 'fever-dose':
        return {
          name: 'fever-dose',
          prefillFormulationId: query.get('formulation') || undefined,
        };
      case 'syrup-scanner':
        return { name: 'syrup-scanner' };
      case 'vaccines':
        return { name: 'vaccines' };
      case 'growth':
        return {
          name: 'growth',
          initialTab: query.get('tab') === 'milestones' ? 'milestones' : 'chart',
        };
      case 'nutrition':
        return { name: 'nutrition' };
      case 'treatment-plan':
        return { name: 'treatment-plan' };
      case 'medicines':
        return segs[1]
          ? { name: 'medicine-detail', slug: decodeURIComponent(segs[1]) }
          : { name: 'medicines' };
      case 'topics':
        return segs[1]
          ? { name: 'topic-detail', slug: decodeURIComponent(segs[1]) }
          : { name: 'topics' };
      case 'faq': {
        const initialQuery = query.get('q') || undefined;
        return initialQuery ? { name: 'faq', initialQuery } : { name: 'faq' };
      }
      case 'supplements-hygiene': {
        const initialGuideId = query.get('guide') || undefined;
        return {
          name: 'supplements-hygiene',
          initialTab: query.get('tab') === 'hygiene' ? 'hygiene' : 'supplements',
          ...(initialGuideId ? { initialGuideId } : {}),
        };
      }
      case 'skin':
        return { name: 'skin' };
      case 'devices':
        return { name: 'devices' };
      case 'ask-pharmacist':
        return { name: 'ask-pharmacist', initialTopic: query.get('topic') || undefined };
      case 'care-cards':
        return { name: 'care-cards' };
      case 'labs':
        return { name: 'labs' };
      case 'my-child':
        return { name: 'my-child' };
      default:
        return { name: 'home' };
    }
  } catch {
    // A malformed encoded path must not prevent the app from rendering.
    return { name: 'home' };
  }
}

const BASE_SITE_TITLE_FA = 'مانو کید';

export function getRouteTitleFa(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return `${BASE_SITE_TITLE_FA} — همراه سلامت و مراقبت کودک`;
    case 'symptoms':
      return `بررسی علائم و هشدارهای خطر | ${BASE_SITE_TITLE_FA}`;
    case 'fever-dose':
      return `نمایش آموزشی حجم داروی مایع و تب‌بر | ${BASE_SITE_TITLE_FA}`;
    case 'syrup-scanner':
      return `اسکن و تطبیق برچسب شربت | ${BASE_SITE_TITLE_FA}`;
    case 'vaccines':
      return `جدول و پیگیری واکسیناسیون | ${BASE_SITE_TITLE_FA}`;
    case 'growth':
      return `نمودار رشد و تکامل کودک | ${BASE_SITE_TITLE_FA}`;
    case 'nutrition':
      return `راهنمای تغذیه کودک | ${BASE_SITE_TITLE_FA}`;
    case 'treatment-plan':
      return `برنامه مراقبت و مصرف دارو | ${BASE_SITE_TITLE_FA}`;
    case 'medicines':
      return `بانک راهنمای داروها و تداخلات | ${BASE_SITE_TITLE_FA}`;
    case 'medicine-detail':
      return `جزئیات و ایمنی دارو | ${BASE_SITE_TITLE_FA}`;
    case 'topics':
      return `کتابخانه مقالات علمی کودک | ${BASE_SITE_TITLE_FA}`;
    case 'topic-detail':
      return `مطالعه مقاله علمی | ${BASE_SITE_TITLE_FA}`;
    case 'faq':
      return `پرسش‌های متداول و پاسخ مستند | ${BASE_SITE_TITLE_FA}`;
    case 'supplements-hygiene':
      return `راهنمای مکمل‌ها و بهداشت کودک | ${BASE_SITE_TITLE_FA}`;
    case 'skin':
      return `اطلس مشکلات پوستی کودک | ${BASE_SITE_TITLE_FA}`;
    case 'devices':
      return `راهنمای ابزارهای مراقبت خانگی | ${BASE_SITE_TITLE_FA}`;
    case 'ask-pharmacist':
      return `پرسش و مشاوره با داروساز | ${BASE_SITE_TITLE_FA}`;
    case 'care-cards':
      return `کارت مراقبت داروخانه | ${BASE_SITE_TITLE_FA}`;
    case 'labs':
      return `ثبت و مرور آزمایش‌های کودک | ${BASE_SITE_TITLE_FA}`;
    case 'my-child':
      return `پرونده کودک و تنظیمات | ${BASE_SITE_TITLE_FA}`;
  }
}

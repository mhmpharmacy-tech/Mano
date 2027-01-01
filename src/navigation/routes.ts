export const FAMILY_GUIDE_IDS = ['fever', 'nutrition', 'medicines'] as const;
export type FamilyGuideId = typeof FAMILY_GUIDE_IDS[number];
function isFamilyGuideId(value: string | null): value is FamilyGuideId {
  return FAMILY_GUIDE_IDS.some(id => id === value);
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'product-atlas'; productKey?: string }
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
  | { name: 'faq'; initialQuery?: string; guide?: FamilyGuideId }
  | { name: 'supplements-hygiene'; initialTab?: 'supplements' | 'hygiene' | 'food_supplements' | 'formula'; initialGuideId?: string; initialVariantId?: string; showGuides?: boolean }
  | { name: 'skin' }
  | { name: 'devices'; initialGuideId?: string }
  | { name: 'ask-pharmacist'; initialTopic?: string; loginEntry?: 'family' | 'professional' }
  | { name: 'pharmacist-portal' }
  | { name: 'care-cards'; loginEntry?: 'family' | 'professional'; linkedCaseId?: string }
  | { name: 'visit-sheet' }
  | { name: 'labs' }
  | { name: 'my-child'; loginEntry?: 'family' | 'professional' };

// Explicit account entry is a UI intent, never a grant of server privileges.
export function explicitCareEntryRole(route: AppRoute): 'family' | 'pharmacist' | null {
  if (route.name === 'pharmacist-portal') return 'pharmacist';
  if ('loginEntry' in route) {
    if (route.loginEntry === 'family') return 'family';
    if (route.loginEntry === 'professional') return 'pharmacist';
  }
  return null;
}

const careCaseId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export function routeToHash(route: AppRoute): string {
  if(route.name==='care-cards' && route.linkedCaseId && careCaseId.test(route.linkedCaseId))
    return '#/care-cards?'+new URLSearchParams({login:'family',case:route.linkedCaseId}).toString();
  if ('loginEntry' in route && route.loginEntry) {
    if(route.name === 'my-child' && route.loginEntry === 'family') return '#/family-login';
    if(route.name === 'ask-pharmacist' && route.loginEntry === 'professional' && !route.initialTopic) return '#/professional-login';
    const query=new URLSearchParams({login:route.loginEntry});
    if(route.name==='ask-pharmacist' && route.initialTopic)query.set('topic',route.initialTopic);
    return '#/'+route.name+'?'+query.toString();
  }
  switch (route.name) {
    case 'home':
      return '#/home';
    case 'product-atlas':
      return route.productKey ? '#/product-atlas/'+encodeURIComponent(route.productKey) : '#/product-atlas';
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
      if (route.guide) return `#/faq?guide=${route.guide}`;
      return route.initialQuery
        ? `#/faq?q=${encodeURIComponent(route.initialQuery)}`
        : '#/faq';
    case 'supplements-hygiene': {
      const search = new URLSearchParams();
      if (route.initialTab && route.initialTab !== 'supplements') search.set('tab', route.initialTab);
      if (route.showGuides) search.set('view', 'guides');
      if (route.initialGuideId) search.set('guide', route.initialGuideId);
      if (route.initialGuideId && route.initialVariantId) search.set('variant', route.initialVariantId);
      const qs = search.toString();
      return qs ? `#/supplements-hygiene?${qs}` : '#/supplements-hygiene';
    }
    case 'devices':
      return route.initialGuideId ? '#/devices?'+new URLSearchParams({guide:route.initialGuideId}).toString() : '#/devices';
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
    const entry = query.get('login');
    const loginEntry = entry === 'family' || entry === 'professional' ? entry : undefined;
    switch (head) {
      case 'product-atlas':
        return segs[1] ? { name: 'product-atlas', productKey: decodeURIComponent(segs[1]) } : { name: 'product-atlas' };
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
        const guide = query.get('guide');
        if (isFamilyGuideId(guide)) return { name: 'faq', guide };
        const initialQuery = query.get('q') || undefined;
        return initialQuery ? { name: 'faq', initialQuery } : { name: 'faq' };
      }
      case 'supplements-hygiene': {
        const initialGuideId = query.get('guide') || undefined;
        const initialVariantId = initialGuideId ? query.get('variant') || undefined : undefined;
        return {
          name: 'supplements-hygiene',
          initialTab: query.get('tab') === 'hygiene' ? 'hygiene' : query.get('tab') === 'food_supplements' ? 'food_supplements' : query.get('tab') === 'formula' ? 'formula' : 'supplements',
          ...(query.get('view') === 'guides' ? { showGuides: true } : {}),
          ...(initialGuideId ? { initialGuideId } : {}),
          ...(initialVariantId ? { initialVariantId } : {}),
        };
      }
      case 'skin':
        return { name: 'skin' };
      case 'devices': {
        const initialGuideId = query.get('guide') || undefined;
        return { name: 'devices', ...(initialGuideId ? {initialGuideId} : {}) };
      }
      case 'family-login': return {name:'my-child',loginEntry:'family'};
      case 'professional-login': return {name:'ask-pharmacist',loginEntry:'professional'};
      case 'pharmacist-portal':
      case 'pharmacist':
        return { name: 'pharmacist-portal' };
      case 'ask-pharmacist':
        return { name: 'ask-pharmacist', initialTopic: query.get('topic') || undefined, ...(loginEntry?{loginEntry}:{}) };
      case 'care-cards': {
        const linkedCaseId=query.get('case');
        return linkedCaseId && careCaseId.test(linkedCaseId)
          ? {name:'care-cards',loginEntry:'family',linkedCaseId}
          : {name:'care-cards',...(loginEntry?{loginEntry}:{})};
      }
      case 'visit-sheet':
        return { name: 'visit-sheet' };
      case 'labs':
        return { name: 'labs' };
      case 'my-child':
        return { name: 'my-child', ...(loginEntry?{loginEntry}:{}) };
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
  if ('loginEntry' in route && route.loginEntry) return (route.loginEntry==='family'?'ورود خانواده':'ورود داروساز')+' | '+BASE_SITE_TITLE_FA;
  switch (route.name) {
    case 'home':
      return `${BASE_SITE_TITLE_FA} — همراه سلامت و مراقبت کودک`;
    case 'product-atlas':
      return `اطلس شناسایی محصولات | ${BASE_SITE_TITLE_FA}`;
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
    case 'pharmacist-portal':
      return `پرتال اختصاصی داروسازان | ${BASE_SITE_TITLE_FA}`;
    case 'care-cards':
      return `کارت مراقبت داروخانه | ${BASE_SITE_TITLE_FA}`;
    case 'visit-sheet':
      return `برگه یکپارچه ویزیت پزشک و داروساز | ${BASE_SITE_TITLE_FA}`;
    case 'labs':
      return `ثبت و مرور آزمایش‌های کودک | ${BASE_SITE_TITLE_FA}`;
    case 'my-child':
      return `پرونده کودک و تنظیمات | ${BASE_SITE_TITLE_FA}`;
  }
}

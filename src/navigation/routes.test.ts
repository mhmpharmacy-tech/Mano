import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { explicitCareEntryRole, getRouteTitleFa, parseHashToRoute, routeToHash, type AppRoute } from './routes.ts';

describe('Hash routes', () => {
  it('preserves every top-level destination and its canonical hash', () => {
    const destinations: AppRoute['name'][] = [
      'home', 'product-atlas', 'symptoms', 'fever-dose', 'syrup-scanner', 'vaccines', 'growth',
      'nutrition', 'treatment-plan', 'medicines', 'topics', 'faq',
      'supplements-hygiene', 'skin', 'devices', 'ask-pharmacist', 'care-cards', 'visit-sheet', 'labs', 'my-child',
    ];
    for (const name of destinations) {
      const hash = `#/${name}`;
      const route = parseHashToRoute(hash);
      assert.equal(route.name, name);
      assert.equal(routeToHash(route), hash);
    }
  });

  it('round-trips only named family guides without breaking FAQ search', () => {
    for (const guide of ['fever', 'nutrition', 'medicines'] as const) {
      const expected = { name: 'faq', guide } as const;
      assert.deepEqual(parseHashToRoute(routeToHash(expected)), expected);
    }
    assert.deepEqual(parseHashToRoute('#/faq?guide=unknown&q=تب'), { name: 'faq', initialQuery: 'تب' });
    assert.deepEqual(parseHashToRoute('#/faq?guide=unknown'), { name: 'faq' });
  });

  it('round-trips encoded path and query parameters without splitting their content', () => {
    const parameter = 'تب / کودک?dose=2&note=خواب#شب+۱';
    const routes: AppRoute[] = [
      { name: 'symptoms', initialFlowId: parameter },
      { name: 'product-atlas', productKey: parameter },
      { name: 'medicine-detail', slug: parameter },
      { name: 'topic-detail', slug: parameter },
      { name: 'fever-dose', prefillFormulationId: parameter },
      { name: 'ask-pharmacist', initialTopic: parameter },
      { name: 'growth', initialTab: 'milestones' },
      { name: 'supplements-hygiene', initialTab: 'hygiene' },
    ];
    for (const route of routes) {
      const hash = routeToHash(route);
      assert.deepEqual(parseHashToRoute(hash), route);
      assert.equal(routeToHash(parseHashToRoute(hash)), hash);
    }
    assert.equal(routeToHash({ name: 'medicine-detail', slug: 'a/b' }), '#/medicines/a%2Fb');
    assert.equal(routeToHash({ name: 'topic-detail', slug: 'a?b' }), '#/topics/a%3Fb');
  });

  it('preserves the existing defaults for optional values and tabs', () => {
    assert.deepEqual(parseHashToRoute('#/symptoms'), { name: 'symptoms', initialFlowId: undefined });
    assert.deepEqual(parseHashToRoute('#/fever-dose?formulation='), { name: 'fever-dose', prefillFormulationId: undefined });
    assert.deepEqual(parseHashToRoute('#/ask-pharmacist?topic='), { name: 'ask-pharmacist', initialTopic: undefined });
    for (const tab of ['', '?tab=chart', '?tab=unknown']) {
      assert.deepEqual(parseHashToRoute(`#/growth${tab}`), { name: 'growth', initialTab: 'chart' });
    }
    for (const tab of ['', '?tab=supplements', '?tab=unknown']) {
      assert.deepEqual(parseHashToRoute(`#/supplements-hygiene${tab}`), { name: 'supplements-hygiene', initialTab: 'supplements' });
    }
    assert.equal(routeToHash({ name: 'growth', initialTab: 'chart' }), '#/growth');
    assert.equal(routeToHash({ name: 'supplements-hygiene', initialTab: 'supplements' }), '#/supplements-hygiene');
  });

  it('accepts existing hash prefixes and detail URL names', () => {
    for (const hash of ['', '#', '#/', 'home', '#home', '#/home']) {
      assert.deepEqual(parseHashToRoute(hash), { name: 'home' });
    }
    assert.deepEqual(parseHashToRoute('#symptoms/fever'), { name: 'symptoms', initialFlowId: 'fever' });
    assert.deepEqual(parseHashToRoute('#medicines/acetaminophen'), { name: 'medicine-detail', slug: 'acetaminophen' });
    assert.deepEqual(parseHashToRoute('#/topics/fever-care'), { name: 'topic-detail', slug: 'fever-care' });
    assert.deepEqual(parseHashToRoute('#/ask-pharmacist?topic=fever+care'), { name: 'ask-pharmacist', initialTopic: 'fever care' });
  });

  it('returns home for unknown destinations and malformed encoded path parameters', () => {
    assert.deepEqual(parseHashToRoute('#/unknown'), { name: 'home' });
    for (const destination of ['symptoms', 'medicines', 'topics']) {
      for (const malformed of ['%', '%ZZ', '%E0%A4%A', '%ED%A0%80']) {
        assert.deepEqual(parseHashToRoute(`#/${destination}/${malformed}`), { name: 'home' });
      }
    }
  });

  it('keeps URLSearchParams handling of malformed query values', () => {
    assert.deepEqual(parseHashToRoute('#/ask-pharmacist?topic=%ZZ'), { name: 'ask-pharmacist', initialTopic: '%ZZ' });
    assert.deepEqual(parseHashToRoute('#/fever-dose?formulation=%E0%A4%A'), { name: 'fever-dose', prefillFormulationId: '�%A' });
  });
});

it('keeps family and professional sign-in URLs distinct',()=>{
  const family={name:'my-child',loginEntry:'family'} as const, professional={name:'ask-pharmacist',loginEntry:'professional'} as const;
  assert.equal(routeToHash(family),'#/family-login');assert.equal(routeToHash(professional),'#/professional-login');
  assert.deepEqual(parseHashToRoute('#/family-login'),family);
  assert.deepEqual(parseHashToRoute('#/professional-login'),professional);
  assert.match(getRouteTitleFa(professional), /^ورود داروساز/);
  assert.doesNotMatch(getRouteTitleFa(professional), /پزشک/);
  const legacyDesk={name:'ask-pharmacist',loginEntry:'family',initialTopic:'سؤال'} as const;
  assert.deepEqual(parseHashToRoute(routeToHash(legacyDesk)),legacyDesk);
});
it('keeps the staff portal explicitly professional and shared care surfaces role-neutral', () => {
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/pharmacist-portal')), 'pharmacist');
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/professional-login')), 'pharmacist');
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/family-login')), 'family');
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/ask-pharmacist')), null);
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/care-cards')), null);
  assert.equal(explicitCareEntryRole(parseHashToRoute('#/my-child')), null);
});

 it('deep-links to a device education guide without changing the default route',()=>{
  const route:AppRoute={name:'devices',initialGuideId:'nasal_oral_inhaler_spacer'};
  assert.deepEqual(parseHashToRoute(routeToHash(route)),route);
  assert.deepEqual(parseHashToRoute('#/devices?guide='),{name:'devices'});
  assert.equal(explicitCareEntryRole(route),null);
});

 it('round-trips an exact supplement product and does not accept a variant without a category',()=>{
  const route={name:'supplements-hygiene',initialTab:'supplements',initialGuideId:'supp_iron',initialVariantId:'var_iron_sideral'} as const;
  assert.deepEqual(parseHashToRoute(routeToHash(route)),route);
  assert.equal(routeToHash(route),'#/supplements-hygiene?guide=supp_iron&variant=var_iron_sideral');
  assert.deepEqual(parseHashToRoute('#/supplements-hygiene?variant=var_iron_sideral'),{name:'supplements-hygiene',initialTab:'supplements'});
});

it('restores the supplement guide list after leaving a product', () => {
  const route = { name: 'supplements-hygiene', initialTab: 'supplements', showGuides: true } as const;
  assert.deepEqual(parseHashToRoute(routeToHash(route)), route);
  assert.equal(routeToHash(route), '#/supplements-hygiene?view=guides');
});

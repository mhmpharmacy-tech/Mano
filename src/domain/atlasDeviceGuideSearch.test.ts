import assert from 'node:assert/strict';
import test from 'node:test';
import { DEVICE_GUIDES } from '../data/symptomFlows.ts';
import { atlasDeviceGuideSearch } from './atlasDeviceGuideSearch.ts';

test('device names and Persian spelling variants open existing educational guides', () => {
  for (const [queries, id] of [
    [['تب‌سنج', 'تب سنج', 'دماسنج دیجیتال', 'ترمومتر', 'Thermometer'], 'thermometry'],
    [['سرنگ', 'سرنگ مدرج خوراکی', 'oral syringe'], 'oral_syringe_liquid'],
  ] as const) {
    assert.ok(DEVICE_GUIDES.some(guide => guide.id === id));
    for (const query of queries) assert.equal(atlasDeviceGuideSearch(query)?.id, id, query);
  }
  for (const query of ['', 'سرنگ تزریقی', 'سرنگ ۵ میلی لیتر', 'NAN HA2']) {
    assert.equal(atlasDeviceGuideSearch(query), undefined, query);
  }
});

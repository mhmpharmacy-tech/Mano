import assert from 'node:assert/strict';
import test from 'node:test';
import { DEVICE_GUIDES } from '../data/symptomFlows.ts';
import { atlasDeviceBrowseGuides, atlasDeviceGuideSearch } from './atlasDeviceGuideSearch.ts';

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

test('empty device browsing points to guides without changing typed search or other categories', () => {
  const ids = atlasDeviceBrowseGuides('care_device', ' ', 0).map(guide => guide.id);
  assert.deepEqual(ids, ['thermometry', 'oral_syringe_liquid']);
  assert.ok(ids.every(id => DEVICE_GUIDES.some(guide => guide.id === id)));
  assert.deepEqual(atlasDeviceBrowseGuides('care_device', 'تب‌سنج', 0), []);
  assert.deepEqual(atlasDeviceBrowseGuides('care_device', '', 1), []);
  assert.deepEqual(atlasDeviceBrowseGuides('oral_care', '', 0), []);
});

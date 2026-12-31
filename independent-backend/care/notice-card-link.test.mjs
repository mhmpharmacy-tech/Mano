import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCareNotice,careCardNoticeLink} from './care-notice-template.mjs';
import {parseHashToRoute,routeToHash,explicitCareEntryRole} from '../../src/navigation/routes.ts';
const id='11111111-2222-4333-8444-555555555555';

test('card mail locator is fixed-origin, family-only and contains no credentials',()=>{
  assert.equal(careCardNoticeLink('card'),null);
  assert.doesNotMatch(buildCareNotice('card').text,/https:/);
  assert.throws(()=>careCardNoticeLink('recall',id));
  assert.throws(()=>careCardNoticeLink('card','https://invalid.example'));
  const link=careCardNoticeLink('replacement',id);
  const u=new URL(link);
  assert.equal(u.origin,'https://manokid.com');
  assert.equal(u.pathname,'/');
  assert.equal(u.search,'');
  assert.equal(u.username+u.password,'');
  assert.deepEqual(parseHashToRoute(u.hash),{name:'care-cards',loginEntry:'family',linkedCaseId:id});
  assert.equal(routeToHash(parseHashToRoute(u.hash)),u.hash);
  assert.equal(explicitCareEntryRole(parseHashToRoute(u.hash.replace('family','professional'))),'family');
  assert.equal(parseHashToRoute('#/care-cards?login=family&case=invalid').linkedCaseId,undefined);
});

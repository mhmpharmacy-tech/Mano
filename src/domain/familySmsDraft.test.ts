import test from 'node:test';
import assert from 'node:assert/strict';
import {familySmsDraft} from './familySmsDraft.ts';
import {parseHashToRoute} from '../navigation/routes.ts';
const id='12345678-1234-1234-1234-123456789abc';

test('SMS invites have a fixed family link and no personal data',()=>{
  const text=familySmsDraft('invite');
  assert.equal(text,'مانوکید | راهنمای مصرف و حساب خانواده: https://manokid.com/#/care-cards?login=family');
  assert.deepEqual(parseHashToRoute(new URL(text.slice(text.indexOf('https://'))).hash),{name:'care-cards',loginEntry:'family'});
  assert.throws(()=>familySmsDraft('invite',id));
});
test('SMS card locator routes to the exact family case, not an access token',()=>{
  const text=familySmsDraft('card',id);
  const u=new URL(text.slice(text.indexOf('https://')));
  assert.equal(u.origin,'https://manokid.com');
  assert.equal(u.search,'');
  assert.deepEqual(parseHashToRoute(u.hash),{name:'care-cards',loginEntry:'family',linkedCaseId:id});
  assert.ok(!text.includes('password')&&!text.includes('token'));
  for(const bad of [undefined,'','https://other.invalid',id+'?token=x',id+'\n'])assert.throws(()=>familySmsDraft('card',bad));
});

test('pharmacist handoff remains separately consent-gated and copy-only',async()=>{
  const {readFileSync}=await import('node:fs');
  const source=readFileSync(new URL('../screens/IndependentAccount.tsx',import.meta.url),'utf8');
  assert.match(source,/pharmacistDesk && <FamilySmsCopy/);
  assert.match(source,/!family && surface==='desk' && c\.card && !c\.withdrawn && !c\.recall && <FamilyHandoverLink/);
  assert.match(source,/consent && granted && <div/);
  assert.match(source,/smsConsent && <>/);
  const component=source.slice(source.indexOf('function FamilySmsCopy('),source.indexOf('function FamilyHandoverLink('));
  assert.match(component,/navigator\.clipboard\.writeText\(draft\)/);
  assert.doesNotMatch(component,/fetch\(|api\(|localStorage|sessionStorage/);
});

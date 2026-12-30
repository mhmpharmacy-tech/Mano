import test from 'node:test';
import assert from 'node:assert/strict';
import {createSmsChallenge,settleSmsDelivery,verifySmsChallenge,buildFamilySmsCode,buildFamilySmsNotice,normalizeIranMobile,newSmsFlow} from './family-sms-protocol.mjs';
const key=Buffer.alloc(32,7),phone='+989121234567',flow=newSmsFlow(),now=1_000_000;
const init=(purpose='login',extra={})=>createSmsChallenge({purpose,phone,flow,key,consent:true,role:purpose==='guest-preview'?'guest':'family',now,...extra});
const getCode=delivery=>delivery.text.match(/\b\d{8}\b/)[0];
test('normalizes only one Iranian mobile number',()=>{
  assert.equal(normalizeIranMobile('۰۹۱۲۱۲۳۴۵۶۷'),phone);
  assert.equal(normalizeIranMobile('00989121234567'),phone);
  for(const bad of ['09121234567,09121234568','+123456789','0912','09121234567\n09121234568'])assert.throws(()=>normalizeIranMobile(bad));
});
test('four purposes have fixed clear Persian templates; no sensitive clinical details',()=>{
  for(const p of ['login','recovery','signup','guest-preview'])assert.match(buildFamilySmsCode(p,'12345678'),/12345678/);
  assert.throws(()=>buildFamilySmsCode('admin','12345678'));
  assert.throws(()=>buildFamilySmsCode('login','12345'));
  assert.match(buildFamilySmsNotice('invite'),/https:\/\/manokid\.com\/#\/family-login$/);
  assert.match(buildFamilySmsNotice('reply'),/ask-pharmacist\?login=family$/);
  assert.match(buildFamilySmsNotice('card','12345678-1234-1234-1234-123456789abc'),/case=12345678-1234-1234-1234-123456789abc$/);
  assert.throws(()=>buildFamilySmsNotice('card','https://bad.invalid'));
  assert.throws(()=>buildFamilySmsNotice('guest-preview','unimplemented'));
});
test('no account or privileged role and no unconsented delivery',()=>{
  assert.throws(()=>init('login',{role:'pharmacist'}));
  assert.throws(()=>init('signup',{role:'owner'}));
  assert.throws(()=>init('login',{consent:false}));
  assert.throws(()=>init('guest-preview',{role:'family'}));
});
test('challenge stays locked until provider accepts; no clear phone/code persisted',()=>{
  const {record,delivery}=init(),code=getCode(delivery);
  const args={purpose:'login',phone,flow,code,key,now};
  assert.ok(!JSON.stringify(record).includes(phone)&&!Object.values(record).includes(code));
  assert.equal(verifySmsChallenge(record,args).verified,false);
  let failed=settleSmsDelivery(record,false,now);
  assert.equal(settleSmsDelivery(failed,true,now).state,'invalid');
  let accepted=settleSmsDelivery(record,true,now);
  let verified=verifySmsChallenge(accepted,args);
  assert.equal(verified.verified,true);
  assert.equal(verifySmsChallenge(verified.next,args).verified,false);
});
test('bound phone, browser flow and purpose; attempts and expiry fail closed',()=>{
  const {record,delivery}=init('guest-preview'),code=getCode(delivery);
  let sent=settleSmsDelivery(record,true,now);
  const args={purpose:'guest-preview',phone,flow,code,key,now};
  for(const overrides of [{purpose:'signup'},{phone:'+989121234568'},{flow:newSmsFlow()},{code:code==='00000000'?'11111111':'00000000'}]){
    const result=verifySmsChallenge(sent,{...args,...overrides});
    assert.equal(result.verified,false);sent=result.next;
  }
  assert.equal(verifySmsChallenge(sent,{...args,now:now+300000}).verified,false);
  sent=verifySmsChallenge(sent,{...args,purpose:'login'}).next;
  assert.equal(sent.state,'invalid');
  assert.equal(verifySmsChallenge(sent,args).verified,false);
});

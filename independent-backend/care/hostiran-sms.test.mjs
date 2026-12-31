import test from 'node:test';
import assert from 'node:assert/strict';
import {createHostIranSms,readHostIranSmsConfig,classifyHostIranResponse,HOSTIRAN_SMS_ENDPOINT} from './hostiran-sms.mjs';
import {buildFamilySmsCode} from './family-sms-protocol.mjs';
import {mkdtempSync,writeFileSync,chmodSync,rmSync,unlinkSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const config={username:'synthetic-user',password:'synthetic-api-secret',token:'synthetic-token',from:'50001234'};
const phone='+989121234567',code='12345678';
test('one approved OTP request uses exact HTTPS endpoint and documented payload, not Flash',async()=>{
 const calls=[];const provider=createHostIranSms(config,{fetchImpl:async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify({Value:'1234567890123456',RetStatus:1,StrRetStatus:'Ok'}));}});
 const result=await provider.dispatchOtp({to:phone,text:buildFamilySmsCode('guest-preview',code)});
 assert.deepEqual(result,{acceptedByProvider:true,receiptId:'1234567890123456'});
 assert.equal(calls.length,1);assert.equal(calls[0].url,HOSTIRAN_SMS_ENDPOINT);
 assert.equal(calls[0].options.redirect,'error');assert.equal(calls[0].options.headers.token,config.token);
 assert.deepEqual(JSON.parse(calls[0].options.body),{username:config.username,password:config.password,to:'09121234567',from:config.from,text:buildFamilySmsCode('guest-preview',code),isflash:false});
});
test('unknown/failure is not accepted; blocked links and docs not bypassed',async()=>{
 assert.deepEqual(classifyHostIranResponse({RetStatus:1,Value:'14'}),{acceptedByProvider:false,reason:'link_not_allowed'});
 assert.deepEqual(classifyHostIranResponse({RetStatus:35,Value:'12'}),{acceptedByProvider:false,reason:'documents_incomplete'});
 assert.equal(classifyHostIranResponse({RetStatus:1,Value:'1'}).acceptedByProvider,false);
 let calls=0;const p=createHostIranSms(config,{fetchImpl:async()=>{calls++;throw Error('Network failed');}});
 assert.equal((await p.dispatchOtp({to:phone,text:'unexpected private free text'})).acceptedByProvider,false);
 assert.equal((await p.dispatchGuestInvite({to:phone,locator:'A'.repeat(43),consent:true})).reason,'link_not_allowed');
 assert.equal(calls,0);
 assert.equal((await p.dispatchOtp({to:phone,text:buildFamilySmsCode('login',code)})).reason,'uncertain');
 assert.equal(calls,1);
});
test('consented approved link uses fixed domain, denies missing consent and invalid locator',async()=>{
 let captured;const p=createHostIranSms(config,{linksApproved:true,fetchImpl:async(_url,options)=>{captured=JSON.parse(options.body);return new Response(JSON.stringify({Value:'1234567890123456',RetStatus:1}));}});
 assert.equal((await p.dispatchGuestInvite({to:phone,locator:'A'.repeat(43),consent:false})).acceptedByProvider,false);
 assert.equal((await p.dispatchGuestInvite({to:phone,locator:'https://other.invalid',consent:true})).acceptedByProvider,false);
 assert.equal(captured,undefined);
 assert.equal((await p.dispatchGuestInvite({to:phone,locator:'A'.repeat(43),consent:true})).acceptedByProvider,true);
 assert.match(captured.text,/https:\/\/manokid\.com\/#\/guest-care\?invite=/);
});
test('default disabled, strict private mounted provider file, no symlink',()=>{
 const env={MANO_CARE_SMS_PROVIDER_ENABLED:'true',MANO_CARE_SMS_PROVIDER_CONFIRMED:'true'},dir=mkdtempSync(join(tmpdir(),'mano-sms-config-')),file=join(dir,'sms-provider.json');
 try{
  assert.equal(readHostIranSmsConfig({},dir),null);
  assert.equal(readHostIranSmsConfig({MANO_CARE_SMS_PROVIDER_ENABLED:'true'},dir),null);
  writeFileSync(file,JSON.stringify(config),{mode:0o600});assert.deepEqual(readHostIranSmsConfig(env,dir),config);
  chmodSync(file,0o644);assert.throws(()=>readHostIranSmsConfig(env,dir),/CARE_SMS_CONFIGURATION_INVALID/);
  unlinkSync(file);symlinkSync('/dev/null',file);assert.throws(()=>readHostIranSmsConfig(env,dir),/CARE_SMS_CONFIGURATION_INVALID/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createFamilyPhone,prepareFamilyPhone} from './family-phone.mjs';
import {registerFamilyPhoneOptions,registerFamilyPhoneRoutes} from './family-phone-routes.mjs';
import {encryptEmail,emailLookup} from './family-crypto.mjs';
const smsKey=Buffer.alloc(32,7),emailKey=Buffer.alloc(32,8);
const account='00000000-0000-4000-8000-000000000001',context='00000000-0000-4000-8000-000000000002';
const phone='09120000000',password='synthetic pass phrase safe';
const email='synthetic@example.invalid',record={account_id:account,salt:'a'.repeat(32),hash:'b'.repeat(64),email_lookup:emailLookup(email,emailKey),email_cipher:encryptEmail(email,account,emailKey)};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({accepted=true,mailAccepted=true,known=true}={}){
 const trace=[],delivered=[],mails=[];let begin=null,finish=null;
 const client={async query(sql,args=[]){
  trace.push(sql);
  if(sql.includes('family_phone_identity'))return {rows:known?[record]:[]};
  if(sql.includes('family_phone_attempt'))return {rows:[{ok:true}]};
  if(sql.includes('family_phone_begin')){begin=args;return {rows:[{ok:true}]};}
  if(sql.includes('family_phone_finish')){finish=args;return {rows:[{ok:true}]};}
  if(sql.includes('family_phone_status'))return {rows:[{ok:true}]};
  if(sql.includes('family_phone_revoke'))return {rows:[{ok:true}]};
  if(sql.includes('family_passwords'))return {rows:[record]};
  if(sql.includes('mano_care.actor'))return {rows:[{id:account,role:'family',context}]};
  if(sql.includes('settle_family_sms_challenge'))trace.push('settled:'+args[1]);
  return {rows:[]};
 },release(){}};
 const pool={query:client.query,async connect(){return client;}};
 const service=createFamilyPhone(pool,{smsKey,emailKey,matchPassword:async(value,row)=>value===password&&Boolean(row),
  hashPassword:async()=>({salt:'c'.repeat(32),hash:'d'.repeat(64)}),
  dispatchOtp:async delivery=>{assert.equal(trace.at(-1),'COMMIT');delivered.push(delivery);return {acceptedByProvider:accepted};},
  sendEmail:async(...args)=>{mails.push(args);return {acceptedByProvider:mailAccepted};}});
 return {service,trace,delivered,mails,get begin(){return begin;},get finish(){return finish;}};
}
test('default off cannot contact database or provider',async()=>{
 assert.equal(await prepareFamilyPhone({query(){throw Error('must not run');}},{databaseTls:true},{}),null);
 assert.equal(await prepareFamilyPhone({query(){throw Error('must not run');}},{databaseTls:false},{MANO_CARE_FAMILY_PHONE_ENABLED:'true'}),null);
});
test('phone login requires existing password; hidden delivery never appears in response',async()=>{
 const x=fixture();const wrong=await x.service.start('login',{phone,password:'incorrect synthetic password'});
 assert.deepEqual(Object.keys(wrong).sort(),['expiresIn','flow','id']);await tick();assert.equal(x.delivered.length,0);
 const result=await x.service.start('login',{phone,password});assert.deepEqual(Object.keys(result).sort(),['expiresIn','flow','id']);
 assert.equal(x.begin[1],'login');assert.equal(x.begin[5],record.hash);await tick();assert.equal(x.delivered.length,1);
 const code=x.delivered[0].text.match(/[0-9]{8}/)[0];
 const completed=await x.service.finish('login',{phone,code},result.flow,result.id,'','');
 assert.equal(completed.ok,true);assert.match(completed.token,/^[A-Za-z0-9_-]{43}$/);
 assert.equal(x.finish[1],'login');assert.match(x.finish[7],/^[0-9a-f]{64}$/);assert.equal(x.finish[6],null);
});
test('unknown recipient gives opaque dummy response without provider send',async()=>{
 const x=fixture({known:false});const start=await x.service.start('login',{phone,password});await tick();assert.equal(x.delivered.length,0);assert.equal(start.expiresIn,300);assert.match(start.id,/^[A-Za-z0-9_-]{43}$/);
});
test('recovery requires separate email acceptance, wrong email produces no send',async()=>{
 const x=fixture({mailAccepted:false});await x.service.start('recovery',{phone,email:'wrong@example.invalid'});await tick();assert.equal(x.delivered.length,0);
 const start=await x.service.start('recovery',{phone,email});await tick();assert.equal(x.delivered.length,1);assert.equal(x.mails.length,1);assert.equal(x.mails[0][3],'recovery');assert.ok(x.trace.includes('settled:false'));
 assert.deepEqual(Object.keys(start).sort(),['expiresIn','flow','id']);
 await assert.rejects(x.service.finish('recovery',{phone,code:'12345678',newPassword:password},start.flow,start.id));
});
test('independent recovery proof and new hash pass atomically without session grant',async()=>{
 const x=fixture();const start=await x.service.start('recovery',{phone,email});await tick();
 const code=x.delivered[0].text.match(/[0-9]{8}/)[0],emailCode=x.mails[0][1];
 const r=await x.service.finish('recovery',{phone,code,emailCode,newPassword:password},start.flow,start.id,'','');
 assert.deepEqual(r,{ok:true,token:null});assert.equal(x.finish[1],'recovery');assert.match(x.finish[5],/^[0-9a-f]{64}$/);assert.equal(x.finish[7],null);assert.equal(x.finish[9],'c'.repeat(32));assert.equal(x.finish[10],'d'.repeat(64));
});
test('bind requires specific consent and current family actor/context; stores only encrypted phone',async()=>{
 const x=fixture(),session='s'.repeat(43);
 await assert.rejects(x.service.start('bind',{phone,password},session,context));
 const wrong=await x.service.start('bind',{phone,password,consent:'family-phone-v1'},session,'wrong-context');await tick();assert.equal(x.delivered.length,0);assert.match(wrong.id,/^[A-Za-z0-9_-]{43}$/);
 const start=await x.service.start('bind',{phone,password,consent:'family-phone-v1'},session,context);await tick();assert.equal(x.begin[1],'bind');
 const code=x.delivered[0].text.match(/[0-9]{8}/)[0];
 const r=await x.service.finish('bind',{phone,code},start.flow,start.id,session,context);assert.deepEqual(r,{ok:true,token:null});assert.ok(x.finish[6].includes('.'));assert.ok(!x.finish[6].includes(phone));assert.equal(x.finish[7],null);
});
function response(){return {headers:{},cookies:{},jsonValue:null,set(k,v){this.headers[k]=v;return this;},cookie(k,v,options){this.cookies[k]={v,options};return this;},clearCookie(k){delete this.cookies[k];return this;},json(value){this.jsonValue=value;return this;}};}
test('default-off route refuses, metadata advertises nothing; only login can create session cookie',async()=>{
 const handlers={};const app={get(path,fn){handlers[path]=fn;},post(path,fn){handlers[path]=fn;}};
 const cookies={secure:true,httpOnly:true,sameSite:'strict',path:'/'};
 registerFamilyPhoneOptions(app,null);registerFamilyPhoneRoutes(app,null,()=>'',cookies);
 let res=response();await handlers['/api/care/auth/phone/options']({},res);assert.deepEqual(res.jsonValue,{enabled:false,recoveryEnabled:false});assert.equal(res.headers['Cache-Control'],'no-store');
 await assert.rejects(handlers['/api/care/auth/phone/:step']({params:{step:'login-begin'},headers:{}},response()),e=>e.status===404);
 const service={recoveryEnabled:true,start:async()=>({flow:'a'.repeat(43),id:'b'.repeat(43),expiresIn:300}),finish:async kind=>({ok:true,token:kind==='login'?'c'.repeat(43):null})};
 registerFamilyPhoneOptions(app,service);registerFamilyPhoneRoutes(app,service,()=>'',cookies);
 res=response();await handlers['/api/care/auth/phone/:step']({params:{step:'login-begin'},headers:{},body:{phone,password}},res);assert.deepEqual(res.jsonValue,{expiresIn:300});assert.equal(res.cookies['__Host-mano-phone-flow'].options.httpOnly,true);
 await assert.rejects(handlers['/api/care/auth/phone/:step']({params:{step:'login-begin'},headers:{},body:{phone,password,role:'pharmacist'}},response()),e=>e.status===400);
 for(const kind of ['login','bind','recovery']){
  res=response();await handlers['/api/care/auth/phone/:step']({params:{step:kind+'-finish'},headers:{},body:kind==='recovery'?{phone,code:'12345678',emailCode:'87654321',newPassword:password}:{phone,code:'12345678'}},res);
  assert.deepEqual(res.jsonValue,{ok:true});assert.equal(Boolean(res.cookies['__Host-mano-care']),kind==='login');
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createDecipheriv,createHmac} from 'node:crypto';
import {createFamilyDualSignup,prepareFamilyDualSignup} from './family-dual-signup.mjs';
import {emailLookup,decryptEmail} from './family-crypto.mjs';
import {smsRecipientDigest} from './family-sms-protocol.mjs';
const smsKey=Buffer.alloc(32,5),emailKey=Buffer.alloc(32,6),phone='+989120000000',email='synthetic@example.test';
const input={phone,email,consent:'family-dual-signup-v1'},password='a synthetic secure passphrase';
const hashPassword=async()=>({salt:'1'.repeat(32),hash:'2'.repeat(64)});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({begin=true,sms=true,mail=true,finish=true}={}){
 const log=[],calls=[];
 const pool={query:async(sql,args)=>{log.push({sql,args});if(sql.includes('begin_family_dual_signup'))return {rows:[{ok:begin}]};if(sql.includes('finish_family_dual_signup'))return {rows:[{account_id:finish?'synthetic':null}]};return {rows:[]};}};
 const service=createFamilyDualSignup(pool,{smsKey,emailKey,hashPassword,dispatchOtp:async delivery=>{calls.push({kind:'sms',delivery});return {acceptedByProvider:sms};},
 sendEmail:async(to,code,invitation,purpose)=>{calls.push({kind:'email',to,code,invitation,purpose});return {acceptedByProvider:mail};}});
 return {service,log,calls};
}
test('both channels only after committed challenge; encrypted matching account bindings; no session on signup finish',async()=>{
 const x=fixture();assert.equal(await prepareFamilyDualSignup({},null,{},false),null);
 await assert.rejects(x.service.begin({...input,consent:'missing'}));
 const result=await x.service.begin(input);assert.equal(x.calls.length,0);assert.equal(result.expiresIn,300);assert.equal(typeof result.id,'string');assert.equal(Object.keys(result).length,3);
 await tick();await tick();
 assert.equal(x.calls.length,2);assert.equal(x.calls[0].delivery.to,phone);assert.equal(x.calls[1].to,email);assert.equal(x.calls[1].purpose,'dual-signup');
 const args=x.log[0].args,account=args[4],recipient=args[1];
 assert.equal(recipient,smsRecipientDigest(phone,smsKey));assert.equal(args[5],emailLookup(email,emailKey));assert.equal(decryptEmail(args[6],account,emailKey),email);
 const [iv,tag,data]=args[8].split('.').map(v=>Buffer.from(v,'base64url'));
 const d=createDecipheriv('aes-256-gcm',createHmac('sha256',smsKey).update('mano-family-phone-cipher-v1').digest(),iv);
 d.setAAD(Buffer.from(JSON.stringify([account,recipient])));d.setAuthTag(tag);assert.equal(Buffer.concat([d.update(data),d.final()]).toString(),phone);
 const code=x.calls[0].delivery.text.match(/\b\d{8}\b/)[0],emailCode=x.calls[1].code;
 assert.deepEqual(x.log[1].args,[result.id,true]);
 assert.deepEqual(await x.service.finish({phone,code,emailCode,password},result.flow,result.id),{ok:true});
 const saved=JSON.stringify(x.log);for(const secret of [phone,email,password,result.flow])assert.ok(!saved.includes(secret));
 assert.equal(x.log.at(-1).args[4],args[7]);
});
test('unknown/duplicate gives same shape, uncertain SMS blocks email, uncertain email blocks use',async()=>{
 const x=fixture({begin:false});const r=await x.service.begin(input);await tick();assert.equal(x.calls.length,0);assert.deepEqual(Object.keys(r).sort(),['expiresIn','flow','id']);
 const y=fixture({sms:false});await y.service.begin(input);await tick();await tick();assert.equal(y.calls.length,1);assert.equal(y.log.at(-1).args[1],false);
 const z=fixture({mail:false,finish:false});const q=await z.service.begin(input);await tick();await tick();assert.equal(z.calls.length,2);assert.equal(z.log.at(-1).args[1],false);
 await assert.rejects(z.service.finish({phone,code:'12345678',emailCode:'87654321',password},q.flow,q.id));
});

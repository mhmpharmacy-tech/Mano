import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createConsultationMailer,createConsultationDispatcher,prepareConsultationNotifications} from './consultation-notifications.mjs';
import {encryptEmail} from './family-crypto.mjs';
const env={MANO_CARE_MAIL_FROM:'care@manokid.com',MANO_CARE_ORIGIN:'https://manokid.com',MANO_CARE_EMAIL_REVIEW_ENABLED:'true',MANO_CARE_SMTP_USER:'synthetic',MANO_CARE_SMTP_PASSWORD:'synthetic-test-password'};
const id='11111111-1111-4111-8111-111111111111';
test('SMTP sends a generic alert to exactly one verified staff address',async()=>{
 let message,config;
 const send=createConsultationMailer(env,c=>{config=c;return {sendMail:async m=>{message=m;return {accepted:['staff@example.test'],rejected:[]};}};});
 await send('staff@example.test',id);
 assert.equal(config.secure,true);assert.equal(config.tls.rejectUnauthorized,true);
 assert.equal(message.to,'staff@example.test');assert.equal(message.text.includes('https://manokid.com'),true);
 assert.equal(message.messageId,`<consultation-${id}@manokid.com>`);
 assert.equal(message.html,undefined);assert.equal(message.attachments,undefined);
 assert.deepEqual(Object.keys(message).sort(),['disableFileAccess','disableUrlAccess','from','messageId','subject','text','to']);
 await assert.rejects(send('care@manokid.com',id));
 await assert.rejects(send('bad\r\nBcc: victim@example.test',id));
});
test('missing credentials and unsafe origins cannot enable SMTP',()=>{
 for(const change of [{MANO_CARE_EMAIL_REVIEW_ENABLED:'false'},{MANO_CARE_ORIGIN:'http://manokid.com'},{MANO_CARE_MAIL_FROM:'care@example.test'},{MANO_CARE_SMTP_PASSWORD:'short'}])assert.throws(()=>createConsultationMailer({...env,...change}));
});
test('SMTP acceptance must name the intended recipient',async()=>{
 const send=createConsultationMailer(env,()=>({sendMail:async()=>({accepted:['other@example.test']})}));
 await assert.rejects(send('staff@example.test',id));
});
test('worker acknowledges acceptance, preserves failed jobs, and suppresses overlapping dispatch',async()=>{
 const key=Buffer.alloc(32,1),account='22222222-2222-4222-8222-222222222222';
 const job={id,account_id:account,email_cipher:encryptEmail('staff@example.test',account,key),lease:id};
 let count=0,release;
 const finished=[];
 const pool={query:async(q,args)=>q.includes('claim_')?{rows:count++===0?[job]:[]}:(finished.push(args),{rows:[]})};
 const send=async(email)=>{assert.equal(email,'staff@example.test');await new Promise(r=>{release=r;});};
 const dispatch=createConsultationDispatcher(pool,send,key);
 const first=dispatch();await new Promise(r=>setImmediate(r));await dispatch();assert.equal(count,1);
 release();await first;assert.deepEqual(finished,[[id,id,true]]);
 count=0;finished.length=0;
 const retry=createConsultationDispatcher(pool,async()=>{throw Error('synthetic rejection');},key);
 await retry();assert.deepEqual(finished,[[id,id,false]]);
});
test('worker rejects an encrypted address bound to another account',async()=>{
 const key=Buffer.alloc(32,1);let calls=0,sent=false,ack;
 const pool={query:async(q,args)=>q.includes('claim_')?{rows:calls++===0?[{id,account_id:id,lease:id,email_cipher:encryptEmail('staff@example.test','wrong-account',key)}]:[]}:(ack=args,{rows:[]})};
 await createConsultationDispatcher(pool,async()=>{sent=true;},key)();
 assert.equal(sent,false);assert.deepEqual(ack,[id,id,false]);
});
test('disabled notifications do not touch SMTP or the database',async()=>{
 assert.equal(await prepareConsultationNotifications({query:()=>{throw Error('unexpected query');}},{}),null);
});

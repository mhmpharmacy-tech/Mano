import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { emailAddress,emailLookup,encryptEmail,decryptEmail,passwordHash,passwordMatches,passwordValue } from './family-crypto.mjs';
import { createFamilyMailer } from './family-mail.mjs';
import { prepareFamilyAuth } from './family-auth.mjs';

test('incomplete optional family configuration disables only that method',async()=>{
  const prior=console.error,messages=[];
  console.error=message=>messages.push(message);
  try{
    assert.equal(await prepareFamilyAuth(null,{MANO_CARE_FAMILY_PASSWORD_ENABLED:'true',MANO_CARE_FAMILY_AUTH_KEY:'never-print-this-value'}),null);
    assert.deepEqual(messages,['CARE_FAMILY_AUTH_UNAVAILABLE']);
  }finally{console.error=prior;}
});

test('family identity encryption is randomized and bound to the exact account and key',()=>{
  const key=randomBytes(32),email='Family@example.com',account='synthetic-account';
  const one=encryptEmail(email,account,key),two=encryptEmail(email,account,key);
  assert.notEqual(one,two);assert.ok(!one.includes('Family'));
  assert.equal(decryptEmail(one,account,key),'family@example.com');
  assert.throws(()=>decryptEmail(one,'another-account',key));
  assert.throws(()=>decryptEmail(one,account,randomBytes(32)));
  assert.notEqual(emailLookup(email,key),emailLookup(email,randomBytes(32)));
  assert.equal(emailLookup(email,key),emailLookup('family@EXAMPLE.COM',key));
  for(const value of ['a@example.com,b@example.com','a@example.com\r\nBcc:b@example.com','a@localhost'])assert.throws(()=>emailAddress(value));
});
test('password hashing accepts Persian phrases, uses fresh salts, rejects wrong passwords and bounds concurrency',async()=>{
  assert.throws(()=>passwordValue('short'));
  assert.throws(()=>passwordValue('passwordpassword'));
  const password='این یک رمز ساختگی برای آزمون است';
  const pending=passwordHash(password);
  await assert.rejects(passwordHash(password),{code:'RATE_LIMIT'});
  const one=await pending,two=await passwordHash(password);
  assert.notEqual(one.salt,two.salt);assert.notEqual(one.hash,two.hash);
  assert.equal(await passwordMatches(password,one),true);
  assert.equal(await passwordMatches('یک رمز متفاوت و ساختگی دیگر',one),false);
  assert.equal(await passwordMatches(password,null),false);
});
test('family mail requires scoped SMTP, authenticated TLS, one recipient and redacts provider errors',async()=>{
  const env={MANO_CARE_EMAIL_REVIEW_ENABLED:'true',MANO_CARE_SMTP_USER:'test-smtp',MANO_CARE_SMTP_PASSWORD:'synthetic-not-a-real-secret',MANO_CARE_MAIL_FROM:'auth@manokid.com'};
  assert.throws(()=>createFamilyMailer({}));
  assert.throws(()=>createFamilyMailer({...env,MANO_CARE_MAIL_FROM:'a@example.com'}));
  const send=createFamilyMailer(env,options=>{
    assert.equal(options.secure,true);assert.equal(options.tls.rejectUnauthorized,true);assert.equal(options.port,465);
    assert.equal(options.host,'smtp.c1.liara.email');assert.equal(options.debug,false);
    return {sendMail:async message=>{
      assert.equal(message.to,'family@example.com');assert.equal(message.disableUrlAccess,true);
      assert.ok(message.text.includes('12345678'));assert.ok(!message.text.includes(env.MANO_CARE_SMTP_PASSWORD));
      return {accepted:['family@example.com'],rejected:[]};
    }};
  });
  assert.deepEqual(await send('family@example.com','12345678'),{acceptedByProvider:true});
  const fail=createFamilyMailer(env,()=>({sendMail:async()=>{throw Error(env.MANO_CARE_SMTP_PASSWORD);}}));
  await assert.rejects(fail('family@example.com','12345678'),{message:'Family mail acceptance not confirmed'});
  const reject=createFamilyMailer(env,()=>({sendMail:async()=>({accepted:[],rejected:['family@example.com']})}));
  await assert.rejects(reject('family@example.com','12345678'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,chmodSync,readFileSync,rmSync,statSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Readable} from 'node:stream';
import {ownerBase32,ownerTotp,makeOwnerCredentials,writeOwnerCredentials,readOwnerCredentials,ownerCredentialsFromEnvironment} from './owner-credentials.mjs';
import {createOwnerGateway} from './owner-remote.mjs';
const seed=Buffer.from('12345678901234567890');
const now=1800000000000;
const password='synthetic only unique passphrase 482';
const username='admin';
const displayName='مدیر آزمایشی';
test('owner enrollment proves authenticator and writes only protected credentials',async()=>{
 assert.equal(ownerBase32(seed),'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
 assert.equal(ownerTotp(seed,1),'287082');
 const valid=ownerTotp(seed,Math.floor(now/30000));
 await assert.rejects(makeOwnerCredentials({username,displayName,password,secret:seed,code:valid==='000000'?'111111':'000000',now}),/confirmation/);
 const creds=await makeOwnerCredentials({username,displayName,password,secret:seed,code:valid,now});
 assert.equal(creds.username,username);
 assert.ok(!JSON.stringify(creds).includes(password));
 const dir=mkdtempSync(join(tmpdir(),'mano-owner-'));chmodSync(dir,0o700);
 const file=join(dir,'owner.json');
 try{
  writeOwnerCredentials(file,creds);
  assert.equal(statSync(file).mode&0o777,0o600);
  assert.deepEqual(readOwnerCredentials(file),creds);
  assert.deepEqual(ownerCredentialsFromEnvironment({MANO_OWNER_CREDENTIALS_FILE:file}),creds);
  assert.throws(()=>ownerCredentialsFromEnvironment({MANO_OWNER_CREDENTIALS_FILE:file,MANO_OWNER_TOTP_SECRET:'x'}),/Duplicate/);
  assert.throws(()=>writeOwnerCredentials(file,creds),/EEXIST/);
  const link=join(dir,'link');symlinkSync(file,link);
  assert.throws(()=>readOwnerCredentials(link));
  chmodSync(file,0o644);assert.throws(()=>readOwnerCredentials(file),/Unsafe/);
  chmodSync(file,0o600);
  writeOwnerCredentials(file,{...creds,displayName:'مدیر جدید'},{rotate:true});
  assert.equal(readOwnerCredentials(file).displayName,'مدیر جدید');
  assert.ok(!readFileSync(file,'utf8').includes(password));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('separate gateway rejects other usernames and missing sessions; owner MFA works, logout revokes',async()=>{
 let time=now;const passwordChecks=[];
 const handler=createOwnerGateway({origin:'https://owner.example.test',internalOrigin:'http://127.0.0.1:55321',internalToken:'a'.repeat(64),salt:'b'.repeat(32),hash:'c'.repeat(64),totpSecret:seed,username,clock:()=>time,matchPassword:async p=>{passwordChecks.push(p===password);return p===password;}});
 async function invoke(url,method='GET',data=null,cookie='',encrypted=true){
  const req=Readable.from(data===null?[]:[Buffer.from(JSON.stringify(data))]);
  Object.assign(req,{method,url,socket:{encrypted},headers:{host:'owner.example.test',origin:'https://owner.example.test','content-type':'application/json',cookie}});
  const headers={};let status,body;
  const res={setHeader:(k,v)=>{headers[k.toLowerCase()]=v;},writeHead:(s,h)=>{status=s;Object.assign(headers,h);},end:b=>{body=b;}};
  await handler(req,res);return {status,headers,body};
 }
 const page=await invoke('/');
 assert.equal(page.status,200);assert.match(page.body,/نام کاربری مدیر/);assert.doesNotMatch(page.body,/مدیر آزمایشی/);
 assert.equal(page.headers['cache-control'],'no-store');
 assert.equal((await invoke('/staff/list','POST',{after:null})).status,401);
 assert.equal((await invoke('/owner/login','POST',{username,password,otp:'000000'},'',false)).status,403);
 time+=30000;const otp=ownerTotp(seed,Math.floor(time/30000));
 assert.equal((await invoke('/owner/login','POST',{username:'someone',password,otp})).status,401);
 const login=await invoke('/owner/login','POST',{username,password,otp});
 assert.equal(login.status,200);assert.match(login.headers['set-cookie'],/Secure; HttpOnly; SameSite=Strict/);
 const cookie=login.headers['set-cookie'].split(';')[0];
 assert.equal((await invoke('/owner/login','POST',{username,password,otp})).status,401);
 assert.equal((await invoke('/owner/logout','POST',{},cookie)).status,200);
 assert.equal((await invoke('/staff/list','POST',{after:null},cookie)).status,401);
 assert.ok(passwordChecks.length>=3);
});

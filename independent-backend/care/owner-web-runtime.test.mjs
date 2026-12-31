import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {createOwnerGateway} from './owner-remote.mjs';
import {ownerTotp} from './owner-credentials.mjs';
import {ownerEdgeChecker,readOwnerConnection} from './owner-web-runtime.mjs';
import {limitedOwnerServices,verifyLimitedOwnerPool} from './owner-web-services.mjs';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const seed=Buffer.from('12345678901234567890'),now=1800000000000;
test('public owner prefix accepts only verified edge and dedicated owner session',async()=>{
 const site=new URL('https://mano.example.test'),edge=ownerEdgeChecker(site,new Set(['10.10.0.2']));
 let time=now;let authCalls=0;
 const handler=createOwnerGateway({origin:site.origin,internalOrigin:'http://127.0.0.1:55321',internalToken:'a'.repeat(64),salt:'b'.repeat(32),hash:'c'.repeat(64),totpSecret:seed,username:'admin',clock:()=>time,matchPassword:async()=>{authCalls++;return true;},basePath:'/admin',limited:true,trustedEdge:edge});
 async function call(url,method='GET',data=null,cookie='',headers={},addr='::ffff:10.10.0.2'){
  const req=Readable.from(data===null?[]:[Buffer.from(JSON.stringify(data))]);
  Object.assign(req,{method,url,socket:{remoteAddress:addr},headers:{host:site.host,origin:site.origin,'x-forwarded-proto':'https','content-type':'application/json',cookie,...headers}});
  let code,body;const response={};const res={setHeader:(k,v)=>{response[k.toLowerCase()]=v;},writeHead:(s,h)=>{code=s;Object.assign(response,h);},end:b=>{body=b;}};
  await handler(req,res);return {code,body,response};
 }
 assert.equal((await call('/admin','GET',null,'',{},'10.10.0.99')).code,403);
 assert.equal((await call('/admin','GET',null,'',{'x-forwarded-proto':'http'})).code,403);
 assert.equal((await call('/admin','GET',null,'',{host:'spoof.example.test'})).code,403);
 assert.equal((await call('/other')).code,404);
 const page=await call('/admin');assert.equal(page.code,200);assert.match(page.body,/fetch\('\/admin\/owner\/login'/);
 assert.equal((await call('/admin/staff/list','POST',{after:null})).code,401);
 time+=30000;const otp=ownerTotp(seed,Math.floor(time/30000)),data={username:'admin',password:'test fixture',otp};
 assert.equal((await call('/admin/owner/login','POST',data,'',{origin:'https://evil.example.test'})).code,403);
 assert.equal((await call('/admin/owner/login','POST',data,'',{'sec-fetch-site':'cross-site'})).code,403);
 assert.equal(authCalls,0);
 const login=await call('/admin/owner/login','POST',data);
 assert.equal(login.code,200);assert.match(login.response['set-cookie'],/^__Secure-mano-owner-web=.*; Secure; HttpOnly; SameSite=Strict; Path=\/admin;/);
 const cookie=login.response['set-cookie'].split(';')[0];
 assert.equal((await call('/admin/family','POST',{},cookie)).code,404);
 assert.equal((await call('/admin/accounts','POST',{},cookie)).code,404);
 assert.equal((await call('/admin/disable','POST',{},cookie)).code,404);
 assert.equal((await call('/admin/owner/login','POST',data)).code,401);
 assert.equal((await call('/admin/owner/logout','POST',{},cookie)).code,200);
 assert.equal((await call('/admin/staff/list','POST',{after:null},cookie)).code,401);
});
test('bounded owner adapter never issues clinical SQL and returns only a one-use setup token',async()=>{
 const calls=[];const id='10000000-0000-4000-8000-000000000001';
 const pool={query:async(sql,params)=>{calls.push({sql,params});const value=sql.includes('setup_staff')?'setup_issued':sql.includes('staff_access')?'approved':sql.includes('create_staff')?id:sql.includes('staff_page')?[{id,label:'fixture',pharmacy:'pharmacy',active:false,pending:true}]:{families:2,staff:1,pending:1,suspended:3,pharmacies:1};return {rows:[{value}]};}};
 const svc=limitedOwnerServices(pool,{MANO_CARE_FAMILY_AUTH_KEY:'a'.repeat(64)});
 assert.equal((await svc.dashboard.overview({})).suspended,3);
 assert.equal((await svc.staff.list({after:null})).accounts.length,1);
 await assert.rejects(svc.provision({}));
 await assert.rejects(svc.staff.access({accountId:id,action:'approve',confirmed:false,verificationRef:'fixture-verified'}));
 await svc.staff.create({label:'fixture',pharmacyId:id,confirmed:true});
 await svc.staff.access({accountId:id,action:'approve',confirmed:true,verificationRef:'fixture-verified'});
 const result=await svc.staff.setup({accountId:id,email:'fixture@example.test',confirmed:true});
 assert.equal(result.expiresIn,900);const last=calls.at(-1);
 assert.equal(last.params[3],createHash('sha256').update(result.code).digest('hex'));
 assert.ok(!JSON.stringify(last.params).includes('fixture@example.test'));
 assert.ok(calls.every(x=>/^SELECT mano_owner_web\./.test(x.sql)));
 await assert.rejects(verifyLimitedOwnerPool({query:async()=>({rows:[{tls:false,restricted:true}]})}));
 await assert.rejects(verifyLimitedOwnerPool({query:async()=>({rows:[{tls:true,restricted:false}]})}));
 assert.equal(await verifyLimitedOwnerPool({query:async()=>({rows:[{tls:true,restricted:true}]})}),true);
});
test('owner connection requires private files and distinct TLS identity, not operator credentials',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mano-owner-web-')),child=join(dir,'owner');mkdirSync(child,{mode:0o700});
 const env={MANO_CARE_OWNER_WEB_ENABLED:'true',MANO_CARE_STAFF_EMAIL_ENABLED:'true',MANO_CARE_MOUNTED_SECRETS_ENABLED:'true',MANO_CARE_DB_TRANSPORT:'tls',MANO_CARE_DATABASE_URL:'postgresql://mano_care_app:fixture-app@database/mano_care',MANO_CARE_DB_CA_FILE:join(dir,'ca'),MANO_CARE_DB_CLIENT_CERT_FILE:join(dir,'care.crt')};
 const write=(file,value)=>writeFileSync(file,value,{mode:0o600});
 try{
  write(env.MANO_CARE_DB_CA_FILE,'synthetic-ca');write(env.MANO_CARE_DB_CLIENT_CERT_FILE,'synthetic-family');
  write(join(child,'connection.json'),JSON.stringify({url:'postgresql://mano_care_owner_web:fixture-owner@database/mano_care'}));
  write(join(child,'client.crt'),'owner-cert');write(join(child,'client.key'),'owner-key');
  assert.equal(readOwnerConnection(env,child).ssl.rejectUnauthorized,true);
  assert.throws(()=>readOwnerConnection({...env,MANO_CARE_OPERATOR_URL:'not allowed'},child));
  write(join(child,'client.crt'),'synthetic-family');
  assert.throws(()=>readOwnerConnection(env,child),/Separate owner TLS identity/);
  write(join(child,'client.crt'),'owner-cert');
  write(join(child,'connection.json'),JSON.stringify({url:'postgresql://mano_care_app:fixture-app@database/mano_care'}));
  assert.throws(()=>readOwnerConnection(env,child),/separate role/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

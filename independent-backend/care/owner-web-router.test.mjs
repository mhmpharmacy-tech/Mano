import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Readable} from 'node:stream';
import {createOwnerPanel} from './owner-panel.mjs';
import {createOwnerGateway} from './owner-remote.mjs';
import {ownerTotp} from './owner-credentials.mjs';
import {createSharedReviewRouter} from '../../scripts/liara-shared-review.mjs';
import {ownerEdgeChecker} from './owner-web-runtime.mjs';
const seed=Buffer.from('12345678901234567890');
const site=new URL('https://mano.example.test');
test('real owner dashboard is forwarded only through /admin and a distinct guarded session',async()=>{
 const panel=createOwnerPanel({remote:true,limited:true,basePath:'/admin',ownerProfile:{username:'admin',displayName:'مدیر آزمون'},provision:async()=>{throw Error('Not allowed');},staff:{list:async()=>({accounts:[{label:'Synthetic staff'}],next:null})},dashboard:{overview:async()=>({realFamilies:1,staff:1,pending:0,pharmacies:1,suspended:0,audit:true,staffEmailSchema:true})}});
 panel.server.listen(0,'127.0.0.1');await once(panel.server,'listening');
 let now=1800000000000;
 const gateway=createOwnerGateway({origin:site.origin,internalOrigin:'http://127.0.0.1:'+panel.server.address().port,internalToken:panel.token,username:'admin',salt:'a'.repeat(32),hash:'b'.repeat(64),totpSecret:seed,clock:()=>now,matchPassword:async()=>true,basePath:'/admin',limited:true,trustedEdge:ownerEdgeChecker(site,new Set(['10.10.0.2']))});
 const router=createSharedReviewRouter((_req,res)=>{res.writeHead(200);res.end('public');});
 router.enable((_req,res)=>{res.writeHead(200);res.end('care');});
 async function call(url,method='GET',data=null,cookie=''){
  const req=Readable.from(data===null?[]:[Buffer.from(JSON.stringify(data))]);
  Object.assign(req,{method,url,socket:{remoteAddress:'10.10.0.2'},headers:{host:site.host,origin:site.origin,'x-forwarded-proto':'https','content-type':'application/json',cookie}});
  const headers={};let status,body;
  const res={setHeader:(k,v)=>{headers[k.toLowerCase()]=v;},writeHead:(s,h)=>{status=s;Object.assign(headers,h);},end:b=>{body=b;}};
  await router.handler(req,res);return {status,body,headers};
 }
 try{
  assert.equal((await call('/admin')).status,503);
  for(const path of ['/admin/','/admin?status=1','/ADMIN','/admin/owner/login','/admin/staff/list']){
   const unavailable=await call(path,path.endsWith('/login')||path.endsWith('/list')?'POST':'GET',{});
   assert.equal(unavailable.status,503);assert.match(unavailable.body,/OWNER_UNAVAILABLE/);
   assert.equal(unavailable.headers['Cache-Control'],'no-store');
  }
  assert.equal((await call('/api/care/ready')).body,'care');
  assert.equal((await call('/')).body,'public');
  router.enableOwner(gateway);
  assert.doesNotMatch((await call('/admin')).body,/مدیر آزمون/);
  now+=30000;
  const auth=await call('/admin/owner/login','POST',{username:'admin',password:'synthetic',otp:ownerTotp(seed,Math.floor(now/30000))});
  assert.equal(auth.status,200);const cookie=auth.headers['set-cookie'].split(';')[0];
  const html=await call('/admin/','GET',null,cookie);
  assert.equal(html.status,200);assert.match(html.body,/مدیر آزمون/);assert.match(html.body,/\/admin\/owner\/logout/);assert.match(html.body,/fetch\('\/admin'\+path/);assert.doesNotMatch(html.body,new RegExp(panel.token));
  const result=await call('/admin/staff/list','POST',{after:null},cookie);assert.equal(result.status,200);assert.match(result.body,/Synthetic staff/);
  assert.equal((await call('/admin/family','POST',{},cookie)).status,404);
  assert.equal((await call('/admin/owner/logout','POST',{},cookie)).status,200);
  assert.equal((await call('/admin/staff/list','POST',{after:null},cookie)).status,401);
  router.disableOwner();assert.equal((await call('/admin')).status,503);assert.equal((await call('/api/care/ready')).body,'care');
 }finally{panel.server.closeAllConnections();await new Promise(r=>panel.server.close(r));}
});

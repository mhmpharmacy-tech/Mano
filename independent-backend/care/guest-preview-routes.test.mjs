import test from 'node:test';
import assert from 'node:assert/strict';
import {registerGuestPreviewRoutes} from './guest-preview-routes.mjs';
const token='A'.repeat(43), id='B'.repeat(43), session='C'.repeat(43), locator='D'.repeat(43);
const cookieOptions={secure:true,httpOnly:true,sameSite:'strict',path:'/'};
function setup(config){
 const handlers={};const app={get:(p,f)=>handlers.get=f,post:(p,f)=>handlers.post=f};
 registerGuestPreviewRoutes(app,config,(req,name)=>req.cookies?.[name]??'',cookieOptions);
 return handlers;
}
function response(){
 const out={statusCode:200,body:null,headers:{},cookies:{},json(v){this.body=v;return this;},status(v){this.statusCode=v;return this;},set(k,v){this.headers[k]=v;return this;},cookie(n,v,o){this.cookies[n]={v,o};return this;},clearCookie(n){delete this.cookies[n];return this;}};
 return out;
}
test('disabled by default and headers prohibit caching/referrer',async()=>{
 const h=setup(undefined),res=response();h.get({},res);assert.deepEqual(res.body,{enabled:false});assert.equal(res.headers['Cache-Control'],'no-store');
 const post=response();await h.post({params:{step:'begin'},body:{locator}},post);assert.equal(post.statusCode,404);
});
test('begin uses existing recipient, hides challenge state, provider settles after response',async()=>{
 const sent=[];const config={store:{begin:async()=>({id,delivery:{to:'synthetic-fixture',text:'synthetic OTP'}}),settle:async(...a)=>sent.push(a),redeem:async()=>null,read:async()=>null},dispatchOtp:async()=>({acceptedByProvider:true})};
 const h=setup(config),res=response();await h.post({params:{step:'begin'},body:{locator}},res);
 assert.deepEqual(res.body,{expiresIn:300});assert.equal(res.cookies['__Host-mano-guest-challenge'].v,id);
 assert.equal(res.cookies['__Host-mano-guest-flow'].o.httpOnly,true);
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(sent,[[id,true]]);
 const h2=setup({...config,store:{...config.store,begin:async()=>null}}),missing=response();await h2.post({params:{step:'begin'},body:{locator}},missing);assert.deepEqual(missing.body,res.body);
});
test('view requires correct guest cookie after proof; strips unrelated sensitive fields',async()=>{
 const config={dispatchOtp:async()=>({acceptedByProvider:true}),store:{
  begin:async()=>null,settle:async()=>false,
  redeem:async input=>input.code==='12345678'?{session}:null,
  read:async({session:s})=>s===session?{issuedAt:'synthetic',card:{medicine:'Synthetic',strength:'Synthetic',instructions:'Synthetic fixture',followUp:'Synthetic',issuerLabel:'Synthetic pharmacist',privatePhone:'not-returned',review:{source:'internal-only',patientSnapshot:{ageMonths:36,weightGrams:10000,ageDate:'2026-01-01',weightDate:'2026-01-01'}}}}:null
 }};
 const h=setup(config);
 let missing=response();await h.post({params:{step:'view'},body:{locator}},missing);assert.equal(missing.statusCode,401);
 let finish=response();await h.post({params:{step:'finish'},body:{locator,code:'12345678'},cookies:{'__Host-mano-guest-challenge':id,'__Host-mano-guest-flow':token}},finish);assert.deepEqual(finish.body,{ok:true});assert.equal(finish.cookies['__Host-mano-guest-view'].v,session);
 let viewed=response();await h.post({params:{step:'view'},body:{locator},cookies:{'__Host-mano-guest-view':session}},viewed);assert.equal(viewed.body.card.instructions,'Synthetic fixture');assert.ok(!JSON.stringify(viewed.body).includes('not-returned')&&!JSON.stringify(viewed.body).includes('internal-only'));
});

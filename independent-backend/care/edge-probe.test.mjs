import test from 'node:test';
import assert from 'node:assert/strict';
import {createEdgeProbe,loadEdgeProbe} from './edge-probe.mjs';
import {mkdtempSync,writeFileSync,chmodSync,rmSync,unlinkSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const nonce='a'.repeat(64),now=1000000,expiresAt=now+60000;
function call(probe,overrides={}){
 const req={url:'/api/care/edge-probe',method:'POST',socket:{remoteAddress:'::ffff:192.0.2.10'},headers:{host:'manokid.com','x-mano-edge-proof':nonce,'x-forwarded-proto':'https'},...overrides};
 const res={status:0,body:'',writeHead(status){this.status=status;},end(body){this.body=body;}};
 const matched=probe(req,res);return {matched,status:res.status,body:res.body};
}
test('probe is bounded, nonce gated, exact-path only, no headers echoed',()=>{
 let time=now;const probe=createEdgeProbe({nonce,expiresAt},()=>time);
 assert.equal(call(probe,{url:'/other'}).matched,false);
 assert.equal(call(probe,{method:'GET'}).status,404);
 assert.equal(call(probe,{headers:{'x-forwarded-proto':'https'}}).status,404);
 let r=call(probe);assert.deepEqual(JSON.parse(r.body),{peer:'192.0.2.10',hostMatches:true,schemeHttps:true,schemeHttp:false});assert.ok(!r.body.includes(nonce));
 assert.equal(JSON.parse(call(probe,{headers:{'x-mano-edge-proof':nonce,host:'manokid.com','x-forwarded-proto':'http'}}).body).schemeHttp,true);
 for(let i=0;i<10;i++)assert.equal(call(probe).status,200);
 assert.equal(call(probe).status,404);
 time=expiresAt;assert.equal(call(createEdgeProbe({nonce,expiresAt},()=>time)).status,404);
});
test('mounted challenge requires owner-private non-symlink file and short TTL',()=>{
 const env={MANO_CARE_EDGE_PROBE_ENABLED:'true'},dir=mkdtempSync(join(tmpdir(),'mano-edge-probe-')),path=join(dir,'edge-probe.json');
 try{
  assert.equal(loadEdgeProbe({},dir,now),null);
  writeFileSync(path,JSON.stringify({nonce,expiresAt}),{mode:0o600});assert.equal(typeof loadEdgeProbe(env,dir,now),'function');
  chmodSync(path,0o644);assert.equal(loadEdgeProbe(env,dir,now),null);
  unlinkSync(path);symlinkSync('/dev/null',path);assert.equal(loadEdgeProbe(env,dir,now),null);
  unlinkSync(path);writeFileSync(path,JSON.stringify({nonce,expiresAt:now+16*60*1000}),{mode:0o600});assert.equal(loadEdgeProbe(env,dir,now),null);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

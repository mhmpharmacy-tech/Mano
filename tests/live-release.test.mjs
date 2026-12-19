import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyLiveRelease} from '../scripts/verify-live-release.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const registry=Buffer.from('{"entries":[{"displayAllowed":true}]}');
const index=Buffer.from('<html>synthetic</html>');
const marker={schemaVersion:1,buildKind:'public',checkoutCommit:'a'.repeat(40),indexSha256:hash(index),displayRegistrySha256:hash(registry),displayAssetCount:1};
const fake=(v=marker,body=index)=>async(url,init)=>{
  assert.equal(init.credentials,'omit');
  assert.equal(init.redirect,'error');
  if(url==='https://manokid.com/mano-release.json')return new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}});
  assert.equal(url,'https://manokid.com/');
  return new Response(body,{headers:{'content-type':'text/html'}});
};
test('valid marker matches registry and served index',async()=>assert.equal((await verifyLiveRelease(registry,fake(),marker.checkoutCommit)).ok,true));
test('missing release marker is not a successful deployment check',async()=>{
  const r=await verifyLiveRelease(registry,async()=>new Response('missing',{status:404}));
  assert.equal(r.ok,false);assert.equal(r.httpStatus,404);
});
test('stale registry and changed index are distinct failures',async()=>{
  assert.equal((await verifyLiveRelease(registry,fake({...marker,displayAssetCount:2}))).reason,'registry-mismatch');
  assert.equal((await verifyLiveRelease(registry,fake(marker,Buffer.from('changed')))).reason,'index-mismatch');
});
test('invalid or additional marker data is rejected without echoing it',async()=>{
  const r=await verifyLiveRelease(registry,fake({...marker,extra:'SYNTHETIC_SECRET'}));
  assert.deepEqual(r,{ok:false,reason:'marker-invalid'});
});

test('matching care-review build is consistency evidence, not public release readiness',async()=>{
  const r=await verifyLiveRelease(registry,fake({...marker,buildKind:'care-review',checkoutCommit:null}));
  assert.equal(r.consistencyMatches,true);assert.equal(r.publicBuildMatches,false);assert.equal(r.checkoutCommitReported,false);
  assert.equal(r.ok,false);assert.equal(r.reason,'not-public-build');
});
test('matching public build without checkout commit remains unverified',async()=>{
  const r=await verifyLiveRelease(registry,fake({...marker,checkoutCommit:null}));
  assert.equal(r.consistencyMatches,true);assert.equal(r.publicBuildMatches,true);assert.equal(r.checkoutCommitReported,false);
  assert.equal(r.ok,false);assert.equal(r.reason,'checkout-commit-unreported');
});

test('a valid but different reported commit cannot pass the release gate',async()=>{
  const r=await verifyLiveRelease(registry,fake({...marker,checkoutCommit:'b'.repeat(40)}),marker.checkoutCommit);
  assert.equal(r.consistencyMatches,true);
  assert.equal(r.checkoutCommitMatches,false);
  assert.equal(r.ok,false);
  assert.equal(r.reason,'checkout-commit-mismatch');
});
test('expected SHA must be independently provided; marker cannot select its own target',async()=>{
  for(const expected of [undefined,null,'main','invalid','A'.repeat(40)]){
    const r=await verifyLiveRelease(registry,fake(),expected);
    assert.equal(r.ok,false);
    assert.equal(r.expectedCommitKnown,false);
    assert.equal(r.reason,'expected-commit-unavailable');
  }
});
test('exact expected SHA is still not enough for a care-review build',async()=>{
  const r=await verifyLiveRelease(registry,fake({...marker,buildKind:'care-review'}),marker.checkoutCommit);
  assert.equal(r.checkoutCommitMatches,true);
  assert.equal(r.ok,false);
  assert.equal(r.reason,'not-public-build');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { expectedDisplayEntries, verifyLiveNormalizedDisplay } from '../scripts/verify-live-normalized-display.mjs';

const bytes = Buffer.from('synthetic image bytes; no real patient or product data');
const sha = createHash('sha256').update(bytes).digest('hex');
const rows = Array.from({length:5},(_,i)=>({displayAllowed:true,displayPath:'/assets/images/normalized-display/'+String(i).repeat(64)+'.webp',displaySha256:sha}));
const manifest = {entries:rows};
const good = ()=>new Response(bytes,{headers:{'content-type':'image/webp'}});
test('rejects duplicate or unsafe expected paths before any network request',()=>{
  assert.throws(()=>expectedDisplayEntries({entries:[rows[0],rows[0]]}));
  assert.throws(()=>expectedDisplayEntries({entries:[{...rows[0],displayPath:'https://example.invalid/x.webp'}]}));
  assert.throws(()=>expectedDisplayEntries({entries:[{...rows[0],displayAllowed:false}]}));
});
test('requires every authorized display asset to match its expected bytes',async()=>{
  const seen=[];
  const report=await verifyLiveNormalizedDisplay(manifest,async(url,init)=>{
    seen.push(url);
    assert.ok(url.startsWith('https://manokid.com/assets/images/normalized-display/'));
    assert.equal(init.redirect,'error');
    assert.equal(init.credentials,'omit');
    return good();
  });
  assert.equal(report.ok,true);
  assert.equal(report.checked,5);
  assert.equal(new Set(seen).size,5);
});
test('a stale sentinel fails closed and explicitly counts untested assets',async()=>{
  const report=await verifyLiveNormalizedDisplay(manifest,async(url)=>url.endsWith('0'.repeat(64)+'.webp')?new Response('missing',{status:404}):good());
  assert.equal(report.ok,false);
  assert.equal(report.checked,3);
  assert.equal(report.skipped,2);
  assert.equal(report.failed.length,1);
});
test('a later hash mismatch or HTML response cannot pass',async()=>{
  for (const wrong of [()=>new Response('different bytes',{headers:{'content-type':'image/webp'}}),()=>new Response('<html/>',{headers:{'content-type':'text/html'}})]) {
    const report=await verifyLiveNormalizedDisplay(manifest,async(url)=>url.endsWith('4'.repeat(64)+'.webp')?wrong():good());
    assert.equal(report.ok,false);
    assert.equal(report.checked,5);
    assert.equal(report.failed.length,1);
  }
});

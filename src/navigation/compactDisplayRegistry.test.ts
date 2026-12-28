import { test } from 'node:test';
import assert from 'node:assert/strict';
import registry from '../data/catalog-review/normalized-display-photos.json';
import { compactDisplayRegistry } from '../../scripts/compact-display-registry.ts';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';

test('browser projection preserves every authorized path and hash guard without changing canonical registry',()=>{
  const before=JSON.stringify(registry);
  const projected=compactDisplayRegistry(registry);
  const bySource=new Map(projected.entries.map(row=>[row.sourcePath,row]));
  for(const row of registry.entries){
    const p=bySource.get(row.sourcePath);
    assert.equal(p?.displayPath??row.sourcePath,normalizedPackshotPath(row.sourcePath));
    assert.equal(p?.sourceSha256===row.sourceSha256?p.displayPath:row.sourcePath,normalizedPackshotPath(row.sourcePath,row.sourceSha256));
    assert.equal(normalizedPackshotPath(row.sourcePath,'not-the-source-hash'),row.sourcePath);
  }
  assert.ok(projected.entries.length>0);
  assert.ok(JSON.stringify(projected).length<before.length);
  assert.equal(JSON.stringify(registry),before);
  for (const row of registry.entries) {
    const projectedRow=bySource.get(row.sourcePath);
    if (projectedRow) assert.deepEqual(projectedRow.sourceFlags,row.sourceFlags);
  }
  for (const row of projected.entries) assert.deepEqual(Object.keys(row).sort(), ['displayAllowed','displayPath','displaySha256','sourceFlags','sourcePath','sourceSha256']);
});
test('projection retains only permitted normalized WebP paths',()=>{
  const row=registry.entries[0];
  assert.deepEqual(compactDisplayRegistry({entries:[{...row,displayAllowed:false},{...row,displayPath:'/unapproved.webp'}]}),{entries:[]});
});

test('thumbnail cache key uses the approved display bytes, never arbitrary inputs', async()=>{
  const {packshotSizes}=await import('../domain/normalizedPackshotPath.ts');
  assert.equal(packshotSizes('/unknown.webp'),undefined);
  for (const row of compactDisplayRegistry(registry).entries) {
    const sizes=packshotSizes(row.sourcePath);
    assert.equal(sizes,[320,640].map(w=>'/assets/thumb-v1/'+w+'/'+row.displaySha256+'.webp '+w+'w').join(', '));
  }
});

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
  assert.ok(projected.entries.every(row=>Object.keys(row).length===5));
});
test('projection retains only permitted normalized WebP paths',()=>{
  const row=registry.entries[0];
  assert.deepEqual(compactDisplayRegistry({entries:[{...row,displayAllowed:false},{...row,displayPath:'/unapproved.webp'}]}),{entries:[]});
});

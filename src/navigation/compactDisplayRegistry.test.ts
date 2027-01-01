import upgrades from '../data/catalog-review/approved-packshot-upgrades.json';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import registry from '../data/catalog-review/normalized-display-photos.json';
import { compactDisplayRegistry } from '../../scripts/compact-display-registry.ts';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';

test('browser projection preserves every authorized path and hash guard without changing canonical registry',()=>{
  const before=JSON.stringify(registry);
  const projected=compactDisplayRegistry(registry);
  const bySource=new Map(projected.entries.map(row=>[row.sourcePath,row]));
  const approved=new Map(upgrades.entries.map(a=>[a.sourcePath,a]));
  assert.equal(approved.size,10);
  for(const row of registry.entries){
    const p=bySource.get(row.sourcePath);
    const asset=approved.get(row.sourcePath);
    if(asset){
      assert.ok(p);
      assert.deepEqual(row.productKeys,[asset.key]);
      assert.equal(asset.sourceSha256,p.sourceSha256);
      assert.equal(asset.rights,'owner_attested_republication');
      assert.equal(p.displayPath,row.displayPath);
    }
    const effective=asset?.displayPath??p?.displayPath??row.sourcePath;
    assert.equal(effective,normalizedPackshotPath(row.sourcePath));
    assert.equal(p?.sourceSha256===row.sourceSha256?effective:row.sourcePath,normalizedPackshotPath(row.sourcePath,row.sourceSha256));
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

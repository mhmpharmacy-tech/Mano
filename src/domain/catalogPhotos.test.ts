import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('approved package photos are exact local shared assets and no unapproved photo is bundled', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  const catalog = JSON.parse(readFileSync(join(dir,'pediatric-products.json'),'utf8'));
  const registry = JSON.parse(readFileSync(join(dir,'photo-approvals.json'),'utf8'));
  assert.equal(registry.schemaVersion,1);
  assert.ok(Array.isArray(registry.approved));
  const ids = new Set<string>(catalog.categories.flatMap((c:{id:string; products:{id:string}[]})=>c.products.map(p=>c.id+'/'+p.id)));
  const files = new Set<string>();
  const hashes = new Set<string>();
  for (const entry of registry.approved) {
    assert.deepEqual(Object.keys(entry).sort(), ['category','id','sha256']);
    const key = entry.category+'/'+entry.id;
    assert.ok(ids.has(key));
    assert.match(entry.sha256,/^[a-f0-9]{64}$/);
    const rel = key+'.webp';
    assert.ok(!files.has(rel) && !hashes.has(entry.sha256));
    files.add(rel); hashes.add(entry.sha256);
    const buf = readFileSync(join(dir,'photos',rel));
    assert.ok(buf.length > 20 && buf.length <= 1024*1024);
    assert.equal(buf.toString('ascii',0,4),'RIFF');
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(createHash('sha256').update(buf).digest('hex'),entry.sha256);
  }
  const photos = join(dir,'photos');
  const actual: string[] = [];
  if(existsSync(photos)) {
    for(const category of readdirSync(photos,{withFileTypes:true})) {
      assert.ok(category.isDirectory());
      for(const file of readdirSync(join(photos,category.name),{withFileTypes:true})) {
        assert.ok(file.isFile());
        actual.push(category.name+'/'+file.name);
      }
    }
  }
  assert.deepEqual(actual.sort(),[...files].sort());
});

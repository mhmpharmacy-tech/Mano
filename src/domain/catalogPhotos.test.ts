import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('approved package photos are exact local shared assets and their namespace excludes unapproved files', () => {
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

test('visual candidate assets stay separate from approved photos and match catalog identities', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  const catalog = JSON.parse(readFileSync(join(dir,'pediatric-products.json'),'utf8'));
  const approved = JSON.parse(readFileSync(join(dir,'photo-approvals.json'),'utf8'));
  const registry = JSON.parse(readFileSync(join(dir,'photo-candidates.json'),'utf8'));
  assert.equal(registry.schemaVersion,1);
  assert.equal(registry.status,'visual_review_only');
  assert.ok(Array.isArray(registry.candidates));
  const ids = new Set<string>(catalog.categories.flatMap((c:{id:string; products:{id:string}[]})=>c.products.map(p=>c.id+'/'+p.id)));
  const approvedIds = new Set<string>(approved.approved.map((e:{category:string; id:string})=>e.category+'/'+e.id));
  const hashes = new Set<string>(approved.approved.map((e:{sha256:string})=>e.sha256));
  const paths = new Set<string>();
  for (const entry of registry.candidates) {
    assert.deepEqual(Object.keys(entry).sort(), ['category','id','sha256']);
    const key = entry.category+'/'+entry.id;
    assert.ok(ids.has(key) && !approvedIds.has(key));
    assert.match(entry.sha256,/^[a-f0-9]{64}$/);
    assert.ok(!hashes.has(entry.sha256) && !paths.has(key+'.webp'));
    hashes.add(entry.sha256); paths.add(key+'.webp');
    const buf = readFileSync(join(dir,'candidate-photos',key+'.webp'));
    assert.ok(buf.length > 20 && buf.length <= 1024*1024);
    assert.equal(buf.toString('ascii',0,4),'RIFF');
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(createHash('sha256').update(buf).digest('hex'),entry.sha256);
  }
  const actual: string[] = [];
  const photos = join(dir,'candidate-photos');
  if (existsSync(photos)) for (const c of readdirSync(photos,{withFileTypes:true})) {
    assert.ok(c.isDirectory());
    for (const f of readdirSync(join(photos,c.name),{withFileTypes:true})) {
      assert.ok(f.isFile()); actual.push(c.name+'/'+f.name);
    }
  }
  assert.deepEqual(actual.sort(),[...paths].sort());
});


test('family review photos match exact source product identities and never overlap legacy hashes', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  const catalog = JSON.parse(readFileSync(join(dir,'../clinical-rules/family-care-intake.json'),'utf8'));
  const registry = JSON.parse(readFileSync(join(dir,'family-photo-candidates.json'),'utf8'));
  const legacy = JSON.parse(readFileSync(join(dir,'photo-candidates.json'),'utf8'));
  const approvals = JSON.parse(readFileSync(join(dir,'photo-approvals.json'),'utf8'));
  assert.equal(registry.schemaVersion,1);
  assert.equal(registry.status,'visual_review_only');
  assert.ok(Array.isArray(registry.candidates));
  const screen = JSON.parse(readFileSync(join(dir,'family-photo-visual-screen.json'),'utf8'));
  assert.equal(screen.schemaVersion,1);
  assert.equal(screen.mode,'source_visual_screen_only');
  const sourceProducts = new Map<string,{category:string;id:string;photoReference:{image:string}|null}>(catalog.products.map((p:{category:string;id:string;photoReference:{image:string}|null})=>[p.id,p]));
  const ids = new Set<string>();
  for (const entry of screen.entries) {
    const product=sourceProducts.get(entry.id);
    assert.ok(product && product.photoReference);
    assert.equal(entry.status,'single_product_packshot_candidate');
    assert.equal(entry.image,product.photoReference.image);
    const key=product.category+'/'+product.id;
    assert.ok(!ids.has(key));
    ids.add(key);
  }
  const hashes = new Set<string>([...legacy.candidates,...approvals.approved].map((p:{sha256:string})=>p.sha256));
  const paths = new Set<string>();
  for (const entry of registry.candidates) {
    assert.deepEqual(Object.keys(entry).sort(), ['category','id','sha256']);
    const key = entry.category+'/'+entry.id;
    assert.ok(ids.has(key));
    assert.match(entry.sha256,/^[a-f0-9]{64}$/);
    assert.ok(!hashes.has(entry.sha256) && !paths.has(key+'.webp'));
    hashes.add(entry.sha256); paths.add(key+'.webp');
    const buf = readFileSync(join(dir,'family-candidate-photos',key+'.webp'));
    assert.ok(buf.length > 20 && buf.length <= 1024*1024);
    assert.equal(buf.toString('ascii',0,4),'RIFF');
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(createHash('sha256').update(buf).digest('hex'),entry.sha256);
  }
  const actual: string[] = [];
  const photos = join(dir,'family-candidate-photos');
  if (existsSync(photos)) for (const c of readdirSync(photos,{withFileTypes:true})) {
    assert.ok(c.isDirectory());
    for (const f of readdirSync(join(photos,c.name),{withFileTypes:true})) {
      assert.ok(f.isFile()); actual.push(c.name+'/'+f.name);
    }
  }
  assert.deepEqual(actual.sort(),[...paths].sort());
});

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

// A reconstruction is a visual aid, not a photograph or verified label.
function checkCandidateFields(entry: Record<string, unknown>) {
  if (entry.imageOrigin === undefined) {
    assert.deepEqual(Object.keys(entry).sort(), ['category','id','sha256']);
    return;
  }
  assert.equal(entry.imageOrigin, 'reference_reconstruction');
  assert.deepEqual(Object.keys(entry).sort(), ['category','id','imageOrigin','referenceSha256','referenceUrl','sha256','visualReview']);
  assert.equal(typeof entry.referenceSha256,'string');
  assert.match(entry.referenceSha256 as string,/^[a-f0-9]{64}$/);
  assert.notEqual(entry.referenceSha256, entry.sha256);
  assert.equal(typeof entry.referenceUrl,'string');
  const url = new URL(entry.referenceUrl as string);
  assert.equal(url.protocol,'https:');
  assert.ok(url.hostname && !url.username && !url.password);
  assert.equal(entry.visualReview,'candidate_only');
}

test('reconstructed candidate metadata never grants photographic or clinical approval', () => {
  const entry={category:'medicine',id:'example',sha256:'a'.repeat(64),imageOrigin:'reference_reconstruction',referenceSha256:'b'.repeat(64),referenceUrl:'https://example.org/photo',visualReview:'candidate_only'};
  checkCandidateFields(entry);
  assert.throws(()=>checkCandidateFields({...entry,visualReview:'approved'}));
  assert.throws(()=>checkCandidateFields({...entry,imageOrigin:'real_photograph'}));
  assert.throws(()=>checkCandidateFields({...entry,referenceUrl:'http://example.org/photo'}));
  assert.throws(()=>checkCandidateFields({...entry,referenceSha256:entry.sha256}));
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
    checkCandidateFields(entry);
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
    checkCandidateFields(entry);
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


test('one representative image per exact medicine identity; other products retain individual images', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  type Product = {id:string;name:string;category:string;reportedIdentity?:{active:string|null;form:string|null;strength:string|null}|null};
  const catalog = JSON.parse(readFileSync(join(dir,'../clinical-rules/family-care-intake.json'),'utf8')) as {products:Product[]};
  const registry = JSON.parse(readFileSync(join(dir,'family-photo-candidates.json'),'utf8')) as {candidates:{id:string;category:string}[];representatives?:Record<string,{id:string;name:string}>};
  const products = new Map(catalog.products.map(p=>[p.id,p]));
  const key = (p:Product) => {
    const fields = [p.reportedIdentity?.active,p.reportedIdentity?.form,p.reportedIdentity?.strength];
    return p.category==='medicine' && fields.every(v=>typeof v==='string' && v.trim().length>0) ? JSON.stringify(fields) : null;
  };
  const groups = new Map<string,string>();
  for(const candidate of registry.candidates){
    const p=products.get(candidate.id);
    assert.ok(p);
    assert.equal(candidate.category,p.category);
    const group=key(p);
    if(group===null)continue;
    assert.ok(!groups.has(group),'Only one image per exact medicine identity');
    groups.set(group,p.id);
  }
  const expected:Record<string,{id:string;name:string}>={};
  for(const p of catalog.products){
    const group=key(p);
    const id=group===null?undefined:groups.get(group);
    if(id){
      const representative=products.get(id);
      assert.ok(representative);
      expected[p.id]={id,name:representative.name};
    }
  }
  assert.deepEqual(registry.representatives??{},expected);
});


test('generated form atlas is separate from product photos and covers every reported medicine form', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  const atlas = JSON.parse(readFileSync(join(dir,'form-atlas.json'),'utf8'));
  const catalog = JSON.parse(readFileSync(join(dir,'../clinical-rules/family-care-intake.json'),'utf8'));
  assert.equal(atlas.schemaVersion,1);
  assert.equal(atlas.kind,'generated_dosage_form_illustration');
  const bytes=readFileSync(join(dir,'form-atlas.webp'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),atlas.sha256);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  for(const p of catalog.products.filter((x:{category:string})=>x.category==='medicine')) {
    const region=atlas.regions[atlas.forms[p.reportedIdentity?.form]];
    assert.ok(region,'Each medicine form must have an explicit generic illustration');
    const [x,y,w,h]=region;
    assert.ok([x,y,w,h].every(Number.isInteger) && x>=0 && y>=0 && w>0 && h>0 && x+w<=atlas.width && y+h<=atlas.height);
  }
  for(const file of ['photo-approvals.json','photo-candidates.json','family-photo-candidates.json']) {
    const m=JSON.parse(readFileSync(join(dir,file),'utf8'));
    assert.ok(!(m.approved??m.candidates).some((r:{sha256:string})=>r.sha256===atlas.sha256));
  }
});

test('known unsuitable image bytes are blocked across photo registries without blocking a replacement', () => {
  const dir = fileURLToPath(new URL('../data/catalog-review/', import.meta.url));
  const exclusions = JSON.parse(readFileSync(join(dir,'photo-exclusions.json'),'utf8')) as {schemaVersion:number;blocked:{sha256:string;status:string;reason:string}[]};
  assert.equal(exclusions.schemaVersion,1);
  const blocked = new Set(exclusions.blocked.map(e => {
    assert.match(e.sha256,/^[a-f0-9]{64}$/);
    assert.equal(e.status,'replace_photo');
    assert.ok(e.reason.trim());
    return e.sha256;
  }));
  assert.equal(blocked.size,exclusions.blocked.length);
  for (const [file, field] of [['photo-approvals.json','approved'],['photo-candidates.json','candidates'],['family-photo-candidates.json','candidates'],['family-photo-library.json','entries']] as const) {
    const registry = JSON.parse(readFileSync(join(dir,file),'utf8')) as Record<string,{sha256:string}[]>;
    for (const entry of registry[field]) assert.ok(!blocked.has(entry.sha256), `${file}: known unsuitable photo must be replaced`);
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const primary = await readFile(new URL("../index.html", import.meta.url), "utf8");
const preview = await readFile(new URL("../preview/index.html", import.meta.url), "utf8");
const previewCode = await readFile(new URL("../src/app.js", import.meta.url), "utf8");

test("the primary web page boots the React application in Persian RTL", () => {
  assert.match(primary, /<html[^>]*lang=["']fa["']/);
  assert.match(primary, /<html[^>]*dir=["']rtl["']/);
  assert.match(primary, /id=["']root["']/);
  assert.match(primary, /src=["']\/src\/main\.tsx["']/);
  assert.doesNotMatch(primary, /src=["']\/src\/app\.js["']/);
});

test("the separate design preview retains its original interface and demo entry", () => {
  assert.match(preview, /class="hero"/);
  assert.match(preview, /id="supplements-home-card"/);
  assert.match(preview, /src="\/src\/app\.js"/);
  assert.doesNotMatch(preview, /maximum-scale=1/);
});

test("the design demo cannot submit patient information or persist session data", () => {
  assert.doesNotMatch(previewCode, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
  assert.match(previewCode, /ارسال واقعی غیرفعال است/);
});


// Exercise the real alpha pipeline, not a CSS blend illusion.
test('mascot has real transparency and does not erase isolated white details', async () => {
  const { PNG } = await import('pngjs');
  const { transparentMascot } = await import('../scripts/prepare-mascot.mjs');
  const fixture = new PNG({width:24,height:24});
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const i=(y*24+x)*4;
    const inside=x>=5&&x<19&&y>=5&&y<19;
    const whiteDetail=x>=9&&x<15&&y>=9&&y<15;
    fixture.data.set(inside&&!whiteDetail?[24,68,76,255]:[245,247,247,255],i);
  }
  const cut = PNG.sync.read(transparentMascot(PNG.sync.write(fixture)));
  assert.equal(cut.data[3],0);
  assert.equal(cut.data[(12*24+12)*4+3],255);
  const source = await readFile(new URL('../public/assets/images/img_mano_orbit_hero.png', import.meta.url));
  const result = PNG.sync.read(transparentMascot(source));
  for (const i of [0,result.width-1,(result.height-1)*result.width,result.width*result.height-1]) assert.equal(result.data[i*4+3],0);
});


test('canonical orbital mascot restores the missing cap and lower body while preserving existing opaque pixels', async () => {
  const { PNG } = await import('pngjs');
  const { restoreOrbitAlpha } = await import('../scripts/prepare-mascot.mjs');
  const source = await readFile(new URL('../public/assets/images/img_mano_orbit_hero.png', import.meta.url));
  const original = await readFile(new URL('../public/assets/images/img_mano_orbital_mascot.png', import.meta.url));
  const before=PNG.sync.read(source), after=PNG.sync.read(restoreOrbitAlpha(source,original));
  for (const [x,y] of [[120,82],[175,393],[200,407]]) assert.equal(after.data[(y*512+x)*4+3],255, 'Restored subject detail must be opaque');
  for (const [x,y] of [[0,0],[511,0],[0,511],[511,511],[100,360],[438,330]]) assert.equal(after.data[(y*512+x)*4+3],before.data[(y*512+x)*4+3], 'Do not fill background or ring openings');
  for(let i=0;i<before.data.length;i+=4) if(before.data[i+3]===255) assert.ok(before.data.subarray(i,i+4).equals(after.data.subarray(i,i+4)), 'Original opaque pixels must be preserved');
});


test('dedicated packaging photos are installed with valid WebP headers before release', async () => {
  const catalog=await readFile(new URL('../src/data/iranianPediatricCatalog.ts',import.meta.url),'utf8');
  const products={
    "var_iron_sideral":"sideral-gocce",
    "var_iron_ferrofort":"ferro-fort-children",
    "var_iron_pediabest":"pediabest-iron",
    "var_iron_liposofer_forte":"liposofer-forte",
    "var_iron_irofix_syrup":"irofix-syrup-150",
    "var_iron_vitaglobin_tonic":"vitaglobin-tonic-200",
    "var_multi_vivakids_drops":"vivakids-multivitamin-drops-30",
    "var_multi_fefol_kids_immunity":"fefol-kids-immunity-120",
  };
  const review=JSON.parse(await readFile(new URL('../docs/product-photo-review.json',import.meta.url),'utf8'));
  for(const [id,name] of Object.entries(products)){
    const path='/assets/images/products/'+name+'.webp';
    const segment=catalog.slice(catalog.indexOf("id: '"+id+"'"));
    const productSegment=segment.slice(0,segment.indexOf('servingUnitFa'));
    const record=review.records.find(r=>r.id===id);
    assert.ok(record, 'Missing photo-review record: '+id);
    if(record.status==='rejected-watermark-quarantined'){
      assert.match(productSegment, /photoPath:\s*''/, 'Quarantined variant must have no active photo path: '+id);
      assert.equal(record.photoApproved,false, 'Quarantined photo must not be approved: '+id);
      assert.equal(record.productionDisplayAllowed,false, 'Quarantined photo must not be displayable: '+id);
      await assert.rejects(access(new URL('../public'+path,import.meta.url)), {code:'ENOENT'}, 'Quarantined packshot must be absent from public assets: '+id);
      if (id === 'var_iron_ferrofort') {
        await assert.rejects(access(new URL('../public/assets/images/products/ferrofort-kids-30.webp',import.meta.url)), {code:'ENOENT'});
        await assert.rejects(access(new URL('../app/src/main/res/drawable-nodpi/pack_ferrofort_kids_30.webp',import.meta.url)), {code:'ENOENT'});
        await assert.rejects(access(new URL('../src/data/catalog-review/photos/iron/abidi-ferro-fort-children.webp',import.meta.url)), {code:'ENOENT'});
      }
      continue;
    }
    assert.ok(productSegment.includes(path), 'Wrong packaging association: '+id);
    const bytes=await readFile(new URL('../public'+path,import.meta.url));
    assert.equal(bytes.subarray(0,4).toString(),'RIFF');
    assert.equal(bytes.subarray(8,12).toString(),'WEBP');
  }
});


test('product photo review covers each catalog variant and approved images match reviewed hashes', async () => {
  const {createHash} = await import('node:crypto');
  const catalog=await readFile(new URL('../src/data/iranianPediatricCatalog.ts',import.meta.url),'utf8');
  const review=JSON.parse(await readFile(new URL('../docs/product-photo-review.json',import.meta.url),'utf8'));
  const ids=[...catalog.matchAll(/id: '((?:var_|hyg_)[^']+)'/g)].map(m=>m[1]).sort();
  assert.deepEqual(review.records.map(r=>r.id).sort(),ids);
  assert.equal(new Set(review.records.map(r=>r.id)).size,ids.length);
  for(const record of review.records){
    if(record.status!=='approved') continue;
    assert.match(record.localPath,/^\/assets\/images\/products\/[a-z0-9-]+\.webp$/);
    assert.match(record.approvedSha256,/^[a-f0-9]{64}$/);
    const bytes=await readFile(new URL('../public'+record.localPath,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),record.approvedSha256);
  }
  for(const path of ['IranianBrandComparator','IranianProductVariantsSection']){
    const source=await readFile(new URL('../src/components/'+path+'.tsx',import.meta.url),'utf8');
    assert.match(source,/<VerifiedProductPhoto variant=\{variant\}/);
    assert.doesNotMatch(source,/<img\s+src=\{variant.photoPath\}/);
  }
});


test('seven proposed product additions remain separate from clinical catalog until reviewed', async () => {
  const pending=JSON.parse(await readFile(new URL('../docs/product-candidates.json',import.meta.url),'utf8'));
  assert.equal(pending.length,7);
  assert.equal(pending.find(r=>r.id==='candidate_folimax').category,'folic-acid');
  assert.equal(pending.find(r=>r.id==='candidate_multi_avifer').category,'multivitamin-iron-zinc');
  assert.ok(pending.every(r=>r.publicCatalogEnabled===false && r.status==='clinical-review-required'));
});

test('preview entry avoids innerHTML and dangerous DOM string sinks', () => {
  assert.doesNotMatch(previewCode, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write\(/);
  assert.match(previewCode, /createElementNS/);
  assert.match(previewCode, /textContent/);
});

test('my child profile exposes privacy notice, local backup, visit drafts, scan counters, and quick navigation actions', async () => {
  const myChild = await readFile(new URL('../src/screens/MyChildScreen.tsx', import.meta.url), 'utf8');
  assert.match(myChild, /data-testid="my-child-screen"/);
  assert.match(myChild, /data-testid="child-past-history-input"/);
  assert.match(myChild, /data-testid="child-current-meds-input"/);
  assert.match(myChild, /data-testid="child-birthdate-input"/);
  assert.match(myChild, /testId="child-weight-error"/);
  assert.match(myChild, /ALLERGY_QUICK_CHIPS_FA/);
  assert.match(myChild, /PAST_HISTORY_QUICK_CHIPS_FA/);
  assert.match(myChild, /<LocalBackupPanel\b/);
  assert.match(myChild, /<OnlineAccountPanel\b/);
  assert.match(myChild, /toPersianDigits\(savedVisitDrafts\.length\)/);
  assert.match(myChild, /toPersianDigits\(nutritionPlans\.length\)/);
  assert.match(myChild, /toPersianDigits\(savedSyrupScans\.length\)/);
  assert.match(myChild, /navigate\(\{\s*name:\s*'nutrition'\s*\}\)/);
  assert.match(myChild, /navigate\(\{\s*name:\s*'syrup-scanner'\s*\}\)/);
  assert.match(myChild, /clearAllSavedLocalData\(\)/);
});

test('private care account uses ManoPageHeader, semantic badges, lab summaries, and printable view', async () => {
  const account = await readFile(new URL('../src/screens/IndependentAccount.tsx', import.meta.url), 'utf8');
  const revisionPanel = await readFile(new URL('../src/components/ChildProfileRevisionPanel.tsx', import.meta.url), 'utf8');
  assert.match(account, /<ManoPageHeader\b/);
  assert.match(account, /getLabUrgencyBadgeClass/);
  assert.match(account, /getTrendBadgeClass/);
  assert.match(account, /getActionBadgeClass/);
  assert.match(account, /data-testid="private-care-labs-followups"/);
  assert.match(account, /send\(e,\s*'labs'\)/);
  assert.match(account, /send\(e,\s*'followups'\)/);
  assert.match(account, /window\.print\(\)/);
  assert.match(account, /body\.exactAgeMonths/);
  assert.match(account, /body\.pastHistoryStatus/);
  assert.match(account, /body\.pastMedicalHistory/);
  assert.match(revisionPanel, /name="exactAgeMonths"/);
  assert.match(revisionPanel, /name="weightKg"/);
  assert.match(revisionPanel, /DRUG_ALLERGY_CHIPS/);
  assert.match(revisionPanel, /PAST_HISTORY_CHIPS/);
  assert.match(revisionPanel, /name="pastHistoryStatus"/);
  assert.match(revisionPanel, /name="pastMedicalHistory"/);
});

test('unapproved product photos render branded dosage-form emblem cards instead of plain gray text', async () => {
  const photo = await readFile(new URL('../src/components/VerifiedProductPhoto.tsx', import.meta.url), 'utf8');
  assert.match(photo, /getDosageVisualStyle/);
  assert.match(photo, /variant\.brandMakerFa/);
  assert.match(photo, /data-testid="product-photo-unavailable"/);
  assert.match(photo, /data-testid="product-photo-approved"/);
});

test('shared Liara review keeps public health online and fails closed for unavailable care', async () => {
  const {createSharedReviewRouter}=await import('../scripts/liara-shared-review.mjs');
  const http=await import('node:http');
  const {once}=await import('node:events');
  let publicHits=0,careHits=0;
  const router=createSharedReviewRouter((_req,res)=>{publicHits++;res.end('public');});
  const server=http.createServer(router.handler);
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port;
  try {
    assert.equal(await (await fetch(url+'/api/health')).text(),'public');
    for(const route of ['/api/care','/api/care/ready','/API/CARE/session','/api/care?probe=1']){
      const r=await fetch(url+route);
      assert.equal(r.status,503);
      assert.equal(r.headers.get('cache-control'),'no-store');
      assert.equal(r.headers.get('set-cookie'),null);
      assert.deepEqual(await r.json(),{code:'CARE_UNAVAILABLE'});
    }
    assert.equal(publicHits,1);
    router.enable((req,res)=>{careHits++;res.statusCode=403;res.end('guarded');});
    assert.equal((await fetch(url+'/api/care/session')).status,403);
    assert.equal(careHits,1);
    assert.equal(await (await fetch(url+'/api/ready')).text(),'public');
    router.disable();
    assert.equal((await fetch(url+'/api/care/session')).status,503);
    assert.equal(careHits,1);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('care runtime dependencies are locked production dependencies of the root deployment', async () => {
  const {createRequire}=await import('node:module');
  const require=createRequire(new URL('../package.json',import.meta.url));
  const root=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  const lock=JSON.parse(await readFile(new URL('../package-lock.json',import.meta.url),'utf8'));
  const backend=JSON.parse(await readFile(new URL('../independent-backend/package.json',import.meta.url),'utf8'));
  for(const [name,version] of Object.entries(backend.dependencies)){
    assert.equal(root.dependencies[name],version);
    assert.equal(lock.packages[''].dependencies[name],version);
    assert.equal(lock.packages['node_modules/'+name].version,version);
    assert.notEqual(lock.packages['node_modules/'+name].dev,true);
    assert.ok(require.resolve(name).includes('node_modules'));
  }
  // This imports the real care entry, including pg and WebAuthn, without
  // starting a listener, making a DB connection, or creating records.
  const {readLiaraReviewConfig,prepareLiaraReview}=await import('../independent-backend/care/liara-host.mjs');
  assert.equal(typeof prepareLiaraReview,'function');
  assert.throws(()=>readLiaraReviewConfig({}),/Private review configuration required/);
});

test('Liara selects only a valid isolated review bundle and never fabricates a marker', async () => {
  const {mkdtemp,mkdir,writeFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {resolveReviewBuild,safeCareStartupCode}=await import('../scripts/care-review-build.mjs');
  const root=await mkdtemp(join(tmpdir(),'mano-build-'));
  try {
    await mkdir(join(root,'dist'));
    await writeFile(join(root,'dist','index.html'),'public');
    assert.throws(()=>resolveReviewBuild(root),/CARE_BUILD_MISSING/);
    await mkdir(join(root,'dist-care-review'));
    const dir=join(root,'dist-care-review');
    const marker=join(dir,'.mano-care-review.json');
    await writeFile(marker,JSON.stringify({mode:'private-care-review',version:1}));
    assert.throws(()=>resolveReviewBuild(root),/CARE_BUILD_INVALID/);
    await writeFile(join(dir,'index.html'),'review');
    assert.equal(resolveReviewBuild(root),dir);
    await writeFile(marker,'invalid');
    assert.throws(()=>resolveReviewBuild(root),/CARE_BUILD_INVALID/);
    assert.equal(safeCareStartupCode(new Error('secret-password')), 'CARE_INITIALIZATION_FAILED');
    assert.equal(safeCareStartupCode(new Error('CARE_BUILD_MISSING')), 'CARE_BUILD_MISSING');
    await rm(dir,{recursive:true});
    await writeFile(join(root,'dist','.mano-care-review.json'),JSON.stringify({mode:'private-care-review',version:1}));
    assert.equal(resolveReviewBuild(root),join(root,'dist'));
  } finally {await rm(root,{recursive:true,force:true});}
});

test('Liara post-build uses explicit review flags and keeps the public dist separate', async () => {
  const hook=await readFile(new URL('../liara_post_build.sh',import.meta.url),'utf8');
  assert.match(hook,/MANO_CARE_LIARA_REVIEW=true VITE_MANO_PRIVATE_CARE=true VITE_MANO_ONLINE_ENABLED=false/);
  assert.match(hook,/MANO_CARE_BUILD_OUT_DIR=dist-care-review npm run build -- --outDir dist-care-review/);
  const marker=await readFile(new URL('../scripts/prepare-care-build.mjs',import.meta.url),'utf8');
  assert.match(marker,/MANO_CARE_BUILD_OUT_DIR/);
});


test('Liara CLI preflight fails closed when filtered upload drops required build inputs', async () => {
  const { runHostPreflight } = await import('../scripts/preflight-host.mjs');
  const base = {target:'liara',ignoreEnvFile:true,env:{}};
  const github = runHostPreflight(base);
  assert.equal(github.ok,true);
  assert.ok(github.warnings.some(w=>w.includes('Liara CLI upload is not build-complete')));
  const cli = runHostPreflight({...base,cliUpload:true});
  assert.equal(cli.ok,false);
  const message = cli.errors.find(w=>w.includes('Liara CLI upload is not build-complete'));
  assert.ok(message);
  for(const folder of ['app/','docs/','preview/']) assert.ok(message.includes(folder));
});


test('public build marker contains only bounded release metadata and changes with actual input bytes', async () => {
  const {createReleaseMarker}=await import('../scripts/write-web-release.mjs');
  const indexBytes=Buffer.from('<html>synthetic</html>');
  const registryBytes=Buffer.from(JSON.stringify({entries:[{displayAllowed:true},{displayAllowed:false}]}));
  const input={indexBytes,registryBytes,checkoutCommit:'a'.repeat(40),buildDirectory:'dist'};
  const result=createReleaseMarker(input);
  assert.equal(result.checkoutCommit,'a'.repeat(40));
  assert.equal(result.displayAssetCount,1);
  assert.equal(result.buildKind,'public');
  assert.equal(createReleaseMarker({...input,buildDirectory:'dist-care-review'}).buildKind,'care-review');
  assert.equal(createReleaseMarker({...input,careReview:true}).buildKind,'care-review');
  assert.throws(()=>createReleaseMarker({...input,careReview:'true'}));
  assert.equal(createReleaseMarker({...input,checkoutCommit:'SYNTHETIC_SECRET'}).checkoutCommit,null);
  assert.notEqual(createReleaseMarker({...input,indexBytes:Buffer.from('changed')}).indexSha256,result.indexSha256);
  assert.notEqual(createReleaseMarker({...input,registryBytes:Buffer.from('{"entries":[{"displayAllowed":true}]}')}).displayRegistrySha256,result.displayRegistrySha256);
  assert.equal(Object.keys(result).length,6);
  assert.throws(()=>createReleaseMarker({...input,buildDirectory:'../'}));
  assert.throws(()=>createReleaseMarker({...input,registryBytes:Buffer.from('{"entries":[]}')}));
});


test('followup receipt and reply runtime switch defaults off and is shared by care launchers', async()=>{
  const {careRuntimeOptions}=await import('../independent-backend/care/runtime-options.mjs');
  for(const env of [{},{MANO_CARE_FOLLOWUP_RECEIPTS_ENABLED:'false'},{MANO_CARE_FOLLOWUP_RECEIPTS_ENABLED:'TRUE'},{MANO_CARE_FOLLOWUP_RECEIPTS_ENABLED:'1'}]) assert.equal(careRuntimeOptions(env).followupReceiptsEnabled,false);
  assert.deepEqual(careRuntimeOptions({MANO_CARE_FOLLOWUP_RECEIPTS_ENABLED:'true',MANO_CARE_MULTI_CARD_ENABLED:'true'}),{multiCardIssuanceEnabled:true,followupReceiptsEnabled:true});
  const standalone=await readFile(new URL('../independent-backend/care/host.mjs',import.meta.url),'utf8');
  const liara=await readFile(new URL('../independent-backend/care/liara-host.mjs',import.meta.url),'utf8');
  assert.equal(standalone.split('careRuntimeOptions(env)').length-1,1);
  assert.equal(liara.split('careRuntimeOptions(env)').length-1,2);
});

 test('release source identity rejects conflicts and malformed build metadata', async()=>{
  const {resolveCheckoutCommit}=await import('../scripts/write-web-release.mjs');
  const a='a'.repeat(40), b='b'.repeat(40);
  assert.equal(resolveCheckoutCommit(null,undefined),null);
  assert.equal(resolveCheckoutCommit(a,undefined),a);
  assert.equal(resolveCheckoutCommit(null,a),a);
  assert.equal(resolveCheckoutCommit(a,a),a);
  assert.throws(()=>resolveCheckoutCommit(a,b));
  for(const value of ['', 'main', 'A'.repeat(40), 'synthetic-secret']) assert.throws(()=>resolveCheckoutCommit(null,value));
 });

test('release source identity accepts Git archive substitution without guessing', async () => {
  const {parseArchiveCommit,resolveCheckoutCommit}=await import('../scripts/write-web-release.mjs');
  const sha='a'.repeat(40), other='b'.repeat(40);
  assert.equal(parseArchiveCommit(undefined),null);
  assert.equal(parseArchiveCommit('$Format:%H$\n'),null);
  assert.equal(parseArchiveCommit(sha+'\n'),sha);
  assert.throws(()=>parseArchiveCommit('main'));
  assert.throws(()=>parseArchiveCommit(''));
  assert.equal(resolveCheckoutCommit(null,undefined,sha),sha);
  assert.equal(resolveCheckoutCommit(sha,sha,sha),sha);
  assert.throws(()=>resolveCheckoutCommit(sha,undefined,other));
  assert.throws(()=>resolveCheckoutCommit(null,sha,other));
});


test('public web selection rejects review markers and mismatched indexes', async () => {
  const { resolvePublicWebBuild } = await import('../scripts/liara-shared-review.mjs');
  const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { createHash } = await import('node:crypto');
  const root = await mkdtemp(join(tmpdir(), 'mano-public-build-'));
  const dist = join(root, 'dist');
  const index = Buffer.from('<html>public</html>');
  const marker = { schemaVersion: 1, buildKind: 'public',
    indexSha256: createHash('sha256').update(index).digest('hex') };
  try {
    await mkdir(dist);
    await writeFile(join(dist, 'index.html'), index);
    await writeFile(join(dist, 'mano-release.json'), JSON.stringify(marker));
    assert.equal(resolvePublicWebBuild(root), dist);
    await writeFile(join(dist, 'mano-release.json'), JSON.stringify({...marker, buildKind:'care-review'}));
    assert.throws(() => resolvePublicWebBuild(root), /PUBLIC_BUILD_INVALID/);
    await writeFile(join(dist, 'mano-release.json'), JSON.stringify(marker));
    await writeFile(join(dist, 'index.html'), 'changed');
    assert.throws(() => resolvePublicWebBuild(root), /PUBLIC_BUILD_INVALID/);
  } finally { await rm(root, {recursive:true, force:true}); }
});

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { chromium, firefox } from 'playwright';
import { setTimeout as sleep } from 'node:timers/promises';

const ownerScope = JSON.parse(await readFile('src/data/clinical-rules/owner-catalog-scope-v71.json', 'utf8'));
const ownerNames = ownerScope.displayNames;
const excludedKeys = new Set(ownerScope.excludedKeys);
const initialApprovals = JSON.parse(await readFile('src/data/catalog-review/photo-approvals.json', 'utf8'));
const origin = 'http://127.0.0.1:4173';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });
const fixtureOrigin = 'http://127.0.0.1:4174';
const fixtureServer = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { stdio: 'inherit', env: { ...process.env, VITE_MANO_CATALOG_REVIEW: 'true' } });
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error('Review preview exited');
    try { if ((await fetch(origin)).ok) { ready = true; break; } } catch { /* starting */ }
    await sleep(250);
  }
  assert.ok(ready, 'Review preview must start');
  let fixtureReady = false;
  for (let i = 0; i < 80; i++) {
    if (fixtureServer.exitCode !== null) throw new Error('Fixture server exited');
    try { if ((await fetch(fixtureOrigin + '/tests/fixtures/photo-review.html')).ok) { fixtureReady = true; break; } } catch { /* starting */ }
    await sleep(250);
  }
  assert.ok(fixtureReady, 'Synthetic fixture server must start');
  for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
    const browser = await engine.launch({ headless: true });
    try {
      const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 375, height: 812 }, locale: 'fa-IR', reducedMotion: 'reduce' });
      const duplicateKeys = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && message.text().includes('two children with the same key')) {
          duplicateKeys.push(message.text());
        }
      });
      await page.addInitScript(() => {
        if (!sessionStorage.getItem('__mano_photo_review_seeded')) {
          const staleKey = 'probiotics/zisttakhmir-kidilact-zinc/' + '0'.repeat(64);
          localStorage.setItem('mano.catalog.photo-review.v2', JSON.stringify({
            schemaVersion: 1, status: 'draft_only',
            decisions: { [staleKey]: { status: 'matched', nameConfirmed: true, detailConfirmed: true, note: 'stale image checksum', reviewedAt: new Date().toISOString() } },
          }));
          sessionStorage.setItem('__mano_photo_review_seeded', '1');
        }
      });
      await page.goto(origin + '/?autostart=1#/supplements-hygiene');
      await page.getByRole('button', { name: /راهنماها و سایر محصولات کودک/ }).click();
      const catalog = page.getByTestId('catalog-intake-review');
      await catalog.locator('summary').click();
      const items = catalog.locator('li[data-testid^="intake-product-"]');
      const search = catalog.getByTestId('intake-search');
      await items.first().waitFor();
      assert.equal(await items.count(), 20);
      await catalog.getByTestId('intake-more').click();
      assert.equal(await items.count(), 40);
      const id = 'zisttakhmir-kidilact-zinc';
      await search.fill(id);
      const row = catalog.getByTestId('intake-product-' + id);
      await row.waitFor();
      assert.equal(await items.count(), 1);
      assert.match(await catalog.getByTestId('photo-review-status-' + id).textContent(), /هنوز بررسی نشده/, 'A decision for a different image checksum must not carry over');
      assert.match(await catalog.getByTestId('photo-review-reviewed-count').textContent(), /۰ از ۱|0 از 1/);
      await catalog.getByTestId('intake-category-iron').click();
      assert.equal(await search.inputValue(), id, 'Changing categories preserves query');
      assert.equal(await items.count(), 0);
      await catalog.getByTestId('intake-category-all').click();
      await row.waitFor();
      assert.equal(await row.getByText('تصویر پیشنهادی · تأیید نشده', { exact: true }).count(), 1);
      const thumbnail = row.getByTestId('intake-photo-' + id);
      await thumbnail.click();
      const dialog = page.getByRole('dialog', { name: /تصویر پیشنهادی برای بازبینی/ });
      await dialog.waitFor();
      assert.equal(await dialog.getAttribute('role'), 'dialog');
      const image = dialog.locator('img');
      await image.evaluate(async el => { await el.decode(); });
      assert.equal(await image.evaluate(el => el.naturalWidth), 640);
      assert.equal(await image.evaluate(el => el.naturalHeight), 640);
      assert.equal(await image.evaluate(el => new URL(el.src).origin), origin, 'Actual packshot is local, not hotlinked');
      const zoom = dialog.getByRole('button', { name: 'بزرگ‌نمایی جزئیات' });
      await zoom.click();
      assert.equal(await dialog.getByRole('button', { name: 'نمایش متناسب با صفحه' }).getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await thumbnail.evaluate(el => el === document.activeElement), true, 'Closing restores focus to photo trigger');
      const matchButton = catalog.getByTestId('photo-review-match-' + id);
      await matchButton.waitFor();
      assert.equal(await matchButton.isDisabled(), true, 'Visual match requires both identity checks');
      await catalog.getByTestId('photo-review-check-name-' + id).check();
      await catalog.getByTestId('photo-review-check-detail-' + id).check();
      await catalog.getByTestId('photo-review-note-' + id).fill('نام و مشخصه قابل مشاهده با رکورد تطبیق داده شد');
      assert.equal(await matchButton.isEnabled(), true);
      await matchButton.click();
      assert.match(await catalog.getByTestId('photo-review-status-' + id).textContent(), /تطبیق ظاهری ثبت شده/);
      assert.match(await catalog.getByTestId('photo-review-reviewed-count').textContent(), /۱ از ۱|1 از 1/);
      const registry = JSON.parse(await readFile('src/data/catalog-review/photo-candidates.json', 'utf8'));
      const currentCandidate = registry.candidates.find(item => item.id === id);
      assert.ok(currentCandidate, 'The searched product must have a staged image candidate');
      const currentDecisionKey = currentCandidate.category + '/' + id + '/' + currentCandidate.sha256;
      await page.waitForFunction(key => {
        try {
          const stored = JSON.parse(localStorage.getItem('mano.catalog.photo-review.v2') || '{}');
          return stored.decisions?.[key]?.status === 'matched';
        } catch { return false; }
      }, currentDecisionKey);
      await page.reload({ waitUntil: 'networkidle' });
      await page.getByText('راهنماها و سایر محصولات کودک', {exact:true}).click();
      const reloadedCatalog = page.getByTestId('catalog-intake-review');
      await reloadedCatalog.locator('summary').click();
      await reloadedCatalog.getByTestId('intake-search').fill(id);
      assert.match(await reloadedCatalog.getByTestId('photo-review-status-' + id).textContent(), /تطبیق ظاهری ثبت شده/);
      const downloadPromise = page.waitForEvent('download');
      await reloadedCatalog.getByTestId('photo-review-export').click();
      const download = await downloadPromise;
      assert.equal(download.suggestedFilename(), 'mano-package-photo-review-draft.json');
      const report = JSON.parse(await readFile(await download.path(), 'utf8'));
      const candidateRegistry = JSON.parse(await readFile('src/data/catalog-review/photo-candidates.json', 'utf8'));
      const approvalManifest = JSON.parse(await readFile('src/data/catalog-review/photo-approvals.json', 'utf8'));
      assert.equal(candidateRegistry.candidates.length, 1, 'Only the synthetic CI fixture is staged');
      assert.deepEqual(approvalManifest, initialApprovals, 'A visual-review draft must not alter pre-existing photo approvals');
      assert.ok(!approvalManifest.approved.some(e=>e.id===id), 'Synthetic fixture must never become approved');
      assert.equal(report.status, 'visual_review_draft_only');
      assert.equal(report.approvedForProduction, false);
      assert.equal(report.reviewedCount, 1);
      const exported = report.decisions.find(item => item.productId === id);
      assert.equal(exported.status, 'matched');
      assert.equal(exported.productNameFa, 'ساشه کیدی لاکت زینک زیست تخمیر (۱۵ عددی)');
      assert.match(exported.imageSha256, /^[a-f0-9]{64}$/);
      assert.equal(exported.imageSha256, currentCandidate.sha256, 'Export must identify the exact reviewed image bytes');
      assert.equal(exported.checks.nameAndBrand, true);
      assert.equal(exported.checks.formOrStrength, true);
      await reloadedCatalog.getByTestId('intake-reset').click();
      assert.equal(await search.inputValue(), '');
      assert.equal(await items.count(), 20);
      await page.goto(fixtureOrigin + '/tests/fixtures/photo-review.html');
      const textGuideDesk = page.getByTestId('unified-product-review');
      await textGuideDesk.locator('summary').click();
      const otherGuide = textGuideDesk.getByTestId('nonmedicine-text-guide-toggle');
      await otherGuide.click();
      assert.equal(await otherGuide.getAttribute('aria-pressed'), 'true');
      assert.match(await textGuideDesk.getByTestId('text-guide-scope-note').textContent(), /۴۸ رکورد/);
      assert.match(await textGuideDesk.getByRole('status').last().textContent(), /۴۸ نتیجه/);
      assert.equal(await textGuideDesk.getByRole('button', { name: 'نمای فشرده همه دسته‌ها', exact: true }).isDisabled(), true);
      const guideSearch = textGuideDesk.getByPlaceholder('نام، ترکیب، غلظت، شرکت');
      await guideSearch.fill('biogaia-drops');
      assert.equal(await textGuideDesk.locator('article').count(), 1);
      await textGuideDesk.locator('article button').first().click();
      await textGuideDesk.getByTestId('unified-detail-base:biogaia-drops').waitFor();
      await textGuideDesk.getByRole('button', { name: 'راهنمای نوشتاری داروها و سرفه', exact: true }).click();
      assert.equal(await guideSearch.inputValue(), '', 'Changing guide resets the previous search');
      assert.equal(await textGuideDesk.getByTestId('unified-detail-base:biogaia-drops').count(), 0);
      assert.match(await textGuideDesk.getByTestId('text-guide-scope-note').textContent(), /۶۱ گروه/);
      await textGuideDesk.getByRole('button', { name: 'بازگشت به بانک کامل', exact: true }).click();
      assert.equal(await otherGuide.getAttribute('aria-pressed'), 'false');
      assert.equal(await textGuideDesk.getByTestId('medicine-formulation-review').count(), 1);
      await textGuideDesk.locator('summary').click();
      const familyRegistry = JSON.parse(await readFile('src/data/catalog-review/family-photo-candidates.json','utf8'));
      const byRepresentative = new Map();
      for (const [id, rep] of Object.entries(familyRegistry.representatives ?? {})) {
        if (!byRepresentative.has(rep.id)) byRepresentative.set(rep.id, []);
        byRepresentative.get(rep.id).push(id);
      }
      const shared = [...byRepresentative.entries()].find(([, ids]) => ids.length > 1);
      if (familyRegistry.candidates.length > 0) {
        assert.ok(shared, 'At least one actual shared medicine photo is needed to validate representative rendering');
        const unified = page.getByTestId('unified-product-review');
        await unified.locator('summary').click();
        const search = unified.getByPlaceholder('نام، ترکیب، غلظت، شرکت');
        const [representative, ids] = shared;
        const other = ids.find(id => id !== representative);
        const data = JSON.parse(await readFile('src/data/clinical-rules/unified-product-review.json','utf8'));
        const paths = [];
        for (const id of [representative, other]) {
          const product = data.items.find(p => p.key === 'family:'+id);
          assert.ok(product);
          await search.fill(id);
          await unified.getByRole('button', {name:product.name, exact:true}).click();
          const detail = unified.getByTestId('unified-detail-family:'+id);
          const thumbnail = detail.getByTestId('intake-photo-'+id);
          await thumbnail.waitFor();
          assert.equal(await detail.getByText('عکس نماینده · تأیید نشده',{exact:true}).count(),1);
          const path = await thumbnail.locator('img').evaluate(async el => {
            await el.decode();
            return el.src;
          });
          assert.equal(new URL(path).origin,fixtureOrigin);
          paths.push(path);
          await thumbnail.click();
          const modal = page.getByRole('dialog',{name:/تصویر نماینده برای بازبینی/});
          await modal.waitFor();
          assert.match(await modal.textContent(),/برند و حجم بسته ممکن است/);
          await page.keyboard.press('Escape');
          await modal.waitFor({state:'hidden'});
        }
        assert.equal(paths[0],paths[1],'Identical drug group must use the same local image URL');
        console.log(name + ': representative medicine photo alias and explicit brand warning passed');
      }
      // Exercise the real exact-product references, not just synthetic fixtures.
      const exactRegistry = JSON.parse(await readFile('src/data/catalog-review/family-reference-photos.json','utf8'));
      const exactManifest = JSON.parse(await readFile('docs/review/packshots/20261206/manifest.json','utf8'));
      const extraManifest = JSON.parse(await readFile('docs/review/packshots/20261206-batch2/manifest.json','utf8'));
      exactManifest.entries.push(extraManifest.entries.find(e => e.productKey === 'family:fefol-kids-immunity-120'));
      const exactCatalog = JSON.parse(await readFile('src/data/clinical-rules/unified-product-review.json','utf8'));
      const exactIds = ['bsk-liposofer-forte-30','chymublock-kimazi-5','chymublock-kimazi-10','vivakids-multivitamin-drops-30','fefol-kids-immunity-120'];
      const exactView = page.getByTestId('unified-product-review');
      if (!(await exactView.evaluate(el => el.open))) await exactView.locator('summary').click();
      const exactHashes = new Set();
      for (const id of exactIds) {
        const entry = exactRegistry.entries.find(e => e.id === id);
        const source = exactManifest.entries.find(e => e.productKey === 'family:' + id);
        const product = exactCatalog.items.find(e => e.key === 'family:' + id);
        assert.ok(entry && source && product, 'Missing exact reference: ' + id);
        assert.equal(entry.sha256, source.sha256);
        assert.equal(entry.photoApproved, false);
        assert.equal(entry.labelVerified, false);
        assert.equal(entry.clinicalApproved, false);
        if (id === 'fefol-kids-immunity-120') {
          assert.match(product.name,/ترکیب آهن نیازمند تطبیق/);
          assert.equal(product.labelVerified,false);
          assert.equal(product.clinicalApproved,false);
          assert.equal(product.photoApproved,false);
        }
        await exactView.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(id);
        await exactView.getByRole('button', {name:ownerNames[product.key]??product.name,exact:true}).click();
        const detail = exactView.getByTestId('unified-detail-family:' + id);
        const thumb = detail.getByTestId('intake-photo-' + id);
        await thumb.waitFor();
        assert.equal(await detail.getByText('مرجع همین بسته · در انتظار تأیید',{exact:true}).count(),1);
        const image = thumb.locator('img');
        const src = await image.evaluate(async el => { await el.decode(); return el.src; });
        assert.equal(new URL(src).origin, fixtureOrigin);
        const response = await page.request.get(src);
        assert.ok(response.ok());
        const hash = createHash('sha256').update(await response.body()).digest('hex');
        assert.equal(hash, source.sha256, 'Incorrect actual image bytes for ' + id);
        assert.ok(!exactHashes.has(hash), 'Different exact products must not share image bytes');
        exactHashes.add(hash);
        await thumb.click();
        const modal = page.getByRole('dialog',{name:/تصویر پیشنهادی برای بازبینی/});
        await modal.waitFor();
        const full = modal.locator('img');
        await full.evaluate(async el => { await el.decode(); });
        assert.equal(await full.evaluate(el => el.naturalWidth),source.width);
        assert.equal(await full.evaluate(el => el.naturalHeight),source.height);
        assert.equal(await full.evaluate(el => el.src),src);
        assert.match(await modal.textContent(),/این تصویر مجوز مصرف نیست/);
        await modal.getByRole('button',{name:'بزرگ‌نمایی جزئیات'}).click();
        assert.equal(await modal.getByRole('button',{name:'نمایش متناسب با صفحه'}).getAttribute('aria-pressed'),'true');
        await page.keyboard.press('Escape');
        await modal.waitFor({state:'hidden'});
        assert.equal(await thumb.evaluate(el => el === document.activeElement),true);
      }
      console.log(name + ': five original exact-product references, hashes, sizes and zoom passed');
      // Exercise every archived product, not just the Althera example.
      const evidenceByKey = new Map();
      const preservedRoot='docs/review/packshots';
      for(const folder of (await readdir(preservedRoot,{withFileTypes:true})).filter(d=>d.isDirectory()).map(d=>d.name).sort()){
        const folderPath=preservedRoot+'/'+folder;
        const verifyBytes=async (path, expected) => {
          assert.match(expected,/^[a-f0-9]{64}$/,'Missing evidence hash for '+path);
          assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),expected,'Evidence checksum mismatch '+path);
        };
        if(folder==='20261220-retired-unlisted-babyfirst'){
          // Retired public bytes have a dedicated provenance audit.
          const audit=JSON.parse(await readFile('docs/review/catalog-photo-discovery/20261220-unlisted-babyfirst-image-provenance-audit.json','utf8'));
          assert.equal(audit.actionTaken,'MOVED_TO_RETIRED_PUBLIC_ARCHIVE');
          assert.ok(audit.archivedPath.startsWith(folderPath+'/'));
          assert.deepEqual((await readdir(folderPath)).sort(),['manifest.json',audit.archivedPath.slice(folderPath.length+1)].sort());
          const manifest=JSON.parse(await readFile(folderPath+'/manifest.json','utf8'));
          assert.equal(manifest.mode,'retired_unlisted_archive_only');
          assert.equal(manifest.entries.length,1);
          const retired=manifest.entries[0];
          assert.equal(retired.productKey,null);
          assert.equal(retired.file,audit.archivedPath.slice(folderPath.length+1));
          assert.equal(retired.sha256,audit.sha256);
          for(const flag of ['photoApproved','clinicalApproved','labelVerified','runtimeImported']) assert.equal(retired[flag],false);
          const bytes=await readFile(audit.archivedPath);
          assert.equal(bytes.length,audit.byteLength);
          assert.equal(audit.sha256,audit.matchedArchiveCopy.sha256);
          await verifyBytes(audit.archivedPath,audit.sha256);
          continue;
        }
        // These directories have dedicated provenance records, not legacy viewer manifests.
        // Verify their source bytes without treating them as archived viewer entries.
        if(folder==='20261221-three-source-candidates'){
          const evidence=JSON.parse(await readFile('docs/review/catalog-photo-discovery/20261221-three-pediatric-source-candidates.json','utf8'));
          assert.equal(evidence.scope,'private_source_review_only');
          const candidates=evidence.items.filter(row=>row.candidate);
          assert.ok(candidates.length>0);
          assert.deepEqual((await readdir(folderPath)).sort(),candidates.map(row=>row.candidate.original.slice(folderPath.length+1)).sort());
          for(const row of candidates){
            assert.equal(row.productionDisplayAllowed,false);
            assert.equal(row.clinicalApproval,false);
            await verifyBytes(row.candidate.original,row.candidate.sha256);
          }
          continue;
        }
        if(folder==='20261221-pediatric-owner-acetaminophen'){
          const pins=JSON.parse(await readFile('src/data/catalog-review/20261221-pediatric-owner-image-pins.json','utf8'));
          const expected=['pack:behsa-acetaminophen-15','pack:tylanol-kimidarou-15','pack:velotyl-kharazmi-15'].map(key=>pins[key].original).sort();
          const actual=await Promise.all((await readdir(folderPath)).map(async file=>createHash('sha256').update(await readFile(folderPath+'/'+file)).digest('hex')));
          assert.deepEqual(actual.sort(),expected,'Owner originals must match their Atlas pins');
          continue;
        }
        const manifest=JSON.parse(await readFile(folderPath+'/manifest.json','utf8'));
        if(folder==='20261221-pediatric-acetaminophen-reconstructions'){
          assert.ok(manifest.entries.length>0);
          for(const row of manifest.entries){
            assert.equal(row.origin,'reference_reconstruction');
            assert.equal(row.clinicalApproval,false);
            assert.equal(row.labelTextVerified,false);
            for(const field of ['source','generated','display']){
              assert.ok(row[field].startsWith(field==='display'?'public/assets/images/products/':folderPath+'/'));
              await verifyBytes(row[field],row[field+'Sha256']);
            }
          }
          continue;
        }
        for(const row of manifest.entries){
          assert.equal(row.photoApproved,false);
          assert.equal(row.labelVerified,false);
          assert.equal(row.clinicalApproved,false);
          assert.equal(row.runtimeImported,false);
          const archivePath=preservedRoot+'/'+folder+'/'+row.file;
          const bytes=await readFile(archivePath);
          assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,'Archived source checksum mismatch '+archivePath);
          // Verify unassigned, excluded and recall-only evidence as archive
          // bytes, without requiring a clinical catalog record for it.
          const [width,height]=JSON.parse(execFileSync('python3',['-c','from PIL import Image; import json,sys; im=Image.open(sys.argv[1]); im.load(); print(json.dumps(im.size))',archivePath],{encoding:'utf8'}));
          if(row.width!==undefined)assert.equal(row.width,width,'Manifest width mismatch '+archivePath);
          if(row.height!==undefined)assert.equal(row.height,height,'Manifest height mismatch '+archivePath);
          if(row.productKey===null||excludedKeys.has(row.productKey)||row.recallHold===true)continue;
          assert.equal(typeof row.productKey,'string','Invalid archive product association '+archivePath);
          if(exactRegistry.entries.some(e=>'family:'+e.id===row.productKey))continue;
          const refs=evidenceByKey.get(row.productKey)??[];
          if(!refs.some(r=>r.sha256===row.sha256))refs.push({...row,width,height,mode:manifest.mode});
          evidenceByKey.set(row.productKey,refs);
        }
      }
      assert.ok(evidenceByKey.size>=13,'Archived viewer must expose all remaining preserved priority products');
      let checkedArchiveFiles=0;
      for(const [key,refs] of evidenceByKey){
        const product=exactCatalog.items.find(e=>e.key===key);
        assert.ok(product,'Missing canonical product for '+key);
        assert.equal(product.photoApproved,false);
        assert.equal(product.labelVerified,false);
        assert.equal(product.clinicalApproved,false);
        await exactView.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(product.id);
        await exactView.getByRole('button',{name:ownerNames[product.key]??product.name,exact:true}).click();
        const detail=exactView.getByTestId('unified-detail-'+key);
        const archived=detail.getByTestId('preserved-packshot-evidence');
        await archived.waitFor();
        assert.equal(await archived.evaluate(el=>el.open),false,'Archive initially collapsed');
        await archived.locator('summary').click();
        if(refs.some(r=>r.mode==='private_iran_reference_review_only')){
          assert.match(await archived.textContent(),/تأیید برچسب، دوز و مصرف نیازمند بررسی جداگانه است/);
        }else{
          assert.match(await archived.textContent(),/عکس تأییدشده محصول یا مدرک دوز و مصرف نیستند/);
        }
        const images=archived.locator('img');
        assert.equal(await images.count(),refs.length,'Archive image count mismatch '+key);
        const expected=new Map(refs.map(r=>[r.sha256,r]));
        for(const img of await images.all()){
          await img.scrollIntoViewIfNeeded();
          await img.evaluate(el=>{el.loading='eager';});
          await img.evaluate(el=>new Promise((resolve,reject)=>{if(el.complete&&el.naturalWidth>0)return resolve(null);const timer=setTimeout(()=>reject(new Error('Archived image load timeout: '+el.src)),10000);el.addEventListener('load',()=>{clearTimeout(timer);resolve(null);},{once:true});el.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Archived image load error: '+el.src));},{once:true});}));
          const actual=await img.evaluate(el=>({src:el.currentSrc||el.src,width:el.naturalWidth,height:el.naturalHeight}));
          const response=await page.request.get(actual.src);
          assert.ok(response.ok());
          const hash=createHash('sha256').update(await response.body()).digest('hex');
          const row=expected.get(hash);
          assert.ok(row,'Wrong or repeated archived image for '+key);
          assert.equal(actual.width,row.width);
          assert.equal(actual.height,row.height);
          expected.delete(hash);
          checkedArchiveFiles++;
        }
        assert.equal(expected.size,0,'Missing archived source for '+key);
        if(refs.some(r=>r.mode==='launch_press_review_only'))assert.match(await archived.textContent(),/تصویر رونمایی/);
        if(refs.some(r=>r.mode==='historical_review_only'))assert.match(await archived.textContent(),/مرجع تاریخی/);
        if(refs.some(r=>r.mode==='thumbnail_review_only'))assert.match(await archived.textContent(),/تصویر کم‌وضوح/);
        if(refs.some(r=>r.mode==='identification_only'))assert.match(await archived.textContent(),/صرفاً شناسایی/);
      }
      console.log(name+': verified '+checkedArchiveFiles+' original archived files across '+evidenceByKey.size+' products');
      // The private overlay is separate from the candidate photo registry.
      const privateManifest=JSON.parse(await readFile('docs/review/packshots/20261206-bulkprivate/manifest.json','utf8'));
      const representative=privateManifest.entries[0];
      const direct=privateManifest.entries[1];
      for(const [key,expectedHash,isAlias] of [
        [representative.productKey,representative.sha256,false],
        ['family:lactulose-exir',representative.sha256,true],
        [direct.productKey,direct.sha256,false],
      ]){
        const product=exactCatalog.items.find(p=>p.key===key);
        assert.ok(product);
        await exactView.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(product.id);
        await exactView.getByRole('button',{name:ownerNames[product.key]??product.name,exact:true}).click();
        const detail=exactView.getByTestId('unified-detail-'+key);
        const archive=detail.getByTestId('preserved-packshot-evidence');
        await archive.waitFor();
        if(!(await archive.evaluate(el=>el.open)))await archive.locator('summary').click();
        assert.equal(await archive.locator('img').count(),1,'Exact archive takes precedence over alias');
        const image=archive.locator('img');
        await image.evaluate(async el=>{el.loading='eager';await el.decode();});
        const src=await image.evaluate(el=>el.currentSrc||el.src);
        const response=await page.request.get(src);
        assert.ok(response.ok());
        assert.equal(createHash('sha256').update(await response.body()).digest('hex'),expectedHash);
        const warning=archive.getByTestId('preserved-representative-warning');
        assert.equal(await warning.count(),isAlias?1:0);
        if(isAlias){
          assert.match(await warning.textContent(),/برند و حجم بسته ممکن است متفاوت باشد/);
          assert.ok((await warning.textContent()).includes(representative.representativeName));
        }
      }
      const unrelated=exactCatalog.items.find(p=>p.key==='family:stadex-raha-200');
      await exactView.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(unrelated.id);
      await exactView.getByRole('button',{name:unrelated.name,exact:true}).click();
      assert.equal(await exactView.getByTestId('unified-detail-'+unrelated.key).getByTestId('preserved-representative-warning').count(),0);
      console.log(name+': private archive alias, exact precedence, image hashes and disclosure verified');
      // The V83 private image is a single labelled representative in a compact card.
      const v83Manifest=JSON.parse(await readFile('docs/review/packshots/20261207-v83private/manifest.json','utf8'));
      assert.equal(v83Manifest.syntheticTestOnly,true);
      const v83View=page.getByTestId('unified-product-review');
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('مهبافلو');
      const v83Card=v83View.getByTestId('medicine-formulation-review');
      const v83Photo=v83Card.getByTestId('private-compact-packshot');
      await v83Photo.waitFor();
      assert.equal(await v83Photo.count(),1);
      assert.match(await v83Photo.textContent(),/بازسازی تصویری؛ عکس واقعی نیست/);
      assert.match(await v83Photo.textContent(),/75 mg/);
      const v83Src=await v83Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v83Response=await page.request.get(v83Src);
      assert.ok(v83Response.ok());
      assert.equal(createHash('sha256').update(await v83Response.body()).digest('hex'),v83Manifest.entries[0].sha256);
      assert.match(await v83Card.textContent(),/30 mg/);
      assert.match(await v83Card.textContent(),/75 mg/);
      console.log(name+': V83 compact representative bytes, strength labels and reconstruction disclosure verified');
      const v93Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v93private/manifest.json','utf8'));
      assert.equal(v93Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('گندم و سیب');
      const v93Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v93Photo.waitFor();
      assert.equal(await v93Photo.count(),1);
      const v93Src=await v93Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v93Response=await page.request.get(v93Src);
      assert.ok(v93Response.ok());
      assert.equal(createHash('sha256').update(await v93Response.body()).digest('hex'),v93Manifest.entries[0].sha256);
      const v94Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v94private/manifest.json','utf8'));
      assert.equal(v94Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('سیکاوست');
      const v94Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v94Photo.waitFor();
      assert.equal(await v94Photo.count(),1);
      const v94Src=await v94Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v94Response=await page.request.get(v94Src);
      assert.ok(v94Response.ok());
      assert.equal(createHash('sha256').update(await v94Response.body()).digest('hex'),v94Manifest.entries[0].sha256);
      const v95Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v95private/manifest.json','utf8'));
      assert.equal(v95Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('سان اکتین فورت');
      const v95Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v95Photo.waitFor();
      assert.equal(await v95Photo.count(),1);
      const v95Src=await v95Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v95Response=await page.request.get(v95Src);
      assert.ok(v95Response.ok());
      assert.equal(createHash('sha256').update(await v95Response.body()).digest('hex'),v95Manifest.entries[0].sha256);
      const v96Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v96private/manifest.json','utf8'));
      assert.equal(v96Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('زینگاویش');
      const v96Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v96Photo.waitFor();
      assert.equal(await v96Photo.count(),1);
      const v96Src=await v96Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v96Response=await page.request.get(v96Src);
      assert.ok(v96Response.ok());
      assert.equal(createHash('sha256').update(await v96Response.body()).digest('hex'),v96Manifest.entries[0].sha256);
      const v97Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v97private/manifest.json','utf8'));
      assert.equal(v97Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('قطره رامنوفلور');
      const v97Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v97Photo.waitFor();
      assert.equal(await v97Photo.count(),1);
      const v97Src=await v97Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v97Response=await page.request.get(v97Src);
      assert.ok(v97Response.ok());
      assert.equal(createHash('sha256').update(await v97Response.body()).digest('hex'),v97Manifest.entries[0].sha256);
      const v102Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v102private/manifest.json','utf8'));
      assert.equal(v102Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('رینوسالتین');
      const v102Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'مرجع پردازش‌شده؛ نیازمند تطبیق'});
      await v102Photo.waitFor();
      assert.equal(await v102Photo.count(),1);
      const v102Src=await v102Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v102Response=await page.request.get(v102Src);
      assert.ok(v102Response.ok());
      assert.equal(createHash('sha256').update(await v102Response.body()).digest('hex'),v102Manifest.entries[0].sha256);
      const v103Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v103private/manifest.json','utf8'));
      assert.equal(v103Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('لوسیون بدن بچه ایروکس');
      const v103Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v103Photo.waitFor();
      assert.equal(await v103Photo.count(),1);
      const v103Src=await v103Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v103Response=await page.request.get(v103Src);
      assert.ok(v103Response.ok());
      assert.equal(createHash('sha256').update(await v103Response.body()).digest('hex'),v103Manifest.entries[0].sha256);
      const v105Manifest=JSON.parse(await readFile('docs/review/packshots/20261206-v105private/manifest.json','utf8'));
      assert.equal(v105Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('ویتوکید الحاوی');
      const v105Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v105Photo.waitFor();
      assert.equal(await v105Photo.count(),1);
      const v105Src=await v105Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v105Response=await page.request.get(v105Src);
      assert.ok(v105Response.ok());
      assert.equal(createHash('sha256').update(await v105Response.body()).digest('hex'),v105Manifest.entries[0].sha256);
      const v109Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v109private/manifest.json','utf8'));
      assert.equal(v109Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('آتوفلور');
      const v109Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'مرجع پردازش‌شده؛ نیازمند تطبیق'});
      await v109Photo.waitFor();
      assert.equal(await v109Photo.count(),1);
      const v109Src=await v109Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v109Response=await page.request.get(v109Src);
      assert.ok(v109Response.ok());
      assert.equal(createHash('sha256').update(await v109Response.body()).digest('hex'),v109Manifest.entries[0].sha256);
      const v112Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v112private/manifest.json','utf8'));
      assert.equal(v112Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('کلوی کیدز');
      const v112Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v112Photo.waitFor();
      assert.equal(await v112Photo.count(),1);
      const v112Src=await v112Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v112Response=await page.request.get(v112Src);
      assert.ok(v112Response.ok());
      assert.equal(createHash('sha256').update(await v112Response.body()).digest('hex'),v112Manifest.entries[0].sha256);
      const v113Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v113private/manifest.json','utf8'));
      assert.equal(v113Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('سابولار');
      const v113Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v113Photo.waitFor();
      assert.equal(await v113Photo.count(),1);
      const v113Src=await v113Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v113Response=await page.request.get(v113Src);
      assert.ok(v113Response.ok());
      assert.equal(createHash('sha256').update(await v113Response.body()).digest('hex'),v113Manifest.entries[0].sha256);
      const v115Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v115private/manifest.json','utf8'));
      assert.equal(v115Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('ملاتونایت');
      const v115Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v115Photo.waitFor();
      assert.equal(await v115Photo.count(),1);
      const v115Src=await v115Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v115Response=await page.request.get(v115Src);
      assert.ok(v115Response.ok());
      assert.equal(createHash('sha256').update(await v115Response.body()).digest('hex'),v115Manifest.entries[0].sha256);
      const v119Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v119private/manifest.json','utf8'));
      assert.equal(v119Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('کولیف');
      const v119Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v119Photo.waitFor();
      assert.equal(await v119Photo.count(),1);
      const v119Src=await v119Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v119Response=await page.request.get(v119Src);
      assert.ok(v119Response.ok());
      assert.equal(createHash('sha256').update(await v119Response.body()).digest('hex'),v119Manifest.entries[0].sha256);
      const v121Manifest=JSON.parse(await readFile('docs/review/packshots/20261208-v121private/manifest.json','utf8'));
      assert.equal(v121Manifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('دنتی کید');
      const v121Photo=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری داخلی؛ تأیید انتشار ندارد'});
      await v121Photo.waitFor();
      assert.equal(await v121Photo.count(),1);
      const v121Src=await v121Photo.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const v121Response=await page.request.get(v121Src);
      assert.ok(v121Response.ok());
      assert.equal(createHash('sha256').update(await v121Response.body()).digest('hex'),v121Manifest.entries[0].sha256);
      const selectedManifest=JSON.parse(await readFile('docs/review/packshots/20261209-selectedprivate/manifest.json','utf8'));
      assert.equal(selectedManifest.syntheticTestOnly,true);
      await v83View.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('سانستول');
      const selectedPhoto=v83View.getByTestId('private-compact-packshot').filter({hasText:'تطبیق بصری تاریخی؛ فقط بازبینی داخلی'});
      await selectedPhoto.waitFor();
      assert.equal(await selectedPhoto.count(),1);
      const selectedSrc=await selectedPhoto.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.src;});
      const selectedResponse=await page.request.get(selectedSrc);
      assert.ok(selectedResponse.ok());
      assert.equal(createHash('sha256').update(await selectedResponse.body()).digest('hex'),selectedManifest.entries[0].sha256);
      // A schematic never becomes a photo or contains a guessed brand/pack.
      const unifiedFallback = page.getByTestId('unified-product-review');
      if (!(await unifiedFallback.evaluate(el => el.open))) await unifiedFallback.locator('summary').click();
      const unifiedData = JSON.parse(await readFile('src/data/clinical-rules/unified-product-review.json','utf8'));
      const fallbackProduct = unifiedData.items.find(p => p.origin === 'family' && p.sourceCategory === 'medicine' &&
        !p.photoReference && !familyRegistry.representatives?.[p.id] &&
        !familyRegistry.candidates.some(c => c.category === 'medicine' && c.id === p.id) &&
        [p.reportedIdentity?.active,p.reportedIdentity?.form,p.reportedIdentity?.strength].every(v => typeof v === 'string' && v.trim()));
      assert.ok(fallbackProduct, 'Missing-photo fixture required');
      await unifiedFallback.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(fallbackProduct.id);
      await unifiedFallback.getByRole('button',{name:fallbackProduct.name,exact:true}).click();
      const schematic = unifiedFallback.getByTestId('medicine-identity-'+fallbackProduct.id);
      await schematic.waitFor();
      assert.match(await schematic.textContent(), /عکس واقعی نیست/);
      assert.match(await schematic.textContent(), /نمای آموزشی شکل دارویی · عکس واقعی نیست · مشخصات گزارش‌شده، نیازمند تأیید داروساز/);
      assert.equal(await schematic.getByTestId('generated-form-atlas').count(),1);
      for (const value of [fallbackProduct.reportedIdentity.active,fallbackProduct.reportedIdentity.form,fallbackProduct.reportedIdentity.strength]) {
        assert.ok((await schematic.textContent()).includes(value));
      }
      assert.equal(await schematic.locator('img').count(),0);
      assert.equal(await unifiedFallback.getByTestId('intake-photo-'+fallbackProduct.id).count(),0);
      // Tamavir local suspension has no verified packshot. A foreign 6 mg/mL
      // image or a 75 mg capsule must never be shown as its package.
      const tamavir = unifiedData.items.find(p => p.key === 'family:tamavir-60-75');
      assert.ok(tamavir, 'Tamavir market-reference record must remain available');
      assert.equal(tamavir.photoReference, null);
      assert.equal(tamavir.reportedIdentity.strength, '60 mg/5 mL');
      assert.equal(tamavir.reportedIdentity.pack, '75 میلی‌لیتر');
      assert.equal(tamavir.labelVerified, false);
      assert.equal(tamavir.clinicalApproved, false);
      assert.equal(tamavir.photoApproved, false);
      assert.ok(!familyRegistry.representatives?.[tamavir.id], 'Unverified Tamavir strength cannot inherit a representative photo');
      await unifiedFallback.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(tamavir.id);
      await unifiedFallback.getByText('رکوردی با این فیلترها پیدا نشد.',{exact:true}).waitFor();
      assert.equal(await unifiedFallback.getByRole('button',{name:tamavir.name,exact:true}).count(),0);
      assert.equal(await unifiedFallback.getByTestId('intake-photo-'+tamavir.id).count(),0);
      assert.equal(await unifiedFallback.getByTestId('unified-detail-family:'+tamavir.id).count(),0);
      console.log(name + ': Tamavir source identity preserved; owner-excluded record and misleading photos absent from catalog');
      assert.deepEqual(duplicateKeys, [], 'Product evidence views must have unique sibling keys');
      console.log(name + ': actual local photo, search, pagination, category filter, zoom and keyboard focus passed');
    } finally { await browser.close(); }
  }
} finally { server.kill(); fixtureServer.kill(); }

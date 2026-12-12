import {chromium,firefox} from 'playwright';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.cwd();
const pins=JSON.parse(await readFile(root+'/docs/review/packshots/20261212-accepted-iran/manifest.json','utf8')).entries;
const names=JSON.parse(await readFile(root+'/src/data/clinical-rules/owner-catalog-scope-v71.json','utf8')).displayNames;
const decisions=JSON.parse(await readFile(root+'/src/data/catalog-review/iran-visual-decisions.json','utf8')).entries;
const products=JSON.parse(await readFile(root+'/src/data/clinical-rules/unified-product-review.json','utf8')).items;
const server=spawn(process.execPath,[root+'/node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4180','--strictPort'],{cwd:root,env:{...process.env,VITE_MANO_CATALOG_REVIEW:'true'},stdio:'ignore'});
let browser;
try {
for (const engine of [chromium, firefox]) {
try {
 for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:4180')).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 browser=await engine.launch({headless:true});
 const page=await browser.newPage({viewport:{width:412,height:915}});
 await page.goto('http://127.0.0.1:4180/tests/fixtures/photo-review.html');
 const desk=page.getByTestId('unified-product-review');
 await desk.locator('summary').first().click();
 for(const pin of pins){
  const product=products.find(p=>p.key===pin.productKey);
  await desk.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill(product.id);
  await desk.getByRole('button',{name:names[pin.productKey]??product.name,exact:true}).click();
  const detail=desk.getByTestId('unified-detail-'+pin.productKey);
  const evidence=detail.getByTestId('preserved-packshot-evidence');
  await evidence.locator('summary').click();
  const image=evidence.locator('img');
  assert.equal(await image.count(),1);
  const data=await image.evaluate(async el=>{el.loading='eager';await el.decode();return {width:el.naturalWidth,height:el.naturalHeight,src:el.src};});
  assert.equal(data.width,pin.width);assert.equal(data.height,pin.height);
  const response=await page.request.get(data.src);
  assert.equal(createHash('sha256').update(await response.body()).digest('hex'),pin.sha256);
  assert.match(await evidence.textContent(),/فقط بازبینی داخلی داروساز/);
  const decision=decisions.find(d=>d.productKey===pin.productKey);
  const status=await evidence.getByTestId('iran-visual-review-status').textContent();
  if(decision.visualMatchApproved){
    assert.match(status,/تطبیق بصری تأییدشده/);
    assert.match(status,decision.visualKind==='manufacturer_visual'?/تصویر سازنده/:/عکس بسته‌بندی/);
  }else{assert.match(status,/در انتظار تطبیق/);assert.doesNotMatch(status,/تأییدشده/);}
  assert.equal(await evidence.getByText(decision.noteFa,{exact:true}).count(),1);
 }
 console.log('Verified all seven persistent Web reference images, exact membership, dimensions, hashes and review warning.');
 await desk.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('ciplex-sina-5');
 const p=products.find(p=>p.key==='family:ciplex-sina-5');
 await desk.getByRole('button',{name:names[p.key]??p.name,exact:true}).click();
 assert.equal(await desk.getByTestId('unified-detail-family:ciplex-sina-5').getByTestId('preserved-packshot-evidence').count(),0);
 console.log('Ciplex 10 mL reference is absent from the 5 mL product.');
 await desk.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('اکتولوکاست');
 assert.equal(await desk.getByTestId('private-compact-packshot').count(),0);
 await desk.getByPlaceholder('نام، ترکیب، غلظت، شرکت').fill('سیپلکس');
 assert.equal(await desk.getByTestId('private-compact-packshot').count(),1);
 assert.match(await desk.getByTestId('private-compact-packshot').textContent(),/تطبیق بصری تأییدشده/);
 console.log('Seven persistent accepted images, truthful labels, exact member binding and held compact exclusion verified.');
} finally {await browser?.close();}
}
} finally {server.kill();}

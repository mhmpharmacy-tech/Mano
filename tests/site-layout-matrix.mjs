import assert from 'node:assert/strict';
import {chromium} from 'playwright';
// Run against a built test server, never a real child or pharmacist account.
const origin = process.env.MANO_LAYOUT_TEST_ORIGIN || 'http://127.0.0.1:4189';
const routes=['home','product-atlas','product-atlas/family%3Aasmavit-vitabiotics','symptoms','symptoms/cough','symptoms/eye','fever-dose','syrup-scanner','vaccines','growth','growth?tab=milestones','nutrition','treatment-plan','medicines','medicines/acetaminophen-pediatric','topics','topics/child-eye-drops-how-to','faq','faq?guide=fever','faq?guide=nutrition','faq?guide=medicines','supplements-hygiene','supplements-hygiene?tab=formula','supplements-hygiene?tab=hygiene','supplements-hygiene?tab=food_supplements','skin','devices','ask-pharmacist','pharmacist-portal','care-cards','visit-sheet','labs','my-child','family-login','professional-login'];
const b=await chromium.launch();
const staticPages = ['/care/', '/pharmacist/', '/magazine/', '/magazine/safe-sleep-and-routine/'];
const table=[];
try {
 await Promise.all([320,390,1440].map(async width=>{
 const ctx=await b.newContext({viewport:{width,height:850},reducedMotion:'reduce',isMobile:width<400,hasTouch:width<400});
 const page=await ctx.newPage();
 await page.goto(origin+'/?autostart=1');
 for(const route of routes){
  if(route!=='home') await page.goto(origin+'/?autostart=1#/'+route);
  await page.locator('#mano-main-content h1').first().waitFor({state:'visible',timeout:5000});
  const result=await page.evaluate(()=>{
   const main=document.querySelector('#mano-main-content');
   const shown=(e)=>e.getClientRects().length>0;
   return {title:document.title, headings:[...main.querySelectorAll('h1,h2')].filter(shown).map(h=>h.textContent.trim().slice(0,100)), docWidth:document.documentElement.scrollWidth, viewport:innerWidth, images:main.querySelectorAll('img').length, sections:[...main.querySelectorAll('details[open],[aria-expanded=true]')].filter(shown).length};
  });
  assert.ok(result.headings.length, `Missing landmark heading on ${route}`);
  assert.ok(result.docWidth <= result.viewport, `Horizontal overflow on ${route} at ${width}px`);
  table.push({width,route,...result});
 }
 for (const path of staticPages) {
  const response = await page.goto(origin + path);
  assert.equal(response?.status(),200,path);
  await page.locator('h1').first().waitFor({state:'visible',timeout:5000});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Horizontal overflow on ${path} at ${width}px`);
  table.push({width,route:path,title:await page.title()});
 }
 await ctx.close();
 }));
} finally { await b.close(); }
console.log(`Verified ${table.length} page/viewport combinations across ${new Set(table.map(row=>row.route)).size} views.`);

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const origin = 'https://www.manokid.com';
const pages = [
  { name: 'home', hash: '#/', selectors: ['[data-testid="home-role-entry"]','[data-testid="home-hero-banner"]','[data-testid="home-product-atlas"]'] },
  { name: 'atlas', hash: '#/product-atlas', selectors: ['[data-testid="atlas-catalog-results"] > summary','[data-testid="atlas-public-results"]'] },
  { name: 'care', hash: '#/care-cards', selectors: ['[data-testid="care-general-education"] > summary'] },
  { name: 'pharmacist', hash: '#/pharmacist-portal', selectors: ['[data-testid="pharmacist-authorized-desk"]','[data-testid="pharmacist-portal-banner"]'] },
];
await mkdir('public-design-review', { recursive: true });
const browser = await chromium.launch({headless:true});
let failed = 0;
try {
  for (const viewport of [{width:390,height:844},{width:1440,height:900}]) {
    const context = await browser.newContext({ viewport, reducedMotion:'reduce', serviceWorkers:'block' });
    // No login, existing session, patient records, form submission or non-read-only requests.
    await context.route('**/*', route => {
      const request=route.request();
      const url=new URL(request.url());
      return ['GET','HEAD'].includes(request.method()) && url.origin===origin
        ? route.continue() : route.abort();
    });
    for (const item of pages) {
      const page = await context.newPage();
      try {
        await page.goto(origin+'/?autostart=1'+item.hash,{waitUntil:'domcontentloaded',timeout:20000});
        await page.locator('h1').first().waitFor({state:'visible',timeout:15000});
        for (const selector of item.selectors) {
          const present=await page.locator(selector).first().waitFor({state:'attached',timeout:5000}).then(()=>true,()=>false);
          console.log((present?'PASS':'FAIL')+' '+item.name+' '+viewport.width+' '+selector);
          if(!present) failed++;
        }
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
        console.log((overflow?'FAIL':'PASS')+' '+item.name+' '+viewport.width+' horizontal document overflow');
        if(overflow)failed++;
        await page.screenshot({path:'public-design-review/'+item.name+'-'+viewport.width+'.png',animations:'disabled',timeout:10000});
      } catch {
        failed++;
        console.log('FAIL '+item.name+' '+viewport.width+' public route unavailable');
      } finally { await page.close(); }
    }
    await context.close();
  }
} finally { await browser.close(); }
console.log('Public unauthenticated desktop/mobile viewport checks; screenshots require human visual review. Failures: '+failed);
process.exitCode=failed?1:0;

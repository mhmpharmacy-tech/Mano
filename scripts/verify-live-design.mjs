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
const taskTargets = {
  home: '[data-testid="home-family-entry"]',
  atlas: '[data-testid="published-product-photos"] input[type="search"]',
  care: '[data-testid="care-general-education"] > summary',
  pharmacist: '[data-testid="pharmacist-quick-medicines"]',
};
function record(ok, label) {
  console.log((ok?'PASS':'FAIL')+' '+label);
  if(!ok) failed++;
}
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
      await page.setViewportSize(viewport);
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
        if (viewport.width === 390) {
          const target = page.locator(taskTargets[item.name]).first();
          const targetExists = await target.count() === 1 && await target.isVisible();
          record(targetExists, item.name+' mobile primary target visible');
          if (targetExists) {
            const rect = await target.boundingBox();
            record(!!rect && rect.width >= 44 && rect.height >= 44, item.name+' mobile primary target >=44px both dimensions');
            // Tab through the actual page, without activating any form or control.
            let reached = false;
            for (let n=0;n<80;n++) {
              await page.keyboard.press('Tab');
              if (await target.evaluate(el=>el===document.activeElement)) { reached=true; break; }
            }
            record(reached, item.name+' primary target reachable by Tab');
            if (reached) {
              const focus = await target.evaluate(el=>{
                const css=getComputedStyle(el);
                return (css.outlineStyle!=='none' && parseFloat(css.outlineWidth)>0) || css.boxShadow!=='none';
              });
              record(focus, item.name+' computed keyboard focus indication (outline or shadow)');
            }
          }
          // Reduced-motion context stays active; test CSS text enlargement, not device zoom.
          await page.setViewportSize({width:360,height:820});
          await page.addStyleTag({content:'html { font-size: 200% !important; }'});
          const enlarged = await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);
          record(enlarged, item.name+' 360px at 200% root text size document reflow');
          const notice = page.locator('[data-testid="preview-notice-banner"] p').first();
          if (await notice.count() && await notice.isVisible()) {
            const readable=await notice.evaluate(el=>{
              const css=getComputedStyle(el);
              return css.textOverflow!=='ellipsis' && el.scrollWidth<=el.clientWidth+2 && el.scrollHeight<=el.clientHeight+2;
            });
            record(readable,item.name+' 200% educational notice not truncated');
          }
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.screenshot({path:'public-design-review/'+item.name+'-360-text200.png',animations:'disabled',timeout:10000});
        }
      } catch {
        failed++;
        console.log('FAIL '+item.name+' '+viewport.width+' public route unavailable');
      } finally { await page.close(); }
    }
    await context.close();
  }
} finally { await browser.close(); }
console.log('Public unauthenticated viewport, primary-target keyboard and 200% CSS text checks; not screen-reader certification or full WCAG audit. Screenshots require human review. Failures: '+failed);
process.exitCode=failed?1:0;

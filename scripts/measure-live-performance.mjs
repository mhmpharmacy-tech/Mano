import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const origin='https://www.manokid.com';
const routes=[
  {name:'home',hash:'#/',target:'[data-testid="home-family-entry"]'},
  {name:'atlas',hash:'#/product-atlas',target:'[data-testid="published-product-photos"] input[type="search"]'},
];
const profiles=[
  {name:'unthrottled',latency:0,downloadThroughput:-1,uploadThroughput:-1,cpu:1},
  {name:'constrained-mobile',latency:150,downloadThroughput:1500000/8,uploadThroughput:750000/8,cpu:4},
];
const output='public-performance-review';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];
try {
  for(const route of routes) for(const profile of profiles) {
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'fa-IR',reducedMotion:'reduce',serviceWorkers:'block'});
    try {
      await context.route('**/*',r=>{
        const req=r.request();
        return ['GET','HEAD'].includes(req.method())&&new URL(req.url()).origin===origin?r.continue():r.abort();
      });
      const page=await context.newPage();
      const cdp=await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.downloadThroughput,uploadThroughput:profile.uploadThroughput});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
      const requests=new Map();
      cdp.on('Network.requestWillBeSent',e=>{
        if(e.request.url.startsWith(origin+'/'))requests.set(e.requestId,{type:e.type||'Other',bytes:0,finished:false});
      });
      cdp.on('Network.loadingFinished',e=>{const row=requests.get(e.requestId);if(row){row.bytes=e.encodedDataLength;row.finished=true;}});
      await page.addInitScript(()=>{
        const metrics={lcp:null,cls:0,events:[]};
        window.__manoLabMetrics=metrics;
        try {new PerformanceObserver(list=>{for(const e of list.getEntries())metrics.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
        try {let start=-1,last=-1,sum=0;new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(start<0||e.startTime-last>1000||e.startTime-start>5000){start=e.startTime;sum=0;}last=e.startTime;sum+=e.value;metrics.cls=Math.max(metrics.cls,sum);}}).observe({type:'layout-shift',buffered:true});}catch{metrics.cls=null;}
        try {new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)metrics.events.push({id:e.interactionId,duration:e.duration});}).observe({type:'event',buffered:true,durationThreshold:16});}catch{}
      });
      await page.goto(origin+'/?autostart=1'+route.hash,{waitUntil:'domcontentloaded',timeout:90000});
      const target=page.locator(route.target).first();
      await target.waitFor({state:'visible',timeout:60000});
      const readyMs=await page.evaluate(()=>performance.now());
      // Fixed observation window; excludes later browsing, zooming and offscreen images.
      await page.waitForTimeout(3000);
      const initial=await page.evaluate(()=>{
        const m=window.__manoLabMetrics;
        const nav=performance.getEntriesByType('navigation')[0];
        const paints=performance.getEntriesByType('paint');
        return {lcpMs:m.lcp,cls:m.cls,fcpMs:paints.find(p=>p.name==='first-contentful-paint')?.startTime??null,ttfbMs:nav?.responseStart??null,resourceCount:performance.getEntriesByType('resource').length};
      });
      const completed=[...requests.values()].filter(x=>x.finished);
      const byType={};for(const x of completed)byType[x.type]=(byType[x.type]||0)+x.bytes;
      let interactionMaxMs=null;
      if(route.name==='atlas'){
        // Non-patient, local catalog search only; no submission.
        await target.click();
        await target.press('a');await target.press('Backspace');
        await page.waitForTimeout(1000);
        interactionMaxMs=await page.evaluate(()=>{const e=window.__manoLabMetrics.events;return e.length?Math.max(...e.map(x=>x.duration)):null;});
      }
      const row={route:route.name,profile:profile.name,ok:true,readyMs,...initial,completedRequests:completed.length,encodedBytes:completed.reduce((n,x)=>n+x.bytes,0),encodedBytesByType:byType,interactionMaxMs};
      results.push(row);console.log(JSON.stringify(row));
    }catch{results.push({route:route.name,profile:profile.name,ok:false,reason:'navigation, target or measurement failed'});}
    finally{await context.close();}
  }
}finally{await browser.close();}
await writeFile(output+'/metrics.json',JSON.stringify({scope:'Chromium synthetic cold navigation; same-origin GET/HEAD only; 3s observation after target visible. Network/CPU emulation is not actual Iran field data. Interaction maximum is a lab sample, not field INP. No pass/fail speed budget yet.',profiles,results},null,2)+'\n');
console.log('Measured '+results.filter(x=>x.ok).length+'/'+results.length+' lab route/profile combinations; no clinical or deployment authorization.');
process.exitCode=results.every(x=>x.ok)?0:1;
